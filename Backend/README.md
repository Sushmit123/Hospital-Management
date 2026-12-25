# Hospital Management System Backend

A FastAPI-based hospital management backend with role-based access control, patient management, nurse workflows, medicine tracking, and document uploads.

## Features

- JWT authentication for ADMIN and NURSE roles
- Patient CRUD and soft-delete support
- Patient vitals and monitoring history
- Patient medical reports with file uploads
- Medicine and medicine schedule tracking
- Employee management for nurse accounts
- Admin and nurse dashboard summaries
- Automatic database/table creation and seed users
- Swagger/OpenAPI docs at `/docs` and `/redoc`

## Tech Stack

- Python 3.11+
- FastAPI
- SQLAlchemy
- PostgreSQL
- Pydantic + Pydantic Settings
- JWT with python-jose
- bcrypt password hashing
- Alembic-ready project structure

## Project Structure

- `app/main.py` — app entry point
- `app/core/` — config, security, dependencies
- `app/db/` — database and startup initialization
- `app/models/` — SQLAlchemy models
- `app/routers/` — API endpoint modules
- `app/schemas/` — request/response validation models
- `app/services/` — audit logging helpers
- `uploads/` — uploaded patient documents
- `alembic/` — migration scaffolding

## Setup

1. Create and activate a virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Copy environment variables:

```bash
copy .env.example .env
```

4. Update `.env` with your PostgreSQL connection string:

```env
DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@localhost:5432/hospital_management
```

Create the `hospital_management` database in PostgreSQL before starting the application.

## Run the application

Start the application on port 5000:

```bash
python run.py
```

Swagger docs: http://localhost:5000/docs
ReDoc: http://localhost:5000/redoc

## Seed users

On startup, the application creates the following users if they do not already exist:

- Admin: `admin@hospital.com` / `Admin@123`
- Nurse: `nurse@hospital.com` / `Nurse@123`

## API Examples

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@hospital.com",
  "password": "Admin@123"
}
```

### Protected request

```http
GET /api/v1/auth/me
Authorization: Bearer <token>
```

## Notes

- The application requires PostgreSQL; it does not fall back to another database.
- Uploaded files are stored under the `uploads/` directory and served from the `/uploads` route.
