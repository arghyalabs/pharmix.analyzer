import re
from typing import Any, Dict, List, Optional, Set
from pydantic import BaseModel, Field

from backend.app.services.nlp_intelligence_service import ExtractedRelationship
from backend.app.services.literature_scraper import ScientificPaper

# ── Pydantic Models for Contradictions & Confidence ──────────────────────

class ContradictionRecord(BaseModel):
    concept_id: str = Field(..., description="Target or Disease primary ID showing contradicting claims")
    concept_name: str = Field(..., description="Canonical name of the target or disease")
    relationship_type: str = Field(..., description="TARGETS, INVOLVED_IN, ASSOCIATED_WITH, REPURPOSING_CANDIDATE")
    source_entity_id: str = Field(..., description="Primary ID of the source entity (e.g. Drug)")
    source_entity_name: str = Field(..., description="Canonical name of the source entity")
    assertion_a: str = Field(..., description="Action verb from Paper A showing one effect polarity (e.g., activates)")
    assertion_b: str = Field(..., description="Action verb from Paper B showing opposite effect polarity (e.g., inhibits)")
    sentence_a: str = Field(..., description="Extract sentence from Paper A")
    sentence_b: str = Field(..., description="Extract sentence from Paper B")
    paper_a_id: str = Field(..., description="ID of Paper A (PMID or DOI)")
    paper_b_id: str = Field(..., description="ID of Paper B (PMID or DOI)")
    paper_a_title: str = Field(..., description="Title of Paper A")
    paper_b_title: str = Field(..., description="Title of Paper B")
    confidence_score: float = Field(..., description="Overall confidence score of this contradiction finding")


class PaperRelationship(BaseModel):
    paper_id: str
    paper_title: str
    paper_url: str
    relationship: ExtractedRelationship


class ExtractionDiscrepancy(BaseModel):
    source_id: str
    target_id: str
    concept_name: str
    ml_assertion: Optional[str] = None
    regex_assertion: Optional[str] = None
    discrepancy_type: str = Field(..., description="missing_in_ml, missing_in_regex, polarity_mismatch")
    sentence: str
    confidence: float


# ── Contradiction & Confidence Layer ──────────────────────────────────────

