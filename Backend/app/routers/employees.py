from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.core.security import hash_password
from app.db.database import get_db
from app.models.user import Role, User
from app.schemas.user import UserCreate, UserOut, UserUpdate

router = APIRouter(prefix="/api/v1")


@router.post("/employees", response_model=UserOut)
def create_employee(payload: UserCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Employee email already exists")
    employee = User(
        full_name=payload.full_name,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role=Role.NURSE,
        phone=payload.phone,
        employee_code=payload.employee_code or f"NUR-{abs(hash(payload.email.lower())) % 100000:05d}",
        gender=payload.gender,
        joining_date=payload.joining_date,
        shift=payload.shift,
        address=payload.address,
        is_active=payload.is_active,
    )
    db.add(employee); db.commit(); db.refresh(employee)
    return employee


@router.get("/employees", response_model=list[UserOut])
def list_employees(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    return db.query(User).filter(User.role == Role.NURSE).order_by(User.created_at.desc()).all()


@router.get("/employees/{employee_id}", response_model=UserOut)
def get_employee(employee_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    employee = db.query(User).filter(User.id == employee_id, User.role == Role.NURSE).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.put("/employees/{employee_id}", response_model=UserOut)
def update_employee(employee_id: str, payload: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    employee = db.query(User).filter(User.id == employee_id, User.role == Role.NURSE).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(employee, field, value)
    db.commit(); db.refresh(employee)
    return employee


@router.delete("/employees/{employee_id}")
def delete_employee(employee_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    employee = db.query(User).filter(User.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if employee.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot remove your own account")
    if employee.role == Role.ADMIN:
        active_admins = db.query(User).filter(User.role == Role.ADMIN, User.is_active.is_(True)).count()
        if active_admins <= 1:
            raise HTTPException(status_code=400, detail="Cannot disable the last active admin")
    employee.is_active = False
    db.commit()
    return {"message": "Employee deactivated successfully"}


@router.patch("/employees/{employee_id}/status")
def patch_employee_status(employee_id: str, active: bool, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    employee = db.query(User).filter(User.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if employee.id == current_user.id and not active:
        raise HTTPException(status_code=400, detail="You cannot disable your own account")
    if employee.role == Role.ADMIN and not active:
        active_admins = db.query(User).filter(User.role == Role.ADMIN, User.is_active.is_(True)).count()
        if active_admins <= 1:
            raise HTTPException(status_code=400, detail="Cannot disable the last active admin")
    employee.is_active = active
    db.commit()
    return {"message": "Employee status updated", "is_active": employee.is_active}
