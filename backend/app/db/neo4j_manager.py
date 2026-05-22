import os
import logging
from typing import Optional
from neo4j import AsyncGraphDatabase, AsyncDriver, AsyncSession
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

class Neo4jManager:
    """
    Production-grade Connection Manager for Neo4j Graph Database.
    Handles thread-safe asynchronous driver instantiation, session provisioning,
    and automatic cleanup during application shutdown.
    """
    
    _driver: Optional[AsyncDriver] = None

    @classmethod
    async def get_driver(cls) -> AsyncDriver:
        """
        Retrieve or initialize the global async Neo4j driver instance.
        """
        if cls._driver is None:
            uri = os.getenv("NEO4J_URI", "").strip()
            if not uri:
                uri = "bolt://localhost:7687"
            user = os.getenv("NEO4J_USER", "neo4j")
            password = os.getenv("NEO4J_PASSWORD", "password")
            
            logger.info(f"Initializing Async Neo4j Driver connected to: {uri}")
            try:
                cls._driver = AsyncGraphDatabase.driver(uri, auth=(user, password))
            except Exception as e:
                logger.error(f"Failed to instantiate Neo4j connection: {str(e)}")
                raise
        return cls._driver

    @classmethod
    async def close(cls) -> None:
        """
        Close the global driver connection pool cleanly on shutdown.
        """
        if cls._driver is not None:
            logger.info("Closing Neo4j Driver connection pool...")
            await cls._driver.close()
            cls._driver = None

    @classmethod
    async def get_session(cls) -> AsyncSession:
        """
        Acquire an asynchronous session from the connection pool.
        """
        driver = await cls.get_driver()
        return driver.session()
