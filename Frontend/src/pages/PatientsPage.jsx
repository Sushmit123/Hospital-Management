import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowRight, Plus, Search, UsersRound } from "lucide-react";
import Modal from "../components/Modal.jsx";
import StatusPill from "../components/StatusPill.jsx";
import { createPatient, getAssignedPatients, getEmployees, getPatients } from "../services/api/hospitalApi.js";
import { getApiError } from "../services/api/client.js";
import "./PatientsPage.css";

const initialForm = {
  patient_code: "",
  full_name: "",
  date_of_birth: "",
  gender: "",
  blood_group: "",
  phone: "",
  address: "",
  diagnosis: "",
  ward: "",
  bed_number: "",
  assigned_nurse_id: "",
  status: "ADMITTED",
};

export default function PatientsPage() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === "ADMIN";
  const [patients, setPatients] = useState([]);
  const [staff, setStaff] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = isAdmin
        ? await getPatients({ search: query || undefined, status: statusFilter || undefined })
        : await getAssignedPatients();
      setPatients(response.data || []);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, query, statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    if (!isAdmin) return;
    getEmployees().then(({ data }) => setStaff(data || [])).catch((requestError) => setError(getApiError(requestError)));
  }, [isAdmin]);

  const visiblePatients = useMemo(() => {
    if (isAdmin) return patients;
    const normalized = query.trim().toLowerCase();
    return patients.filter((patient) => {
      const matchesQuery = !normalized || `${patient.full_name} ${patient.patient_code}`.toLowerCase().includes(normalized);
      return matchesQuery && (!statusFilter || patient.status === statusFilter);
    });
  }, [isAdmin, patients, query, statusFilter]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...form };
      for (const field of ["date_of_birth", "assigned_nurse_id", "gender", "blood_group", "phone", "address", "diagnosis", "ward", "bed_number"]) {
        if (!payload[field]) payload[field] = null;
      }
      if (payload.date_of_birth) payload.date_of_birth = new Date(payload.date_of_birth).toISOString();
      await createPatient(payload);
      setModalOpen(false);
      setForm(initialForm);
      setNotice("Patient record created.");
      await loadData();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-title-row">
        <div><span className="page-eyebrow">{isAdmin ? "PATIENT DIRECTORY" : "YOUR ASSIGNMENTS"}</span><h1>{isAdmin ? "Patients" : "My patients"}</h1><p>{isAdmin ? "Manage patient records and care assignments." : "The patients currently under your care."}</p></div>
        {isAdmin && <button className="button button-primary" onClick={() => { setError(""); setModalOpen(true); }}><Plus size={17} /> Add patient</button>}
      </section>
      {error && <div className="alert alert-error" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
      {notice && <div className="alert alert-success">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}

      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <label className="search-field"><Search size={17} /><input aria-label="Search patients" onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or patient ID..." value={query} /></label>
          <select aria-label="Filter by care status" className="select-control" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
            <option value="">All statuses</option><option value="ADMITTED">Admitted</option><option value="STABLE">Stable</option><option value="SERIOUS">Serious</option><option value="DISCHARGED">Discharged</option>
          </select>
          <span className="record-count">{visiblePatients.length} {visiblePatients.length === 1 ? "patient" : "patients"}</span>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Patient</th><th>Patient ID</th><th>Ward / bed</th><th>Diagnosis</th><th>Status</th><th>Admitted</th><th /></tr></thead>
            <tbody>
              {loading && <tr><td className="table-message" colSpan="7">Loading patient records…</td></tr>}
              {!loading && visiblePatients.map((patient) => (
                <tr key={patient.id}>
                  <td><Link className="patient-cell" to={`/patients/${patient.id}`}><span className="patient-avatar">{patient.full_name?.slice(0, 1)?.toUpperCase() || "P"}</span><span><strong>{patient.full_name}</strong><small>{patient.gender || "Patient"}</small></span></Link></td>
                  <td className="code-cell">{patient.patient_code}</td>
                  <td>{patient.ward || "—"}{patient.bed_number ? ` · ${patient.bed_number}` : ""}</td>
                  <td className="muted-cell">{patient.diagnosis || "—"}</td>
                  <td><StatusPill status={patient.status} /></td>
                  <td className="muted-cell">{patient.admission_date ? new Date(patient.admission_date).toLocaleDateString() : "—"}</td>
                  <td><Link aria-label={`View ${patient.full_name}`} className="row-arrow" to={`/patients/${patient.id}`}><ArrowRight size={16} /></Link></td>
                </tr>
              ))}
              {!loading && visiblePatients.length === 0 && <tr><td className="empty-table" colSpan="7"><span className="empty-illustration"><UsersRound size={23} /></span><strong>No matching patients</strong><span>Try changing your search or filters.</span></td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && <Modal onClose={() => setModalOpen(false)} title="Add patient" wide>
        <form className="modal-form" onSubmit={handleCreate}>
          <div className="form-grid">
            <label>Full name<input autoFocus name="full_name" onChange={updateField} required value={form.full_name} /></label>
            <label>Patient ID<input name="patient_code" onChange={updateField} placeholder="e.g. PT-1004" required value={form.patient_code} /></label>
            <label>Date of birth<input name="date_of_birth" onChange={updateField} type="date" value={form.date_of_birth} /></label>
            <label>Gender<select name="gender" onChange={updateField} value={form.gender}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></label>
            <label>Blood group<select name="blood_group" onChange={updateField} value={form.blood_group}><option value="">Select</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Phone<input name="phone" onChange={updateField} value={form.phone} /></label>
            <label>Ward<input name="ward" onChange={updateField} value={form.ward} /></label>
            <label>Bed number<input name="bed_number" onChange={updateField} value={form.bed_number} /></label>
            <label>Diagnosis<input name="diagnosis" onChange={updateField} value={form.diagnosis} /></label>
            <label>Status<select name="status" onChange={updateField} value={form.status}><option value="ADMITTED">Admitted</option><option value="STABLE">Stable</option><option value="SERIOUS">Serious</option><option value="DISCHARGED">Discharged</option></select></label>
            <label className="form-span-2">Assign nurse<select name="assigned_nurse_id" onChange={updateField} value={form.assigned_nurse_id}><option value="">Unassigned</option>{staff.map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name}</option>)}</select></label>
          </div>
          <div className="modal-actions"><button className="button button-quiet" onClick={() => setModalOpen(false)} type="button">Cancel</button><button className="button button-primary" disabled={saving} type="submit">{saving ? "Saving..." : "Create patient"}</button></div>
        </form>
      </Modal>}
    </div>
  );
}
