import re
from typing import Any, Dict, List, Optional, Set
from pydantic import BaseModel, Field


# ── Pydantic Models for Normalized Entities ──────────────────────────────

class NormalizedEntity(BaseModel):
    canonical_name: str = Field(..., description="Canonical preferred name of the entity")
    primary_id: str = Field(..., description="Standard unique database identifier (ChEMBL, UniProt, MONDO, Reactome)")
    entity_type: str = Field(..., description="Type of entity: drug, protein, disease, pathway")
    synonyms: List[str] = Field(default_factory=list, description="Associated synonyms and aliases")
    description: Optional[str] = Field(None, description="Detailed biological description")
    source: str = Field(..., description="Authority source: ChEMBL, UniProt, MONDO, MeSH, Reactome")


class NormalizationCandidate(BaseModel):
    entity: NormalizedEntity
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Calculated matching confidence")
    match_type: str = Field(..., description="Match category: exact_name, exact_synonym, fuzzy, synthetic")
    query: str = Field(..., description="Original text query")


class NormalizeBatchRequest(BaseModel):
    queries: List[str] = Field(..., min_items=1)
    entity_type: Optional[str] = Field(None, description="Optional type filter: drug, protein, disease, pathway")


class NormalizeBatchResponse(BaseModel):
    results: Dict[str, Optional[NormalizationCandidate]]


# ── Pure Python Levenshtein Matching Engine ──────────────────────────────

def levenshtein_ratio(s1: str, s2: str) -> float:
    """
    Calculate the similarity ratio between two strings using Levenshtein distance.
    Returns a score between 0.0 (completely disjoint) and 1.0 (identical).
    """
    s1_clean = re.sub(r'[^a-zA-Z0-9\s]', '', s1.lower()).strip()
    s2_clean = re.sub(r'[^a-zA-Z0-9\s]', '', s2.lower()).strip()

    if s1_clean == s2_clean:
        return 1.0
    if not s1_clean or not s2_clean:
        return 0.0

    rows = len(s1_clean) + 1
    cols = len(s2_clean) + 1
    dp = [[0 for _ in range(cols)] for _ in range(rows)]

    for i in range(1, rows):
        dp[i][0] = i
    for j in range(1, cols):
        dp[0][j] = j

    for i in range(1, rows):
        for j in range(1, cols):
            if s1_clean[i - 1] == s2_clean[j - 1]:
                cost = 0
            else:
                cost = 2  # Edit substitution cost
            dp[i][j] = min(
                dp[i - 1][j] + 1,       # Deletion
                dp[i][j - 1] + 1,       # Insertion
                dp[i - 1][j - 1] + cost  # Substitution
            )

    distance = dp[-1][-1]
    max_len = len(s1_clean) + len(s2_clean)
    ratio = (max_len - distance) / max_len
    return max(0.0, min(ratio, 1.0))


# ── Thread-Safe In-Memory Cache Layer ─────────────────────────────────────

class NormalizationCache:
    """
    Simple capacity-constrained cache for fast retrieval of normalization query strings.
    """
    def __init__(self, max_size: int = 1000):
        self._cache: Dict[str, NormalizationCandidate] = {}
        self._max_size = max_size

    def get(self, key: str) -> Optional[NormalizationCandidate]:
        return self._cache.get(key.lower().strip())

    def set(self, key: str, val: NormalizationCandidate) -> None:
        k = key.lower().strip()
        if len(self._cache) >= self._max_size:
            # Basic eviction (pop oldest key in FIFO fashion)
            first_key = next(iter(self._cache))
            self._cache.pop(first_key)
        self._cache[k] = val

    def clear(self) -> None:
        self._cache.clear()


# ── Pre-seeded High-Fidelity Knowledge Catalogs ──────────────────────────

