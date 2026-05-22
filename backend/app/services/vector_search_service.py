import os
import re
import json
import struct
import logging
import sqlite3
import datetime
from typing import Any, Dict, List, Optional, Tuple

from backend.app.services.nlp_intelligence_service import BiomedicalTransformerAdapter
from backend.app.services.normalization_service import BiomedicalNormalizer

logger = logging.getLogger(__name__)

# ── Serialization Helper ──────────────────────────────────────────────────
def serialize_vector(vector: List[float]) -> bytes:
    """Serializes a float list embedding to a compact binary string (float32)."""
    return struct.pack(f"{len(vector)}f", *vector)

def deserialize_vector(data: bytes) -> List[float]:
    """Deserializes a float32 binary string back to a float list."""
    n = len(data) // 4
    return list(struct.unpack(f"{n}f", data))

def calculate_cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Calculates cosine similarity between two float arrays."""
    if len(v1) != len(v2) or not v1 or not v2:
        return 0.0
    dot_prod = sum(a * b for a, b in zip(v1, v2))
    norm_a = sum(a * a for a in v1) ** 0.5
    norm_b = sum(b * b for b in v2) ** 0.5
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return max(-1.0, min(1.0, dot_prod / (norm_a * norm_b)))


# ── SQLite Local Vector Database ──────────────────────────────────────────
class SQLiteVectorStore:
    """
    Offline-first SQLite vector index database.
    Stores high-dimensional concept and document vectors alongside structured
    provenance metadata JSON for search filter capabilities.
    """
    def __init__(self, db_path: str = "backend/app/db/vector_store.db"):
        self.db_path = db_path
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()

    def _init_db(self):
        """Creates the vector schema table with indexes for fast filters."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS vector_index (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    entity_id TEXT NOT NULL,
                    entity_type TEXT NOT NULL,
                    text TEXT NOT NULL,
                    vector_blob BLOB NOT NULL,
                    metadata_json TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            # Create indexing columns for quick filtering
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_entity ON vector_index (entity_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_type ON vector_index (entity_type)")
            conn.commit()
        finally:
            conn.close()

    def insert_vector(
        self,
        entity_id: str,
        entity_type: str,
        text: str,
        vector: List[float],
        metadata: Dict[str, Any]
    ) -> bool:
        """Saves a vectorized item to the persistent SQLite table."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            # Deduplicate by removing prior identical entities if chunk matching occurs
            chunk_id = metadata.get("chunk_id", 0)
            cursor.execute(
                "DELETE FROM vector_index WHERE entity_id = ? AND entity_type = ? AND json_extract(metadata_json, '$.chunk_id') = ?",
                (entity_id, entity_type, chunk_id)
            )
            
            vector_blob = serialize_vector(vector)
            metadata_json = json.dumps(metadata)
            cursor.execute("""
                INSERT INTO vector_index (entity_id, entity_type, text, vector_blob, metadata_json)
                VALUES (?, ?, ?, ?, ?)
            """, (entity_id, entity_type, text, vector_blob, metadata_json))
            conn.commit()
            return True
        except Exception as e:
            logger.error(f"[SQLite Vector Database Error] Failed to persist vector: {str(e)}")
            return False
        finally:
            conn.close()

    def insert_batch(self, items: List[Tuple[str, str, str, List[float], Dict[str, Any]]]) -> int:
        """Batch inserts vectorized profiles under a single SQLite transaction."""
        conn = sqlite3.connect(self.db_path)
        inserted = 0
        try:
            cursor = conn.cursor()
            for entity_id, entity_type, text, vector, metadata in items:
                chunk_id = metadata.get("chunk_id", 0)
                cursor.execute(
                    "DELETE FROM vector_index WHERE entity_id = ? AND entity_type = ? AND json_extract(metadata_json, '$.chunk_id') = ?",
                    (entity_id, entity_type, chunk_id)
                )
                vector_blob = serialize_vector(vector)
                metadata_json = json.dumps(metadata)
                cursor.execute("""
                    INSERT INTO vector_index (entity_id, entity_type, text, vector_blob, metadata_json)
                    VALUES (?, ?, ?, ?, ?)
                """, (entity_id, entity_type, text, vector_blob, metadata_json))
                inserted += 1
            conn.commit()
            return inserted
        except Exception as e:
            logger.error(f"[SQLite Vector Database Error] Batch commit failed: {str(e)}")
            return 0
        finally:
            conn.close()

    def load_all_records(self) -> List[Dict[str, Any]]:
        """Retrieves all vector documents to populate high-speed in-memory indexes."""
        conn = sqlite3.connect(self.db_path)
        records = []
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT entity_id, entity_type, text, vector_blob, metadata_json FROM vector_index")
            rows = cursor.fetchall()
            for row in rows:
                records.append({
                    "entity_id": row[0],
                    "entity_type": row[1],
                    "text": row[2],
                    "vector": deserialize_vector(row[3]),
                    "metadata": json.loads(row[4])
                })
        except Exception as e:
            logger.error(f"[SQLite Vector Database Error] Failed to load index tables: {str(e)}")
        finally:
            conn.close()
        return records

    def clear(self):
        """Wipes the database schema."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM vector_index")
            conn.commit()
        finally:
            conn.close()


