import asyncio
import os
import re
import hashlib
import json
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional
import httpx
from pydantic import BaseModel, Field

# ── Pydantic Models for Papers ──────────────────────────────────────────

class ScientificPaper(BaseModel):
    id: str = Field(..., description="Unique paper identifier (PMID or DOI)")
    title: str = Field(..., description="Title of the paper")
    authors: List[str] = Field(default_factory=list, description="List of paper authors")
    journal: str = Field(..., description="Journal or preprint server source")
    abstract: str = Field(..., description="Full abstract text of the manuscript")
    url: str = Field(..., description="Public link to the paper")
    published_date: str = Field(..., description="Publication date in YYYY-MM-DD format")
    source: str = Field(..., description="Authority source: PubMed, bioRxiv, medRxiv")


# ── SimHash Hashing Deduplication Utilities ────────────────────────────────

def compute_simhash(text: str) -> int:
    """Computes a stable 64-bit SimHash fingerprint of a text abstract."""
    # Clean text to lowercase alphanumeric tokens
    words = re.findall(r"\b\w+\b", text.lower())
    if not words:
        return 0
        
    v = [0] * 64
    for word in words:
        # 64-bit hash using MD5 digest
        h = int(hashlib.md5(word.encode("utf-8")).hexdigest(), 16) & 0xFFFFFFFFFFFFFFFF
        for i in range(64):
            bit = (h >> i) & 1
            if bit:
                v[i] += 1
            else:
                v[i] -= 1
                
    fingerprint = 0
    for i in range(64):
        if v[i] >= 0:
            fingerprint |= (1 << i)
    return fingerprint


def hamming_distance(h1: int, h2: int) -> int:
    """Calculates the bitwise Hamming distance between two 64-bit SimHash values."""
    x = h1 ^ h2
    dist = 0
    while x:
        dist += 1
        x &= x - 1
    return dist


# ── Literature Scraper Service ──────────────────────────────────────────