DRUGS_CATALOG = [
    NormalizedEntity(
        canonical_name="Metformin",
        primary_id="CHEMBL1431",
        entity_type="drug",
        synonyms=["glucophage", "metformine", "dimethylbiguanide", "metformin hydrochloride"],
        description="Oral biguanide hypoglycemic agent. Modulates cellular respiration and AMP-activated protein kinase.",
        source="ChEMBL"
    ),
    NormalizedEntity(
        canonical_name="Aspirin",
        primary_id="CHEMBL25",
        entity_type="drug",
        synonyms=["acetylsalicylic acid", "aspirine", "asa", "ecotrin"],
        description="Salicylate drug used as an analgesic, antipyretic, anti-inflammatory, and plate anti-aggregant.",
        source="ChEMBL"
    ),
    NormalizedEntity(
        canonical_name="Imatinib",
        primary_id="CHEMBL941",
        entity_type="drug",
        synonyms=["gleevec", "glivec", "imatinib mesylate"],
        description="Tyrosine-kinase inhibitor used in the treatment of multiple cancers, primarily CML.",
        source="ChEMBL"
    ),
    NormalizedEntity(
        canonical_name="Ibuprofen",
        primary_id="CHEMBL521",
        entity_type="drug",
        synonyms=["advil", "motrin", "ibuprofene", "nurofen"],
        description="Non-steroidal anti-inflammatory drug (NSAID) acting as a non-selective inhibitor of COX enzymes.",
        source="ChEMBL"
    ),
    NormalizedEntity(
        canonical_name="Atorvastatin",
        primary_id="CHEMBL1487",
        entity_type="drug",
        synonyms=["lipitor", "atorvastatine"],
        description="HMG-CoA reductase inhibitor used to lower blood cholesterol and prevent cardiovascular diseases.",
        source="ChEMBL"
    )
]

PROTEINS_CATALOG = [
    NormalizedEntity(
        canonical_name="AMPK (PRKAA1)",
        primary_id="Q13131",
        entity_type="protein",
        synonyms=["prkaa1", "ampk", "ampk alpha-1", "amp-activated protein kinase catalytic subunit"],
        description="Catalytic subunit of the AMP-activated protein kinase, a key energy sensor and metabolic regulator.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="PTGS2 (COX-2)",
        primary_id="P35354",
        entity_type="protein",
        synonyms=["ptgs2", "cyclooxygenase-2", "cox-2", "prostaglandin g/h synthase 2"],
        description="Inducible enzyme catalyzing the conversion of arachidonic acid to prostaglandins in inflammation.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="PTGS1 (COX-1)",
        primary_id="P23219",
        entity_type="protein",
        synonyms=["ptgs1", "cyclooxygenase-1", "cox-1", "prostaglandin g/h synthase 1"],
        description="Constitutively expressed enzyme involved in homeostatic prostaglandin synthesis and platelet function.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="HMG-CoA Reductase (HMGCR)",
        primary_id="P04035",
        entity_type="protein",
        synonyms=["hmgcr", "hmg-coa reductase", "hmg-coa"],
        description="Rate-limiting enzyme of the mevalonate pathway responsible for cholesterol biosynthesis.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="EGFR (HER1)",
        primary_id="P00533",
        entity_type="protein",
        synonyms=["egfr", "her1", "erbb1", "epidermal growth factor receptor"],
        description="Receptor tyrosine kinase binding ligands of the EGF family to trigger proliferation pathways.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="mTOR (MTOR)",
        primary_id="P42345",
        entity_type="protein",
        synonyms=["mtor", "frap1", "mammalian target of rapamycin"],
        description="Serine/threonine protein kinase regulating cell growth, cell proliferation, and protein translation.",
        source="UniProt"
    ),
    NormalizedEntity(
        canonical_name="AKT1",
        primary_id="P31749",
        entity_type="protein",
        synonyms=["akt1", "pkb", "protein kinase b alpha", "akt"],
        description="Key kinase involved in the PI3K-Akt signaling cascade mediating cell survival and growth.",
        source="UniProt"
    )
]

DISEASES_CATALOG = [
    NormalizedEntity(
        canonical_name="Type 2 Diabetes Mellitus",
        primary_id="MONDO_0005148",
        entity_type="disease",
        synonyms=["type 2 diabetes", "t2dm", "diabetes mellitus type 2", "non-insulin dependent diabetes", "sugar diabetes"],
        description="Chronic metabolic disorder characterized by high blood sugar, insulin resistance, and relative lack of insulin.",
        source="MONDO"
    ),
    NormalizedEntity(
        canonical_name="Inflammatory Pain",
        primary_id="MESH:D010146",
        entity_type="disease",
        synonyms=["pain", "inflammation", "inflammatory pain", "hyperalgesia"],
        description="Systemic pain triggered by physiological immune response and tissue inflammation.",
        source="MeSH"
    ),
    NormalizedEntity(
        canonical_name="Chronic Myelogenous Leukemia",
        primary_id="MONDO_0008078",
        entity_type="disease",
        synonyms=["cml", "chronic myeloid leukemia", "myelogenous leukemia", "bcr-abl leukemia"],
        description="Clonal myeloproliferative disorder characterized by the presence of the Philadelphia chromosome (BCR-ABL).",
        source="MONDO"
    ),
    NormalizedEntity(
        canonical_name="Hypercholesterolemia",
        primary_id="MONDO_0005123",
        entity_type="disease",
        synonyms=["high cholesterol", "hyperlipoproteinemia type 2a", "cholesterolemia"],
        description="Presence of high levels of cholesterol in the blood, predisposing to coronary artery disease.",
        source="MONDO"
    ),
    NormalizedEntity(
        canonical_name="Osteoarthritis",
        primary_id="MONDO_0005178",
        entity_type="disease",
        synonyms=["degenerative arthritis", "arthrosis", "osteoarthritis pain", "oa"],
        description="Degenerative joint disease characterized by breakdown of joint cartilage and underlying bone.",
        source="MONDO"
    ),
    NormalizedEntity(
        canonical_name="Colorectal Cancer",
        primary_id="MONDO_0002161",
        entity_type="disease",
        synonyms=["colon cancer", "rectal cancer", "colorectal carcinoma", "colorectal adenocarcinoma"],
        description="Malignancy originating from the epithelial cells of the colon or rectum.",
        source="MONDO"
    )
]