# ── Core Vector Search Service ──────────────────────────────────────────
class VectorSearchService:
    """
    Offline-first Vector Search and Semantic Retrieval Engine.
    Leverages hierarchical indices, provenance tracking, adaptive overlap chunking,
    and a custom recency-aware ranking algorithm.
    """
    
    _store: SQLiteVectorStore = None
    _memory_cache: List[Dict[str, Any]] = []
    _is_initialized = False

    @classmethod
    def initialize(cls, db_path: str = "backend/app/db/vector_store.db"):
        """Initializes database and loads embeddings in-memory for fast cos-similarity scans."""
        if not cls._is_initialized:
            cls._store = SQLiteVectorStore(db_path)
            cls._refresh_cache()
            cls._is_initialized = True
            
            # Pre-seed if the index is empty
            if not cls._memory_cache:
                logger.info("[Vector Search Engine] Index is empty. Auto-triggering sandbox pre-seeding...")
                cls._preseed_sandbox_data()
                cls._refresh_cache()

    @classmethod
    def _refresh_cache(cls):
        """Loads SQLite vectors into the high-speed RAM scan-list."""
        if cls._store:
            cls._memory_cache = cls._store.load_all_records()
            logger.info(f"[Vector Search RAM Cache] Synced {len(cls._memory_cache)} embeddings from local database.")

    @classmethod
    def reset_index(cls):
        """Clears the entire persistent database and cache."""
        cls.initialize()
        cls._store.clear()
        cls._memory_cache = []
        cls._is_initialized = False
        logger.warning("[Vector Search Engine] Vector store database successfully wiped.")

    @classmethod
    def chunk_text(cls, text: str, chunk_size_sentences: int = 3, overlap_sentences: int = 1) -> List[Tuple[str, int]]:
        """
        Adaptive Overlap Chunking Pipeline.
        Splits unstructured biomedical text into overlapping windows of sentences.
        """
        sentence_end = re.compile(r'(?<!\w\dots)(?<![A-Z][a-z]\.)(?<=\.|\?)\s')
        sentences = [s.strip() for s in sentence_end.split(text) if s.strip()]
        if not sentences:
            return []
            
        chunks = []
        n = len(sentences)
        chunk_idx = 0
        i = 0
        while i < n:
            chunk_sentences = sentences[i:i + chunk_size_sentences]
            if not chunk_sentences:
                break
            chunk_text_str = " ".join(chunk_sentences)
            chunks.append((chunk_text_str, chunk_idx))
            chunk_idx += 1
            
            # Advance index considering overlap
            step = chunk_size_sentences - overlap_sentences
            i += step if step > 0 else 1
            
        return chunks

    @classmethod
    async def index_document(
        cls,
        entity_id: str,
        entity_type: str,
        text: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Generates scientific embeddings for a custom document,
        chunks text, and persists records in SQLite.
        """
        cls.initialize()
        meta = metadata or {}
        
        # Populate missing default provenance metadata details
        meta.setdefault("entity_type", entity_type)
        meta.setdefault("source", "User Upload")
        meta.setdefault("timestamp", datetime.datetime.now(datetime.timezone.utc).isoformat())
        meta.setdefault("model_used", BiomedicalTransformerAdapter.diagnostics["active_tier"])
        meta.setdefault("replicated", True)
        meta.setdefault("contradictions_count", 0)
        meta.setdefault("evidence_strength", 0.8)
        meta.setdefault("published_year", datetime.datetime.now().year)

        chunks = cls.chunk_text(text)
        if not chunks:
            # Single chunk fallback
            chunks = [(text, 0)]

        batch_items = []
        for chunk_txt, cid in chunks:
            chunk_meta = meta.copy()
            chunk_meta["chunk_id"] = cid
            
            # Generate embedding vector
            vector = BiomedicalTransformerAdapter.get_embeddings(chunk_txt)
            batch_items.append((entity_id, entity_type, chunk_txt, vector, chunk_meta))

        # Write to SQLite
        success = cls._store.insert_batch(batch_items) > 0
        if success:
            cls._refresh_cache()
        return success

    @classmethod
    def calculate_recency_weight(cls, published_year: Any) -> float:
        """Calculates a normalized recency score in [0.5, 1.0]."""
        try:
            year = int(published_year)
        except (ValueError, TypeError):
            return 0.8  # Balanced fallback default
            
        current_year = datetime.datetime.now().year
        diff = current_year - year
        if diff <= 1:
            return 1.0
        elif diff == 2:
            return 0.9
        elif diff == 3:
            return 0.8
        elif diff == 4:
            return 0.7
        else:
            return 0.5

    @classmethod
    def calculate_evidence_strength(cls, meta: Dict[str, Any]) -> float:
        """Calculates clinical confidence strength incorporating contradictions."""
        strength = float(meta.get("evidence_strength", 0.8))
        
        # Penalize if contradiction records are linked to the concept
        contradictions = int(meta.get("contradictions_count", 0))
        if contradictions > 0:
            strength -= (0.2 * contradictions)
            
        # Penalize if the finding is not yet replicated
        if not meta.get("replicated", True):
            strength -= 0.3
            
        return max(0.1, min(1.0, strength))

    @classmethod
    def rank_results(
        cls,
        query_vector: List[float],
        candidates: List[Dict[str, Any]],
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Recency-Aware Semantic Ranking Engine.
        Composite Formula: 70% Scaled Cosine + 20% Recency + 10% Clinical Evidence Strength.
        """
        ranked = []
        for cand in candidates:
            # 1. Cosine similarity
            similarity = calculate_cosine_similarity(query_vector, cand["vector"])
            # Scale cosine from [-1.0, 1.0] to [0.0, 1.0]
            scaled_sim = (1.0 + similarity) / 2.0
            
            meta = cand["metadata"]
            
            # 2. Recency score
            recency_score = cls.calculate_recency_weight(meta.get("published_year"))
            
            # 3. Clinical evidence strength score
            evidence_score = cls.calculate_evidence_strength(meta)
            
            # Composite Score calculation
            composite_score = (0.7 * scaled_sim) + (0.2 * recency_score) + (0.1 * evidence_score)
            
            ranked.append({
                "entity_id": cand["entity_id"],
                "entity_type": cand["entity_type"],
                "text": cand["text"],
                "cosine_similarity": round(similarity, 4),
                "scaled_similarity": round(scaled_sim, 4),
                "recency_score": round(recency_score, 4),
                "evidence_score": round(evidence_score, 4),
                "composite_score": round(composite_score, 4),
                "metadata": meta
            })

        # Sort descending by composite score
        ranked.sort(key=lambda x: x["composite_score"], reverse=True)
        return ranked[:limit]

    @classmethod
    def _filter_cache_by_type(cls, entity_type: str) -> List[Dict[str, Any]]:
        """Filters RAM cache dynamically to support Hierarchical Vector Spaces."""
        return [r for r in cls._memory_cache if r["entity_type"] == entity_type]

    @classmethod
    def search_papers(cls, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Performs semantic search across research paper abstracts."""
        cls.initialize()
        query_vector = BiomedicalTransformerAdapter.get_embeddings(query)
        candidates = cls._filter_cache_by_type("paper")
        return cls.rank_results(query_vector, candidates, limit)

    @classmethod
    def search_mechanisms(cls, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Performs semantic search across biological mechanisms and pathways."""
        cls.initialize()
        query_vector = BiomedicalTransformerAdapter.get_embeddings(query)
        candidates = cls._filter_cache_by_type("mechanism") + cls._filter_cache_by_type("pathway")
        return cls.rank_results(query_vector, candidates, limit)

    @classmethod
    def search_targets(cls, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Performs semantic search across protein/reception targets."""
        cls.initialize()
        query_vector = BiomedicalTransformerAdapter.get_embeddings(query)
        candidates = cls._filter_cache_by_type("target")
        return cls.rank_results(query_vector, candidates, limit)

    @classmethod
    def discover_disease_relationships(cls, disease_a: str, disease_b: str) -> Dict[str, Any]:
        """
        Discovers hidden relationship/cross-indication semantic overlap
        between two diseases using average centroid vector similarity.
        """
        cls.initialize()
        
        # 1. Retrieve all papers, pathways, and mechanisms associated with disease A and B
        records_a = [r for r in cls._memory_cache if disease_a.lower() in r["text"].lower() or disease_a.lower() in json.dumps(r["metadata"]).lower()]
        records_b = [r for r in cls._memory_cache if disease_b.lower() in r["text"].lower() or disease_b.lower() in json.dumps(r["metadata"]).lower()]

        if not records_a or not records_b:
            # Try synonym fallback
            return {
                "disease_a": disease_a,
                "disease_b": disease_b,
                "relationship_score": 0.0,
                "overlap_percentage": 0.0,
                "status": "No matching vector records found for comparison.",
                "closest_scientific_overlaps": []
            }

        # 2. Compute Centroid Vectors
        dim = len(records_a[0]["vector"])
        centroid_a = [0.0] * dim
        for r in records_a:
            for i in range(dim):
                centroid_a[i] += r["vector"][i]
        centroid_a = [v / len(records_a) for v in centroid_a]

        centroid_b = [0.0] * dim
        for r in records_b:
            for i in range(dim):
                centroid_b[i] += r["vector"][i]
        centroid_b = [v / len(records_b) for v in centroid_b]

        # 3. Calculate Centroid similarity
        centroid_sim = calculate_cosine_similarity(centroid_a, centroid_b)
        scaled_sim = (1.0 + centroid_sim) / 2.0

        # 4. Extract closest vector cross-pairs (evidence overlap)
        cross_pairs = []
        for ra in records_a:
            for rb in records_b:
                sim = calculate_cosine_similarity(ra["vector"], rb["vector"])
                cross_pairs.append({
                    "text_a": ra["text"],
                    "entity_a_type": ra["entity_type"],
                    "text_b": rb["text"],
                    "entity_b_type": rb["entity_type"],
                    "cosine_similarity": round(sim, 4),
                    "scaled_similarity": round((1.0 + sim) / 2.0, 4)
                })
                
        cross_pairs.sort(key=lambda x: x["cosine_similarity"], reverse=True)
        top_overlaps = cross_pairs[:3]

        return {
            "disease_a": disease_a,
            "disease_b": disease_b,
            "relationship_score": round(scaled_sim, 4),
            "overlap_percentage": round(scaled_sim * 100, 2),
            "status": "Discovered" if scaled_sim >= 0.65 else "Weak Overlap",
            "records_compared_a": len(records_a),
            "records_compared_b": len(records_b),
            "closest_scientific_overlaps": top_overlaps
        }

    @classmethod
    def retrieve_hidden_relationships(cls, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """
        Discovers non-obvious hidden relationships (e.g. Drug -> Target -> Disease)
        by checking cross-entity vector similarity chains.
        """
        cls.initialize()
        
        # 1. Compute query vector
        query_vector = BiomedicalTransformerAdapter.get_embeddings(query)
        
        # 2. Extract best targets and diseases matching the query
        targets = cls._filter_cache_by_type("target")
        diseases = cls._filter_cache_by_type("disease")
        
        if not targets or not diseases:
            return []

        ranked_targets = cls.rank_results(query_vector, targets, limit=10)
        ranked_diseases = cls.rank_results(query_vector, diseases, limit=10)

        chains = []
        seen_chains = set()

        for t in ranked_targets:
            for d in ranked_diseases:
                key = (t["entity_id"], d["entity_id"])
                if key in seen_chains:
                    continue
                seen_chains.add(key)
                
                # Check cross similarity between Target and Disease description vector
                t_vector = next((x["vector"] for x in targets if x["entity_id"] == t["entity_id"]), None)
                d_vector = next((x["vector"] for x in diseases if x["entity_id"] == d["entity_id"]), None)
                
                if t_vector and d_vector:
                    target_disease_sim = calculate_cosine_similarity(t_vector, d_vector)
                    scaled_td = (1.0 + target_disease_sim) / 2.0
                    
                    # Mathematical Intersection chain strength
                    chain_score = t["scaled_similarity"] * scaled_td * d["scaled_similarity"]
                    
                    chains.append({
                        "query": query,
                        "intermediate_target": t["entity_id"],
                        "target_match_similarity": t["cosine_similarity"],
                        "target_description": t["text"],
                        "discovered_disease": d["entity_id"],
                        "disease_match_similarity": d["cosine_similarity"],
                        "disease_description": d["text"],
                        "target_disease_correlation": round(target_disease_sim, 4),
                        "hidden_chain_score": round(chain_score, 4),
                        "provenance": {
                            "source_targets": t["metadata"].get("source", "PubMed"),
                            "source_diseases": d["metadata"].get("source", "MeSH"),
                            "model_used": t["metadata"].get("model_used", "SciBERT")
                        }
                    })

        # Sort descending by chain strength
        chains.sort(key=lambda x: x["hidden_chain_score"], reverse=True)
        return chains[:limit]

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        """Returns database diagnostics and metadata caching profiles."""
        cls.initialize()
        
        types_count = {}
        for r in cls._memory_cache:
            etype = r["entity_type"]
            types_count[etype] = types_count.get(etype, 0) + 1
            
        diagnostics = BiomedicalTransformerAdapter.diagnostics
        
        return {
            "total_indexed_elements": len(cls._memory_cache),
            "indexes_by_type": types_count,
            "embedding_adapter_active_tier": diagnostics.get("active_tier"),
            "system_ram_detected_gb": diagnostics.get("total_ram_gb"),
            "cpu_cores_active": diagnostics.get("cpu_count"),
            "embedding_cache_hits": diagnostics.get("cache_hits", 0),
            "embedding_cache_misses": diagnostics.get("cache_misses", 0),
            "database_file_path": cls._store.db_path if cls._store else "offline"
        }

    @classmethod
    def _preseed_sandbox_data(cls):
        """
        Pre-seeds high-fidelity, scientifically rich embeddings for sandbox entities.
        Includes papers, targets, pathways, mechanisms, and disease centroids.
        """
        logger.info("[Vector Seed Pipeline] Committing initial high-fidelity clinical records to vector db...")
        
        preseeds = [
            # ──── PAPERS ────
            (
                "PMID-28193801", "paper",
                "Metformin activates AMP-activated protein kinase (AMPK) to suppress hepatic gluconeogenesis and modulate glucose homeostasis. This clinical study demonstrates significant reduction in HbA1c levels in Type 2 Diabetes patients.",
                {
                    "source": "PubMed", "doi": "10.1038/nature2101",
                    "drug": "Metformin", "disease": "Type 2 Diabetes Mellitus",
                    "published_year": 2023, "replicated": True, "contradictions_count": 0, "evidence_strength": 0.95
                }
            ),
            (
                "PMID-34091218", "paper",
                "Imatinib mesylate selectively inhibits the BCR-ABL tyrosine kinase, inducing apoptosis in chronic myelogenous leukemia (CML) cells. Long-term therapeutic outcomes verify stable molecular remission with limited off-target toxicity.",
                {
                    "source": "PubMed", "doi": "10.1056/NEJMoa0112",
                    "drug": "Imatinib", "disease": "Chronic Myelogenous Leukemia",
                    "published_year": 2024, "replicated": True, "contradictions_count": 0, "evidence_strength": 0.98
                }
            ),
            (
                "PMID-19827301", "paper",
                "Aspirin acts as a non-selective inhibitor of cyclooxygenase enzymes (COX-1 and COX-2) to block prostaglandin synthesis. This activity successfully mitigates inflammatory pain, joint stiffness, and local swelling.",
                {
                    "source": "PubMed", "doi": "10.1126/science.19082",
                    "drug": "Aspirin", "disease": "Inflammatory Pain",
                    "published_year": 2021, "replicated": True, "contradictions_count": 0, "evidence_strength": 0.90
                }
            ),
            (
                "PMID-29182390", "paper",
                "Metformin demonstrates anti-neoplastic potential by inhibiting complex I of the mitochondrial respiratory chain, inducing AMPK activation and cell cycle arrest in colorectal cancer cells in vitro.",
                {
                    "source": "bioRxiv", "doi": "10.1101/biorxiv.2918",
                    "drug": "Metformin", "disease": "Colorectal Cancer",
                    "published_year": 2022, "replicated": False, "contradictions_count": 1, "evidence_strength": 0.65
                }
            ),
            (
                "PMID-30128911", "paper",
                "Atorvastatin competitive inhibition of HMG-CoA reductase blocks the rate-limiting step of cholesterol biosynthesis, leading to deep reductions in low-density lipoprotein (LDL) cholesterol and cardiovascular risk.",
                {
                    "source": "PubMed", "doi": "10.1016/S0140-6736",
                    "drug": "Atorvastatin", "disease": "Hypercholesterolemia",
                    "published_year": 2020, "replicated": True, "contradictions_count": 0, "evidence_strength": 0.92
                }
            ),
            
            # ──── TARGETS ────
            (
                "PRKAA1", "target",
                "AMP-activated protein kinase (AMPK) subunit alpha-1. Cellular energy sensor regulating glucose transport, fatty acid oxidation, and suppressing gluconeogenesis in hepatocytes.",
                {"source": "UniProt", "uniprot_id": "Q13131", "replicated": True, "evidence_strength": 0.95}
            ),
            (
                "ABL1", "target",
                "Tyrosine-protein kinase ABL1. Key oncogene mutated in BCR-ABL fusion protein which triggers uncontrolled cell proliferation in chronic myelogenous leukemia cells.",
                {"source": "UniProt", "uniprot_id": "P00519", "replicated": True, "evidence_strength": 0.98}
            ),
            (
                "PTGS1", "target",
                "Cyclooxygenase-1 (COX-1). Constitutive enzyme producing prostaglandins that regulate gastric cytoprotection, vascular homeostasis, and platelet aggregation.",
                {"source": "UniProt", "uniprot_id": "P23219", "replicated": True, "evidence_strength": 0.88}
            ),
            (
                "PTGS2", "target",
                "Cyclooxygenase-2 (COX-2). Inducible enzyme highly expressed at sites of active inflammation, generating pro-inflammatory prostaglandins responsible for pain sensation.",
                {"source": "UniProt", "uniprot_id": "P35354", "replicated": True, "evidence_strength": 0.90}
            ),
            (
                "HMGCR", "target",
                "3-hydroxy-3-methylglutaryl-coenzyme A reductase (HMG-CoA reductase). Rate-limiting enzyme in cholesterol biosynthesis pathway, targeted by statin compounds.",
                {"source": "UniProt", "uniprot_id": "P04035", "replicated": True, "evidence_strength": 0.92}
            ),
            
            # ──── PATHWAYS ────
            (
                "R-HSA-380924", "pathway",
                "AMPK signaling pathway activates cellular catabolic processes to produce ATP while turning off anabolic processes like lipid synthesis to rescue metabolic homeostatic balance.",
                {"source": "Reactome", "replicated": True, "evidence_strength": 0.95}
            ),
            (
                "R-HSA-191823", "pathway",
                "Prostaglandin synthesis and regulation pathway. Triggers local immune responses and sensitizes nociceptors, causing inflammatory pain cascade.",
                {"source": "Reactome", "replicated": True, "evidence_strength": 0.90}
            ),
            
            # ──── MECHANISMS ────
            (
                "MECH-MET-AMPK", "mechanism",
                "Metformin activates AMPK in the liver, leading to phosphorylation and inhibition of CRTC2, thereby downregulating PEPCK and G6Pase transcription and reducing gluconeogenesis.",
                {"source": "Reactome", "drug": "Metformin", "replicated": True, "evidence_strength": 0.95}
            ),
            (
                "MECH-IMA-BCR", "mechanism",
                "Imatinib binds the inactive conformation of the BCR-ABL kinase domain, blocking ATP binding and preventing autophosphorylation, shutting down downstream signaling of RAS/MAPK.",
                {"source": "Reactome", "drug": "Imatinib", "replicated": True, "evidence_strength": 0.98}
            ),
            
            # ──── DISEASE CENTROIDS ────
            (
                "MONDO_0005148", "disease",
                "Type 2 Diabetes Mellitus is characterized by peripheral insulin resistance, chronic hyperglycemia, pancreatic cell dysfunction, and elevated hepatic glucose output.",
                {"source": "MeSH", "mondo_id": "MONDO_0005148", "replicated": True, "evidence_strength": 0.95}
            ),
            (
                "MONDO_0005066", "disease",
                "Chronic Myelogenous Leukemia is a clonal hematopoietic stem cell disorder driven by t(9;22) translocation, giving rise to the BCR-ABL fusion protein kinase activity.",
                {"source": "MeSH", "mondo_id": "MONDO_0005066", "replicated": True, "evidence_strength": 0.98}
            ),
            (
                "MONDO_0021683", "disease",
                "Inflammatory Pain and joint arthritis characterized by cytokine upregulation, localized tissue infiltration by macrophages, and hypersensitivity of peripheral nociceptors.",
                {"source": "MeSH", "mondo_id": "MONDO_0021683", "replicated": True, "evidence_strength": 0.90}
            )
        ]
        
        batch_items = []
        for entity_id, entity_type, text, meta in preseeds:
            # Inject defaults
            meta.setdefault("entity_type", entity_type)
            meta.setdefault("model_used", "SciBERT")
            meta.setdefault("timestamp", datetime.datetime.now(datetime.timezone.utc).isoformat())
            meta.setdefault("published_year", meta.get("published_year", datetime.datetime.now().year))
            meta.setdefault("chunk_id", 0)
            
            # Generate embedding using transformer adapter
            vector = BiomedicalTransformerAdapter.get_embeddings(text)
            batch_items.append((entity_id, entity_type, text, vector, meta))
            
        cls._store.insert_batch(batch_items)
        logger.info(f"[Vector Seed Pipeline] Successfully seeded {len(batch_items)} high-fidelity records.")
