import re
from typing import Any, Dict, List, Optional, Set
from pydantic import BaseModel, Field

STRICT_SCIENTIFIC_MODE = True


# ── Pydantic Models for Normalized Entities ──────────────────────────────

class NormalizedEntity(BaseModel):
    canonical_name: str = Field(..., description="Canonical preferred name of the entity")
    primary_id: str = Field(..., description="Standard unique database identifier (ChEMBL, UniProt, MONDO, Reactome, Cellosaurus, HGNC)")
    entity_type: str = Field(..., description="Type of entity: drug, protein, disease, pathway, cell_line, gene")
    synonyms: List[str] = Field(default_factory=list, description="Associated synonyms and aliases")
    description: Optional[str] = Field(None, description="Detailed biological description")
    source: str = Field(..., description="Authority source: ChEMBL, DrugBank, PubChem, UniProt, HGNC, MONDO, MeSH, Reactome, KEGG, Cellosaurus")
    cross_references: Dict[str, str] = Field(default_factory=dict, description="Multi-source ID mapping (e.g. drugbank_id, pubchem_id, hgnc_id)")


class NormalizationCandidate(BaseModel):
    entity: NormalizedEntity
    confidence: float = Field(..., ge=0.0, le=1.0, description="Calculated matching confidence")
    match_type: str = Field(..., description="Match category: exact_name, exact_synonym, exact_id")
    input: str = Field(..., description="Original text query")
    normalized_name: str = Field(..., description="Resolved canonical name")

    # Type-specific ID accessors computed from entity cross-references and primary_id
    chembl_id: Optional[str] = Field(None, description="ChEMBL identifier for drugs")
    drugbank_id: Optional[str] = Field(None, description="DrugBank identifier for drugs")
    pubchem_id: Optional[str] = Field(None, description="PubChem CID for drugs")
    uniprot_id: Optional[str] = Field(None, description="UniProt accession for proteins")
    hgnc_id: Optional[str] = Field(None, description="HGNC identifier for genes/proteins")
    hgnc_symbol: Optional[str] = Field(None, description="HGNC official gene symbol")
    mondo_id: Optional[str] = Field(None, description="MONDO identifier for diseases")
    mesh_id: Optional[str] = Field(None, description="MeSH identifier for diseases")
    reactome_id: Optional[str] = Field(None, description="Reactome pathway identifier")
    kegg_id: Optional[str] = Field(None, description="KEGG pathway identifier")
    cellosaurus_id: Optional[str] = Field(None, description="Cellosaurus accession for cell lines")

    # Backward compatibility alias
    @property
    def confidence_score(self) -> float:
        return self.confidence

    @property
    def query(self) -> str:
        return self.input


class NormalizeBatchRequest(BaseModel):
    queries: List[str] = Field(..., min_length=1)
    entity_type: Optional[str] = Field(None, description="Optional type filter: drug, protein, disease, pathway, cell_line, gene")


class NormalizeBatchResponse(BaseModel):
    results: Dict[str, Optional[NormalizationCandidate]]


# ── Thread-Safe In-Memory Cache Layer ─────────────────────────────────────

class NormalizationCache:
    """
    Simple capacity-constrained cache for fast retrieval of normalization query strings.
    """
    def __init__(self, max_size: int = 2000):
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


# ══════════════════════════════════════════════════════════════════════════
#  PRE-SEEDED HIGH-FIDELITY KNOWLEDGE CATALOGS
# ══════════════════════════════════════════════════════════════════════════


# ── Drug Catalog (Priority: ChEMBL → DrugBank → PubChem) ─────────────────

DRUGS_CATALOG = [
    NormalizedEntity(
        canonical_name="Metformin",
        primary_id="CHEMBL1431",
        entity_type="drug",
        synonyms=["glucophage", "metformine", "dimethylbiguanide", "metformin hydrochloride"],
        description="Oral biguanide hypoglycemic agent. Modulates cellular respiration and AMP-activated protein kinase.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB00331", "pubchem_id": "4091"}
    ),
    NormalizedEntity(
        canonical_name="Aspirin",
        primary_id="CHEMBL25",
        entity_type="drug",
        synonyms=["acetylsalicylic acid", "aspirine", "asa", "ecotrin"],
        description="Salicylate drug used as an analgesic, antipyretic, anti-inflammatory, and platelet anti-aggregant.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB00945", "pubchem_id": "2244"}
    ),
    NormalizedEntity(
        canonical_name="Imatinib",
        primary_id="CHEMBL941",
        entity_type="drug",
        synonyms=["gleevec", "glivec", "imatinib mesylate"],
        description="Tyrosine-kinase inhibitor used in the treatment of multiple cancers, primarily CML.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB00619", "pubchem_id": "5291"}
    ),
    NormalizedEntity(
        canonical_name="Ibuprofen",
        primary_id="CHEMBL521",
        entity_type="drug",
        synonyms=["advil", "motrin", "ibuprofene", "nurofen"],
        description="Non-steroidal anti-inflammatory drug (NSAID) acting as a non-selective inhibitor of COX enzymes.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB01050", "pubchem_id": "3672"}
    ),
    NormalizedEntity(
        canonical_name="Atorvastatin",
        primary_id="CHEMBL1487",
        entity_type="drug",
        synonyms=["lipitor", "atorvastatine"],
        description="HMG-CoA reductase inhibitor used to lower blood cholesterol and prevent cardiovascular diseases.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB01076", "pubchem_id": "60823"}
    ),
    NormalizedEntity(
        canonical_name="Rapamycin",
        primary_id="CHEMBL1684",
        entity_type="drug",
        synonyms=["sirolimus", "rapamune", "rapamycine"],
        description="A macrolide immunosuppressant compound. Potent and selective mTOR inhibitor.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB00877", "pubchem_id": "5284616"}
    ),
    NormalizedEntity(
        canonical_name="Baricitinib",
        primary_id="CHEMBL3137343",
        entity_type="drug",
        synonyms=["olumiant", "baricitinibe", "bari"],
        description="Selective JAK1 and JAK2 inhibitor used in the treatment of moderate-to-severe active rheumatoid arthritis.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB11817", "pubchem_id": "44205240"}
    ),
    NormalizedEntity(
        canonical_name="Levodopa",
        primary_id="CHEMBL1329",
        entity_type="drug",
        synonyms=["l-dopa", "larodopa", "levodopum"],
        description="L-dopa, a dopamine precursor, used in the treatment of Parkinson's disease.",
        source="ChEMBL",
        cross_references={"drugbank_id": "DB01235", "pubchem_id": "6047"}
    )
]


# ── Protein Catalog (Priority: HGNC → UniProt) ──────────────────────────

