from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Engine Asíncrono optimizado para FastAPI
engine = create_async_engine(
    DATABASE_URL,
    echo=True,          # Muestra SQL en consola (útil para debug)
    pool_pre_ping=True, # Verifica que la conexión esté viva antes de usarla
    # pool_size=20,     # Opcional: Ajustar según necesidad
    # max_overflow=10
)

AsyncSessionLocal = sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()