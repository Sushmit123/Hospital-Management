from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import ROOT_DIR, UPLOAD_ROOT, settings
from app.db.init_db import initialize_database
from app.routers import admin, auth, employees, medicines, nurse, patients, reports, vitals

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="Hospital Management System backend API with JWT auth, patient records and nurse workflows.",
    docs_url="/docs",
    redoc_url="/redoc",
    swagger_ui_parameters={"persistAuthorization": True},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_ROOT)), name="uploads")

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(patients.router)
app.include_router(vitals.router)
app.include_router(reports.router)
app.include_router(employees.router)
app.include_router(nurse.router)
app.include_router(medicines.router)

initialize_database()


@app.on_event("startup")
def startup_event():
    initialize_database()


@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.PROJECT_NAME}
