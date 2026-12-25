from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.db.database import Base, SessionLocal, engine
from app.models import User
from app.models.user import Role


def initialize_database() -> None:
    print(f"Database connection: {engine.url}")
    try:
        with engine.connect() as conn:
            print("Database connection successful.")
    except Exception as exc:
        print(f"Database connection check failed: {exc}")

    Base.metadata.create_all(bind=engine)
    print("Database tables verified/created.")

    db: Session = SessionLocal()
    try:
        admin = db.query(User).filter(User.email == settings.ADMIN_EMAIL).first()
        if admin is None:
            admin = User(
                full_name=settings.ADMIN_NAME,
                email=settings.ADMIN_EMAIL,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role=Role.ADMIN,
                is_active=True,
            )
            db.add(admin)
            print("Seed admin user created.")

        nurse = db.query(User).filter(User.email == settings.NURSE_EMAIL).first()
        if nurse is None:
            nurse = User(
                full_name=settings.NURSE_NAME,
                email=settings.NURSE_EMAIL,
                password_hash=hash_password(settings.NURSE_PASSWORD),
                role=Role.NURSE,
                is_active=True,
            )
            db.add(nurse)
            print("Seed nurse user created.")

        db.commit()
        print("Initialization complete.")
    except Exception as exc:
        db.rollback()
        print(f"Database initialization failed: {exc}")
        raise
    finally:
        db.close()
