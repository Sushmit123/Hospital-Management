import os
import uuid

os.environ.setdefault(
    "DATABASE_URL",
    os.environ.get(
        "TEST_DATABASE_URL",
        "postgresql+psycopg2://postgres@localhost:5432/test_hospital",
    ),
)
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("ADMIN_EMAIL", "admin@hospital.com")
os.environ.setdefault("ADMIN_PASSWORD", "Admin@123")
os.environ.setdefault("NURSE_EMAIL", "nurse@hospital.com")
os.environ.setdefault("NURSE_PASSWORD", "Nurse@123")

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_login_admin_and_profile():
    response = client.post("/api/v1/auth/login", json={"email": "admin@hospital.com", "password": "Admin@123"})
    assert response.status_code == 200, response.text
    payload = response.json()
    assert "access_token" in payload
    assert payload["user"]["role"] == "ADMIN"

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {payload['access_token']}"},
    )
    assert me.status_code == 200, me.text
    assert me.json()["email"] == "admin@hospital.com"


def test_create_patient_as_admin():
    login = client.post("/api/v1/auth/login", json={"email": "admin@hospital.com", "password": "Admin@123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    patient_code = f"P-{uuid.uuid4().hex[:8].upper()}"

    response = client.post(
        "/api/v1/patients",
        json={
            "patient_code": patient_code,
            "full_name": "Rajesh Kumar",
            "gender": "Male",
            "blood_group": "O+",
            "phone": "9876543210",
            "address": "Bengaluru",
            "diagnosis": "Fever",
            "ward": "Ward A",
            "bed_number": "A-12",
            "status": "ADMITTED",
        },
        headers=headers,
    )
    assert response.status_code == 200, response.text
    assert response.json()["patient_code"] == patient_code


def test_nurse_dashboard_requires_nurse():
    login = client.post("/api/v1/auth/login", json={"email": "nurse@hospital.com", "password": "Nurse@123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/v1/nurse/dashboard", headers=headers)
    assert response.status_code == 200, response.text
    assert "assigned_patients_count" in response.json()