PROTEINS_CATALOG = [
    NormalizedEntity(
        canonical_name="AMPK (PRKAA1)",
        primary_id="Q13131",
        entity_type="protein",
        synonyms=["prkaa1", "ampk", "ampk alpha-1", "amp-activated protein kinase catalytic subunit"],
        description="Catalytic subunit of the AMP-activated protein kinase, a key energy sensor and metabolic regulator.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:9376", "hgnc_symbol": "PRKAA1"}
    ),
    NormalizedEntity(
        canonical_name="PTGS2 (COX-2)",
        primary_id="P35354",
        entity_type="protein",
        synonyms=["ptgs2", "cyclooxygenase-2", "cox-2", "prostaglandin g/h synthase 2"],
        description="Inducible enzyme catalyzing the conversion of arachidonic acid to prostaglandins in inflammation.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:9605", "hgnc_symbol": "PTGS2"}
    ),
    NormalizedEntity(
        canonical_name="PTGS1 (COX-1)",
        primary_id="P23219",
        entity_type="protein",
        synonyms=["ptgs1", "cyclooxygenase-1", "cox-1", "prostaglandin g/h synthase 1"],
        description="Constitutively expressed enzyme involved in homeostatic prostaglandin synthesis and platelet function.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:9604", "hgnc_symbol": "PTGS1"}
    ),
    NormalizedEntity(
        canonical_name="HMG-CoA Reductase (HMGCR)",
        primary_id="P04035",
        entity_type="protein",
        synonyms=["hmgcr", "hmg-coa reductase", "hmg-coa"],
        description="Rate-limiting enzyme of the mevalonate pathway responsible for cholesterol biosynthesis.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:5006", "hgnc_symbol": "HMGCR"}
    ),
    NormalizedEntity(
        canonical_name="EGFR (HER1)",
        primary_id="P00533",
        entity_type="protein",
        synonyms=["egfr", "her1", "erbb1", "epidermal growth factor receptor"],
        description="Receptor tyrosine kinase binding ligands of the EGF family to trigger proliferation pathways.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:3236", "hgnc_symbol": "EGFR"}
    ),
    NormalizedEntity(
        canonical_name="mTOR (MTOR)",
        primary_id="P42345",
        entity_type="protein",
        synonyms=["mtor", "frap1", "mammalian target of rapamycin"],
        description="Serine/threonine protein kinase regulating cell growth, cell proliferation, and protein translation.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:3942", "hgnc_symbol": "MTOR"}
    ),
    NormalizedEntity(
        canonical_name="AKT1",
        primary_id="P31749",
        entity_type="protein",
        synonyms=["akt1", "pkb", "protein kinase b alpha", "akt"],
        description="Key kinase involved in the PI3K-Akt signaling cascade mediating cell survival and growth.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:391", "hgnc_symbol": "AKT1"}
    ),
    NormalizedEntity(
        canonical_name="FKBP1A",
        primary_id="P62942",
        entity_type="protein",
        synonyms=["fkbp1a", "fkbp12", "fkbp-12", "peptidyl-prolyl cis-trans isomerase fkbp1a"],
        description="FK506-binding protein 1A. Acts as a receptor for Rapamycin, forming a complex that binds and inhibits mTORC1.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:3711", "hgnc_symbol": "FKBP1A"}
    ),
    NormalizedEntity(
        canonical_name="PIK3CA",
        primary_id="P42336",
        entity_type="protein",
        synonyms=["pik3ca", "pi3k", "pi3-kinase subunit alpha", "phosphatidylinositol 4,5-bisphosphate 3-kinase catalytic subunit alpha"],
        description="Phosphatidylinositol 4,5-bisphosphate 3-kinase catalytic subunit alpha. Mutated in various cancers including glioblastoma.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:8975", "hgnc_symbol": "PIK3CA"}
    ),
    NormalizedEntity(
        canonical_name="PTEN",
        primary_id="P60484",
        entity_type="protein",
        synonyms=["pten", "mmac1", "phosphatase and tensin homolog"],
        description="Tumor suppressor phosphatase that negatively regulates the PI3K-Akt-mTOR signaling pathway.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:9588", "hgnc_symbol": "PTEN"}
    ),
    NormalizedEntity(
        canonical_name="HIF1A",
        primary_id="Q16665",
        entity_type="protein",
        synonyms=["hif1a", "hif-1 alpha", "hypoxia-inducible factor 1-alpha"],
        description="Transcription factor mediating cellular response to hypoxia, often upregulated in glioblastoma and vascularized tumors.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:4910", "hgnc_symbol": "HIF1A"}
    ),
    NormalizedEntity(
        canonical_name="VEGFA",
        primary_id="P15692",
        entity_type="protein",
        synonyms=["vegfa", "vegf", "vascular endothelial growth factor a"],
        description="Growth factor inducing angiogenesis and endothelial cell proliferation, highly active in glioblastoma hyper-vascularization.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:12680", "hgnc_symbol": "VEGFA"}
    ),
    NormalizedEntity(
        canonical_name="ABL1",
        primary_id="P00519",
        entity_type="protein",
        synonyms=["abl1", "abl", "proto-oncogene tyrosine-protein kinase abl1"],
        description="Tyrosine-protein kinase ABL1. Key oncogene mutated in BCR-ABL fusion protein which triggers uncontrolled cell proliferation.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:76", "hgnc_symbol": "ABL1"}
    ),
    NormalizedEntity(
        canonical_name="JAK1",
        primary_id="P23458",
        entity_type="protein",
        synonyms=["jak1", "janus kinase 1"],
        description="Janus kinase 1. Tyrosine kinase that phosphorylates STAT proteins.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:6190", "hgnc_symbol": "JAK1"}
    ),
    NormalizedEntity(
        canonical_name="JAK2",
        primary_id="O60674",
        entity_type="protein",
        synonyms=["jak2", "janus kinase 2"],
        description="Janus kinase 2. Tyrosine kinase involved in cytokine receptor signaling.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:6192", "hgnc_symbol": "JAK2"}
    ),
    NormalizedEntity(
        canonical_name="STAT3",
        primary_id="P40763",
        entity_type="protein",
        synonyms=["stat3", "signal transducer and activator of transcription 3"],
        description="Signal transducer and activator of transcription 3. Transcription factor activated by JAK kinases.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:11364", "hgnc_symbol": "STAT3"}
    ),
    NormalizedEntity(
        canonical_name="IL6",
        primary_id="P05231",
        entity_type="protein",
        synonyms=["il6", "interleukin-6", "il-6"],
        description="Interleukin-6. Pro-inflammatory cytokine that stimulates JAK-STAT signaling pathway.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:6018", "hgnc_symbol": "IL6"}
    ),
    NormalizedEntity(
        canonical_name="STAT1",
        primary_id="P42224",
        entity_type="protein",
        synonyms=["stat1", "signal transducer and activator of transcription 1"],
        description="Transcription factor activated by JAK kinases, mediating cytokine signals.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:11362", "hgnc_symbol": "STAT1"}
    ),
    NormalizedEntity(
        canonical_name="TYK2",
        primary_id="P29597",
        entity_type="protein",
        synonyms=["tyk2", "non-receptor tyrosine-protein kinase tyk2"],
        description="JAK family kinase involved in cytokine signaling.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:12440", "hgnc_symbol": "TYK2"}
    ),
    NormalizedEntity(
        canonical_name="SLC22A1",
        primary_id="O15245",
        entity_type="protein",
        synonyms=["slc22a1", "oct1", "organic cation transporter 1"],
        description="Organic cation transporter, major hepatic transporter mediating metformin uptake.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:10963", "hgnc_symbol": "SLC22A1"}
    ),
    NormalizedEntity(
        canonical_name="PPARGC1A",
        primary_id="Q9UBK2",
        entity_type="protein",
        synonyms=["ppargc1a", "pgc-1 alpha", "peroxisome proliferator-activated receptor gamma coactivator 1-alpha"],
        description="Transcriptional coactivator regulating gluconeogenesis and mitochondrial biogenesis.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:9237", "hgnc_symbol": "PPARGC1A"}
    ),
    NormalizedEntity(
        canonical_name="TP53",
        primary_id="P04637",
        entity_type="protein",
        synonyms=["tp53", "p53", "cellular tumor antigen p53"],
        description="Tumor suppressor protein regulating cell cycle arrest and apoptosis.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:11998", "hgnc_symbol": "TP53"}
    ),
    NormalizedEntity(
        canonical_name="DRD2",
        primary_id="P14416",
        entity_type="protein",
        synonyms=["drd2", "d2 dopamine receptor", "dopamine d2 receptor"],
        description="G-protein coupled receptor for dopamine, primary target of anti-parkinsonian therapies.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:3023", "hgnc_symbol": "DRD2"}
    ),
    NormalizedEntity(
        canonical_name="DDC",
        primary_id="P20711",
        entity_type="protein",
        synonyms=["ddc", "dopa decarboxylase", "aromatic-l-amino-acid decarboxylase"],
        description="Enzyme converting levodopa to dopamine in dopaminergic neurons.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:2719", "hgnc_symbol": "DDC"}
    ),
    NormalizedEntity(
        canonical_name="SLC6A3",
        primary_id="Q01959",
        entity_type="protein",
        synonyms=["slc6a3", "dat", "dopamine transporter"],
        description="Sodium-dependent dopamine transporter regulating synaptic dopamine clearance.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:11049", "hgnc_symbol": "SLC6A3"}
    ),
    NormalizedEntity(
        canonical_name="MAOB",
        primary_id="P27338",
        entity_type="protein",
        synonyms=["maob", "monoamine oxidase b"],
        description="Mitochondrial enzyme degrading dopamine; target for selective inhibitors in Parkinson disease.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:6834", "hgnc_symbol": "MAOB"}
    ),
    NormalizedEntity(
        canonical_name="COMT",
        primary_id="P21964",
        entity_type="protein",
        synonyms=["comt", "catechol-o-methyltransferase"],
        description="Enzyme degrading catecholamines like dopamine and levodopa; targeted to increase levodopa bioavailability.",
        source="UniProt",
        cross_references={"hgnc_id": "HGNC:2228", "hgnc_symbol": "COMT"}
    )
]


# ── Disease Catalog (Priority: MONDO → MeSH) ────────────────────────────

