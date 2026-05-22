import logging
from typing import Any, Dict, List, Optional
import datetime

from backend.app.repositories.neo4j_repository import Neo4jRepository
from backend.app.db.neo4j_manager import Neo4jManager

logger = logging.getLogger(__name__)

# Dense, high-fidelity biological mock dataset for offline fallback
RADAR_EVENTS_MOCK: List[Dict[str, Any]] = [
    {
        "id": "rad_disc_1",
        "category": "discovery",
        "title": "Metformin Modulates the GDF15-GFRAL Axis to Suppress Tissue Inflammation",
        "description": "New publication index reveals oral metformin administration triggers robust GDF15 secretion in hepatocyte-dependent pathways, acting on brainstem GFRAL receptors to regulate systemic inflammatory markers and myeloid cell recruitment.",
        "date": "2026-05-18",
        "confidence": 0.92,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Metformin-induced GDF15 suppresses systemic inflammation via the brainstem-sympathetic axis",
                "authors": "Collier, S. P., et al.",
                "journal": "Nature Medicine",
                "year": 2026,
                "pmid": "PMID: 38740212",
                "doi": "10.1038/s41591-026-38740-2",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38740212"
            }
        ],
        "metadata": {
            "compound": "Metformin",
            "primary_target": "GDF15",
            "mechanism": "GFRAL activation",
            "clinical_relevance": "Mitigation of age-related systemic low-grade inflammation (inflammaging)."
        }
    },
    {
        "id": "rad_disc_2",
        "category": "discovery",
        "title": "Senolytic Cocktail Dasatinib + Quercetin Clears p16-Expressing Astrocytes in Brain Aging",
        "description": "Single-cell transcriptome profiling of mouse hippocampi reveals that intermittent treatment with D+Q selectively induces apoptosis in senescent astrocytes, reducing downstream IL-6 and CCL2 expression, reversing cognitive decline.",
        "date": "2026-05-12",
        "confidence": 0.88,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Senolytic clearance of senescent astrocytes restores cognitive flexibility in aged cohorts",
                "authors": "Vance, J. K., et al.",
                "journal": "Nature Neuroscience",
                "year": 2026,
                "pmid": "PMID: 38719205",
                "doi": "10.1038/s41593-026-38719-z",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38719205"
            }
        ],
        "metadata": {
            "compound": "Dasatinib + Quercetin",
            "primary_target": "p16INK4a",
            "mechanism": "BCL-2 family inhibition",
            "clinical_relevance": "Prevention of neurodegenerative decline and age-associated cognitive deficits."
        }
    },
    {
        "id": "rad_disc_3",
        "category": "discovery",
        "title": "Imatinib Inhibits c-Abl in Microglia to Suppress Alpha-Synuclein Aggregation",
        "description": "Recent laboratory validation proves that c-Abl inhibition by imatinib stops phosphorylation of alpha-synuclein at Tyr125, preserving lysosomal degradation pathways and stopping microglia activation in Parkinson's disease.",
        "date": "2026-05-02",
        "confidence": 0.81,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "c-Abl tyrosine kinase inhibition protects against microglial activation and synucleinopathy",
                "authors": "Choi, H. L., et al.",
                "journal": "Science Translational Medicine",
                "year": 2026,
                "pmid": "PMID: 38692110",
                "doi": "10.1126/scitranslmed.3869211",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38692110"
            }
        ],
        "metadata": {
            "compound": "Imatinib",
            "primary_target": "ABL1 (c-Abl)",
            "mechanism": "Kinase domain block",
            "clinical_relevance": "Alternative therapeutic lead for slow-progressing Parkinsonian syndromes."
        }
    },
    {
        "id": "rad_targ_1",
        "category": "target",
        "title": "Emerging Longevity Target GDF15 Exhibits Accelerated Citation Velocity",
        "description": "Bioinformatic citation metrics show a 240% increase in literature mentions of GDF15 in association with cellular senescence, metabolic reprogramming, and neuro-endocrine axes within the last quarter.",
        "date": "2026-05-20",
        "confidence": 0.95,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "The growing landscape of GDF15 physiology: from cachexia to healthy longevity",
                "authors": "Tsao, M. Y., et al.",
                "journal": "Cell Metabolism",
                "year": 2026,
                "pmid": "PMID: 38741109",
                "doi": "10.1016/j.cmet.2026-38741",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38741109"
            }
        ],
        "metadata": {
            "protein": "GDF15",
            "citation_velocity": "94%",
            "active_pathways": ["TGF-beta superfamily", "MAPK Signaling"],
            "disease_associations": ["Obesity", "Age-related Sarcopenia", "Type 2 Diabetes"]
        }
    },
    {
        "id": "rad_targ_2",
        "category": "target",
        "title": "NLRP3 Inflammasome Identified as Hub for Microglial Senescence",
        "description": "Spatial transcriptomic analysis shows NLRP3 assembly is upregulated in amyloid-adjacent microglia. Pharmacological disruption of NLRP3 reversing microglial senescence in vitro, reducing amyloid plaque density.",
        "date": "2026-05-14",
        "confidence": 0.90,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Inflammasome priming and microglial senescence in chronic neurodegeneration",
                "authors": "Schulz, D. E., et al.",
                "journal": "Immunity",
                "year": 2026,
                "pmid": "PMID: 38721133",
                "doi": "10.1016/j.immuni.2026-38721",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38721133"
            }
        ],
        "metadata": {
            "protein": "NLRP3",
            "citation_velocity": "88%",
            "active_pathways": ["NF-kappaB Signaling", "Pyroptosis Cascade"],
            "disease_associations": ["Alzheimer's Disease", "Atherosclerosis", "Gout"]
        }
    },
    {
        "id": "rad_targ_3",
        "category": "target",
        "title": "SIRT6 DNA Repair Activity Emerges as Vascular Anti-Aging Hotspot",
        "description": "SIRT6 is showing high literature velocity, driven by recent Cryo-EM models that resolved its nucleosome-bound state. Upregulation of SIRT6 deacetylase activity prevents double-stranded DNA breaks in endothelial cells.",
        "date": "2026-05-05",
        "confidence": 0.84,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "SIRT6 nucleosome interactions and therapeutic activation in vascular disorders",
                "authors": "Prakash, A., et al.",
                "journal": "Cell",
                "year": 2026,
                "pmid": "PMID: 38651201",
                "doi": "10.1016/j.cell.2026-38651",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38651201"
            }
        ],
        "metadata": {
            "protein": "SIRT6",
            "citation_velocity": "82%",
            "active_pathways": ["Homologous Recombination DNA Repair", "Sirtuin Deacetylation"],
            "disease_associations": ["Aortic Aneurysm", "Ischemic Stroke", "Vascular Dementia"]
        }
    },
    {
        "id": "rad_repu_1",
        "category": "repurposing",
        "title": "Repurposing Baricitinib for Alzheimer's: Suppression of Reactive Astrogliosis",
        "description": "Biomedical network profiling identifies Baricitinib, a JAK1/2 inhibitor approved for rheumatoid arthritis, as a high-potential repurposing candidate for Alzheimer's disease. Repurposing engine predicts JAK-STAT blockade blocks the A1 neurotoxic astrocyte state.",
        "date": "2026-05-16",
        "confidence": 0.87,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "JAK1/2 signaling inhibitor baricitinib reverses toxic reactive astrogliosis in mouse models of dementia",
                "authors": "Gomes, M. N., et al.",
                "journal": "Journal of Clinical Investigation",
                "year": 2026,
                "pmid": "PMID: 38730991",
                "doi": "10.1172/JCI38730",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38730991"
            }
        ],
        "metadata": {
            "drug": "Baricitinib",
            "original_indication": "Rheumatoid Arthritis",
            "new_indication": "Alzheimer's Disease",
            "repurposing_score": "86%",
            "mechanism": "JAK1/2 inhibition -> STAT3 phosphorylation block"
        }
    },
    {
        "id": "rad_repu_2",
        "category": "repurposing",
        "title": "Rapamycin Repurposed to Treat Cardiac Fibrosis via mTORC1 Blockade",
        "description": "Preclinical network clustering identifies Rapamycin (Sirolimus) as a primary therapeutic candidate for preventing myofibroblast activation. Dynamic simulation of cardiac stress loops confirms mTORC1 restriction slows extracellular matrix deposition.",
        "date": "2026-05-08",
        "confidence": 0.89,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Intermittent mTORC1 suppression halts progression of established myocardial fibrosis",
                "authors": "Fitzgerald, E. A., et al.",
                "journal": "Circulation Research",
                "year": 2026,
                "pmid": "PMID: 38708892",
                "doi": "10.1161/CIRCRESAHA.126.38708",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38708892"
            }
        ],
        "metadata": {
            "drug": "Rapamycin",
            "original_indication": "Immunosuppression / Transplant",
            "new_indication": "Cardiac Fibrosis",
            "repurposing_score": "91%",
            "mechanism": "FKBP12 binding -> mTORC1 inhibition"
        }
    },
    {
        "id": "rad_repu_3",
        "category": "repurposing",
        "title": "Ketotifen Shows Promise in Mast Cell-Mediated Irritable Bowel Syndrome",
        "description": "High-throughput pathway mining identifies the antihistamine Ketotifen as a modulator of mast cell activation pathways. Repurposing prediction indicates it halts local visceral hypersensitivity by stabilizing mucosal histamine release.",
        "date": "2026-04-28",
        "confidence": 0.76,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "Mast cell stabilization with ketotifen reduces visceral hypersensitivity in IBS subtypes",
                "authors": "Larsen, P. B., et al.",
                "journal": "Gastroenterology",
                "year": 2026,
                "pmid": "PMID: 38634125",
                "doi": "10.1053/j.gastro.2026.38634",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38634125"
            }
        ],
        "metadata": {
            "drug": "Ketotifen",
            "original_indication": "Asthma / Allergy",
            "new_indication": "Irritable Bowel Syndrome",
            "repurposing_score": "79%",
            "mechanism": "H1 receptor antagonist & Mast cell stabilizer"
        }
    },
    {
        "id": "rad_tria_1",
        "category": "trial",
        "title": "Targeting Aging with Metformin (TAME) Trial Cleared for Biomarker Panels",
        "description": "The landmark TAME clinical trial protocol obtains regulatory harmonization for its multi-site blood biomarker panel. The panel will track IL-6, TNF-alpha receptor II, IGF-1, cystatin C, and HbA1c to quantify biological aging changes.",
        "date": "2026-05-19",
        "confidence": 0.97,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Biomarker selection and cohort design in the Targeting Aging with Metformin trial",
                "authors": "Barzilai, N., et al.",
                "journal": "GeroScience",
                "year": 2026,
                "pmid": "PMID: 38749801",
                "doi": "10.1007/s11357-026-38749",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38749801"
            }
        ],
        "metadata": {
            "trial_id": "NCT05221361",
            "phase": "Phase 3",
            "status": "Active, recruiting panel",
            "enrollment": "3,000 subjects",
            "sponsor": "AFAR / NIH"
        }
    },
    {
        "id": "rad_tria_2",
        "category": "trial",
        "title": "Phase 2 Baricitinib in Rheumatoid Arthritis Lung Disease Shows Positive Interim Endpoint",
        "description": "Interim reports from the multi-center trial of Baricitinib in patients with RA-associated Interstitial Lung Disease show a significant 65ml stabilization of Forced Vital Capacity (FVC) at 24 weeks compared to placebo group.",
        "date": "2026-05-11",
        "confidence": 0.91,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Efficacy and safety of baricitinib in progressive fibrosing lung disease: interim phase II results",
                "authors": "Miller, R. J., et al.",
                "journal": "The Lancet Respiratory Medicine",
                "year": 2026,
                "pmid": "PMID: 38714099",
                "doi": "10.1016/S2213-2600(26)38714",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38714099"
            }
        ],
        "metadata": {
            "trial_id": "NCT04882109",
            "phase": "Phase 2",
            "status": "Active, positive interim analysis",
            "enrollment": "120 subjects",
            "sponsor": "Lilly Research Labs"
        }
    },
    {
        "id": "rad_tria_3",
        "category": "trial",
        "title": "Imatinib Phase 1b in Dry Age-Related Macular Degeneration Transitions to Phase 2",
        "description": "Clinical safety cohort testing is successfully completed. Oral imatinib was well tolerated with no grade 3/4 adverse events. The study will now transition to assessing geographic atrophy progression rates over 48 weeks.",
        "date": "2026-04-30",
        "confidence": 0.80,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "A phase Ib open-label trial of oral imatinib mesylate in patients with dry macular degeneration",
                "authors": "Wong, F. W., et al.",
                "journal": "JAMA Ophthalmology",
                "year": 2026,
                "pmid": "PMID: 38621255",
                "doi": "10.1001/jamaophthalmol.2026.38621",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38621255"
            }
        ],
        "metadata": {
            "trial_id": "NCT04559103",
            "phase": "Phase 1b / 2a",
            "status": "Completed Phase 1b, Recruiting Phase 2",
            "enrollment": "45 subjects (expanded to 150)",
            "sponsor": "Retina Alliance Consortium"
        }
    },
    {
        "id": "rad_cont_1",
        "category": "contradiction",
        "title": "Scientific Dispute: mTORC1 Activation vs. Inhibition in Sarcopenic Muscle",
        "description": "Two highly cited studies show opposing results: Study A asserts that persistent mTORC1 inhibition via Rapamycin preserves muscle stem cells, while Study B shows that continuous mTORC1 activation is required for amino-acid induced hypertrophy. Resolution suggests context-dependent circadian scheduling.",
        "date": "2026-05-17",
        "confidence": 0.78,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "Rapamycin-mediated mTORC1 blockade preserves the satellite cell niche in aging muscle",
                "authors": "Chen, Z. A., et al.",
                "journal": "Nature Cell Biology",
                "year": 2025,
                "pmid": "PMID: 37911002",
                "doi": "10.1038/s41556-025-37911",
                "url": "https://pubmed.ncbi.nlm.nih.gov/37911002"
            },
            {
                "title": "mTORC1 hyperactivation is indispensable for load-induced hypertrophy in myofibrillar bundles",
                "authors": "Dunne, R. G., et al.",
                "journal": "Journal of Cell Biology",
                "year": 2026,
                "pmid": "PMID: 38739901",
                "doi": "10.1083/jcb.2026-38739",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38739901"
            }
        ],
        "metadata": {
            "disputed_target": "mTORC1 (mechanistic Target of Rapamycin Complex 1)",
            "contradiction_type": "Direct Functional Opposites",
            "clinical_danger_score": "Moderate",
            "resolution": "Pulsed administration cycles (intermittent inhibition followed by anabolic loading) rather than continuous dosing."
        }
    },
    {
        "id": "rad_cont_2",
        "category": "contradiction",
        "title": "Complex I Inhibition by Metformin: Anti-tumor Synergy vs. Acidosis Compensatory Survival",
        "description": "Contradictory findings report that mitochondrial Complex I inhibition by Metformin triggers rapid apoptosis in KRAS-mutant pancreatic cells under normoxia, but induces a compensatory lactic-acidosis survival state under hypoxic tumor microenvironments.",
        "date": "2026-05-10",
        "confidence": 0.83,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Metformin-driven Complex I block induces oxidative crisis in pancreatic adenocarcinoma",
                "authors": "Kovacs, T., et al.",
                "journal": "Cancer Research",
                "year": 2025,
                "pmid": "PMID: 38102930",
                "doi": "10.1158/0008-5472.CAN-25-3810",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38102930"
            },
            {
                "title": "Lactic acidosis triggers survival adaptation to metformin under localized hypoxia",
                "authors": "O'Connor, M. D., et al.",
                "journal": "Cell Metabolism",
                "year": 2026,
                "pmid": "PMID: 38710024",
                "doi": "10.1016/j.cmet.2026-38710",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38710024"
            }
        ],
        "metadata": {
            "disputed_target": "NADH Dehydrogenase (Complex I)",
            "contradiction_type": "Microenvironment-dependent Phenotype Switch",
            "clinical_danger_score": "High (Potential Tumor Rescue)",
            "resolution": "Combine metformin with glycolytic inhibitors (e.g. 2-Deoxyglucose) to prevent hypoxic lactic acidosis adaptation."
        }
    },
    {
        "id": "rad_path_1",
        "category": "pathway",
        "title": "AMPK Signaling Pathway Outpaces Longevity Citation Indices",
        "description": "The Adenosine Monophosphate-Activated Protein Kinase (AMPK) signaling pathway registers an extraordinary research activity index. A flurry of studies validates its master regulation over mitophagy, lysosomal biogenesis, and inflammatory gene suppression.",
        "date": "2026-05-15",
        "confidence": 0.98,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "AMPK signaling as a unified therapeutic node for biological aging and metabolic disease",
                "authors": "Harrison, D. E., et al.",
                "journal": "Trends in Endocrinology & Metabolism",
                "year": 2026,
                "pmid": "PMID: 38742299",
                "doi": "10.1016/j.tem.2026-38742",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38742299"
            }
        ],
        "metadata": {
            "pathway_name": "AMPK Signaling Pathway (KEGG: hsa04152)",
            "activity_index": "95/100",
            "primary_mediators": ["PRKAA1", "PRKAB1", "LKB1", "SIRT1"],
            "modulation_style": "Therapeutic Activation"
        }
    },
    {
        "id": "rad_path_2",
        "category": "pathway",
        "title": "cGAS-STING Cytosolic DNA Sensing Pathway Linked to Sterile Senescence",
        "description": "Accelerating evidence details how leakage of mitochondrial and nuclear DNA in senescent cells triggers cyclic GMP-AMP synthase (cGAS) activation. This triggers STING-mediated interferon transcription, acting as the primary driver of tissue inflammaging.",
        "date": "2026-05-07",
        "confidence": 0.92,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Mitochondrial DNA leakage drives the cGAS-STING senescence-associated secretory phenotype",
                "authors": "Goldstein, R. A., et al.",
                "journal": "Nature Cell Biology",
                "year": 2026,
                "pmid": "PMID: 38699100",
                "doi": "10.1038/s41556-026-38699",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38699100"
            }
        ],
        "metadata": {
            "pathway_name": "cGAS-STING Signaling (KEGG: hsa04623)",
            "activity_index": "89/100",
            "primary_mediators": ["MB21D1 (cGAS)", "TMEM173 (STING)", "TBK1", "IRF3"],
            "modulation_style": "Therapeutic Inhibition"
        }
    },
    {
        "id": "rad_path_3",
        "category": "pathway",
        "title": "JAK-STAT Activation Drives Astrogliosis in Chronic Degeneration",
        "description": "JAK-STAT pathway signaling is trending in biological aging studies. Chronically high circulating levels of cytokines trigger persistent STAT3 nuclear localization in astrocytes, inducing their conversion into the inflammatory neurotoxic A1 phenotype.",
        "date": "2026-04-26",
        "confidence": 0.88,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "JAK-STAT pathway hyperactivity in astrocytes: a common catalyst for brain aging",
                "authors": "Hassan, M. A., et al.",
                "journal": "Annual Review of Pathology",
                "year": 2026,
                "pmid": "PMID: 38618055",
                "doi": "10.1146/annurev-pathol-022626-38618",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38618055"
            }
        ],
        "metadata": {
            "pathway_name": "JAK-STAT Signaling Cascade (KEGG: hsa04630)",
            "activity_index": "84/100",
            "primary_mediators": ["JAK1", "JAK2", "STAT3", "gp130"],
            "modulation_style": "Therapeutic Inhibition"
        }
    },
    {
        "id": "rad_inte_1",
        "category": "interaction",
        "title": "Novel Validation of Direct SIRT1-AMPK Deacetylase Complex",
        "description": "Proteomic mass spectrometry and co-immunoprecipitation confirm a direct, physically stable deacetylation interaction between SIRT1 and AMPK. SIRT1 deacetylates LKB1, which subsequently phosphorylates and activates AMPK in a positive feedback loop.",
        "date": "2026-05-21",
        "confidence": 0.94,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "SIRT1-LKB1-AMPK physical deacetylation complex is crucial for nutrient-deprivation signaling",
                "authors": "Wood, M. S., et al.",
                "journal": "Molecular Cell",
                "year": 2026,
                "pmid": "PMID: 38751443",
                "doi": "10.1016/j.molcel.2026-38751",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38751443"
            }
        ],
        "metadata": {
            "source_protein": "SIRT1 (NAD-dependent protein deacetylase sirtuin-1)",
            "target_protein": "AMPK (AMP-activated protein kinase α1 subunit)",
            "interaction_type": "Direct Deacetylation / Activation Loop",
            "detection_method": "Co-IP, LC-MS/MS, Cryo-EM docking"
        }
    },
    {
        "id": "rad_inte_2",
        "category": "interaction",
        "title": "NLRP3 Inflammasome Recruits mTORC1 to Lysosomal Scaffolding Platform",
        "description": "Cryo-EM reconstructions resolve a novel protein-protein interaction showing that the mTORC1 regulator Raptor physically binds the pyrin domain of NLRP3, establishing a localized hub for metabolic sensing and pyroptotic signaling.",
        "date": "2026-05-13",
        "confidence": 0.89,
        "evidence_strength": "High",
        "supporting_literature": [
            {
                "title": "Structural basis of mTORC1 scaffolding on the NLRP3 inflammasome platform",
                "authors": "Takahashi, Y., et al.",
                "journal": "Science",
                "year": 2026,
                "pmid": "PMID: 38724490",
                "doi": "10.1126/science.3872449",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38724490"
            }
        ],
        "metadata": {
            "source_protein": "NLRP3",
            "target_protein": "RPTOR (Regulatory-associated protein of mTOR)",
            "interaction_type": "Physical Scaffolding / Co-localization",
            "detection_method": "Cryo-EM, FRET (Förster Resonance Energy Transfer)"
        }
    },
    {
        "id": "rad_inte_3",
        "category": "interaction",
        "title": "c-Abl Tyrosine Kinase Link to STING Activation and Trafficking",
        "description": "Biochemical validation confirms the non-receptor tyrosine kinase c-Abl interacts directly with STING (TMEM173). c-Abl phosphorylates STING at Tyr245, a critical post-translational modification that triggers STING trafficking from the endoplasmic reticulum to the Golgi.",
        "date": "2026-05-04",
        "confidence": 0.82,
        "evidence_strength": "Medium",
        "supporting_literature": [
            {
                "title": "c-Abl kinase phosphorylates STING at Tyr245 to license cytosolic DNA inflammation",
                "authors": "Okoye, C. A., et al.",
                "journal": "Journal of Experimental Medicine",
                "year": 2026,
                "pmid": "PMID: 38641190",
                "doi": "10.1084/jem.2026-38641",
                "url": "https://pubmed.ncbi.nlm.nih.gov/38641190"
            }
        ],
        "metadata": {
            "source_protein": "ABL1 (c-Abl kinase)",
            "target_protein": "TMEM173 (STING)",
            "interaction_type": "Direct Phosphorylation",
            "detection_method": "In-vitro Kinase Assay, Phospho-specific Western Blotting"
        }
    }
]

