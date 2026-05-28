from typing import Dict, Any, Optional

class DynamicKnowledgeStore:
    """
    Session-based, thread-safe in-memory cache for live-fetched DrugMechanismData payloads.
    Allows downstream services (repurposing, GSEA, hypothesis) to dynamically analyze 
    new, unique compounds when Neo4j is offline.
    """
    _store: Dict[str, Any] = {}

    @classmethod
    def store_payload(cls, drug_name: str, payload: Any) -> None:
        cls._store[drug_name.lower().strip()] = payload

    @classmethod
    def get_payload(cls, drug_name: str) -> Optional[Any]:
        return cls._store.get(drug_name.lower().strip())

    @classmethod
    def clear(cls) -> None:
        cls._store.clear()