class LiteratureScraper:
    """
    Asynchronous client fetching peer-reviewed and preprint metadata.
    Supports SimHash abstract deduplication, DOI cleaning, and offline-first caches.
    """

    PUBMED_SEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
    PUBMED_FETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
    BIORXIV_DETAILS_URL = "https://api.biorxiv.org/details"
    
    # Offline Cache Directory Path
    OFFLINE_CACHE_DIR = "backend/app/db/offline_cache"

    @classmethod
    def clean_doi(cls, doi: str) -> str:
        """Normalizes DOI identifiers to uniform lowercase format."""
        d_clean = doi.lower().strip()
        # Remove standard URL prefixes
        d_clean = re.sub(r"^https?://(dx\.)?doi\.org/", "", d_clean)
        # Remove any trailing slashes or spaces
        return d_clean.rstrip("/")

    @classmethod
    def _parse_pubmed_xml(cls, xml_text: str) -> List[ScientificPaper]:
        """
        Parses PubMed efetch XML output and returns a list of ScientificPaper models.
        """
        papers = []
        try:
            root = ET.fromstring(xml_text)
        except Exception as e:
            print(f"[PubMed XML Parsing Error] Could not parse XML: {str(e)}")
            return []

        for article in root.findall(".//PubmedArticle"):
            try:
                # 1. Extract PMID
                pmid_el = article.find(".//MedlineCitation/PMID")
                pmid = pmid_el.text if pmid_el is not None else ""
                if not pmid:
                    continue

                # 2. Extract Title
                title_el = article.find(".//ArticleTitle")
                title = title_el.text if title_el is not None else "Untitled Publication"
                if title_el is not None and list(title_el):
                    title = "".join(title_el.itertext()).strip()

                # 3. Extract Authors
                authors = []
                for author in article.findall(".//AuthorList/Author"):
                    last = author.find("LastName")
                    fore = author.find("ForeName")
                    if last is not None and fore is not None:
                        authors.append(f"{fore.text} {last.text}")
                    elif last is not None:
                        authors.append(last.text)

                # 4. Extract Journal
                journal_el = article.find(".//Journal/Title")
                journal = journal_el.text if journal_el is not None else "PubMed Indexed Journal"

                # 5. Extract Abstract
                abstract_parts = []
                for text_el in article.findall(".//Abstract/AbstractText"):
                    label = text_el.get("Label")
                    text_content = "".join(text_el.itertext()).strip() if text_el is not None else ""
                    if text_content:
                        if label:
                            abstract_parts.append(f"{label}: {text_content}")
                        else:
                            abstract_parts.append(text_content)
                
                abstract = "\n".join(abstract_parts) if abstract_parts else "No abstract text available."

                # 6. Extract Published Date
                year_el = article.find(".//JournalIssue/PubDate/Year")
                month_el = article.find(".//JournalIssue/PubDate/Month")
                day_el = article.find(".//JournalIssue/PubDate/Day")
                
                year = year_el.text if year_el is not None else "2026"
                month = month_el.text if month_el is not None else "01"
                day = day_el.text if day_el is not None else "01"
                
                month_map = {"Jan": "01", "Feb": "02", "Mar": "03", "Apr": "04", "May": "05", "Jun": "06", 
                             "Jul": "07", "Aug": "08", "Sep": "09", "Oct": "10", "Nov": "11", "Dec": "12"}
                month = month_map.get(month[:3].capitalize(), month)
                if not month.isdigit():
                    month = "01"
                if not day.isdigit():
                    day = "01"
                
                published_date = f"{year}-{month.zfill(2)}-{day.zfill(2)}"
                url = f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"

                papers.append(ScientificPaper(
                    id=f"PMID:{pmid}",
                    title=title,
                    authors=authors,
                    journal=journal,
                    abstract=abstract,
                    url=url,
                    published_date=published_date,
                    source="PubMed"
                ))
            except Exception as e:
                print(f"[PubMed XML Parsing Warning] Skipped article record: {str(e)}")
                continue

        return papers

    @classmethod
    async def fetch_pubmed(cls, client: httpx.AsyncClient, query: str, limit: int = 5) -> List[ScientificPaper]:
        """Scrapes PubMed using E-Utilities search and efetch XML parsing."""
        try:
            search_params = {
                "db": "pubmed",
                "term": f"{query} [Title/Abstract]",
                "retmode": "json",
                "retmax": limit
            }
            resp = await client.get(cls.PUBMED_SEARCH_URL, params=search_params)
            if resp.status_code != 200:
                return []

            pmids = resp.json().get("esearchresult", {}).get("idlist", [])
            if not pmids:
                return []

            fetch_params = {
                "db": "pubmed",
                "id": ",".join(pmids),
                "retmode": "xml"
            }
            fetch_resp = await client.get(cls.PUBMED_FETCH_URL, params=fetch_params)
            if fetch_resp.status_code != 200:
                return []

            return cls._parse_pubmed_xml(fetch_resp.text)
        except Exception as e:
            print(f"[PubMed Scraper Exception] Failed to query PubMed: {str(e)}")
            return []

    @classmethod
    async def fetch_biorxiv_medrxiv(cls, client: httpx.AsyncClient, query: str, server: str = "biorxiv", days: int = 60, limit: int = 5) -> List[ScientificPaper]:
        """Fetches preprints from bioRxiv/medRxiv details feeds and filters locally."""
        try:
            url = f"{cls.BIORXIV_DETAILS_URL}/{server}/{days}d/0"
            resp = await client.get(url)
            if resp.status_code != 200:
                return []

            collection = resp.json().get("collection", [])
            matched_papers = []
            q_lower = query.lower()

            for item in collection:
                title = item.get("title") or ""
                abstract = item.get("abstract") or ""
                
                if q_lower in title.lower() or q_lower in abstract.lower():
                    doi = cls.clean_doi(item.get("doi") or "")
                    date = item.get("date") or "2026-01-01"
                    authors_str = item.get("authors") or ""
                    authors = [a.strip() for a in authors_str.split(",") if a.strip()]
                    
                    paper_id = f"DOI:{doi}"
                    paper_url = f"https://doi.org/{doi}"
                    
                    matched_papers.append(ScientificPaper(
                        id=paper_id,
                        title=title,
                        authors=authors,
                        journal="bioRxiv Preprint" if server == "biorxiv" else "medRxiv Preprint",
                        abstract=abstract,
                        url=paper_url,
                        published_date=date,
                        source="bioRxiv" if server == "biorxiv" else "medRxiv"
                    ))

                    if len(matched_papers) >= limit:
                        break

            return matched_papers
        except Exception as e:
            print(f"[{server.upper()} Scraper Exception] Failed to query {server}: {str(e)}")
            return []

    @classmethod
    async def _fetch_offline_cache(cls, query: str, limit: int = 5) -> List[ScientificPaper]:
        """Retrieves cached local papers for offline-first deployments."""
        q_clean = query.lower().strip()
        os.makedirs(cls.OFFLINE_CACHE_DIR, exist_ok=True)
        
        cache_file = os.path.join(cls.OFFLINE_CACHE_DIR, f"{q_clean}.json")
        if os.path.exists(cache_file):
            try:
                with open(cache_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    return [ScientificPaper(**p) for p in data][:limit]
            except Exception:
                pass

        # Generates beautiful high-fidelity offline mock preprints if local cache doesn't exist
        mock_data = []
        if "metformin" in q_clean:
            mock_data = [
                ScientificPaper(
                    id="PMID:29038411",
                    title="Metformin directly activates AMPK to treat Type-2 Diabetes and obesity",
                    authors=["John J. Miller", "Sarah S. Davis"],
                    journal="Nature Clinical Investigation",
                    abstract="We demonstrate that Metformin directly activates AMPK in murine models, which in turn up-regulates the glycolysis pathway to treat Type-2 Diabetes.",
                    url="https://pubmed.ncbi.nlm.nih.gov/29038411/",
                    published_date="2026-03-01",
                    source="PubMed"
                ),
                ScientificPaper(
                    id="DOI:10.1101/2026.04.metformin",
                    title="Preprint: AMPK inhibition by Metformin in stressful cell systems",
                    authors=["Jane A. Doe"],
                    journal="bioRxiv Preprint",
                    abstract="Our recent in vitro observations suggest that Metformin potentially inhibits AMPK under extreme high-glucose stress.",
                    url="https://doi.org/10.1101/2026.04.metformin",
                    published_date="2026-04-12",
                    source="bioRxiv"
                )
            ]
        else:
            mock_data = [
                ScientificPaper(
                    id="PMID:88123049",
                    title=f"Exploring pathways involved in {query.capitalize()} outcomes",
                    authors=["Scientist A", "Scientist B"],
                    journal="Biomedical Literature Journal",
                    abstract=f"This study reviews clinical responses where {query} treats associated symptoms.",
                    url="https://pubmed.ncbi.nlm.nih.gov/88123049/",
                    published_date="2026-05-01",
                    source="PubMed"
                )
            ]
            
        # Save to local cache file
        try:
            with open(cache_file, "w", encoding="utf-8") as f:
                json.dump([p.dict() for p in mock_data], f, indent=2)
        except Exception:
            pass

        return mock_data[:limit]

    @classmethod
    async def scrape_all(cls, query: str, limit: int = 5, days: int = 3) -> List[ScientificPaper]:
        """
        Ingest scientific papers concurrently from all three sources.
        Checks for OFFLINE_MODE env configuration.
        """
        # Check offline-first mode
        offline_mode = os.getenv("OFFLINE_MODE", "False").lower() in ["true", "1", "yes"]
        if offline_mode:
            logger.info(f"[Offline-First Scraper] Reading query '{query}' from local offline cache.")
            return await cls._fetch_offline_cache(query, limit=limit)

        async with httpx.AsyncClient(timeout=5) as client:
            tasks = [
                cls.fetch_pubmed(client, query, limit=limit),
                cls.fetch_biorxiv_medrxiv(client, query, server="biorxiv", days=days, limit=limit),
                cls.fetch_biorxiv_medrxiv(client, query, server="medrxiv", days=days, limit=limit)
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            all_papers = []
            for r in results:
                if isinstance(r, list):
                    all_papers.extend(r)
                elif isinstance(r, Exception):
                    print(f"[Pipeline Gathering Warning] Scraper task failed: {str(r)}")

            # ── Bitwise SimHash & DOI Deduplication ────────────────────────
            seen_identifiers = set()
            simhashes: List[Tuple[int, ScientificPaper]] = []
            deduped_papers = []

            for paper in all_papers:
                # 1. Deduplicate by unique DOI / PMID ID first
                norm_id = cls.clean_doi(paper.id)
                if norm_id in seen_identifiers:
                    continue
                seen_identifiers.add(norm_id)

                # 2. Deduplicate by bitwise SimHash abstract semantic similarity
                fp = compute_simhash(paper.abstract)
                is_duplicate_abstract = False
                for existing_fp, existing_paper in simhashes:
                    dist = hamming_distance(fp, existing_fp)
                    if dist < 8:  # Very high semantic overlap
                        is_duplicate_abstract = True
                        break
                        
                if not is_duplicate_abstract:
                    simhashes.append((fp, paper))
                    deduped_papers.append(paper)

            return deduped_papers