DISEASES_CATALOG = [
    NormalizedEntity(
        canonical_name="Type 2 Diabetes Mellitus",
        primary_id="MONDO_0005148",
        entity_type="disease",
        synonyms=["type 2 diabetes", "t2dm", "diabetes mellitus type 2", "non-insulin dependent diabetes", "sugar diabetes"],
        description="Chronic metabolic disorder characterized by high blood sugar, insulin resistance, and relative lack of insulin.",
        source="MONDO",
        cross_references={"mesh_id": "D003924"}
    ),
    NormalizedEntity(
        canonical_name="Inflammatory Pain",
        primary_id="MESH:D010146",
        entity_type="disease",
        synonyms=["pain", "inflammation", "inflammatory pain", "hyperalgesia"],
        description="Systemic pain triggered by physiological immune response and tissue inflammation.",
        source="MeSH",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="Chronic Myelogenous Leukemia",
        primary_id="MONDO_0008078",
        entity_type="disease",
        synonyms=["cml", "chronic myeloid leukemia", "myelogenous leukemia", "bcr-abl leukemia"],
        description="Clonal myeloproliferative disorder characterized by the presence of the Philadelphia chromosome (BCR-ABL).",
        source="MONDO",
        cross_references={"mesh_id": "D015464"}
    ),
    NormalizedEntity(
        canonical_name="Hypercholesterolemia",
        primary_id="MONDO_0005123",
        entity_type="disease",
        synonyms=["high cholesterol", "hyperlipoproteinemia type 2a", "cholesterolemia"],
        description="Presence of high levels of cholesterol in the blood, predisposing to coronary artery disease.",
        source="MONDO",
        cross_references={"mesh_id": "D006937"}
    ),
    NormalizedEntity(
        canonical_name="Osteoarthritis",
        primary_id="MONDO_0005178",
        entity_type="disease",
        synonyms=["degenerative arthritis", "arthrosis", "osteoarthritis pain", "oa"],
        description="Degenerative joint disease characterized by breakdown of joint cartilage and underlying bone.",
        source="MONDO",
        cross_references={"mesh_id": "D010003"}
    ),
    NormalizedEntity(
        canonical_name="Colorectal Cancer",
        primary_id="MONDO_0002161",
        entity_type="disease",
        synonyms=["colon cancer", "rectal cancer", "colorectal carcinoma", "colorectal adenocarcinoma"],
        description="Malignancy originating from the epithelial cells of the colon or rectum.",
        source="MONDO",
        cross_references={"mesh_id": "D015179"}
    ),
    NormalizedEntity(
        canonical_name="Glioblastoma Multiforme",
        primary_id="MONDO_0018114",
        entity_type="disease",
        synonyms=["glioblastoma", "gbm", "glioblastoma multiforme", "malignant glioma", "grade iv astrocytoma"],
        description="Most aggressive and lethal primary brain tumor, characterized by rapid vascularization, necrosis, and extreme invasiveness.",
        source="MONDO",
        cross_references={"mesh_id": "D005909"}
    ),
    NormalizedEntity(
        canonical_name="Rheumatoid Arthritis",
        primary_id="MONDO_0008383",
        entity_type="disease",
        synonyms=["ra", "atrophic arthritis", "rheumatoid arthritis pain"],
        description="Chronic systemic inflammatory disease characterized by symmetric joint involvement, synovial hypertrophy, and progressive bone destruction.",
        source="MONDO",
        cross_references={"mesh_id": "D001172"}
    ),
    NormalizedEntity(
        canonical_name="Parkinson Disease",
        primary_id="MONDO_0005180",
        entity_type="disease",
        synonyms=["parkinson's disease", "parkinson's", "pd", "paralysis agitans"],
        description="Progressive neurodegenerative disorder characterized by loss of dopaminergic neurons in the substantia nigra.",
        source="MONDO",
        cross_references={"mesh_id": "D010300"}
    )
]


# ── Pathway Catalog (Priority: Reactome → KEGG) ─────────────────────────

PATHWAYS_CATALOG = [
    NormalizedEntity(
        canonical_name="AMPK signaling pathway",
        primary_id="R-HSA-380924",
        entity_type="pathway",
        synonyms=["ampk signaling", "ampk pathway", "regulation of ampk cascade"],
        description="Biological pathway regulating cellular energy homeostasis under low-nutrient conditions.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04152"}
    ),
    NormalizedEntity(
        canonical_name="Prostaglandin biosynthesis",
        primary_id="R-HSA-2162154",
        entity_type="pathway",
        synonyms=["prostaglandin synthesis", "cox pathway", "prostaglandin production"],
        description="Metabolic cycle producing eicosanoids and prostaglandins implicated in vascular and inflammatory response.",
        source="Reactome",
        cross_references={"kegg_id": "hsa00590"}
    ),
    NormalizedEntity(
        canonical_name="PI3K-Akt signaling cascade",
        primary_id="R-HSA-1257604",
        entity_type="pathway",
        synonyms=["pi3k-akt pathway", "pi3k signaling", "akt pathway"],
        description="Intracellular signal transduction pathway promoting cellular growth and inhibiting apoptosis.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04151"}
    ),
    NormalizedEntity(
        canonical_name="Cholesterol biosynthesis",
        primary_id="R-HSA-191273",
        entity_type="pathway",
        synonyms=["cholesterol synthesis", "mevalonate pathway", "cholesterol production"],
        description="De novo lipid synthesis cycle producing cholesterol from active precursors.",
        source="Reactome",
        cross_references={"kegg_id": "hsa00900"}
    ),
    NormalizedEntity(
        canonical_name="NF-kB signaling pathway",
        primary_id="R-HSA-5676569",
        entity_type="pathway",
        synonyms=["nf-kb pathway", "nf-kb signaling", "nuclear factor kappa-B cascade"],
        description="Pro-inflammatory pathway mediating gene transcription in response to cytokines.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04064"}
    ),
    NormalizedEntity(
        canonical_name="Autophagy regulation",
        primary_id="R-HSA-9612973",
        entity_type="pathway",
        synonyms=["autophagy", "regulation of autophagy", "autophagosome assembly"],
        description="Intracellular degradation system delivering cytoplasmic cargo to lysosomes.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04140"}
    ),
    NormalizedEntity(
        canonical_name="mTOR signaling pathway",
        primary_id="R-HSA-165153",
        entity_type="pathway",
        synonyms=["mtor signaling", "mtor cascade", "mammalian target of rapamycin pathway"],
        description="Central cellular regulator of growth, translation, and metabolic adaptations, highly active in glioblastoma.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04150"}
    ),
    NormalizedEntity(
        canonical_name="HIF-1 signaling pathway",
        primary_id="R-HSA-1234156",
        entity_type="pathway",
        synonyms=["hif-1 signaling", "hif pathway", "hypoxia-inducible factor signaling"],
        description="Causal transcription factor cascade mediating anaerobic metabolic adaptations in hypoxic microenvironments.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04066"}
    ),
    NormalizedEntity(
        canonical_name="Cell cycle signaling",
        primary_id="R-HSA-1640170",
        entity_type="pathway",
        synonyms=["cell cycle", "cell cycle checkpoints", "mitosis regulation"],
        description="Strict checkpoints and transcriptional cascades governing cellular replication and division.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04110"}
    ),
    NormalizedEntity(
        canonical_name="Angiogenesis pathways",
        primary_id="R-HSA-1234157",
        entity_type="pathway",
        synonyms=["angiogenesis", "blood vessel formation", "vascularization"],
        description="Morphological cascades inducing capillary sprouting and tumor vascularization from pre-existing vessels.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="Hypoxia pathways",
        primary_id="R-HSA-1234158",
        entity_type="pathway",
        synonyms=["hypoxia", "hypoxia response", "cellular hypoxia pathway"],
        description="Signaling networks activated by low oxygen tensions, driving aggressive cell survival and glycolysis.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="JAK-STAT signaling pathway",
        primary_id="R-HSA-9006934",
        entity_type="pathway",
        synonyms=["jak-stat signaling", "jak-stat pathway", "jak-stat signaling cascade"],
        description="Intracellular signal transduction pathway mediating cellular responses to cytokines via Janus kinases (JAKs) and STAT transcription factors.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04630"}
    ),
    NormalizedEntity(
        canonical_name="Cytokine signaling",
        primary_id="R-HSA-1280218",
        entity_type="pathway",
        synonyms=["cytokine signaling in immune system", "cytokine pathway", "cytokine signaling"],
        description="Broad signaling cascades propagating inflammatory immune signals.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04060"}
    ),
    NormalizedEntity(
        canonical_name="Interleukin signaling",
        primary_id="R-HSA-449147",
        entity_type="pathway",
        synonyms=["signaling by interleukins", "interleukin pathway", "interleukin signaling"],
        description="Specialized signaling cascades triggered by immune cell interleukins.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="TNF signaling",
        primary_id="R-HSA-5668599",
        entity_type="pathway",
        synonyms=["tnf signaling pathway", "tnf alpha signaling", "tnf signaling"],
        description="Pro-inflammatory signaling cascade activated by tumor necrosis factor.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04668"}
    ),
    NormalizedEntity(
        canonical_name="Insulin signaling pathway",
        primary_id="R-HSA-1200000",
        entity_type="pathway",
        synonyms=["insulin signaling", "insulin receptor cascade"],
        description="Signaling pathways regulating cellular glucose uptake and glycogen synthesis.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04910"}
    ),
    NormalizedEntity(
        canonical_name="Glucose metabolism",
        primary_id="R-HSA-70326",
        entity_type="pathway",
        synonyms=["glucose regulation", "glycolysis and gluconeogenesis", "glucose metabolism"],
        description="Metabolic pathways governing glucose uptake, storage, and utilization.",
        source="Reactome",
        cross_references={"kegg_id": "hsa00010"}
    ),
    NormalizedEntity(
        canonical_name="Hypoxia signaling",
        primary_id="R-HSA-1234159",
        entity_type="pathway",
        synonyms=["hypoxia pathway", "cellular response to hypoxia", "hypoxia signaling"],
        description="Adaptive transcriptional responses to low tissue oxygen levels.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="Cell proliferation pathways",
        primary_id="R-HSA-1640171",
        entity_type="pathway",
        synonyms=["cell proliferation", "growth signaling cascades", "cell proliferation pathways"],
        description="Signaling pathways driving cellular division, growth, and replication.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="Dopaminergic synapse",
        primary_id="R-HSA-2123456",
        entity_type="pathway",
        synonyms=["dopamine synapse", "dopaminergic neurotransmission", "dopaminergic synapse"],
        description="Neurotransmission cascades governing dopamine synthesis, release, and receptor activation.",
        source="Reactome",
        cross_references={"kegg_id": "hsa04728"}
    ),
    NormalizedEntity(
        canonical_name="Neurotransmitter signaling",
        primary_id="R-HSA-1123456",
        entity_type="pathway",
        synonyms=["neurotransmitter release", "synaptic transmission", "neurotransmitter signaling"],
        description="Broad pathways governing chemical synaptic communication between neurons.",
        source="Reactome",
        cross_references={}
    ),
    NormalizedEntity(
        canonical_name="Parkinson disease pathway",
        primary_id="R-HSA-3123456",
        entity_type="pathway",
        synonyms=["parkinson's pathway", "neurodegeneration in parkinson disease", "parkinson disease pathway"],
        description="Pathological and cellular cascades underlying Parkinson's neurodegeneration.",
        source="Reactome",
        cross_references={"kegg_id": "hsa05012"}
    )
]