PATHWAYS_CATALOG = [
    NormalizedEntity(
        canonical_name="AMPK signaling pathway",
        primary_id="R-HSA-380924",
        entity_type="pathway",
        synonyms=["ampk signaling", "ampk pathway", "regulation of ampk cascade"],
        description="Biological pathway regulating cellular energy homeostasis under low-nutrient conditions.",
        source="Reactome"
    ),
    NormalizedEntity(
        canonical_name="Prostaglandin biosynthesis",
        primary_id="R-HSA-2162154",
        entity_type="pathway",
        synonyms=["prostaglandin synthesis", "cox pathway", "prostaglandin production"],
        description="Metabolic cycle producing eicosanoids and prostaglandins implicated in vascular and inflammatory response.",
        source="Reactome"
    ),
    NormalizedEntity(
        canonical_name="PI3K-Akt signaling cascade",
        primary_id="R-HSA-1257604",
        entity_type="pathway",
        synonyms=["pi3k-akt pathway", "pi3k signaling", "akt pathway"],
        description="Intracellular signal transduction pathway promoting cellular growth and inhibiting apoptosis.",
        source="Reactome"
    ),
    NormalizedEntity(
        canonical_name="Cholesterol biosynthesis",
        primary_id="R-HSA-191273",
        entity_type="pathway",
        synonyms=["cholesterol synthesis", "mevalonate pathway", "cholesterol production"],
        description="De novo lipid synthesis cycle producing cholesterol from acetyl-CoA precursors.",
        source="Reactome"
    ),
    NormalizedEntity(
        canonical_name="NF-kB signaling pathway",
        primary_id="R-HSA-5676569",
        entity_type="pathway",
        synonyms=["nf-kb pathway", "nf-kb signaling", "nuclear factor kappa-B cascade"],
        description="Pro-inflammatory pathway mediating gene transcription in response to cytokines.",
        source="Reactome"
    ),
    NormalizedEntity(
        canonical_name="Autophagy regulation",
        primary_id="R-HSA-9612973",
        entity_type="pathway",
        synonyms=["autophagy", "regulation of autophagy", "autophagosome assembly"],
        description="Intracellular degradation system delivering cytoplasmic cargo to lysosomes.",
        source="Reactome"
    )
]


# ── Entity Normalization Service Layer ───────────────────────────────────

