"""
Comprehensive test suite for the rebuilt BiomedicalNormalizer entity normalization engine.

Tests strict matching semantics: exact name, exact synonym, exact ID — with
ambiguity rejection, fuzzy matching removal, and new entity types (cell_line, gene).
"""
import pytest
import asyncio
from backend.app.services.normalization_service import (
    BiomedicalNormalizer,
    NormalizedEntity,
    NormalizationCandidate,
    NormalizeBatchRequest,
    NormalizeBatchResponse,
    DRUGS_CATALOG,
    PROTEINS_CATALOG,
    DISEASES_CATALOG,
    PATHWAYS_CATALOG,
    CELL_LINES_CATALOG,
    GENES_CATALOG,
    DYNAMIC_CATALOG,
    _build_candidate,
)


# ── Helper to run async tests ────────────────────────────────────────────

def run(coro):
    """Helper to run async coroutines in sync test functions."""
    return asyncio.run(coro)


# ══════════════════════════════════════════════════════════════════════════
#  1. EXACT DRUG NORMALIZATION
# ══════════════════════════════════════════════════════════════════════════

def test_exact_drug_normalization():
    """Baricitinib must resolve to CHEMBL3137343 with confidence 1.0."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("Baricitinib", "drug"))
    assert result.normalized_name == "Baricitinib"
    assert result.chembl_id == "CHEMBL3137343"
    assert result.confidence == 1.0
    assert result.match_type == "exact_name"
    assert result.entity.source == "ChEMBL"
    assert result.input == "Baricitinib"


# ══════════════════════════════════════════════════════════════════════════
#  2. SYNONYM DRUG NORMALIZATION
# ══════════════════════════════════════════════════════════════════════════

def test_synonym_drug_normalization():
    """'olumiant' (synonym) must resolve to Baricitinib with confidence 0.95."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("olumiant", "drug"))
    assert result.normalized_name == "Baricitinib"
    assert result.chembl_id == "CHEMBL3137343"
    assert result.confidence == 0.95
    assert result.match_type == "exact_synonym"


# ══════════════════════════════════════════════════════════════════════════
#  3. EXACT PRIMARY ID MATCH
# ══════════════════════════════════════════════════════════════════════════

def test_exact_id_match():
    """Querying 'CHEMBL25' (primary ID) must resolve to Aspirin."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("CHEMBL25", "drug"))
    assert result.normalized_name == "Aspirin"
    assert result.chembl_id == "CHEMBL25"
    assert result.confidence == 1.0
    assert result.match_type == "exact_id"


# ══════════════════════════════════════════════════════════════════════════
#  4. UNKNOWN ENTITY REJECTION
# ══════════════════════════════════════════════════════════════════════════

def test_unknown_entity_rejected():
    """A completely unknown entity must raise ValueError."""
    BiomedicalNormalizer._cache.clear()
    with pytest.raises(ValueError, match="No high-confidence mechanistic evidence found."):
        run(BiomedicalNormalizer.normalize("XYZ123FakeDrug", "drug"))


# ══════════════════════════════════════════════════════════════════════════
#  5. FUZZY MATCHING REMOVED
# ══════════════════════════════════════════════════════════════════════════

def test_fuzzy_matching_removed():
    """'Metforzin' (misspelling) must NOT silently resolve to Metformin. Must raise ValueError."""
    BiomedicalNormalizer._cache.clear()
    with pytest.raises(ValueError, match="No high-confidence mechanistic evidence found."):
        run(BiomedicalNormalizer.normalize("Metforzin", "drug"))


# ══════════════════════════════════════════════════════════════════════════
#  6. CELL LINE NORMALIZATION
# ══════════════════════════════════════════════════════════════════════════

def test_cell_line_normalization():
    """'HepG2' must resolve to Cellosaurus CVCL_0027."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("HepG2", "cell_line"))
    assert result.normalized_name == "HepG2"
    assert result.cellosaurus_id == "CVCL_0027"
    assert result.confidence == 1.0
    assert result.entity.entity_type == "cell_line"


# ══════════════════════════════════════════════════════════════════════════
#  7. GENE SYMBOL NORMALIZATION
# ══════════════════════════════════════════════════════════════════════════

def test_gene_symbol_normalization():
    """'EGFR' must resolve as a protein entity with HGNC cross-reference."""
    BiomedicalNormalizer._cache.clear()
    # EGFR is in the protein catalog, not gene catalog
    result = run(BiomedicalNormalizer.normalize("egfr", "protein"))
    assert "EGFR" in result.normalized_name
    assert result.hgnc_symbol == "EGFR"
    assert result.uniprot_id == "P00533"


