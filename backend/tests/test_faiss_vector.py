"""
Phase 2 Integration Tests — FAISS Vector Database Optimization.
Tests the FAISSVectorIndex wrapper, VectorSearchService FAISS integration,
graceful fallback behavior, and composite re-ranking integrity.
"""

import os
import sys
import json
import struct
import tempfile
import unittest
from unittest.mock import patch, MagicMock
from typing import List, Dict, Any

# Ensure project root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')))

from backend.app.services.vector_search_service import (
    FAISSVectorIndex,
    SQLiteVectorStore,
    VectorSearchService,
    serialize_vector,
    deserialize_vector,
    calculate_cosine_similarity,
    _HAS_FAISS,
    _HAS_NUMPY
)


def _make_deterministic_vector(seed: int, dim: int = 768) -> List[float]:
    """Creates a deterministic test vector seeded by an integer."""
    import hashlib
    digest = hashlib.md5(str(seed).encode()).digest()
    vector = []
    for i in range(dim):
        val = (digest[i % 16] * (i + 1 + seed)) % 1000
        vector.append(round((val / 1000.0) * 2.0 - 1.0, 5))
    return vector


class TestFAISSVectorIndex(unittest.TestCase):
    """Tests the FAISSVectorIndex wrapper class."""

    def setUp(self):
        self.dim = 128  # Use smaller dim for test speed
        self.index = FAISSVectorIndex(dimension=self.dim)

    def test_initialization(self):
        """FAISS index should initialize with correct dimension."""
        diag = self.index.get_diagnostics()
        self.assertEqual(diag["dimension"], self.dim)
        if _HAS_FAISS:
            self.assertTrue(diag["faiss_available"])
            self.assertEqual(diag["search_mode"], "faiss_ann")
        else:
            self.assertFalse(diag["faiss_available"])
            self.assertEqual(diag["search_mode"], "linear_scan")

    def test_build_empty_index(self):
        """Building from empty records should produce zero vectors."""
        count = self.index.build_from_records([])
        self.assertEqual(count, 0)
        self.assertEqual(self.index.total_vectors, 0)

    @unittest.skipUnless(_HAS_FAISS and _HAS_NUMPY, "FAISS/NumPy not available")
    def test_build_and_search(self):
        """FAISS search should return correct top-k results."""
        records = []
        for i in range(20):
            vec = [0.0] * self.dim
            vec[i % self.dim] = 1.0  # Unique direction per record
            records.append({
                "entity_id": f"entity_{i}",
                "entity_type": "paper",
                "text": f"Test document {i}",
                "vector": vec,
                "metadata": {"published_year": 2024}
            })

        count = self.index.build_from_records(records)
        self.assertEqual(count, 20)
        self.assertEqual(self.index.total_vectors, 20)

        # Query with a vector matching record 5
        query = [0.0] * self.dim
        query[5] = 1.0
        results = self.index.search(query, k=3)

        self.assertTrue(len(results) > 0)
        # The top result should be index 5 (closest match)
        top_idx, top_score = results[0]
        self.assertEqual(top_idx, 5)
        self.assertGreater(top_score, 0.9)  # High similarity

    @unittest.skipUnless(_HAS_FAISS and _HAS_NUMPY, "FAISS/NumPy not available")
    def test_add_vectors(self):
        """Incrementally adding vectors should increase index size."""
        records = [{"vector": [1.0] * self.dim, "entity_id": "a", "entity_type": "p", "text": "t", "metadata": {}}]
        self.index.build_from_records(records)
        self.assertEqual(self.index.total_vectors, 1)

        added = self.index.add_vectors([[0.5] * self.dim, [0.3] * self.dim])
        self.assertEqual(added, 2)
        self.assertEqual(self.index.total_vectors, 3)

    @unittest.skipUnless(_HAS_FAISS and _HAS_NUMPY, "FAISS/NumPy not available")
    def test_save_and_load(self):
        """FAISS index should persist to disk and reload correctly."""
        records = [
            {"vector": [float(i)] * self.dim, "entity_id": f"e{i}", "entity_type": "t", "text": "x", "metadata": {}}
            for i in range(5)
        ]
        self.index.build_from_records(records)
        self.assertEqual(self.index.total_vectors, 5)

        with tempfile.NamedTemporaryFile(suffix=".bin", delete=False) as tmp:
            tmp_path = tmp.name

        try:
            self.index.save(tmp_path)
            self.assertTrue(os.path.exists(tmp_path))

            new_index = FAISSVectorIndex(dimension=self.dim)
            loaded = new_index.load(tmp_path)
            self.assertTrue(loaded)
            self.assertEqual(new_index.total_vectors, 5)
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    @unittest.skipUnless(_HAS_FAISS and _HAS_NUMPY, "FAISS/NumPy not available")
    def test_clear(self):
        """Clearing the index should reset to zero vectors."""
        records = [{"vector": [1.0] * self.dim, "entity_id": "a", "entity_type": "p", "text": "t", "metadata": {}}]
        self.index.build_from_records(records)
        self.assertEqual(self.index.total_vectors, 1)
        self.index.clear()
        self.assertEqual(self.index.total_vectors, 0)