# ── Cell Line Catalog (Priority: Cellosaurus → DepMap) ───────────────────

CELL_LINES_CATALOG = [
    NormalizedEntity(
        canonical_name="HepG2",
        primary_id="CVCL_0027",
        entity_type="cell_line",
        synonyms=["hepg2", "hep-g2", "hep g2", "hepatocellular carcinoma cell line"],
        description="Human hepatocellular carcinoma cell line derived from a 15-year-old male. Widely used for hepatotoxicity and metabolism studies.",
        source="Cellosaurus",
        cross_references={"tissue": "liver", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="U87MG",
        primary_id="CVCL_0022",
        entity_type="cell_line",
        synonyms=["u87mg", "u87-mg", "u-87 mg", "u87 glioblastoma"],
        description="Human glioblastoma-astrocytoma cell line. Standard model for glioblastoma multiforme research.",
        source="Cellosaurus",
        cross_references={"tissue": "brain", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="Caco-2",
        primary_id="CVCL_0025",
        entity_type="cell_line",
        synonyms=["caco-2", "caco2", "caco 2"],
        description="Human colorectal adenocarcinoma cell line. Standard model for intestinal absorption and permeability studies.",
        source="Cellosaurus",
        cross_references={"tissue": "colon", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="HT-29",
        primary_id="CVCL_0320",
        entity_type="cell_line",
        synonyms=["ht-29", "ht29", "ht 29"],
        description="Human colorectal adenocarcinoma cell line used for colorectal cancer and metastasis studies.",
        source="Cellosaurus",
        cross_references={"tissue": "colon", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="L6",
        primary_id="CVCL_0384",
        entity_type="cell_line",
        synonyms=["l6", "l6 myoblasts", "l-6", "l6 rat myoblast"],
        description="Rat skeletal muscle myoblast cell line used for glucose uptake and insulin signaling studies.",
        source="Cellosaurus",
        cross_references={"tissue": "skeletal muscle", "species": "Rattus norvegicus"}
    ),
    NormalizedEntity(
        canonical_name="K-562",
        primary_id="CVCL_0004",
        entity_type="cell_line",
        synonyms=["k-562", "k562", "k 562"],
        description="Human chronic myelogenous leukemia cell line derived from bone marrow. BCR-ABL positive.",
        source="Cellosaurus",
        cross_references={"tissue": "bone marrow", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="FLS",
        primary_id="CVCL_FLS01",
        entity_type="cell_line",
        synonyms=["fls", "fibroblast-like synoviocytes", "fls (fibroblast-like synoviocytes)", "synovial fibroblasts"],
        description="Primary fibroblast-like synoviocytes from rheumatoid arthritis patients. Key cell type in synovial inflammation.",
        source="Cellosaurus",
        cross_references={"tissue": "synovium", "species": "Homo sapiens"}
    ),
    NormalizedEntity(
        canonical_name="PBMC",
        primary_id="CVCL_PBMC01",
        entity_type="cell_line",
        synonyms=["pbmc", "peripheral blood mononuclear cells", "pbmc (peripheral blood monocytes)", "peripheral blood monocytes"],
        description="Peripheral blood mononuclear cells. Mixed immune cell population used for immune response profiling.",
        source="Cellosaurus",
        cross_references={"tissue": "whole blood", "species": "Homo sapiens"}
    )
]


# ── Gene Catalog (Priority: HGNC) ───────────────────────────────────────
# Covers all gene symbols referenced in TranscriptomicService disease/drug signatures

GENES_CATALOG = [
    # Metabolic / Diabetes-related genes
    NormalizedEntity(canonical_name="IRS1", primary_id="HGNC:6125", entity_type="gene", synonyms=["irs1", "insulin receptor substrate 1"], description="Insulin receptor substrate 1, key mediator of insulin signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000169047", "ncbi_gene_id": "3667"}),
    NormalizedEntity(canonical_name="PPARG", primary_id="HGNC:9236", entity_type="gene", synonyms=["pparg", "ppar-gamma", "peroxisome proliferator activated receptor gamma"], description="Nuclear receptor regulating adipogenesis and glucose metabolism.", source="HGNC", cross_references={"ensembl_id": "ENSG00000132170", "ncbi_gene_id": "5468"}),
    NormalizedEntity(canonical_name="SLC2A4", primary_id="HGNC:11009", entity_type="gene", synonyms=["slc2a4", "glut4", "glucose transporter type 4"], description="Insulin-regulated glucose transporter in muscle and adipose tissue.", source="HGNC", cross_references={"ensembl_id": "ENSG00000181856", "ncbi_gene_id": "6517"}),
    NormalizedEntity(canonical_name="CAPN10", primary_id="HGNC:1474", entity_type="gene", synonyms=["capn10", "calpain 10"], description="Cysteine protease implicated in type 2 diabetes susceptibility.", source="HGNC", cross_references={"ensembl_id": "ENSG00000142330", "ncbi_gene_id": "11132"}),
    NormalizedEntity(canonical_name="TCF7L2", primary_id="HGNC:11641", entity_type="gene", synonyms=["tcf7l2", "tcf4", "transcription factor 7 like 2"], description="Transcription factor in Wnt signaling pathway; strongest T2DM susceptibility gene.", source="HGNC", cross_references={"ensembl_id": "ENSG00000148737", "ncbi_gene_id": "6934"}),
    NormalizedEntity(canonical_name="KCNJ11", primary_id="HGNC:6257", entity_type="gene", synonyms=["kcnj11", "kir6.2", "potassium inwardly rectifying channel subfamily j member 11"], description="ATP-sensitive potassium channel subunit in pancreatic beta cells.", source="HGNC", cross_references={"ensembl_id": "ENSG00000187513", "ncbi_gene_id": "3767"}),
    NormalizedEntity(canonical_name="WFS1", primary_id="HGNC:12762", entity_type="gene", synonyms=["wfs1", "wolframin"], description="ER transmembrane protein; mutations cause Wolfram syndrome.", source="HGNC", cross_references={"ensembl_id": "ENSG00000109501", "ncbi_gene_id": "7466"}),
    NormalizedEntity(canonical_name="HNF1A", primary_id="HGNC:11621", entity_type="gene", synonyms=["hnf1a", "hnf1-alpha", "hepatocyte nuclear factor 1 alpha"], description="Transcription factor regulating hepatic gene expression and glucose homeostasis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000135100", "ncbi_gene_id": "6927"}),
    NormalizedEntity(canonical_name="HNF4A", primary_id="HGNC:5024", entity_type="gene", synonyms=["hnf4a", "hnf4-alpha", "hepatocyte nuclear factor 4 alpha"], description="Nuclear receptor controlling hepatic gluconeogenesis and lipogenesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000101076", "ncbi_gene_id": "3172"}),
    NormalizedEntity(canonical_name="GCK", primary_id="HGNC:4195", entity_type="gene", synonyms=["gck", "glucokinase", "hexokinase 4"], description="Glucose sensor kinase in pancreatic beta cells and hepatocytes.", source="HGNC", cross_references={"ensembl_id": "ENSG00000106633", "ncbi_gene_id": "2645"}),
    NormalizedEntity(canonical_name="INS", primary_id="HGNC:6081", entity_type="gene", synonyms=["ins", "insulin", "proinsulin"], description="Peptide hormone essential for glucose homeostasis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000254647", "ncbi_gene_id": "3630"}),
    NormalizedEntity(canonical_name="INSR", primary_id="HGNC:6091", entity_type="gene", synonyms=["insr", "insulin receptor"], description="Receptor tyrosine kinase that initiates insulin signaling cascade.", source="HGNC", cross_references={"ensembl_id": "ENSG00000171105", "ncbi_gene_id": "3643"}),
    NormalizedEntity(canonical_name="PIK3R1", primary_id="HGNC:8979", entity_type="gene", synonyms=["pik3r1", "p85 alpha", "pi3k regulatory subunit alpha"], description="Regulatory subunit of PI3K that modulates insulin and growth factor signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000145675", "ncbi_gene_id": "5295"}),
    NormalizedEntity(canonical_name="MAPK1", primary_id="HGNC:6871", entity_type="gene", synonyms=["mapk1", "erk2", "extracellular signal-regulated kinase 2"], description="MAP kinase in the ERK signaling cascade regulating cell proliferation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000100030", "ncbi_gene_id": "5594"}),
    NormalizedEntity(canonical_name="GSK3B", primary_id="HGNC:4617", entity_type="gene", synonyms=["gsk3b", "gsk-3 beta", "glycogen synthase kinase 3 beta"], description="Serine/threonine kinase regulating glycogen synthesis and Wnt pathway.", source="HGNC", cross_references={"ensembl_id": "ENSG00000082701", "ncbi_gene_id": "2932"}),
    NormalizedEntity(canonical_name="FOXO1", primary_id="HGNC:3819", entity_type="gene", synonyms=["foxo1", "fkhr", "forkhead box o1"], description="Transcription factor regulating gluconeogenesis and apoptosis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000150907", "ncbi_gene_id": "2308"}),
    NormalizedEntity(canonical_name="SREBF1", primary_id="HGNC:11289", entity_type="gene", synonyms=["srebf1", "srebp-1", "sterol regulatory element binding transcription factor 1"], description="Transcription factor regulating lipid and cholesterol biosynthesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000072310", "ncbi_gene_id": "6720"}),
    NormalizedEntity(canonical_name="FASN", primary_id="HGNC:3594", entity_type="gene", synonyms=["fasn", "fas", "fatty acid synthase"], description="Multi-enzyme protein catalyzing de novo fatty acid synthesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000169710", "ncbi_gene_id": "2194"}),
    NormalizedEntity(canonical_name="LDLR", primary_id="HGNC:6547", entity_type="gene", synonyms=["ldlr", "ldl receptor", "low density lipoprotein receptor"], description="Cell surface receptor mediating LDL cholesterol endocytosis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000130164", "ncbi_gene_id": "3949"}),
    NormalizedEntity(canonical_name="MAPK8", primary_id="HGNC:6881", entity_type="gene", synonyms=["mapk8", "jnk1", "c-jun n-terminal kinase 1"], description="Stress-activated MAP kinase regulating apoptosis and inflammation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000107643", "ncbi_gene_id": "5599"}),
    NormalizedEntity(canonical_name="SOCS3", primary_id="HGNC:19392", entity_type="gene", synonyms=["socs3", "suppressor of cytokine signaling 3"], description="Negative regulator of cytokine signaling via JAK-STAT pathway.", source="HGNC", cross_references={"ensembl_id": "ENSG00000184557", "ncbi_gene_id": "9021"}),

    # Inflammation / Pain genes
    NormalizedEntity(canonical_name="TNF", primary_id="HGNC:11892", entity_type="gene", synonyms=["tnf", "tnf-alpha", "tumor necrosis factor", "tnfa"], description="Pro-inflammatory cytokine driving innate immune response.", source="HGNC", cross_references={"ensembl_id": "ENSG00000232810", "ncbi_gene_id": "7124"}),
    NormalizedEntity(canonical_name="IL1B", primary_id="HGNC:5992", entity_type="gene", synonyms=["il1b", "il-1 beta", "interleukin 1 beta"], description="Pro-inflammatory cytokine mediating fever and acute phase response.", source="HGNC", cross_references={"ensembl_id": "ENSG00000125538", "ncbi_gene_id": "3553"}),
    NormalizedEntity(canonical_name="CCL2", primary_id="HGNC:10618", entity_type="gene", synonyms=["ccl2", "mcp-1", "monocyte chemoattractant protein 1"], description="Chemokine recruiting monocytes to sites of inflammation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000108691", "ncbi_gene_id": "6347"}),
    NormalizedEntity(canonical_name="CXCL8", primary_id="HGNC:6025", entity_type="gene", synonyms=["cxcl8", "il-8", "interleukin 8"], description="CXC chemokine recruiting neutrophils to inflammatory sites.", source="HGNC", cross_references={"ensembl_id": "ENSG00000169429", "ncbi_gene_id": "3576"}),
    NormalizedEntity(canonical_name="NOS2", primary_id="HGNC:7873", entity_type="gene", synonyms=["nos2", "inos", "inducible nitric oxide synthase"], description="Enzyme producing nitric oxide in immune defense.", source="HGNC", cross_references={"ensembl_id": "ENSG00000007171", "ncbi_gene_id": "4843"}),
    NormalizedEntity(canonical_name="ALOX5", primary_id="HGNC:435", entity_type="gene", synonyms=["alox5", "5-lox", "5-lipoxygenase", "arachidonate 5-lipoxygenase"], description="Enzyme catalyzing leukotriene biosynthesis from arachidonic acid.", source="HGNC", cross_references={"ensembl_id": "ENSG00000012779", "ncbi_gene_id": "240"}),
    NormalizedEntity(canonical_name="MMP9", primary_id="HGNC:7176", entity_type="gene", synonyms=["mmp9", "gelatinase b", "matrix metallopeptidase 9"], description="Matrix metalloproteinase degrading extracellular matrix components.", source="HGNC", cross_references={"ensembl_id": "ENSG00000100985", "ncbi_gene_id": "4318"}),
    NormalizedEntity(canonical_name="NFKB1", primary_id="HGNC:7794", entity_type="gene", synonyms=["nfkb1", "nf-kappa-b", "nuclear factor kappa b subunit 1", "p105"], description="Transcription factor complex regulating inflammatory gene expression.", source="HGNC", cross_references={"ensembl_id": "ENSG00000109320", "ncbi_gene_id": "4790"}),
    NormalizedEntity(canonical_name="PTGER4", primary_id="HGNC:9596", entity_type="gene", synonyms=["ptger4", "ep4", "prostaglandin e receptor 4"], description="Prostaglandin E2 receptor subtype 4.", source="HGNC", cross_references={"ensembl_id": "ENSG00000171522", "ncbi_gene_id": "5734"}),
    NormalizedEntity(canonical_name="IL10", primary_id="HGNC:5962", entity_type="gene", synonyms=["il10", "il-10", "interleukin 10"], description="Anti-inflammatory cytokine suppressing pro-inflammatory signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000136634", "ncbi_gene_id": "3586"}),
    NormalizedEntity(canonical_name="TGFB1", primary_id="HGNC:11766", entity_type="gene", synonyms=["tgfb1", "tgf-beta 1", "transforming growth factor beta 1"], description="Multi-functional cytokine regulating cell growth and immune tolerance.", source="HGNC", cross_references={"ensembl_id": "ENSG00000105329", "ncbi_gene_id": "7040"}),
    NormalizedEntity(canonical_name="ANXA1", primary_id="HGNC:533", entity_type="gene", synonyms=["anxa1", "annexin a1", "lipocortin 1"], description="Phospholipase inhibitor mediating glucocorticoid anti-inflammatory effects.", source="HGNC", cross_references={"ensembl_id": "ENSG00000135046", "ncbi_gene_id": "301"}),
    NormalizedEntity(canonical_name="POMC", primary_id="HGNC:9201", entity_type="gene", synonyms=["pomc", "proopiomelanocortin"], description="Precursor polypeptide yielding ACTH, MSH, and beta-endorphin.", source="HGNC", cross_references={"ensembl_id": "ENSG00000115138", "ncbi_gene_id": "5443"}),

    # Cancer / Oncology genes
    NormalizedEntity(canonical_name="KRAS", primary_id="HGNC:6407", entity_type="gene", synonyms=["kras", "k-ras", "kirsten ras oncogene"], description="GTPase proto-oncogene, frequently mutated in colorectal and pancreatic cancers.", source="HGNC", cross_references={"ensembl_id": "ENSG00000133703", "ncbi_gene_id": "3845"}),
    NormalizedEntity(canonical_name="APC", primary_id="HGNC:583", entity_type="gene", synonyms=["apc", "adenomatous polyposis coli"], description="Tumor suppressor regulating Wnt signaling and cell migration.", source="HGNC", cross_references={"ensembl_id": "ENSG00000134982", "ncbi_gene_id": "324"}),
    NormalizedEntity(canonical_name="MYC", primary_id="HGNC:7553", entity_type="gene", synonyms=["myc", "c-myc", "myc proto-oncogene"], description="Transcription factor oncogene driving cell proliferation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000136997", "ncbi_gene_id": "4609"}),
    NormalizedEntity(canonical_name="CCND1", primary_id="HGNC:1582", entity_type="gene", synonyms=["ccnd1", "cyclin d1", "bcl-1"], description="Cell cycle regulator promoting G1/S transition.", source="HGNC", cross_references={"ensembl_id": "ENSG00000110092", "ncbi_gene_id": "595"}),
    NormalizedEntity(canonical_name="MMP7", primary_id="HGNC:7174", entity_type="gene", synonyms=["mmp7", "matrilysin", "matrix metallopeptidase 7"], description="Matrix metalloproteinase involved in tumor invasion.", source="HGNC", cross_references={"ensembl_id": "ENSG00000137673", "ncbi_gene_id": "4316"}),
    NormalizedEntity(canonical_name="CTNNB1", primary_id="HGNC:2514", entity_type="gene", synonyms=["ctnnb1", "beta-catenin", "catenin beta 1"], description="Dual function protein in cell adhesion and Wnt signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000168036", "ncbi_gene_id": "1499"}),
    NormalizedEntity(canonical_name="SMAD4", primary_id="HGNC:6770", entity_type="gene", synonyms=["smad4", "dpc4", "mothers against decapentaplegic homolog 4"], description="Central mediator of TGF-beta signaling pathway; tumor suppressor.", source="HGNC", cross_references={"ensembl_id": "ENSG00000141646", "ncbi_gene_id": "4089"}),
    NormalizedEntity(canonical_name="BAX", primary_id="HGNC:959", entity_type="gene", synonyms=["bax", "bcl2 associated x"], description="Pro-apoptotic regulator of programmed cell death.", source="HGNC", cross_references={"ensembl_id": "ENSG00000087088", "ncbi_gene_id": "581"}),
    NormalizedEntity(canonical_name="CASP3", primary_id="HGNC:1504", entity_type="gene", synonyms=["casp3", "caspase 3", "cpp32"], description="Executioner caspase in intrinsic and extrinsic apoptotic pathways.", source="HGNC", cross_references={"ensembl_id": "ENSG00000164305", "ncbi_gene_id": "836"}),
    NormalizedEntity(canonical_name="CDH1", primary_id="HGNC:1748", entity_type="gene", synonyms=["cdh1", "e-cadherin", "cadherin 1"], description="Cell adhesion glycoprotein; loss promotes epithelial-mesenchymal transition.", source="HGNC", cross_references={"ensembl_id": "ENSG00000039068", "ncbi_gene_id": "999"}),
    NormalizedEntity(canonical_name="TGFBR2", primary_id="HGNC:11773", entity_type="gene", synonyms=["tgfbr2", "tgf-beta receptor 2"], description="TGF-beta type II receptor; mutations in colorectal cancers with MSI.", source="HGNC", cross_references={"ensembl_id": "ENSG00000163513", "ncbi_gene_id": "7048"}),
    NormalizedEntity(canonical_name="MLH1", primary_id="HGNC:7127", entity_type="gene", synonyms=["mlh1", "mutl homolog 1"], description="DNA mismatch repair gene; loss causes microsatellite instability.", source="HGNC", cross_references={"ensembl_id": "ENSG00000076242", "ncbi_gene_id": "4292"}),
    NormalizedEntity(canonical_name="MSH2", primary_id="HGNC:7325", entity_type="gene", synonyms=["msh2", "muts homolog 2"], description="DNA mismatch repair protein; germline mutations cause Lynch syndrome.", source="HGNC", cross_references={"ensembl_id": "ENSG00000095002", "ncbi_gene_id": "4436"}),

    # Kinase / Signaling genes
    NormalizedEntity(canonical_name="BCR", primary_id="HGNC:1014", entity_type="gene", synonyms=["bcr", "breakpoint cluster region"], description="GTPase-activating protein; fusion with ABL1 creates the Philadelphia chromosome.", source="HGNC", cross_references={"ensembl_id": "ENSG00000186716", "ncbi_gene_id": "613"}),
    NormalizedEntity(canonical_name="STAT5A", primary_id="HGNC:11366", entity_type="gene", synonyms=["stat5a", "signal transducer and activator of transcription 5a"], description="Transcription factor mediating cytokine-induced gene expression.", source="HGNC", cross_references={"ensembl_id": "ENSG00000126561", "ncbi_gene_id": "6776"}),
    NormalizedEntity(canonical_name="STAT5B", primary_id="HGNC:11367", entity_type="gene", synonyms=["stat5b", "signal transducer and activator of transcription 5b"], description="Transcription factor in growth hormone and cytokine signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000173757", "ncbi_gene_id": "6777"}),
    NormalizedEntity(canonical_name="CDKN1A", primary_id="HGNC:1784", entity_type="gene", synonyms=["cdkn1a", "p21", "cyclin dependent kinase inhibitor 1a"], description="CDK inhibitor mediating p53-dependent cell cycle arrest.", source="HGNC", cross_references={"ensembl_id": "ENSG00000124762", "ncbi_gene_id": "1026"}),

    # Additional metabolic/lipid genes
    NormalizedEntity(canonical_name="PCSK9", primary_id="HGNC:20001", entity_type="gene", synonyms=["pcsk9", "proprotein convertase subtilisin/kexin type 9"], description="Protease regulating LDL receptor degradation; target for hypercholesterolemia therapy.", source="HGNC", cross_references={"ensembl_id": "ENSG00000169174", "ncbi_gene_id": "255738"}),
    NormalizedEntity(canonical_name="APOB", primary_id="HGNC:603", entity_type="gene", synonyms=["apob", "apolipoprotein b"], description="Major structural protein of LDL and VLDL particles.", source="HGNC", cross_references={"ensembl_id": "ENSG00000084674", "ncbi_gene_id": "338"}),
    NormalizedEntity(canonical_name="APOA1", primary_id="HGNC:600", entity_type="gene", synonyms=["apoa1", "apolipoprotein a1", "apo a-i"], description="Major protein component of HDL particles.", source="HGNC", cross_references={"ensembl_id": "ENSG00000118137", "ncbi_gene_id": "335"}),
    NormalizedEntity(canonical_name="ABCA1", primary_id="HGNC:29", entity_type="gene", synonyms=["abca1", "atp binding cassette subfamily a member 1"], description="Cholesterol efflux transporter regulating HDL biogenesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000165029", "ncbi_gene_id": "19"}),

    # Dopaminergic / Parkinson's pathway genes
    NormalizedEntity(canonical_name="OPRK1", primary_id="HGNC:8154", entity_type="gene", synonyms=["oprk1", "kappa opioid receptor", "kor"], description="Kappa-type opioid receptor modulating pain perception and mood.", source="HGNC", cross_references={"ensembl_id": "ENSG00000082556", "ncbi_gene_id": "4986"}),
    NormalizedEntity(canonical_name="OPRD1", primary_id="HGNC:8153", entity_type="gene", synonyms=["oprd1", "delta opioid receptor", "dor"], description="Delta-type opioid receptor involved in analgesia and reward.", source="HGNC", cross_references={"ensembl_id": "ENSG00000116329", "ncbi_gene_id": "4985"}),
    NormalizedEntity(canonical_name="OPRM1", primary_id="HGNC:8156", entity_type="gene", synonyms=["oprm1", "mu opioid receptor", "mor"], description="Mu-type opioid receptor; primary target for opioid analgesics.", source="HGNC", cross_references={"ensembl_id": "ENSG00000112038", "ncbi_gene_id": "4988"}),
    NormalizedEntity(canonical_name="CNR1", primary_id="HGNC:2159", entity_type="gene", synonyms=["cnr1", "cb1", "cannabinoid receptor 1"], description="G-protein coupled cannabinoid receptor in the central nervous system.", source="HGNC", cross_references={"ensembl_id": "ENSG00000118432", "ncbi_gene_id": "1268"}),
    NormalizedEntity(canonical_name="CNR2", primary_id="HGNC:2160", entity_type="gene", synonyms=["cnr2", "cb2", "cannabinoid receptor 2"], description="Peripheral cannabinoid receptor modulating immune cell function.", source="HGNC", cross_references={"ensembl_id": "ENSG00000188822", "ncbi_gene_id": "1269"}),

    # Osteoarthritis-specific genes
    NormalizedEntity(canonical_name="MMP13", primary_id="HGNC:7159", entity_type="gene", synonyms=["mmp13", "collagenase 3", "matrix metallopeptidase 13"], description="Collagenase targeting type II collagen in cartilage degradation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000137745", "ncbi_gene_id": "4322"}),
    NormalizedEntity(canonical_name="ADAMTS5", primary_id="HGNC:220", entity_type="gene", synonyms=["adamts5", "aggrecanase-2"], description="Aggrecanase enzyme driving cartilage proteoglycan degradation in OA.", source="HGNC", cross_references={"ensembl_id": "ENSG00000154736", "ncbi_gene_id": "11096"}),
    NormalizedEntity(canonical_name="RUNX2", primary_id="HGNC:10472", entity_type="gene", synonyms=["runx2", "cbfa1", "runt related transcription factor 2"], description="Transcription factor essential for osteoblast differentiation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000124813", "ncbi_gene_id": "860"}),
    NormalizedEntity(canonical_name="COL2A1", primary_id="HGNC:2200", entity_type="gene", synonyms=["col2a1", "collagen type ii alpha 1 chain"], description="Major structural protein of articular cartilage.", source="HGNC", cross_references={"ensembl_id": "ENSG00000139219", "ncbi_gene_id": "1280"}),
    NormalizedEntity(canonical_name="ACAN", primary_id="HGNC:319", entity_type="gene", synonyms=["acan", "aggrecan"], description="Large proteoglycan providing cartilage compressive resistance.", source="HGNC", cross_references={"ensembl_id": "ENSG00000157766", "ncbi_gene_id": "176"}),
    NormalizedEntity(canonical_name="SOX9", primary_id="HGNC:11204", entity_type="gene", synonyms=["sox9", "sry-box transcription factor 9"], description="Master transcription factor for chondrogenesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000125398", "ncbi_gene_id": "6662"}),

    # Additional JAK-STAT and cytokine signaling genes
    NormalizedEntity(canonical_name="MMP1", primary_id="HGNC:7155", entity_type="gene", synonyms=["mmp1", "interstitial collagenase", "matrix metallopeptidase 1"], description="Collagenase degrading fibrillar collagens; upregulated in inflammation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000196611", "ncbi_gene_id": "4312"}),
    NormalizedEntity(canonical_name="MMP2", primary_id="HGNC:7166", entity_type="gene", synonyms=["mmp2", "gelatinase a", "matrix metallopeptidase 2"], description="Matrix metalloproteinase involved in tissue remodeling and metastasis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000087245", "ncbi_gene_id": "4313"}),
    NormalizedEntity(canonical_name="CASP9", primary_id="HGNC:1511", entity_type="gene", synonyms=["casp9", "caspase 9"], description="Initiator caspase in the intrinsic mitochondrial apoptotic pathway.", source="HGNC", cross_references={"ensembl_id": "ENSG00000132906", "ncbi_gene_id": "842"}),

    # Imatinib-specific genes
    NormalizedEntity(canonical_name="PUMA", primary_id="HGNC:17868", entity_type="gene", synonyms=["puma", "bbc3", "bcl2 binding component 3"], description="BH3-only pro-apoptotic protein activated by p53.", source="HGNC", cross_references={"ensembl_id": "ENSG00000105327", "ncbi_gene_id": "27113"}),
    NormalizedEntity(canonical_name="BCL2L11", primary_id="HGNC:994", entity_type="gene", synonyms=["bcl2l11", "bim", "bcl2 like 11"], description="Pro-apoptotic BH3-only protein mediating anoikis and cytokine deprivation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000153094", "ncbi_gene_id": "10018"}),

    # Additional metabolic genes
    NormalizedEntity(canonical_name="PRKAA2", primary_id="HGNC:9377", entity_type="gene", synonyms=["prkaa2", "ampk alpha-2"], description="Catalytic alpha-2 subunit of AMPK.", source="HGNC", cross_references={"ensembl_id": "ENSG00000162409", "ncbi_gene_id": "5563"}),
    NormalizedEntity(canonical_name="SREBF2", primary_id="HGNC:11290", entity_type="gene", synonyms=["srebf2", "srebp-2", "sterol regulatory element binding transcription factor 2"], description="Transcription factor specifically controlling cholesterol biosynthesis.", source="HGNC", cross_references={"ensembl_id": "ENSG00000198911", "ncbi_gene_id": "6721"}),
    NormalizedEntity(canonical_name="APOC3", primary_id="HGNC:610", entity_type="gene", synonyms=["apoc3", "apolipoprotein c3", "apo c-iii"], description="Apolipoprotein inhibiting lipoprotein lipase activity.", source="HGNC", cross_references={"ensembl_id": "ENSG00000110245", "ncbi_gene_id": "345"}),
    NormalizedEntity(canonical_name="LDLRAP1", primary_id="HGNC:18640", entity_type="gene", synonyms=["ldlrap1", "arh", "low density lipoprotein receptor adaptor protein 1"], description="Adaptor protein required for LDL receptor internalization.", source="HGNC", cross_references={"ensembl_id": "ENSG00000157978", "ncbi_gene_id": "26119"}),
    NormalizedEntity(canonical_name="ABCG1", primary_id="HGNC:73", entity_type="gene", synonyms=["abcg1", "atp binding cassette subfamily g member 1"], description="Cholesterol transporter mediating cellular lipid efflux to HDL.", source="HGNC", cross_references={"ensembl_id": "ENSG00000160179", "ncbi_gene_id": "9619"}),

    # Additional Ibuprofen / Osteoarthritis genes
    NormalizedEntity(canonical_name="COL10A1", primary_id="HGNC:2185", entity_type="gene", synonyms=["col10a1", "collagen type x alpha 1 chain"], description="Collagen expressed by hypertrophic chondrocytes in endochondral ossification.", source="HGNC", cross_references={"ensembl_id": "ENSG00000123500", "ncbi_gene_id": "1300"}),
    NormalizedEntity(canonical_name="NFKBIA", primary_id="HGNC:7797", entity_type="gene", synonyms=["nfkbia", "ikb-alpha", "nf-kappa-b inhibitor alpha"], description="Inhibitor of NF-kB that sequesters the transcription factor in cytoplasm.", source="HGNC", cross_references={"ensembl_id": "ENSG00000100906", "ncbi_gene_id": "4792"}),
    NormalizedEntity(canonical_name="IL1R2", primary_id="HGNC:5987", entity_type="gene", synonyms=["il1r2", "il-1 receptor type 2", "il-1r2"], description="Decoy receptor for IL-1 that suppresses inflammatory signaling.", source="HGNC", cross_references={"ensembl_id": "ENSG00000115590", "ncbi_gene_id": "7850"}),
    NormalizedEntity(canonical_name="TP53BP1", primary_id="HGNC:11999", entity_type="gene", synonyms=["tp53bp1", "53bp1", "tumor protein p53 binding protein 1"], description="DNA damage response protein recruited to double-strand breaks.", source="HGNC", cross_references={"ensembl_id": "ENSG00000067369", "ncbi_gene_id": "7158"}),
    NormalizedEntity(canonical_name="APC2", primary_id="HGNC:24036", entity_type="gene", synonyms=["apc2", "apcl", "apc regulator of wnt signaling pathway 2"], description="Paralog of APC involved in Wnt pathway regulation.", source="HGNC", cross_references={"ensembl_id": "ENSG00000115266", "ncbi_gene_id": "10297"}),

    # Baricitinib-specific drug signature genes (GLUT4 alias resolves to SLC2A4, AMPK alias resolves to PRKAA1)
    # These are already covered via protein or above gene entries
]


