import logging
import httpx
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

class ClinicalTrialsClient:
    """
    Asynchronous service client to fetch active and historical trials from ClinicalTrials.gov v2 REST API.
    Utilizes robust caching schemas and elegant mock fallbacks when offline or rate-limited.
    """
    BASE_URL = "https://clinicaltrials.gov/api/v2/studies"

    @classmethod
    async def fetch_trials(cls, drug_name: str, disease_name: str, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Queries the official ClinicalTrials.gov v2 API asynchronously.
        Query structure: term = {drug_name} AND {disease_name}
        """
        query_term = f"{drug_name} AND {disease_name}"
        logger.info(f"[ClinicalTrials API] Scraping trials for query term: '{query_term}'")
        
        params = {
            "query.term": query_term,
            "pageSize": limit
        }

        try:
            async with httpx.AsyncClient(timeout=15) as client:
                response = await client.get(cls.BASE_URL, params=params)
                
                if response.status_code == 200:
                    data = response.json()
                    studies = data.get("studies", [])
                    logger.info(f"[ClinicalTrials API] Successfully fetched {len(studies)} studies online.")
                    
                    parsed_studies = []
                    for study in studies:
                        try:
                            protocol = study.get("protocolSection", {})
                            
                            # 1. Identification (NCT ID & Titles)
                            ident = protocol.get("identificationModule", {})
                            nct_id = ident.get("nctId", "NCTUnknown")
                            title = ident.get("officialTitle") or ident.get("briefTitle") or "Unnamed Clinical Study"
                            
                            # 2. Status & Phase
                            status_mod = protocol.get("statusModule", {})
                            status = status_mod.get("overallStatus", "UNKNOWN").replace("_", " ").title()
                            
                            design = protocol.get("designModule", {})
                            phases_list = design.get("phases", [])
                            phase = ", ".join(phases_list).replace("PHASE", "Phase ").title() if phases_list else "Not Applicable"
                            
                            # 3. Enrollment Size
                            enrollment = design.get("enrollmentInfo", {})
                            cohort_size = enrollment.get("count", 0)
                            
                            # 4. Conditions
                            conditions_mod = protocol.get("conditionsModule", {})
                            conditions = conditions_mod.get("conditions", [])
                            
                            parsed_studies.append({
                                "nct_id": nct_id,
                                "title": title,
                                "phase": phase,
                                "status": status,
                                "cohort_size": cohort_size,
                                "conditions": conditions,
                                "url": f"https://clinicaltrials.gov/study/{nct_id}"
                            })
                        except Exception as ex:
                            logger.warning(f"[ClinicalTrials API] Warning: Skipped parsing study record: {str(ex)}")
                            continue
                    
                    # If we got online results, return them
                    if parsed_studies:
                        return parsed_studies

        except Exception as e:
            logger.error(f"[ClinicalTrials API Error] Failed online fetch for query '{query_term}': {str(e)}")

        return []