def test_gene_catalog_normalization():
    """'KRAS' must resolve from the gene catalog."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("KRAS", "gene"))
    assert result.normalized_name == "KRAS"
    assert result.hgnc_id == "HGNC:6407"
    assert result.confidence == 1.0
    assert result.entity.entity_type == "gene"


# ══════════════════════════════════════════════════════════════════════════
#  8. AMBIGUOUS MAPPING REJECTION
# ══════════════════════════════════════════════════════════════════════════

def test_ambiguous_mapping_rejected():
    """If we register two dynamic entities with the same synonym, it must reject."""
    BiomedicalNormalizer._cache.clear()

    # Register two different entities with the same synonym 'ambig_test_syn'
    entity_a = NormalizedEntity(
        canonical_name="EntityA_Ambig",
        primary_id="TEST_A_001",
        entity_type="drug",
        synonyms=["ambig_test_syn"],
        description="Test entity A",
        source="ChEMBL"
    )
    entity_b = NormalizedEntity(
        canonical_name="EntityB_Ambig",
        primary_id="TEST_B_002",
        entity_type="drug",
        synonyms=["ambig_test_syn"],
        description="Test entity B",
        source="ChEMBL"
    )
    # Force both into dynamic catalog bypassing the dedup guard
    DYNAMIC_CATALOG["drug"]["entitya_ambig"] = entity_a
    DYNAMIC_CATALOG["drug"]["entityb_ambig"] = entity_b

    with pytest.raises(ValueError, match="No high-confidence mechanistic evidence found."):
        run(BiomedicalNormalizer.normalize("ambig_test_syn", "drug"))

    # Clean up test registrations
    DYNAMIC_CATALOG["drug"].pop("entitya_ambig", None)
    DYNAMIC_CATALOG["drug"].pop("entityb_ambig", None)
    # Also remove synonym key registrations if they snuck in
    DYNAMIC_CATALOG["drug"].pop("ambig_test_syn", None)


# ══════════════════════════════════════════════════════════════════════════
#  9. OUTPUT FORMAT COMPLIANCE
# ══════════════════════════════════════════════════════════════════════════

def test_output_format_compliance():
    """Output must contain: input, normalized_name, chembl_id, source, confidence."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("Baricitinib", "drug"))

    # Must have required fields
    assert hasattr(result, "input")
    assert hasattr(result, "normalized_name")
    assert hasattr(result, "chembl_id")
    assert hasattr(result, "confidence")

    # Source from entity
    assert result.entity.source == "ChEMBL"

    # Validate JSON serialization contains expected keys
    result_dict = result.model_dump()
    assert "input" in result_dict
    assert "normalized_name" in result_dict
    assert "chembl_id" in result_dict
    assert "confidence" in result_dict


# ══════════════════════════════════════════════════════════════════════════
# 10. PRIORITY CHAIN — DRUGS (ChEMBL preferred)
# ══════════════════════════════════════════════════════════════════════════

def test_priority_chain_drugs():
    """ChEMBL must be the primary source for all pre-seeded drugs."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("Metformin", "drug"))
    assert result.entity.source == "ChEMBL"
    assert result.chembl_id == "CHEMBL1431"
    # Cross-references should include DrugBank and PubChem
    assert result.drugbank_id == "DB00331"
    assert result.pubchem_id == "4091"


# ══════════════════════════════════════════════════════════════════════════
# 11. BATCH NORMALIZATION
# ══════════════════════════════════════════════════════════════════════════

def test_batch_normalization():
    """Multiple queries must resolve correctly; unknown ones return None."""
    BiomedicalNormalizer._cache.clear()
    results = run(BiomedicalNormalizer.normalize_batch(
        ["Aspirin", "Metformin", "XYZ_FAKE_DRUG_999"],
        "drug"
    ))
    assert results["Aspirin"] is not None
    assert results["Aspirin"].normalized_name == "Aspirin"
    assert results["Metformin"] is not None
    assert results["Metformin"].normalized_name == "Metformin"
    assert results["XYZ_FAKE_DRUG_999"] is None


# ══════════════════════════════════════════════════════════════════════════
# 12. CONFIDENCE THRESHOLD STRICT — NO MATCHES BELOW 0.95
# ══════════════════════════════════════════════════════════════════════════

def test_confidence_threshold_strict():
    """All resolved matches must have confidence >= 0.95 (exact_name=1.0, exact_synonym=0.95, exact_id=1.0)."""
    BiomedicalNormalizer._cache.clear()

    # Exact name
    r1 = run(BiomedicalNormalizer.normalize("Imatinib", "drug"))
    assert r1.confidence >= 0.95

    # Exact synonym
    r2 = run(BiomedicalNormalizer.normalize("gleevec", "drug"))
    assert r2.confidence >= 0.95

    # Exact ID
    r3 = run(BiomedicalNormalizer.normalize("CHEMBL941", "drug"))
    assert r3.confidence >= 0.95


# ══════════════════════════════════════════════════════════════════════════
# 13. ERROR MESSAGE TEXT
# ══════════════════════════════════════════════════════════════════════════

def test_error_message_text():
    """ValueError message must be 'No high-confidence mechanistic evidence found.'"""
    BiomedicalNormalizer._cache.clear()
    with pytest.raises(ValueError) as exc_info:
        run(BiomedicalNormalizer.normalize("NonExistentDrugXYZ", "drug"))
    assert str(exc_info.value) == "No high-confidence mechanistic evidence found."


# ══════════════════════════════════════════════════════════════════════════
# 14. DISEASE NORMALIZATION — MONDO PRIORITY
# ══════════════════════════════════════════════════════════════════════════

def test_disease_normalization_mondo_priority():
    """Diseases must resolve with MONDO as primary source."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("Type 2 Diabetes Mellitus", "disease"))
    assert result.normalized_name == "Type 2 Diabetes Mellitus"
    assert result.mondo_id == "MONDO_0005148"
    assert result.mesh_id == "D003924"  # Cross-reference
    assert result.entity.source == "MONDO"