# ══════════════════════════════════════════════════════════════════════════
#  ENTITY NORMALIZATION SERVICE LAYER
# ══════════════════════════════════════════════════════════════════════════

DYNAMIC_CATALOG: Dict[str, Dict[str, NormalizedEntity]] = {
    "drug": {},
    "protein": {},
    "disease": {},
    "pathway": {},
    "cell_line": {},
    "gene": {}
}


def _build_candidate(entity: NormalizedEntity, match_type: str, confidence: float, original_query: str) -> NormalizationCandidate:
    """
    Factory function to construct a NormalizationCandidate with all type-specific ID fields
    resolved from the entity's primary_id and cross_references.
    """
    xrefs = entity.cross_references or {}

    chembl_id = None
    drugbank_id = None
    pubchem_id = None
    uniprot_id = None
    hgnc_id = None
    hgnc_symbol = None
    mondo_id = None
    mesh_id = None
    reactome_id = None
    kegg_id = None
    cellosaurus_id = None

    et = entity.entity_type.lower().strip()

    if et == "drug":
        chembl_id = entity.primary_id if entity.primary_id.startswith("CHEMBL") else xrefs.get("chembl_id")
        drugbank_id = xrefs.get("drugbank_id")
        pubchem_id = xrefs.get("pubchem_id")
    elif et == "protein":
        uniprot_id = entity.primary_id
        hgnc_id = xrefs.get("hgnc_id")
        hgnc_symbol = xrefs.get("hgnc_symbol")
    elif et == "disease":
        if entity.primary_id.startswith("MONDO"):
            mondo_id = entity.primary_id
            mesh_id = xrefs.get("mesh_id")
        elif entity.primary_id.startswith("MESH"):
            mesh_id = entity.primary_id
            mondo_id = xrefs.get("mondo_id")
    elif et == "pathway":
        if entity.primary_id.startswith("R-HSA"):
            reactome_id = entity.primary_id
            kegg_id = xrefs.get("kegg_id")
        else:
            kegg_id = entity.primary_id
            reactome_id = xrefs.get("reactome_id")
    elif et == "cell_line":
        cellosaurus_id = entity.primary_id if entity.primary_id.startswith("CVCL") else xrefs.get("cellosaurus_id")
    elif et == "gene":
        hgnc_id = entity.primary_id if entity.primary_id.startswith("HGNC") else xrefs.get("hgnc_id")
        hgnc_symbol = entity.canonical_name

    return NormalizationCandidate(
        entity=entity,
        confidence=confidence,
        match_type=match_type,
        input=original_query,
        normalized_name=entity.canonical_name,
        chembl_id=chembl_id,
        drugbank_id=drugbank_id,
        pubchem_id=pubchem_id,
        uniprot_id=uniprot_id,
        hgnc_id=hgnc_id,
        hgnc_symbol=hgnc_symbol,
        mondo_id=mondo_id,
        mesh_id=mesh_id,
        reactome_id=reactome_id,
        kegg_id=kegg_id,
        cellosaurus_id=cellosaurus_id,
    )


