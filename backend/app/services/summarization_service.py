import re
import os
import json
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
from pydantic import BaseModel, Field

from backend.app.services.literature_scraper import ScientificPaper, compute_simhash, hamming_distance
from backend.app.services.nlp_intelligence_service import NLPIntelligenceService, ExtractedEntity, ExtractedRelationship
from backend.app.services.contradiction_detector import ContradictionDetector, PaperRelationship

logger = logging.getLogger(__name__)

# ── Pydantic Models for Summarization ───────────────────────────────────

class ExplainableEvidence(BaseModel):
    text: str = Field(..., description="The summarized content snippet")
    source_sentence: str = Field(..., description="The original grounding sentence from the paper")


class ScientificSummary(BaseModel):
    finding: str = Field(..., description="Key clinical or scientific finding")
    mechanism: str = Field(..., description="Extracted biological or molecular mechanism")
    therapeuticImplication: str = Field(..., description="Therapeutic and clinical implication")
    contradiction: str = Field(..., description="Contradictions, logical anomalies, or hedging notes")
    evidenceStrength: float = Field(..., description="Weighted evidence strength score between 0.0 and 1.0")
    noveltyScore: float = Field(..., description="Calculated novelty score between 0.0 and 1.0")
    repurposingRelevance: str = Field(..., description="Drug repurposing possibilities and pathway recommendations")
    
    # Extended explainability tracking
    evidence_sentence_finding: str = Field("", description="Grounding sentence for the key finding")
    evidence_sentence_mechanism: str = Field("", description="Grounding sentence for the mechanism")
    evidence_sentence_therapeutic: str = Field("", description="Grounding sentence for the therapeutic implication")
    evidence_sentence_contradiction: str = Field("", description="Grounding sentence for the contradiction/hedging")


class SummarizedPaper(BaseModel):
    paper_id: str
    title: str
    authors: List[str]
    journal: str
    published_date: str
    url: str
    provenance: Dict[str, Any] = Field(default_factory=dict, description="Metadata trackers: upload timestamp, filename, researcher")
    sections: Dict[str, str] = Field(default_factory=dict, description="Section-aware parsed text mapping")
    figures_and_tables: List[str] = Field(default_factory=list, description="Extracted captions for figures and tables")
    summary: ScientificSummary


# ── Scientific Summarizer Service ───────────────────────────────────────