# ══════════════════════════════════════════════════════════════════════════
# 15. PATHWAY NORMALIZATION — REACTOME PRIORITY
# ══════════════════════════════════════════════════════════════════════════

def test_pathway_normalization_reactome_priority():
    """Pathways must resolve with Reactome as primary source."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("mTOR signaling pathway", "pathway"))
    assert result.normalized_name == "mTOR signaling pathway"
    assert result.reactome_id == "R-HSA-165153"
    assert result.kegg_id == "hsa04150"  # Cross-reference
    assert result.entity.source == "Reactome"


# ══════════════════════════════════════════════════════════════════════════
# 16. NORMALIZE_GENE_SYMBOL DELEGATOR
# ══════════════════════════════════════════════════════════════════════════

def test_normalize_gene_symbol():
    """BiomedicalNormalizer.normalize_gene_symbol must resolve known genes and fall back to uppercase."""
    BiomedicalNormalizer._cache.clear()

    # Known gene
    result = run(BiomedicalNormalizer.normalize_gene_symbol("kras"))
    assert result == "KRAS"

    # Known protein (falls back to protein catalog)
    result2 = run(BiomedicalNormalizer.normalize_gene_symbol("egfr"))
    assert result2 == "EGFR"

    # Unknown gene — fallback to uppercase
    result3 = run(BiomedicalNormalizer.normalize_gene_symbol("unknowngene"))
    assert result3 == "UNKNOWNGENE"


# ══════════════════════════════════════════════════════════════════════════
# 17. BACKWARD COMPATIBILITY — confidence_score ALIAS
# ══════════════════════════════════════════════════════════════════════════

def test_backward_compatibility_aliases():
    """confidence_score and query properties must still work for backward compatibility."""
    BiomedicalNormalizer._cache.clear()
    result = run(BiomedicalNormalizer.normalize("Aspirin", "drug"))
    assert result.confidence_score == result.confidence
    assert result.query == result.input


# ══════════════════════════════════════════════════════════════════════════
# 18. CATALOG COMPLETENESS
# ══════════════════════════════════════════════════════════════════════════

def test_catalog_completeness():
    """All 6 catalogs must be populated with non-empty entries."""
    assert len(DRUGS_CATALOG) > 0
    assert len(PROTEINS_CATALOG) > 0
    assert len(DISEASES_CATALOG) > 0
    assert len(PATHWAYS_CATALOG) > 0
    assert len(CELL_LINES_CATALOG) > 0
    assert len(GENES_CATALOG) > 0

    # Verify entity types are correct
    for e in DRUGS_CATALOG:
        assert e.entity_type == "drug"
    for e in PROTEINS_CATALOG:
        assert e.entity_type == "protein"
    for e in DISEASES_CATALOG:
        assert e.entity_type == "disease"
    for e in PATHWAYS_CATALOG:
        assert e.entity_type == "pathway"
    for e in CELL_LINES_CATALOG:
        assert e.entity_type == "cell_line"
    for e in GENES_CATALOG:
        assert e.entity_type == "gene"


# ══════════════════════════════════════════════════════════════════════════
# 19. EMPTY QUERY REJECTION
# ══════════════════════════════════════════════════════════════════════════

def test_empty_query_rejected():
    """Empty and whitespace-only queries must raise ValueError."""
    BiomedicalNormalizer._cache.clear()
    with pytest.raises(ValueError, match="No high-confidence mechanistic evidence found."):
        run(BiomedicalNormalizer.normalize("", "drug"))

    with pytest.raises(ValueError, match="No high-confidence mechanistic evidence found."):
        run(BiomedicalNormalizer.normalize("   ", "drug"))
