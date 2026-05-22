import pytest
import math
from backend.app.services.repurposing_service import normal_cdf, hypergeometric_p_value, cosine_similarity
from backend.app.services.transcriptomic_service import calculate_reversal_p_value, TranscriptomicService

def test_normal_cdf():
    # Mean of standard normal is 0, cumulative probability should be exactly 0.5
    assert math.isclose(normal_cdf(0.0), 0.5, abs_tol=1e-5)
    
    # 1.96 standard deviations covers ~97.5% single-tail probability
    assert math.isclose(normal_cdf(1.95996), 0.975, abs_tol=1e-3)
    
    # Negative standard deviations
    assert normal_cdf(-3.0) < 0.01
    assert normal_cdf(3.0) > 0.99

def test_hypergeometric_p_value():
    # Invalid values
    assert hypergeometric_p_value(0, 5, 5, 2) == 1.0
    assert hypergeometric_p_value(10, -1, 5, 2) == 1.0
    
    # Shared pathways k = 0
    assert hypergeometric_p_value(100, 10, 10, 0) == 1.0
    
    # k greater than target or sample size
    assert hypergeometric_p_value(10, 5, 3, 6) == 0.0
    
    # Exact known calculation
    # N=10 (population), M=4 (successes in population), n=3 (sample size), k=2 (successes in sample)
    # Hypergeometric probability:
    # i=2: C(4,2)*C(6,1)/C(10,3) = (6 * 6) / 120 = 36/120 = 0.3
    # i=3: C(4,3)*C(6,0)/C(10,3) = (4 * 1) / 120 = 4/120 = 1/30 = 0.03333333333333333
    # One-sided upper tail p-value (k >= 2): 0.3 + 0.03333333333333333 = 0.3333333333333333
    p_val = hypergeometric_p_value(10, 4, 3, 2)
    assert math.isclose(p_val, 0.3333333333333333, abs_tol=1e-5)

def test_cosine_similarity():
    # Identical vectors
    assert math.isclose(cosine_similarity([1.0, 2.0, 3.0], [1.0, 2.0, 3.0]), 1.0, abs_tol=1e-5)
    
    # Orthogonal vectors
    assert math.isclose(cosine_similarity([1.0, 0.0], [0.0, 1.0]), 0.0, abs_tol=1e-5)
    
    # Inverse vectors
    assert math.isclose(cosine_similarity([1.0, -1.0], [-1.0, 1.0]), -1.0, abs_tol=1e-5)

def test_calculate_reversal_p_value():
    # Standard consensus reversal score is 0.50, which is the mean, so p should be 0.50
    p_mean = calculate_reversal_p_value(0.50)
    assert math.isclose(p_mean, 0.50, abs_tol=1e-5)
    
    # Exceptionally high reversal scores should have extremely small p-value
    p_high = calculate_reversal_p_value(0.90)
    assert p_high < 1e-4

def test_calculate_ks_enrichment_score():
    # Verify the Lamb et al. Connectivity Score logic works under a small subset
    up_genes = ["A", "B"]
    down_genes = ["C", "D"]
    
    # Create drug profile where disease upregulated genes are suppressed (negative z) 
    # and disease downregulated genes are activated (positive z)
    # This represents a perfect reversal signature (high enrichment score)
    drug_z_scores = {
        "A": -2.5,
        "B": -3.0,
        "C": 2.5,
        "D": 3.0,
        "E": 0.0
    }
    
    result = TranscriptomicService.calculate_ks_enrichment_score(up_genes, down_genes, drug_z_scores)
    
    assert "es_up" in result
    assert "es_down" in result
    assert "enrichment_reversal" in result
    
    # The enrichment score should show positive reversal (> 0.5) because signs of es_up and es_down are opposite
    assert result["enrichment_reversal"] > 0.5