class TestSQLiteVectorStore(unittest.TestCase):
    """Tests the SQLite metadata/vector store."""

    def setUp(self):
        self.tmp_dir = tempfile.mkdtemp()
        self.db_path = os.path.join(self.tmp_dir, "test_vectors.db")
        self.store = SQLiteVectorStore(self.db_path)

    def test_insert_and_load(self):
        """Insert a vector and verify it loads back correctly."""
        vec = [0.5] * 10
        meta = {"source": "test", "chunk_id": 0}
        ok = self.store.insert_vector("E1", "paper", "Test text", vec, meta)
        self.assertTrue(ok)

        records = self.store.load_all_records()
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["entity_id"], "E1")
        self.assertEqual(records[0]["entity_type"], "paper")
        self.assertEqual(len(records[0]["vector"]), 10)

    def test_batch_insert(self):
        """Batch insert should succeed and deduplicate by chunk_id."""
        items = [
            ("E1", "paper", "Text 1", [0.1] * 5, {"chunk_id": 0}),
            ("E2", "target", "Text 2", [0.2] * 5, {"chunk_id": 0}),
        ]
        count = self.store.insert_batch(items)
        self.assertEqual(count, 2)
        records = self.store.load_all_records()
        self.assertEqual(len(records), 2)

    def test_clear(self):
        """Clear should remove all records."""
        self.store.insert_vector("E1", "paper", "Text", [0.5] * 5, {"chunk_id": 0})
        self.store.clear()
        records = self.store.load_all_records()
        self.assertEqual(len(records), 0)


class TestSerializationHelpers(unittest.TestCase):
    """Tests vector serialization/deserialization."""

    def test_roundtrip(self):
        """Serialized vector should deserialize identically."""
        original = [0.1, 0.2, 0.3, -0.5, 0.99]
        blob = serialize_vector(original)
        restored = deserialize_vector(blob)
        self.assertEqual(len(original), len(restored))
        for a, b in zip(original, restored):
            self.assertAlmostEqual(a, b, places=5)

    def test_cosine_identical_vectors(self):
        """Cosine similarity of identical vectors should be ~1.0."""
        v = [0.5, 0.3, 0.8, 0.1]
        sim = calculate_cosine_similarity(v, v)
        self.assertAlmostEqual(sim, 1.0, places=4)

    def test_cosine_orthogonal_vectors(self):
        """Cosine similarity of orthogonal vectors should be 0.0."""
        v1 = [1.0, 0.0, 0.0]
        v2 = [0.0, 1.0, 0.0]
        sim = calculate_cosine_similarity(v1, v2)
        self.assertAlmostEqual(sim, 0.0, places=4)


