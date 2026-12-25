import { useCallback, useEffect, useState } from "react";
import { UserPlus, UsersRound } from "lucide-react";
import Modal from "../components/Modal.jsx";
import { createEmployee, getEmployees } from "../services/api/hospitalApi.js";
import { getApiError } from "../services/api/client.js";
import "./StaffPage.css";

const emptyForm = { full_name: "", email: "", password: "", phone: "", employee_code: "", shift: "" };

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getEmployees();
      setStaff(data || []);
      setError("");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStaff(); }, [loadStaff]);

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createEmployee({ ...form, role: "NURSE", is_active: true });
      setIsOpen(false);
      setForm(emptyForm);
      setNotice("Nurse account created.");
      await loadStaff();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-title-row"><div><span className="page-eyebrow">PEOPLE & ACCESS</span><h1>Care team</h1><p>Manage nurse accounts and team details.</p></div><button className="button button-primary" onClick={() => { setError(""); setIsOpen(true); }}><UserPlus size={17} /> Add nurse</button></section>
      {error && <div className="alert alert-error" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
      {notice && <div className="alert alert-success">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
      <section className="team-summary">
        <article className="panel team-stat"><span className="stat-icon stat-icon-blue"><UsersRound size={20} /></span><div><strong>{loading ? "…" : staff.length}</strong><span>Team members</span></div></article>
        <article className="panel team-stat"><span className="stat-icon stat-icon-teal"><span className="active-dot" /></span><div><strong>{loading ? "…" : staff.filter((member) => member.is_active).length}</strong><span>Active accounts</span></div></article>
      </section>
      <section className="panel directory-panel">
        <div className="panel-heading staff-heading"><div><h2>Nursing team</h2><p>People with access to patient care workflows.</p></div></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Team member</th><th>Employee ID</th><th>Phone</th><th>Shift</th><th>Status</th><th>Joined</th></tr></thead><tbody>
          {loading && <tr><td className="table-message" colSpan="6">Loading care team…</td></tr>}
          {!loading && staff.map((member) => <tr key={member.id}><td><div className="patient-cell"><span className="patient-avatar">{member.full_name?.slice(0, 1)?.toUpperCase()}</span><span><strong>{member.full_name}</strong><small>{member.email}</small></span></div></td><td className="code-cell">{member.employee_code || "—"}</td><td>{member.phone || "—"}</td><td>{member.shift || "—"}</td><td><span className={`status-pill ${member.is_active ? "status-stable" : "status-discharged"}`}>{member.is_active ? "Active" : "Inactive"}</span></td><td className="muted-cell">{member.created_at ? new Date(member.created_at).toLocaleDateString() : "—"}</td></tr>)}
          {!loading && !staff.length && <tr><td className="empty-table" colSpan="6"><span className="empty-illustration"><UsersRound size={23} /></span><strong>No team members yet</strong><span>Add a nurse to start assigning care.</span></td></tr>}
        </tbody></table></div>
      </section>
      {isOpen && <Modal onClose={() => setIsOpen(false)} title="Add a nurse">
        <form className="modal-form" onSubmit={handleCreate}><div className="form-grid"><label className="form-span-2">Full name<input autoFocus onChange={(event) => setForm({ ...form, full_name: event.target.value })} required value={form.full_name} /></label><label className="form-span-2">Email address<input onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={form.email} /></label><label className="form-span-2">Temporary password<input minLength="6" onChange={(event) => setForm({ ...form, password: event.target.value })} required type="password" value={form.password} /></label><label>Phone<input onChange={(event) => setForm({ ...form, phone: event.target.value })} value={form.phone} /></label><label>Employee ID<input onChange={(event) => setForm({ ...form, employee_code: event.target.value })} value={form.employee_code} /></label><label className="form-span-2">Shift<select onChange={(event) => setForm({ ...form, shift: event.target.value })} value={form.shift}><option value="">Select shift</option><option>Day</option><option>Evening</option><option>Night</option><option>Rotating</option></select></label></div><div className="modal-actions"><button className="button button-quiet" onClick={() => setIsOpen(false)} type="button">Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Creating..." : "Create nurse account"}</button></div></form>
      </Modal>}
    </div>
  );
}
