from __future__ import annotations

from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def get_database_url() -> str:
    database_url = settings.DATABASE_URL.strip()
    if not database_url.startswith(("postgresql://", "postgresql+")):
        raise ValueError("DATABASE_URL must use PostgreSQL.")
    return database_url


def build_engine() -> Engine:
    database_url = get_database_url()
    return create_engine(database_url, pool_pre_ping=True, future=True)


def get_session_local():
    engine = build_engine()
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


engine = build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