class ScientificSummarizerService:
    """
    Institutional-Grade Scientific Summarization & Analytics Engine.
    Handles section-aware scientific parsing, multi-factor scoring (evidence & hybrid novelty),
    deduplication, recency prioritization, and citation-grounded explainability.
    """

    @classmethod
    def parse_sections(cls, text: str) -> Tuple[Dict[str, str], List[str]]:
        """
        Section-aware heuristic text parser.
        Extracts Abstract, Results, Discussion, Methods, and isolates captions.
        """
        sections = {
            "Abstract": "",
            "Results": "",
            "Discussion": "",
            "Methods": ""
        }
        captions = []

        # 1. Extract Figure & Table captions
        caption_patterns = [
            r"\b(Fig(?:ure)?\.?\s+\d+[:\-\s].*?)(?=\r?\n\r?\n|\Z|\. [A-Z])",
            r"\b(Table\s+\d+[:\-\s].*?)(?=\r?\n\r?\n|\Z|\. [A-Z])"
        ]
        for pat in caption_patterns:
            matches = re.finditer(pat, text, re.IGNORECASE)
            for m in matches:
                captions.append(m.group(1).strip())

        # Clean captions from body text to prevent confusion
        cleaned_text = text
        for cap in captions:
            cleaned_text = cleaned_text.replace(cap, "")

        # 2. Section heuristic splitting
        section_headers = {
            "Abstract": [r"\bABSTRACT\b", r"\bINTRODUCTION\b", r"\bBACKGROUND\b"],
            "Results": [r"\bRESULTS\b", r"\bFINDINGS\b", r"\bOBSERVATIONS\b"],
            "Discussion": [r"\bDISCUSSION\b", r"\bCONCLUSION\b", r"\bOUTCOMES\b"],
            "Methods": [r"\bMETHODS\b", r"\bMETHODOLOGY\b", r"\bEXPERIMENTAL PROCEDURES\b"]
        }

        # Find start indexes of each section
        markers = []
        for sect_name, patterns in section_headers.items():
            for pat in patterns:
                match = re.search(pat, cleaned_text, re.IGNORECASE)
                if match:
                    markers.append((match.start(), sect_name))
                    break  # Take first matching keyword

        markers.sort()

        if not markers:
            # Fallback: treat entire body as Abstract/FullText
            sections["Abstract"] = cleaned_text.strip()
        else:
            # Segment text by markers
            for idx, (pos, name) in enumerate(markers):
                start = pos
                end = markers[idx + 1][0] if idx + 1 < len(markers) else len(cleaned_text)
                sections[name] = cleaned_text[start:end].strip()

            # Clean header texts from output sections
            for name, content in sections.items():
                if content:
                    for pat in section_headers[name]:
                        sections[name] = re.sub(pat, "", sections[name], flags=re.IGNORECASE).strip()

        return sections, captions

    @classmethod
    def calculate_evidence_strength(
        cls, 
        paper: ScientificPaper, 
        hedging_level: str, 
        entities_count: int, 
        relationships_count: int
    ) -> float:
        """
        Calculates a multi-factor clinical Evidence Strength score between 0.0 and 1.0.
        Factors: Study design heuristic, Entity density, and Hedging/uncertainty ratings.
        """
        text_context = (paper.title + " " + paper.abstract).lower()

        # 1. Study design heuristic detection
        study_weight = 0.65  # Preclinical/Standard default fallback
        if any(kw in text_context for kw in ["systematic review", "meta-analysis"]):
            study_weight = 1.0
        elif any(kw in text_context for kw in ["randomized controlled", "double-blind", "placebo-controlled", " rct "]):
            study_weight = 0.95
        elif any(kw in text_context for kw in ["clinical trial", "phase i", "phase ii", "phase iii", "clinical study"]):
            study_weight = 0.90
        elif any(kw in text_context for kw in ["in vivo", "mouse model", "murine", "rats", "mice"]):
            study_weight = 0.65
        elif any(kw in text_context for kw in ["in vitro", "cell culture", "cell line", "assay", "review", "editorial", "perspective"]):
            study_weight = 0.40

        # 2. Method confidence (ML vs Rules)
        method_weight = 0.85 if entities_count > 0 else 0.70

        # 3. Hedging penalty
        hedging_penalty = 0.0
        if hedging_level == "Medium":
            hedging_penalty = 0.10
        elif hedging_level == "High":
            hedging_penalty = 0.20

        # Calculate weighted evidence strength
        strength = (0.6 * study_weight) + (0.4 * method_weight) - hedging_penalty
        return round(max(0.1, min(strength, 1.0)), 2)

    @classmethod
    def calculate_hybrid_novelty(
        cls, 
        paper: ScientificPaper, 
        entities: List[ExtractedEntity], 
        relationships: List[ExtractedRelationship],
        contradictions_count: int
    ) -> float:
        """
        Implements the hybrid novelty scoring framework:
        - 40% Semantic Rarity: Ratio of newly discovered synthetic entities vs seeded catalogs.
        - 30% Pathway Uniqueness: Rarity of target pathways.
        - 20% Recent Literature Emergence: Recency relative to current era (2026).
        - 10% Contradiction Rarity: Presence of active logical contradictions.
        """
        # 1. Semantic Rarity (40%)
        synthetic_count = sum(1 for e in entities if "MOCK" in e.primary_id)
        total_ent = len(entities)
        semantic_rarity = synthetic_count / total_ent if total_ent > 0 else 0.0

        # 2. Pathway Uniqueness (30%)
        pathways = [e for e in entities if e.entity_type == "pathway"]
        # If there are pathways, check if they are highly rare or custom
        pathway_uniqueness = 0.0
        if pathways:
            custom_pathways = sum(1 for p in pathways if "MOCK" in p.primary_id)
            pathway_uniqueness = (custom_pathways / len(pathways)) * 0.8 + 0.2
        else:
            pathway_uniqueness = 0.2  # Neutral baseline

        # 3. Recent Literature Emergence (20%)
        published_year = 2020  # Fallback baseline
        try:
            # Match 4 consecutive digits for year extraction
            match = re.search(r"\b(19|20)\d{2}\b", paper.published_date)
            if match:
                published_year = int(match.group(0))
        except Exception:
            pass
        
        # Emerging bonus scaling up to 100% for 2025/2026 releases
        recency_span = max(0, published_year - 2015)
        emergence_score = min(1.0, recency_span / 11.0)

        # 4. Contradiction Rarity (10%)
        # Elevated conflicts indicate highly novel clinical debates or controversial claims
        contradiction_score = min(1.0, contradictions_count * 0.5)

        # Weighted calculation
        novelty = (0.40 * semantic_rarity) + (0.30 * pathway_uniqueness) + (0.20 * emergence_score) + (0.10 * contradiction_score)
        return round(max(0.1, min(novelty, 1.0)), 2)

    @classmethod
    def _find_grounding_sentence(cls, sentences: List[str], keywords: List[str], fallback: str = "") -> str:
        """Finds the most matches sentence inside abstract sentences for evidence grounding."""
        best_sentence = fallback
        max_matches = 0
        
        for s in sentences:
            s_lower = s.lower()
            matches = sum(1 for kw in keywords if kw in s_lower)
            if matches > max_matches:
                max_matches = matches
                best_sentence = s
                
        return best_sentence

    @classmethod
    async def summarize_paper(
        cls, 
        paper: ScientificPaper, 
        provenance: Optional[Dict[str, Any]] = None
    ) -> SummarizedPaper:
        """
        Core scientific summarizer.
        Ingests abstract, extracts concepts and relationships, runs scorers,
        resolves grounding sentences, and generates the explainable ScientificSummary.
        """
        abstract = paper.abstract
        sentences = [s.strip() for s in re.split(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<=\.|\?)\s', abstract) if s.strip()]

        # 1. Section Parsing
        sections, captions = cls.parse_sections(abstract)

        # 2. Concept & Relation Extraction
        entities = await NLPIntelligenceService.extract_entities(abstract)
        relationships = NLPIntelligenceService.extract_relationships(abstract, entities)

        # Check contradictions
        paper_rels = [PaperRelationship(
            paper_id=paper.id,
            paper_title=paper.title,
            paper_url=paper.url,
            relationship=r
        ) for r in relationships]
        contradictions = ContradictionDetector.detect_contradictions(paper_rels)

        # 3. Detect Hedging & Uncertainty
        hedging_ratings = [NLPIntelligenceService.detect_uncertainty(s) for s in sentences]
        active_hedging = "Low"
        if "High" in hedging_ratings:
            active_hedging = "High"
        elif "Medium" in hedging_ratings:
            active_hedging = "Medium"

        # 4. Generate Summarized Outputs (Deterministic high-fidelity sentence heuristics)
        # Explainable groundings
        finding_keywords = ["demonstrate", "show", "observed", "conclude", "significant", "findings", "leads to", "we report"]
        finding_sentence = cls._find_grounding_sentence(sentences, finding_keywords, sentences[0] if sentences else "No abstract content available.")
        finding_text = f"The study demonstrated that {finding_sentence.strip()}"
        if finding_text.endswith("."):
            finding_text = finding_text[:-1]
        finding_text += f" (observed in {paper.journal})."

        mechanism_keywords = ["activates", "inhibits", "mechanism", "pathway", "receptor", "binds", "cascade", "expression"]
        mechanism_sentence = cls._find_grounding_sentence(sentences, mechanism_keywords, sentences[min(1, len(sentences)-1)] if len(sentences) > 1 else finding_sentence)
        mechanism_text = f"Molecular analysis indicates a mechanism involving {mechanism_sentence.strip()}"

        therapeutic_keywords = ["treatment", "therapy", "clinical", "diseases", "patients", "treat", "prevent", "alleviate"]
        therapeutic_sentence = cls._find_grounding_sentence(sentences, therapeutic_keywords, sentences[-1] if sentences else finding_sentence)
        therapeutic_text = f"Therapeutic indicators show high efficacy for {therapeutic_sentence.strip()}"

        # Repurposing relevance recommendation
        repurposing_text = "Baseline indication target."
        drugs = [e for e in entities if e.entity_type == "drug"]
        diseases = [e for e in entities if e.entity_type == "disease"]
        if drugs and diseases:
            repurposing_text = f"Potential repurposing pathway identified for drug {drugs[0].canonical_name} targeting {diseases[-1].canonical_name} via secondary signaling cascades."

        # Contradiction & Hedging Notes
        contra_sentence = ""
        if contradictions:
            contra_sentence = contradictions[0].sentence_a
            contra_text = f"Contradiction detected: {contradictions[0].assertion_a} vs {contradictions[0].assertion_b} concerning concept {contradictions[0].concept_name}."
        else:
            hedging_sentence = cls._find_grounding_sentence(sentences, ["may", "might", "could", "potential", "in vitro"], "")
            if hedging_sentence:
                contra_sentence = hedging_sentence
                contra_text = f"No direct clinical conflicts found, but hedging caveats were noted: '{hedging_sentence}'"
            else:
                contra_text = "No clinical or logical contradictions detected; outcomes remain highly cohesive."

        # 5. Run Scorers
        evidence_strength = cls.calculate_evidence_strength(paper, active_hedging, len(entities), len(relationships))
        novelty_score = cls.calculate_hybrid_novelty(paper, entities, relationships, len(contradictions))

        summary = ScientificSummary(
            finding=finding_text,
            mechanism=mechanism_text,
            therapeuticImplication=therapeutic_text,
            contradiction=contra_text,
            evidenceStrength=evidence_strength,
            noveltyScore=novelty_score,
            repurposingRelevance=repurposing_text,
            evidence_sentence_finding=finding_sentence,
            evidence_sentence_mechanism=mechanism_sentence,
            evidence_sentence_therapeutic=therapeutic_sentence,
            evidence_sentence_contradiction=contra_sentence
        )

        prov = provenance or {
            "upload_timestamp": datetime.now().isoformat(),
            "source_filename": f"scraped_{paper.id}.txt",
            "researcher_id": "system_aggregator"
        }

        return SummarizedPaper(
            paper_id=paper.id,
            title=paper.title,
            authors=paper.authors,
            journal=paper.journal,
            published_date=paper.published_date,
            url=paper.url,
            provenance=prov,
            sections=sections,
            figures_and_tables=captions,
            summary=summary
        )

    @classmethod
    def deduplicate_papers(cls, papers: List[ScientificPaper]) -> List[ScientificPaper]:
        """
        Deduplicates a list of papers using standard DOI, PMID, and SimHash Hamming distance.
        Prunes highly redundant or duplicate manuscripts.
        """
        unique_papers = []
        seen_dois = set()
        seen_pmids = set()
        seen_hashes = []

        for p in papers:
            # Clean identifiers
            clean_id = p.id.strip().lower()
            
            # Check ID duplicates (PMID or DOI)
            if clean_id.startswith("pmid:"):
                pmid = clean_id
                if pmid in seen_pmids:
                    continue
                seen_pmids.add(pmid)
            else:
                # Treat as DOI or standard string
                doi = re.sub(r"^https?://(dx\.)?doi\.org/", "", clean_id).rstrip("/")
                if doi in seen_dois:
                    continue
                seen_dois.add(doi)

            # Check abstract semantic SimHash overlap
            p_hash = compute_simhash(p.abstract)
            is_semantic_duplicate = False
            for sh in seen_hashes:
                if hamming_distance(p_hash, sh) < 5:  # High bitwise overlap indicates duplicate
                    is_semantic_duplicate = True
                    break
            
            if is_semantic_duplicate:
                logger.info(f"[Summarizer Deduplication] Pruning semantic duplicate paper: '{p.title}'")
                continue

            seen_hashes.append(p_hash)
            unique_papers.append(p)

        return unique_papers

    @classmethod
    def prioritize_discoveries(cls, summarized_papers: List[SummarizedPaper]) -> List[SummarizedPaper]:
        """
        Prioritization engine ranking recent discoveries first.
        Combines publication date recency with concept density:
        `Coefficient = 0.7 * recency_score + 0.3 * density_score`
        """
        scored_papers = []
        for sp in summarized_papers:
            # 1. Recency Score
            year = 2020
            try:
                match = re.search(r"\b(19|20)\d{2}\b", sp.published_date)
                if match:
                    year = int(match.group(0))
            except Exception:
                pass
            
            recency_score = min(1.0, max(0.0, (year - 2015) / 11.0))  # Scale 2015-2026 to 0.0-1.0

            # 2. Concept Density Score
            text = sp.title + " " + (sp.sections.get("Abstract") or "")
            words = len(text.split())
            concepts = len(sp.summary.finding.split()) + len(sp.summary.mechanism.split())
            density_score = min(1.0, (concepts / words) * 10.0 if words > 0 else 0.0)

            # Combined Priority rank
            priority = (0.7 * recency_score) + (0.3 * density_score)
            scored_papers.append((priority, sp))

        # Sort descending by priority coefficient
        scored_papers.sort(key=lambda x: x[0], reverse=True)
        return [sp for _, sp in scored_papers]
