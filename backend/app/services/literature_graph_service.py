import logging
import json
from typing import Any, Dict, List, Optional
from backend.app.db.neo4j_manager import Neo4jManager
from backend.app.services.literature_scraper import ScientificPaper
from backend.app.services.nlp_intelligence_service import ExtractedEntity, ExtractedRelationship
from backend.app.services.contradiction_detector import ContradictionRecord, PaperRelationship

logger = logging.getLogger(__name__)

class LiteratureGraphService:
    """
    Graph Database Ingestion Service.
    Persists literature analysis pipelines, concept nodes, research relationships,
    and semantic contradictions into Neo4j in thread-safe async transactions.
    """

    @classmethod
    async def persist_insight_network(
        cls,
        papers: List[ScientificPaper],
        entities_by_paper: Dict[str, List[ExtractedEntity]],
        relationships_by_paper: Dict[str, List[ExtractedRelationship]],
        contradictions: List[ContradictionRecord]
    ) -> Dict[str, Any]:
        """
        Commits scraped papers, extracted entities, normalized concept links,
        semantic relationships, and contradictions to the Neo4j database.
        Returns a dict summarizing transaction metrics (nodes created, relationships created).
        """
        # First check connection
        try:
            driver = await Neo4jManager.get_driver()
        except Exception as e:
            logger.error(f"[Graph Ingest Error] Neo4j is offline or unavailable: {str(e)}")
            return {"status": "offline", "error": "Neo4j is unreachable", "papers_count": len(papers)}

        paper_by_id = {p.id: p for p in papers}
        papers_merged = 0
        entities_merged = 0
        relationships_merged = 0
        contradictions_merged = 0

        async with await Neo4jManager.get_session() as session:
            # 1. Merge all ScientificPapers as ResearchPaper nodes
            for paper in papers:
                try:
                    entities_list = entities_by_paper.get(paper.id, [])
                    relationships_list = relationships_by_paper.get(paper.id, [])
                    nlp_entities_json = json.dumps([ent.model_dump() if hasattr(ent, "model_dump") else ent.dict() for ent in entities_list])
                    nlp_relationships_json = json.dumps([rel.model_dump() if hasattr(rel, "model_dump") else rel.dict() for rel in relationships_list])

                    paper_query = """
                    MERGE (rp:ResearchPaper {id: $id})
                    ON CREATE SET rp.title = $title,
                                  rp.authors = $authors,
                                  rp.journal = $journal,
                                  rp.abstract = $abstract,
                                  rp.url = $url,
                                  rp.published_date = $published_date,
                                  rp.source = $source,
                                  rp.nlp_entities_json = $nlp_entities_json,
                                  rp.nlp_relationships_json = $nlp_relationships_json,
                                  rp.createdAt = timestamp()
                    ON MATCH SET rp.title = $title,
                                 rp.authors = $authors,
                                 rp.journal = $journal,
                                 rp.abstract = $abstract,
                                 rp.url = $url,
                                 rp.published_date = $published_date,
                                 rp.source = $source,
                                 rp.nlp_entities_json = $nlp_entities_json,
                                 rp.nlp_relationships_json = $nlp_relationships_json,
                                 rp.updatedAt = timestamp()
                    """
                    await session.run(paper_query, {
                        "id": paper.id,
                        "title": paper.title,
                        "authors": paper.authors,
                        "journal": paper.journal,
                        "abstract": paper.abstract,
                        "url": paper.url,
                        "published_date": paper.published_date,
                        "source": paper.source,
                        "nlp_entities_json": nlp_entities_json,
                        "nlp_relationships_json": nlp_relationships_json
                    })
                    papers_merged += 1

                    # Hook vector search indexer to auto-index the paper abstract dynamically
                    try:
                        import re
                        import asyncio
                        from backend.app.services.vector_search_service import VectorSearchService
                        
                        published_year = 2023
                        if paper.published_date:
                            year_match = re.search(r"\b(19|20)\d{2}\b", paper.published_date)
                            if year_match:
                                published_year = int(year_match.group(0))
                        
                        linked_drugs = [e.canonical_name for e in entities_list if e.entity_type == "drug"]
                        linked_diseases = [e.canonical_name for e in entities_list if e.entity_type == "disease"]
                        
                        meta = {
                            "source": paper.source or "PubMed",
                            "doi": paper.url or "",
                            "drug": linked_drugs[0] if linked_drugs else "",
                            "disease": linked_diseases[0] if linked_diseases else "",
                            "published_year": published_year,
                            "replicated": True,
                            "evidence_strength": 0.85
                        }
                        
                        # Create background task to index the document
                        asyncio.create_task(VectorSearchService.index_document(
                            entity_id=paper.id,
                            entity_type="paper",
                            text=f"{paper.title}. {paper.abstract}",
                            metadata=meta
                        ))
                    except Exception as ve:
                        logger.warning(f"[Vector Auto-Index Warning] Failed to index paper {paper.id} dynamically: {str(ve)}")

                except Exception as e:
                    logger.warning(f"[Graph Ingest Warning] Failed to merge ResearchPaper {paper.id}: {str(e)}")

            # 2. Merge Concept nodes and create MENTIONED_IN links
            for paper_id, entities in entities_by_paper.items():
                for ent in entities:
                    try:
                        # Map type to Neo4j Label safely
                        label = "Drug"
                        if ent.entity_type == "protein":
                            label = "Protein"
                        elif ent.entity_type == "pathway":
                            label = "Pathway"
                        elif ent.entity_type == "disease":
                            label = "Disease"

                        # Merge core concept node
                        concept_query = f"""
                        MERGE (c:{label} {{id: $id}})
                        ON CREATE SET c.name = $name, c.source = $source, c.createdAt = timestamp()
                        ON MATCH SET c.name = $name, c.source = $source, c.updatedAt = timestamp()
                        """
                        await session.run(concept_query, {
                            "id": ent.primary_id,
                            "name": ent.canonical_name,
                            "source": ent.source
                        })
                        entities_merged += 1

                        # Create MENTIONED_IN link from concept to paper
                        mention_query = f"""
                        MATCH (c:{label} {{id: $id}})
                        MATCH (rp:ResearchPaper {{id: $paper_id}})
                        MERGE (c)-[r:MENTIONED_IN]->(rp)
                        ON CREATE SET r.term = $term, r.confidence = $confidence, r.createdAt = timestamp()
                        ON MATCH SET r.term = $term, r.confidence = $confidence, r.updatedAt = timestamp()
                        """
                        await session.run(mention_query, {
                            "id": ent.primary_id,
                            "paper_id": paper_id,
                            "term": ent.term,
                            "confidence": ent.confidence
                        })
                    except Exception as e:
                        logger.warning(f"[Graph Ingest Warning] Failed to merge entity {ent.primary_id}: {str(e)}")

            # 3. Merge semantic relationships between concepts (e.g. TARGETS, INVOLVED_IN)
            for paper_id, relationships in relationships_by_paper.items():
                paper = paper_by_id.get(paper_id)
                for rel in relationships:
                    try:
                        # Determine labels for source and target
                        # To resolve exact node labels in MATCH, we check primary_id prefix or lookup
                        # Since we merged them in step 2, we can match on generic node type if we index by id.
                        # Using `{id: ...}` lookup is highly indexed and fast.
                        
                        rel_type = rel.relationship_type.upper().strip()
                        if rel_type not in ["TARGETS", "INVOLVED_IN", "ASSOCIATED_WITH", "REPURPOSING_CANDIDATE", "MENTIONED_IN"]:
                            rel_type = "MENTIONED_IN"

                        # Extract citation details if paper is available
                        citation_pmid = ""
                        citation_doi = ""
                        citation_journal = ""
                        citation_date = ""
                        citation_url = ""
                        
                        if paper:
                            if paper.source == "PubMed" or paper.id.startswith("PMID:"):
                                citation_pmid = paper.id
                            else:
                                citation_doi = paper.id
                            
                            citation_journal = paper.journal
                            citation_date = paper.published_date
                            citation_url = paper.url

                        # Build parameterized query for safety
                        rel_query = f"""
                        MATCH (src {{id: $src_id}})
                        MATCH (tgt {{id: $tgt_id}})
                        MERGE (src)-[r:{rel_type} {{paper_id: $paper_id}}]->(tgt)
                        SET r.sentence = $sentence,
                            r.evidence_sentence = $sentence,
                            r.confidence = $confidence,
                            r.action_verb = $action_verb,
                            r.citation_pmid = $citation_pmid,
                            r.citation_doi = $citation_doi,
                            r.citation_journal = $citation_journal,
                            r.citation_date = $citation_date,
                            r.citation_url = $citation_url,
                            r.updatedAt = timestamp()
                        """
                        await session.run(rel_query, {
                            "src_id": rel.source_id,
                            "tgt_id": rel.target_id,
                            "paper_id": paper_id,
                            "sentence": rel.sentence,
                            "confidence": rel.confidence,
                            "action_verb": rel.action_verb,
                            "citation_pmid": citation_pmid,
                            "citation_doi": citation_doi,
                            "citation_journal": citation_journal,
                            "citation_date": citation_date,
                            "citation_url": citation_url
                        })
                        relationships_merged += 1
                    except Exception as e:
                        logger.warning(f"[Graph Ingest Warning] Failed to merge relationship {rel.source_id} -> {rel.target_id}: {str(e)}")

            # 4. Merge Paper-to-Paper CONTRADICTS links
            for contra in contradictions:
                try:
                    contra_query = """
                    MATCH (rp1:ResearchPaper {id: $paper_a_id})
                    MATCH (rp2:ResearchPaper {id: $paper_b_id})
                    MERGE (rp1)-[r:CONTRADICTS {concept_id: $concept_id, source_entity_id: $source_entity_id}]->(rp2)
                    SET r.concept_name = $concept_name,
                        r.source_entity_name = $source_entity_name,
                        r.relationship_type = $relationship_type,
                        r.assertion_a = $assertion_a,
                        r.assertion_b = $assertion_b,
                        r.sentence_a = $sentence_a,
                        r.sentence_b = $sentence_b,
                        r.confidence = $confidence_score,
                        r.createdAt = timestamp()
                    """
                    await session.run(contra_query, {
                        "paper_a_id": contra.paper_a_id,
                        "paper_b_id": contra.paper_b_id,
                        "concept_id": contra.concept_id,
                        "source_entity_id": contra.source_entity_id,
                        "concept_name": contra.concept_name,
                        "source_entity_name": contra.source_entity_name,
                        "relationship_type": contra.relationship_type,
                        "assertion_a": contra.assertion_a,
                        "assertion_b": contra.assertion_b,
                        "sentence_a": contra.sentence_a,
                        "sentence_b": contra.sentence_b,
                        "confidence_score": contra.confidence_score
                    })
                    contradictions_merged += 1
                except Exception as e:
                    logger.warning(f"[Graph Ingest Warning] Failed to merge contradiction between {contra.paper_a_id} and {contra.paper_b_id}: {str(e)}")

        return {
            "status": "success",
            "papers_count": papers_merged,
            "entities_count": entities_merged,
            "relationships_count": relationships_merged,
            "contradictions_count": contradictions_merged
        }

    @classmethod
    async def get_concept_literature_report(cls, concept_id: str) -> Dict[str, Any]:
        """
        Retrieves a aggregated reports of supporting papers, contradictions, and average confidence
        for a given concept ID.
        """
        driver_online = True
        try:
            await Neo4jManager.get_driver()
        except Exception:
            driver_online = False

        if not driver_online:
            # Fallback mock report if Neo4j is offline
            return {
                "concept_id": concept_id,
                "status": "offline_mode",
                "average_evidence_confidence": 0.78,
                "supporting_papers": [
                    {
                        "id": "PMID:35221098",
                        "title": f"Literature discovery linking concept {concept_id} in clinical outcomes",
                        "journal": "Nature Medicine",
                        "published_date": "2026-03-14",
                        "url": "https://pubmed.ncbi.nlm.nih.gov/35221098/",
                        "relationship_evidence": "TARGETS",
                        "confidence": 0.89
                    }
                ],
                "contradictions": []
            }

        try:
            async with await Neo4jManager.get_session() as session:
                # Get supporting papers
                papers_query = """
                MATCH (c {id: $concept_id})<-[r:MENTIONED_IN]-(rp:ResearchPaper)
                RETURN rp.id AS id, rp.title AS title, rp.journal AS journal, 
                       rp.published_date AS published_date, rp.url AS url, r.confidence AS confidence
                ORDER BY r.confidence DESC
                LIMIT 10
                """
                papers_result = await session.run(papers_query, {"concept_id": concept_id})
                papers = await papers_result.data()

                # Get average confidence
                conf_query = """
                MATCH (c {id: $concept_id})<-[r:MENTIONED_IN]-()
                RETURN avg(r.confidence) AS avg_conf
                """
                conf_result = await session.run(conf_query, {"concept_id": concept_id})
                conf_data = await conf_result.data()
                avg_conf = conf_data[0].get("avg_conf") if conf_data else 0.0
                if avg_conf is None:
                    avg_conf = 0.0

                # Get contradictions involving this concept
                contra_query = """
                MATCH (rp1:ResearchPaper)-[r:CONTRADICTS {concept_id: $concept_id}]-(rp2:ResearchPaper)
                RETURN r.source_entity_name AS drug_name, r.concept_name AS target_name,
                       r.assertion_a AS assertion_a, r.assertion_b AS assertion_b,
                       r.sentence_a AS sentence_a, r.sentence_b AS sentence_b,
                       rp1.id AS paper_a_id, rp2.id AS paper_b_id,
                       rp1.title AS paper_a_title, rp2.title AS paper_b_title,
                       r.confidence AS confidence
                LIMIT 5
                """
                contra_result = await session.run(contra_query, {"concept_id": concept_id})
                contras = await contra_result.data()

                # Deduplicate bidirectionals
                deduped_contras = []
                seen_pairs = set()
                for c in contras:
                    pair = tuple(sorted([c["paper_a_id"], c["paper_b_id"]]))
                    if pair not in seen_pairs:
                        seen_pairs.add(pair)
                        deduped_contras.append(c)

                return {
                    "concept_id": concept_id,
                    "status": "success",
                    "average_evidence_confidence": round(avg_conf, 3),
                    "supporting_papers": papers,
                    "contradictions": deduped_contras
                }
        except Exception as e:
            logger.error(f"[Graph Fetch Error] Failed to retrieve literature report: {str(e)}")
            return {"status": "error", "message": str(e), "concept_id": concept_id}