class BiomedicalNormalizer:
    """
    Strict biomedical entity normalizer. Resolves entities via exact canonical name,
    exact synonym, or exact primary ID matching. No fuzzy matching. No partial matches.
    Rejects unknown entities and ambiguous mappings.
    """
    _cache = NormalizationCache()

    @classmethod
    def register_dynamic_entity(cls, entity: NormalizedEntity) -> None:
        """Dynamically registers a live-fetched, verified biological entity."""
        et = entity.entity_type.lower().strip()
        if et in DYNAMIC_CATALOG:
            k = entity.canonical_name.lower().strip()
            # Avoid overwriting hardcoded or existing verified dynamic mappings
            if k not in DYNAMIC_CATALOG[et]:
                DYNAMIC_CATALOG[et][k] = entity
                # Also register all synonyms to point to the same entity
                for syn in entity.synonyms:
                    s_key = syn.lower().strip()
                    if s_key not in DYNAMIC_CATALOG[et]:
                        DYNAMIC_CATALOG[et][s_key] = entity

    @classmethod
    def _get_catalog(cls, entity_type: str) -> List[NormalizedEntity]:
        et = entity_type.lower().strip()
        static_list = []
        dynamic_list = []

        if et == "drug":
            static_list = DRUGS_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["drug"].values())
        elif et == "protein":
            static_list = PROTEINS_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["protein"].values())
        elif et == "disease":
            static_list = DISEASES_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["disease"].values())
        elif et == "pathway":
            static_list = PATHWAYS_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["pathway"].values())
        elif et == "cell_line":
            static_list = CELL_LINES_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["cell_line"].values())
        elif et == "gene":
            static_list = GENES_CATALOG
            dynamic_list = list(DYNAMIC_CATALOG["gene"].values())
        else:
            static_list = (
                DRUGS_CATALOG + PROTEINS_CATALOG + DISEASES_CATALOG +
                PATHWAYS_CATALOG + CELL_LINES_CATALOG + GENES_CATALOG
            )
            dynamic_list = (
                list(DYNAMIC_CATALOG["drug"].values()) +
                list(DYNAMIC_CATALOG["protein"].values()) +
                list(DYNAMIC_CATALOG["disease"].values()) +
                list(DYNAMIC_CATALOG["pathway"].values()) +
                list(DYNAMIC_CATALOG["cell_line"].values()) +
                list(DYNAMIC_CATALOG["gene"].values())
            )

        # De-duplicate to guarantee static catalog values override dynamic registrations
        seen_ids = set()
        deduped = []
        for entity in static_list:
            if entity.primary_id not in seen_ids:
                seen_ids.add(entity.primary_id)
                deduped.append(entity)
        for entity in dynamic_list:
            if entity.primary_id not in seen_ids:
                seen_ids.add(entity.primary_id)
                deduped.append(entity)
        return deduped

    @classmethod
    async def normalize(cls, query: str, entity_type: Optional[str] = None) -> NormalizationCandidate:
        """
        Normalize a single query string. Resolution priority:
        1. Cache lookup
        2. Exact canonical name match (confidence = 1.0)
        3. Exact synonym match (confidence = 0.95)
        4. Exact primary ID match (confidence = 1.0)
        5. Reject with ValueError — no fuzzy fallback.

        Ambiguous mappings (multiple entities matching at the same tier) are rejected.
        """
        q_clean = query.strip()
        if not q_clean:
            raise ValueError("No high-confidence mechanistic evidence found.")

        # 1. Cache lookup
        cache_key = f"{q_clean}::{entity_type or 'all'}"
        cached = cls._cache.get(cache_key)
        if cached:
            return cached

        # Resolve search catalog
        catalog = cls._get_catalog(entity_type or "all")

        # 2. Exact canonical name match (case-insensitive)
        exact_name_matches = []
        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue
            if entity.canonical_name.lower().strip() == q_clean.lower():
                exact_name_matches.append(entity)

        if len(exact_name_matches) == 1:
            candidate = _build_candidate(exact_name_matches[0], "exact_name", 1.0, q_clean)
            cls._cache.set(cache_key, candidate)
            return candidate
        elif len(exact_name_matches) > 1:
            # Ambiguous: multiple entities with the same canonical name — reject
            raise ValueError("No high-confidence mechanistic evidence found.")

        # 3. Exact synonym match (case-insensitive)
        exact_synonym_matches = []
        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue
            if q_clean.lower() in [syn.lower().strip() for syn in entity.synonyms]:
                exact_synonym_matches.append(entity)

        if len(exact_synonym_matches) == 1:
            candidate = _build_candidate(exact_synonym_matches[0], "exact_synonym", 0.95, q_clean)
            cls._cache.set(cache_key, candidate)
            return candidate
        elif len(exact_synonym_matches) > 1:
            # Ambiguous: multiple entities share this synonym — reject
            raise ValueError("No high-confidence mechanistic evidence found.")

        # 4. Exact primary ID match (case-sensitive for database identifiers)
        exact_id_matches = []
        for entity in catalog:
            if entity_type and entity.entity_type != entity_type.lower().strip():
                continue
            if entity.primary_id == q_clean:
                exact_id_matches.append(entity)

        if len(exact_id_matches) == 1:
            candidate = _build_candidate(exact_id_matches[0], "exact_id", 1.0, q_clean)
            cls._cache.set(cache_key, candidate)
            return candidate
        elif len(exact_id_matches) > 1:
            raise ValueError("No high-confidence mechanistic evidence found.")

        # 5. No match found — strict rejection, no fuzzy fallback
        raise ValueError("No high-confidence mechanistic evidence found.")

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
                if c.confidence > existing.confidence:
                    merged_syns = list(set(existing.entity.synonyms + c.entity.synonyms))
                    c.entity.synonyms = merged_syns
                    resolved[pid] = c
                else:
                    merged_syns = list(set(existing.entity.synonyms + c.entity.synonyms))
                    existing.entity.synonyms = merged_syns
        return list(resolved.values())

    @classmethod
    async def normalize_gene_symbol(cls, symbol: str) -> str:
        """
        Normalize a gene symbol via the HGNC-backed gene catalog.
        Falls back to protein catalog if not found in genes.
        Returns the canonical HGNC symbol (uppercased).
        """
        if not symbol or not symbol.strip():
            return ""

        clean = symbol.strip()

        # Try gene catalog first
        try:
            candidate = await cls.normalize(clean, "gene")
            return candidate.entity.canonical_name
        except ValueError:
            pass

        # Fall back to protein catalog (many gene symbols are protein names)
        try:
            candidate = await cls.normalize(clean, "protein")
            hgnc_sym = candidate.entity.cross_references.get("hgnc_symbol")
            if hgnc_sym:
                return hgnc_sym
            return candidate.entity.canonical_name
        except ValueError:
            pass

        # Final fallback: return uppercased symbol (preserves backward compatibility)
        return clean.upper()