class ContradictionDetector:
    """
    Heuristic-driven semantic validation engine detecting clashing biomedical claims,
    logging pipeline discrepancies, and scoring scientific evidence weight.
    """

    # Positively acting verbs (up-regulation, agonist, activation)
    POSITIVE_VERBS = {
        "activates", "activate", "activated", "up-regulates", "up-regulate", "up-regulated",
        "upregulates", "upregulate", "upregulated", "stimulates", "stimulate", "stimulated",
        "promotes", "promote", "promoted", "agonizes", "agonize", "agonized", "triggers",
        "trigger", "triggered", "causes", "cause", "caused", "induces", "induce", "induced"
    }

    # Negatively acting verbs (down-regulation, antagonist, inhibition, blocks)
    NEGATIVE_VERBS = {
        "inhibits", "inhibit", "inhibited", "down-regulates", "down-regulate", "down-regulated",
        "downregulates", "downregulate", "downregulated", "suppresses", "suppress", "suppressed",
        "blocks", "block", "blocked", "antagonizes", "antagonize", "antagonized",
        "treats", "treat", "treated", "alleviates", "alleviate", "alleviated",
        "prevents", "prevent", "prevented", "ameliorates", "ameliorate", "ameliorated"
    }

    @classmethod
    def get_verb_polarity(cls, verb: str) -> str:
        """Determines if a verb acts in a positive, negative, or neutral way."""
        v_clean = verb.lower().strip()
        if v_clean in cls.POSITIVE_VERBS:
            return "positive"
        elif v_clean in cls.NEGATIVE_VERBS:
            return "negative"
        return "neutral"

    @classmethod
    def detect_contradictions(cls, paper_relationships: List[PaperRelationship]) -> List[ContradictionRecord]:
        """
        Scans all extracted paper relationships and finds any clashing assertions
        between same source and target concept nodes.
        """
        contradictions = []
        n = len(paper_relationships)

        for i in range(n):
            for j in range(i + 1, n):
                pr_a = paper_relationships[i]
                pr_b = paper_relationships[j]

                rel_a = pr_a.relationship
                rel_b = pr_b.relationship

                # Match if relationship involves the same concepts
                same_direction = (rel_a.source_id == rel_b.source_id and rel_a.target_id == rel_b.target_id)
                
                # Check for opposite polarities
                if same_direction:
                    pol_a = cls.get_verb_polarity(rel_a.action_verb)
                    pol_b = cls.get_verb_polarity(rel_b.action_verb)

                    if (pol_a == "positive" and pol_b == "negative") or (pol_a == "negative" and pol_b == "positive"):
                        conflict_confidence = round((rel_a.confidence + rel_b.confidence) / 2.0, 3)
                        
                        # Prevent duplicate contradiction reporting
                        exists = False
                        for c in contradictions:
                            if (c.paper_a_id == pr_a.paper_id and c.paper_b_id == pr_b.paper_id) or \
                               (c.paper_a_id == pr_b.paper_id and c.paper_b_id == pr_a.paper_id):
                                if c.source_entity_id == rel_a.source_id and c.concept_id == rel_a.target_id:
                                    exists = True
                                    break
                        
                        if not exists:
                            contradictions.append(ContradictionRecord(
                                concept_id=rel_a.target_id,
                                concept_name=rel_a.target_name,
                                relationship_type=rel_a.relationship_type,
                                source_entity_id=rel_a.source_id,
                                source_entity_name=rel_a.source_name,
                                assertion_a=rel_a.action_verb,
                                assertion_b=rel_b.action_verb,
                                sentence_a=rel_a.sentence,
                                sentence_b=rel_b.sentence,
                                paper_a_id=pr_a.paper_id,
                                paper_b_id=pr_b.paper_id,
                                paper_a_title=pr_a.paper_title,
                                paper_b_title=pr_b.paper_title,
                                confidence_score=conflict_confidence
                            ))
                            
        return contradictions

    @classmethod
    def calculate_disagreement_index(cls, paper_relationships: List[PaperRelationship]) -> Dict[str, float]:
        """
        Calculate the Disagreement Index (DI) for each unique target concept in the relationships list.
        Uses publication tier weighting and extraction confidence.
        Formula:
          DI = (4 * S_pos * S_neg) / (S_pos + S_neg)^2
        where S_pos is the sum of weighted confidence scores of positive assertions,
        and S_neg is the sum of weighted confidence scores of negative assertions.
        
        Returns:
          Dict[str, float]: Mapping from concept_id to its Disagreement Index [0.0, 1.0].
        """
        target_assertions = {}  # concept_id -> {"positive": [], "negative": []}
        
        for pr in paper_relationships:
            rel = pr.relationship
            target_id = rel.target_id
            if not target_id:
                continue
                
            polarity = cls.get_verb_polarity(rel.action_verb)
            if polarity not in ["positive", "negative"]:
                continue
                
            if target_id not in target_assertions:
                target_assertions[target_id] = {"positive": [], "negative": []}
                
            # Assign publication tier weight based on title keywords
            title_lower = pr.paper_title.lower()
            tier_weight = 0.5  # Default weight
            
            # Clinical Trial / RCT keywords
            if any(k in title_lower for k in ["clinical trial", "phase", "rct", "randomized", "randomised", "double-blind", "patient"]):
                tier_weight = 1.0
            # In Vivo / Animal study keywords
            elif any(k in title_lower for k in ["in vivo", "mouse", "mice", "rat", "rats", "murine", "animal", "preclinical"]):
                tier_weight = 0.8
            # In Vitro / Cell line study keywords
            elif any(k in title_lower for k in ["in vitro", "cell line", "culture", "assay", "caco-2", "hepg2"]):
                tier_weight = 0.6
            # In Silico / Preprint keywords
            elif any(k in title_lower for k in ["in silico", "computational", "bioinformatics", "docking", "biorxiv", "medrxiv"]):
                tier_weight = 0.4
                
            # Weighted confidence = tier_weight * extraction_confidence
            weighted_conf = tier_weight * rel.confidence
            target_assertions[target_id][polarity].append(weighted_conf)
            
        disagreement_indices = {}
        for target_id, assertion_sets in target_assertions.items():
            s_pos = sum(assertion_sets["positive"])
            s_neg = sum(assertion_sets["negative"])
            
            if s_pos == 0.0 or s_neg == 0.0:
                disagreement_indices[target_id] = 0.0
            else:
                di = (4.0 * s_pos * s_neg) / ((s_pos + s_neg) ** 2)
                disagreement_indices[target_id] = round(di, 3)
                
        return disagreement_indices

    @classmethod
    def calculate_evidence_confidence(cls, paper: ScientificPaper, nlp_confidence: float, uncertainty_rating: str = "Low") -> float:
        """
        Linguistic & study design evidence scoring formula.
        Weight factors:
        - Peer-reviewed source (PubMed: 1.0) vs preprint source (bioRxiv/medRxiv: 0.8)
        - RCT / clinical trial keywords
        - In vivo / animal model keywords
        - NLP confidence score
        - Hedging/Uncertainty adjustment penalty (High uncertainty: -0.15, Medium: -0.05)
        """
        # Base multiplier based on publication source
        base_score = 1.0
        if paper.source.lower() in ["biorxiv", "medrxiv"]:
            base_score = 0.8

        # Study design keyword bonus/penalty
        design_bonus = 0.0
        abstract_lower = paper.abstract.lower()
        title_lower = paper.title.lower()
        combined_text = f"{title_lower} {abstract_lower}"

        # RCT or Clinical Trial (High value)
        rct_patterns = [
            r"\brandomized controlled trial\b", r"\brandomised controlled trial\b",
            r"\bclinical trial\b", r"\bdouble-blind\b", r"\bplacebo-controlled\b",
            r"\bphase (i|ii|iii|iv|1|2|3|4) trial\b"
        ]
        if any(re.search(pat, combined_text) for pat in rct_patterns):
            design_bonus += 0.15
        
        # Meta-analysis/Review (High value)
        review_patterns = [r"\bmeta-analysis\b", r"\bsystematic review\b"]
        if any(re.search(pat, combined_text) for pat in review_patterns):
            design_bonus += 0.10

        # Animal studies / In vivo (Medium value)
        animal_patterns = [
            r"\bin vivo\b", r"\bmurine\b", r"\banimal model\b", r"\bmouse\b", r"\bmice\b",
            r"\brat\b", r"\brats\b"
        ]
        if any(re.search(pat, combined_text) for pat in animal_patterns):
            design_bonus += 0.05

        # In vitro / In silico (Slight penalty or neutral)
        cell_patterns = [r"\bin vitro\b", r"\bcell line\b", r"\bin silico\b", r"\bcomputational model\b"]
        if any(re.search(pat, combined_text) for pat in cell_patterns):
            design_bonus -= 0.05

        evidence_weight = base_score + design_bonus
        
        # Weighted combination: 60% publication design, 40% NLP extraction confidence
        final_score = (evidence_weight * 0.6) + (nlp_confidence * 0.4)
        
        # Apply hedging uncertainty penalty
        if uncertainty_rating == "High":
            final_score -= 0.15
        elif uncertainty_rating == "Medium":
            final_score -= 0.05

        # Enforce bounds [0.1, 1.0]
        return max(0.1, min(1.0, round(final_score, 3)))

    @classmethod
    def detect_extraction_discrepancies(
        cls, 
        ml_rels: List[ExtractedRelationship], 
        rules_rels: List[ExtractedRelationship]
    ) -> List[ExtractionDiscrepancy]:
        """
        Cross-validates predictions between Deep Learning (ML) parser and 
        Rules-based Regex engine. Flag polarity mismatches and missing extractions.
        """
        discrepancies = []
        
        # Build maps for comparison
        ml_map = {(r.source_id, r.target_id): r for r in ml_rels}
        rules_map = {(r.source_id, r.target_id): r for r in rules_rels}

        all_keys = set(ml_map.keys()).union(set(rules_map.keys()))

        for src_id, tgt_id in all_keys:
            ml_rel = ml_map.get((src_id, tgt_id))
            rules_rel = rules_map.get((src_id, tgt_id))

            if ml_rel and not rules_rel:
                # ML extracted relationship, but Rules-based regex missed it (High Recall of ML)
                discrepancies.append(ExtractionDiscrepancy(
                    source_id=src_id,
                    target_id=tgt_id,
                    concept_name=ml_rel.target_name,
                    ml_assertion=ml_rel.action_verb,
                    discrepancy_type="missing_in_regex",
                    sentence=ml_rel.sentence,
                    confidence=ml_rel.confidence
                ))
            elif rules_rel and not ml_rel:
                # Regex extracted relationship, but ML semantic parsing missed it
                discrepancies.append(ExtractionDiscrepancy(
                    source_id=src_id,
                    target_id=tgt_id,
                    concept_name=rules_rel.target_name,
                    regex_assertion=rules_rel.action_verb,
                    discrepancy_type="missing_in_ml",
                    sentence=rules_rel.sentence,
                    confidence=rules_rel.confidence
                ))
            elif ml_rel and rules_rel:
                # Both extracted, check if polarities clash
                pol_ml = cls.get_verb_polarity(ml_rel.action_verb)
                pol_rules = cls.get_verb_polarity(rules_rel.action_verb)

                if pol_ml != pol_rules:
                    # Polarity mismatch (e.g. ML says activates, Regex says inhibits)
                    discrepancies.append(ExtractionDiscrepancy(
                        source_id=src_id,
                        target_id=tgt_id,
                        concept_name=ml_rel.target_name,
                        ml_assertion=ml_rel.action_verb,
                        regex_assertion=rules_rel.action_verb,
                        discrepancy_type="polarity_mismatch",
                        sentence=ml_rel.sentence,
                        confidence=round((ml_rel.confidence + rules_rel.confidence) / 2.0, 3)
                    ))

        return discrepancies
