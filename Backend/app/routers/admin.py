from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.patient import Patient, PatientStatus
from app.models.patient_vitals import PatientVital
from app.models.user import Role, User

router = APIRouter(prefix="/api/v1")


@router.get("/admin/dashboard")
def admin_dashboard(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    today = datetime.utcnow().date()
    patients = db.query(Patient).filter(Patient.is_deleted.is_(False)).all()
    serious_patients = sum(1 for p in patients if p.status == PatientStatus.SERIOUS)
    stable_patients = sum(1 for p in patients if p.status == PatientStatus.STABLE)
    admitted_patients = sum(1 for p in patients if p.status == PatientStatus.ADMITTED)
    discharged_patients = sum(1 for p in patients if p.status == PatientStatus.DISCHARGED)
    daily_checked_patients = db.query(PatientVital.patient_id).filter(PatientVital.measured_at >= datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)).distinct().count()

    patient_list = []
    for patient in patients:
        latest_vital = sorted(patient.vitals, key=lambda v: v.measured_at or datetime.min, reverse=True)[0] if patient.vitals else None
        patient_list.append({
            "patient_id": patient.id,
            "patient_code": patient.patient_code,
            "patient_name": patient.full_name,
            "age": (datetime.utcnow().year - patient.date_of_birth.year) if patient.date_of_birth else None,
            "gender": patient.gender,
            "ward": patient.ward,
            "bed_number": patient.bed_number,
            "heart_rate": latest_vital.heart_rate if latest_vital else None,
            "spo2": latest_vital.spo2 if latest_vital else None,
            "systolic_bp": latest_vital.systolic_bp if latest_vital else None,
            "diastolic_bp": latest_vital.diastolic_bp if latest_vital else None,
            "patient_status": patient.status.value,
            "last_updated_at": latest_vital.measured_at if latest_vital else patient.updated_at,
            "latest_vital_id": latest_vital.id if latest_vital else None,
        })

    return {
        "total_patients": len(patients),
        "serious_patients": serious_patients,
        "daily_checked_patients": daily_checked_patients,
        "stable_patients": stable_patients,
        "admitted_patients": admitted_patients,
        "discharged_patients": discharged_patients,
        "patient_list": patient_list,
    }


@router.get("/admin/dashboard/patients")
def admin_dashboard_patients(
    search: str | None = None,
    status: str | None = None,
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    query = db.query(Patient).filter(Patient.is_deleted.is_(False))
    if search:
        query = query.filter(or_(Patient.full_name.ilike(f"%{search}%"), Patient.patient_code.ilike(f"%{search}%")))
    if status:
        query = query.filter(Patient.status == status)

    total = query.count()
    items = query.order_by(Patient.updated_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [{
        "patient_id": p.id,
        "patient_code": p.patient_code,
        "patient_name": p.full_name,
        "ward": p.ward,
        "status": p.status.value,
        "admission_date": p.admission_date,
    } for p in items], "total": total, "page": page, "page_size": page_size}