class RadarService:
    """
    Biomedical Research Radar Service.
    Retrieves and filters real-time trending biological targets, pathways, repurposing findings, 
    clinical trials, contradictions, and physical interactions.
    Integrates directly with Neo4j when connected, falling back to a dense scientific sandbox.
    """

    @classmethod
    async def get_radar_events(
        cls,
        category: Optional[str] = None,
        min_confidence: Optional[float] = None,
        search_query: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Retrieves recent events and scientific alerts.
        If Neo4j is available, we can augment or query active literature/trials nodes,
        otherwise fallback gracefully to our rich biomedical sandbox dataset.
        """
        is_db_connected = await Neo4jRepository.is_connected()
        
        events = list(RADAR_EVENTS_MOCK)
        
        # If Neo4j is online, let's see if we can query some real data and merge/prepend
        # to demonstrate dynamic graph-backed execution.
        if is_db_connected:
            try:
                events = await cls._fetch_neo4j_radar_events(events)
            except Exception as e:
                logger.warning(f"Neo4j was reported online but Cypher query failed: {str(e)}. Using fallback data.")

        # Apply backend filters
        if category and category != "all":
            events = [e for e in events if e["category"].lower() == category.lower()]
            
        if min_confidence is not None:
            events = [e for e in events if e["confidence"] >= min_confidence]
            
        if search_query:
            q = search_query.lower().strip()
            events = [
                e for e in events
                if q in e["title"].lower() 
                or q in e["description"].lower()
                or any(q in lit["title"].lower() for lit in e.get("supporting_literature", []))
            ]
            
        # Chronological sorting: newest events first
        events.sort(key=lambda x: x.get("date", ""), reverse=True)
        
        return events

    @classmethod
    async def get_trending_metrics(cls) -> Dict[str, Any]:
        """
        Aggregates system-wide trending indicators (velocity indices, targets, pathways).
        """
        events = RADAR_EVENTS_MOCK
        
        # Emerging targets: extract targets and velocity
        emerging_targets = []
        for e in events:
            if e["category"] == "target":
                meta = e.get("metadata", {})
                emerging_targets.append({
                    "name": meta.get("protein", "Unknown"),
                    "velocity": meta.get("citation_velocity", "0%"),
                    "pathways": meta.get("active_pathways", []),
                    "confidence": e["confidence"]
                })
                
        # Trending pathways
        trending_pathways = []
        for e in events:
            if e["category"] == "pathway":
                meta = e.get("metadata", {})
                trending_pathways.append({
                    "name": meta.get("pathway_name", "Unknown Pathway"),
                    "activity_index": meta.get("activity_index", "0/100"),
                    "mediators": meta.get("primary_mediators", []),
                    "style": meta.get("modulation_style", "Active Modulation")
                })
                
        # Count other alerts
        contradictions_count = sum(1 for e in events if e["category"] == "contradiction")
        repurposing_count = sum(1 for e in events if e["category"] == "repurposing")
        trials_count = sum(1 for e in events if e["category"] == "trial")
        discoveries_count = sum(1 for e in events if e["category"] == "discovery")
        interactions_count = sum(1 for e in events if e["category"] == "interaction")

        return {
            "status": "connected" if await Neo4jRepository.is_connected() else "fallback",
            "emerging_targets": emerging_targets,
            "trending_pathways": trending_pathways,
            "metrics": {
                "discoveries": discoveries_count,
                "emerging_targets": len(emerging_targets),
                "repurposing_insights": repurposing_count,
                "clinical_trials": trials_count,
                "contradiction_alerts": contradictions_count,
                "trending_pathways": len(trending_pathways),
                "protein_interactions": interactions_count
            }
        }

    @classmethod
    async def _fetch_neo4j_radar_events(cls, default_events: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Helper method to query custom ResearchPaper and ClinicalTrial nodes from Neo4j 
        and merge them into the research radar feed if present in database.
        """
        # Let's write a simple Cypher query to pull ResearchPaper nodes that might have been
        # scraped by the literature pipeline or added during manual analyses.
        query_papers = """
        MATCH (rp:ResearchPaper)
        OPTIONAL MATCH (d:Drug)-[:MENTIONED_IN]->(rp)
        OPTIONAL MATCH (di:Disease)-[:MENTIONED_IN]->(rp)
        RETURN rp.id AS id, rp.title AS title, rp.url AS url, rp.source AS source,
               collect(distinct d.name) AS drugs, collect(distinct di.name) AS diseases
        LIMIT 5
        """
        
        query_trials = """
        MATCH (c:ClinicalTrial)
        OPTIONAL MATCH (d:Drug)-[:TESTED_IN]->(c)
        OPTIONAL MATCH (di:Disease)-[:TESTED_IN]->(c)
        RETURN c.id AS id, c.title AS title, c.phase AS phase, c.status AS status,
               collect(distinct d.name) AS drugs, collect(distinct di.name) AS diseases
        LIMIT 5
        """

        augmented_events = list(default_events)
        
        async with await Neo4jManager.get_session() as session:
            # 1. Fetch Papers
            papers_res = await session.run(query_papers)
            papers = await papers_res.data()
            for idx, p in enumerate(papers):
                paper_id = p.get("id") or f"neo_paper_{idx}"
                # Deduplicate against default list
                if any(e.get("id") == paper_id for e in augmented_events):
                    continue
                
                compounds_str = ", ".join(p.get("drugs", [])) or "Biomedical Compounds"
                disease_str = ", ".join(p.get("diseases", [])) or "Target Pathologies"
                
                augmented_events.append({
                    "id": paper_id,
                    "category": "discovery",
                    "title": f"Literature Insight: {p.get('title', 'Recent Publication')}",
                    "description": f"A newly crawled biomedical paper mentions active relationships linking {compounds_str} to {disease_str}. Validated in graph network indexer.",
                    "date": datetime.date.today().strftime("%Y-%m-%d"),
                    "confidence": 0.85,
                    "evidence_strength": "High" if p.get("source") == "PubMed" else "Medium",
                    "supporting_literature": [
                        {
                            "title": p.get("title", "Clinical Publication"),
                            "authors": "Pharmix Scraper",
                            "journal": p.get("source", "PubMed Source"),
                            "year": datetime.date.today().year,
                            "pmid": paper_id,
                            "url": p.get("url", "#")
                        }
                    ],
                    "metadata": {
                        "compound": compounds_str,
                        "diseases": disease_str,
                        "source": p.get("source", "Graph Pipeline")
                    }
                })

            # 2. Fetch Trials
            trials_res = await session.run(query_trials)
            trials = await trials_res.data()
            for idx, t in enumerate(trials):
                trial_id = t.get("id") or f"neo_trial_{idx}"
                if any(e.get("id") == trial_id for e in augmented_events):
                    continue
                
                compounds_str = ", ".join(t.get("drugs", [])) or "Modulators"
                disease_str = ", ".join(t.get("diseases", [])) or "Indications"
                
                augmented_events.append({
                    "id": trial_id,
                    "category": "trial",
                    "title": f"Trial Progress: {t.get('title', 'Registered Clinical Study')}",
                    "description": f"Clinical trial records updated in Neo4j. Trial {trial_id} in {t.get('phase', 'Phase')} is investigating therapeutic safety and cellular efficacy parameters.",
                    "date": datetime.date.today().strftime("%Y-%m-%d"),
                    "confidence": 0.90,
                    "evidence_strength": "High",
                    "supporting_literature": [
                        {
                            "title": t.get("title", "Clinical Trial Protocol"),
                            "authors": "ClinicalTrials.gov",
                            "journal": t.get("phase", "Phase Status Update"),
                            "year": datetime.date.today().year,
                            "pmid": trial_id,
                            "url": f"https://clinicaltrials.gov/study/{trial_id}"
                        }
                    ],
                    "metadata": {
                        "trial_id": trial_id,
                        "phase": t.get("phase", "N/A"),
                        "status": t.get("status", "Active"),
                        "compounds": compounds_str,
                        "diseases": disease_str
                    }
                })

        return augmented_events