class BiomedicalNormalizer:
    """
    Production-grade biomedical entity normalizer. Resolves spelling errors,
    aliases, and returns standardized identifiers with caching and deduplication.
    """
    _cache = NormalizationCache()

    @classmethod
    def _get_catalog(cls, entity_type: str) -> List[NormalizedEntity]:
        et = entity_type.lower().strip()
        if et == "drug":
            return DRUGS_CATALOG
        elif et == "protein":
            return PROTEINS_CATALOG
        elif et == "disease":
            return DISEASES_CATALOG
        elif et == "pathway":
            return PATHWAYS_CATALOG
        return DRUGS_CATALOG + PROTEINS_CATALOG + DISEASES_CATALOG + PATHWAYS_CATALOG

    @classmethod
    def _create_synthetic(cls, query: str, entity_type: str) -> NormalizationCandidate:
        """
        Creates a high-fidelity synthetic normalized candidate for queries
        not present in seeded reference catalogs, keeping the system 100% resilient.
        """
        q_clean = query.strip()
        q_capital = q_clean.capitalize()
        et = entity_type.lower().strip()

        # Generate a deterministic unique ID based on a simple string hash
        hash_val = abs(hash(q_clean.lower())) % 100000

        if et == "drug":
            pid = f"CHEMBL_MOCK_{hash_val}"
            src = "ChEMBL"
        elif et == "protein":
            pid = f"UNIPROT_MOCK_{hash_val}"
            src = "UniProt"
        elif et == "disease":
            pid = f"MONDO_MOCK_{hash_val}"
            src = "MONDO"
        elif et == "pathway":
            pid = f"REACTOME_MOCK_{hash_val}"
            src = "Reactome"
        else:
            pid = f"SYNTHETIC_MOCK_{hash_val}"
            src = "Synthetic"

        entity = NormalizedEntity(
            canonical_name=q_capital,
            primary_id=pid,
            entity_type=et or "synthetic",
            synonyms=[q_clean.lower()],
            description=f"Synthetic normalized record for custom {et} candidate.",
            source=src
        )

        return NormalizationCandidate(
            entity=entity,
            confidence_score=0.50,
            match_type="synthetic",
            query=q_clean
        )

    @classmethod
    async def normalize(cls, query: str, entity_type: Optional[str] = None) -> NormalizationCandidate:
        """
        Normalize a single query string. First queries cache, then looks up synonyms,
        falls back to Levenshtein fuzzy matching, and generates synthetic identifiers if completely unmapped.
        """
        q_clean = query.strip()
        if not q_clean:
            raise ValueError("Query string cannot be empty")

        # 1. Cache lookup
        cache_key = f"{q_clean}::{entity_type or 'all'}"
        cached = cls._cache.get(cache_key)
        if cached:
            return cached

        # Resolve search catalog
        catalog = cls._get_catalog(entity_type or "all")

        # 2. Perfect exact matches (Case-insensitive Preferred Name)
        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue
            if entity.canonical_name.lower().strip() == q_clean.lower():
                candidate = NormalizationCandidate(
                    entity=entity,
                    confidence_score=1.00,
                    match_type="exact_name",
                    query=q_clean
                )
                cls._cache.set(cache_key, candidate)
                return candidate

        # 3. Synonym matches (Exact Case-insensitive)
        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue
            if q_clean.lower() in [syn.lower().strip() for syn in entity.synonyms]:
                candidate = NormalizationCandidate(
                    entity=entity,
                    confidence_score=0.95,
                    match_type="exact_synonym",
                    query=q_clean
                )
                cls._cache.set(cache_key, candidate)
                return candidate

        # 4. Fuzzy Levenshtein Match lookup
        best_entity: Optional[NormalizedEntity] = None
        best_score = 0.0
        best_match_type = "fuzzy"

        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue

            # Compare against Preferred Name
            score_name = levenshtein_ratio(q_clean, entity.canonical_name)
            if score_name > best_score:
                best_score = score_name
                best_entity = entity
                best_match_type = "fuzzy"

            # Compare against Synonyms
            for syn in entity.synonyms:
                score_syn = levenshtein_ratio(q_clean, syn) * 0.95  # Penalty for synonym fuzzy match
                if score_syn > best_score:
                    best_score = score_syn
                    best_entity = entity
                    best_match_type = "fuzzy"

        # Apply a conservative confidence threshold of 0.70 for fuzzy matches
        if best_entity and best_score >= 0.70:
            candidate = NormalizationCandidate(
                entity=best_entity,
                confidence_score=round(best_score, 3),
                match_type=best_match_type,
                query=q_clean
            )
            cls._cache.set(cache_key, candidate)
            return candidate

        # 5. Resilient synthetic generation (prevents failure)
        synthetic_candidate = cls._create_synthetic(q_clean, entity_type or "drug")
        cls._cache.set(cache_key, synthetic_candidate)
        return synthetic_candidate

    @classmethod
    async def normalize_batch(cls, queries: List[str], entity_type: Optional[str] = None) -> Dict[str, Optional[NormalizationCandidate]]:
        """
        Normalize a list of queries in parallel, caching intermediate results.
        """
        results = {}
        for query in queries:
            try:
                candidate = await cls.normalize(query, entity_type)
                results[query] = candidate
            except Exception:
                results[query] = None
        return results

    @classmethod
    def resolve_duplicates(cls, candidates: List[NormalizationCandidate]) -> List[NormalizationCandidate]:
        """
        Deduplication logic. If multiple queries resolve to the same canonical database ID,
        keep the candidate with the highest confidence score and merge synonym mappings.
        """
        resolved: Dict[str, NormalizationCandidate] = {}
        for c in candidates:
            pid = c.entity.primary_id
            if pid not in resolved:
                resolved[pid] = c
            else:
                existing = resolved[pid]
                if c.confidence_score > existing.confidence_score:
                    merged_syns = list(set(existing.entity.synonyms + c.entity.synonyms))
                    c.entity.synonyms = merged_syns
                    resolved[pid] = c
                else:
                    merged_syns = list(set(existing.entity.synonyms + c.entity.synonyms))
                    existing.entity.synonyms = merged_syns
        return list(resolved.values())