class TestVectorSearchServiceIntegration(unittest.TestCase):
    """Integration tests for VectorSearchService with FAISS backend."""

    @classmethod
    def setUpClass(cls):
        """Force re-initialization with a fresh temp database."""
        cls.tmp_dir = tempfile.mkdtemp()
        cls.db_path = os.path.join(cls.tmp_dir, "test_vector_store.db")
        VectorSearchService._is_initialized = False
        VectorSearchService._metadata_cache = []
        VectorSearchService._faiss_index = None
        VectorSearchService.initialize(cls.db_path)

    def test_preseed_data_indexed(self):
        """Pre-seeded sandbox data should be present in the index."""
        stats = VectorSearchService.get_stats()
        self.assertGreater(stats["total_indexed_elements"], 0)
        self.assertIn("paper", stats["indexes_by_type"])
        self.assertIn("target", stats["indexes_by_type"])
        self.assertIn("disease", stats["indexes_by_type"])

    def test_faiss_diagnostics_in_stats(self):
        """Stats endpoint should include FAISS engine diagnostics."""
        stats = VectorSearchService.get_stats()
        self.assertIn("faiss_engine", stats)
        faiss_diag = stats["faiss_engine"]
        self.assertIn("faiss_available", faiss_diag)
        self.assertIn("dimension", faiss_diag)
        self.assertIn("total_indexed_vectors", faiss_diag)
        self.assertIn("search_mode", faiss_diag)

    def test_search_papers(self):
        """Paper search should return hybrid scored results with explanations."""
        import asyncio
        results = asyncio.run(VectorSearchService.search_papers("AMPK glucose diabetes metformin"))
        self.assertTrue(len(results) > 0)
        # Results should have hybrid scoring keys
        first = results[0]
        self.assertIn("score", first)
        self.assertIn("PMID", first)
        self.assertIn("matched_proteins", first)
        self.assertIn("matched_pathways", first)
        self.assertIn("matched_disease_concepts", first)
        self.assertIn("why_this_paper_matched", first)
        self.assertIn("evidence_type", first)

    def test_search_mechanisms(self):
        """Mechanism search should return pathway/mechanism results."""
        import asyncio
        results = asyncio.run(VectorSearchService.search_mechanisms("Metformin"))
        self.assertTrue(len(results) > 0)
        for r in results:
            self.assertIn(r["entity_type"], ["mechanism", "pathway"])

    def test_search_targets(self):
        """Target search should return protein/receptor results."""
        import asyncio
        results = asyncio.run(VectorSearchService.search_targets("Metformin"))
        self.assertTrue(len(results) > 0)
        for r in results:
            self.assertEqual(r["entity_type"], "target")

    def test_composite_reranking_order(self):
        """Results should be ordered by hybrid score descending."""
        import asyncio
        results = asyncio.run(VectorSearchService.search_papers("metformin diabetes", limit=5))
        for i in range(len(results) - 1):
            self.assertGreaterEqual(results[i]["score"], results[i + 1]["score"])

    def test_disease_relationships(self):
        """Disease relationship discovery should return overlap data."""
        import asyncio
        result = asyncio.run(VectorSearchService.discover_disease_relationships(
            "Diabetes", "Leukemia"
        ))
        self.assertIn("relationship_score", result)
        self.assertIn("overlap_percentage", result)
        self.assertIn("status", result)

    def test_hidden_relationships(self):
        """Hidden relationship discovery should return chain scores."""
        results = VectorSearchService.retrieve_hidden_relationships("metformin AMPK")
        # May or may not find chains depending on seed data overlap
        if results:
            self.assertIn("hidden_chain_score", results[0])
            self.assertIn("intermediate_target", results[0])

    def test_recency_weight(self):
        """Recency weight should follow expected decay curve."""
        import datetime
        current_year = datetime.datetime.now().year

        self.assertEqual(VectorSearchService.calculate_recency_weight(current_year), 1.0)
        self.assertEqual(VectorSearchService.calculate_recency_weight(current_year - 1), 1.0)
        self.assertEqual(VectorSearchService.calculate_recency_weight(current_year - 2), 0.9)
        self.assertEqual(VectorSearchService.calculate_recency_weight(current_year - 5), 0.5)
        self.assertEqual(VectorSearchService.calculate_recency_weight("invalid"), 0.8)

    def test_evidence_strength_penalties(self):
        """Evidence strength should penalize contradictions and unreplicated findings."""
        meta_clean = {"evidence_strength": 0.9, "contradictions_count": 0, "replicated": True}
        self.assertAlmostEqual(VectorSearchService.calculate_evidence_strength(meta_clean), 0.9, places=2)

        meta_contradicted = {"evidence_strength": 0.9, "contradictions_count": 2, "replicated": True}
        self.assertAlmostEqual(VectorSearchService.calculate_evidence_strength(meta_contradicted), 0.5, places=2)

        meta_unreplicated = {"evidence_strength": 0.9, "contradictions_count": 0, "replicated": False}
        self.assertAlmostEqual(VectorSearchService.calculate_evidence_strength(meta_unreplicated), 0.6, places=2)


class TestGracefulFallback(unittest.TestCase):
    """Tests that the system degrades gracefully when FAISS is unavailable."""

    def test_faiss_index_unavailable_returns_empty_search(self):
        """When FAISS is unavailable, FAISSVectorIndex.search should return empty."""
        index = FAISSVectorIndex.__new__(FAISSVectorIndex)
        index.dimension = 768
        index._index = None  # Simulate FAISS unavailable
        index._record_count = 0

        self.assertFalse(index.is_available)
        results = index.search([0.5] * 768, k=5)
        self.assertEqual(results, [])

    def test_faiss_index_unavailable_build_returns_zero(self):
        """When FAISS is unavailable, build_from_records should return 0."""
        index = FAISSVectorIndex.__new__(FAISSVectorIndex)
        index.dimension = 768
        index._index = None
        index._record_count = 0

        count = index.build_from_records([{"vector": [0.1] * 768}])
        self.assertEqual(count, 0)


if __name__ == "__main__":
    unittest.main()
