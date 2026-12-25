# Careflow Frontend

Responsive React + Vite frontend for the FastAPI hospital-management backend.

## Run locally

1. Start the backend on `http://localhost:5000`.
2. From this directory, install dependencies and start Vite:

   ```bash
   npm install
   npm run dev
   ```

3. Open the URL printed by Vite (by default, `http://localhost:5173`).

Set `VITE_API_URL` in a local `.env` file to point to a different backend API
base URL. It defaults to `http://localhost:5000/api/v1`.

The app supports the backend's `ADMIN` and `NURSE` roles. Admins can manage
patients and nurse accounts. Nurses can review their assigned patients, record
vitals, and manage medication schedules. Patient detail pages also support
medication and report workflows where the backend permits them.

The production build includes a web app manifest and a service worker for
installability and cached app-shell assets. API responses are never cached.
