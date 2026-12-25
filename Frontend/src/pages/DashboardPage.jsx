import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Activity, ArrowRight, BedDouble, HeartPulse, Plus, ShieldAlert, UsersRound } from "lucide-react";
import StatCard from "../components/StatCard.jsx";
import StatusPill from "../components/StatusPill.jsx";
import { getAdminDashboard, getAssignedPatients, getNurseDashboard } from "../services/api/hospitalApi.js";
import { getApiError } from "../services/api/client.js";
import "./DashboardPage.css";

function dateLabel(value) {
  if (!value) return "No recent reading";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

export default function DashboardPage() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === "ADMIN";
  const [summary, setSummary] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [summaryResponse, patientResponse] = await Promise.all(
          isAdmin
            ? [getAdminDashboard(), Promise.resolve(null)]
            : [getNurseDashboard(), getAssignedPatients()],
        );
        if (!active) return;
        setSummary(summaryResponse.data);
        setPatients(
          isAdmin
            ? summaryResponse.data.patient_list || []
            : patientResponse.data || [],
        );
      } catch (requestError) {
        if (active) setError(getApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [isAdmin]);

  const metrics = isAdmin
    ? [
        { label: "Total patients", value: summary?.total_patients, note: "In active care", icon: UsersRound, tone: "blue" },
        { label: "Needs attention", value: summary?.serious_patients, note: "Serious condition", icon: ShieldAlert, tone: "coral" },
        { label: "Stable patients", value: summary?.stable_patients, note: "Condition stable", icon: HeartPulse, tone: "teal" },
        { label: "Checked today", value: summary?.daily_checked_patients, note: "Vitals recorded", icon: Activity, tone: "amber" },
      ]
    : [
        { label: "My patients", value: summary?.assigned_patients_count, note: "Currently assigned", icon: UsersRound, tone: "blue" },
        { label: "Needs attention", value: summary?.serious_patients_count, note: "Serious condition", icon: ShieldAlert, tone: "coral" },
        { label: "Checks to do", value: summary?.pending_vital_checks_count, note: "Vitals pending today", icon: Activity, tone: "teal" },
        { label: "Medication rounds", value: summary?.pending_medicine_count, note: "Doses to administer", icon: BedDouble, tone: "amber" },
      ];

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="page-eyebrow">{isAdmin ? "ADMINISTRATOR OVERVIEW" : "NURSE WORKSPACE"}</span>
          <h1>{getGreeting()}, {user?.full_name?.split(" ")[0] || "there"} <span className="wave">✦</span></h1>
          <p>{isAdmin ? "Here's what's happening across your hospital today." : "A quick look at your patients and today's care."}</p>
        </div>
        {isAdmin && <Link className="button button-primary" to="/patients"><Plus size={17} /> Add patient</Link>}
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <section aria-label="Care overview" className="stats-grid">
        {metrics.map((metric) => <StatCard key={metric.label} {...metric} value={loading ? "…" : metric.value ?? 0} />)}
      </section>

      <section className="panel patient-panel">
        <div className="panel-heading">
          <div><h2>{isAdmin ? "Patient overview" : "My patients"}</h2><p>{isAdmin ? "A quick pulse on patients in active care." : "Your latest assigned patient list."}</p></div>
          <Link className="text-link" to="/patients">View all <ArrowRight size={15} /></Link>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Patient</th><th>Ward / bed</th><th>Latest vitals</th><th>Care status</th><th>Last updated</th><th /></tr></thead>
            <tbody>
              {loading ? <tr><td className="table-message" colSpan="6">Loading patient information…</td></tr> :
                patients.slice(0, 6).map((patient) => {
                  const patientId = patient.patient_id || patient.id;
                  const name = patient.patient_name || patient.full_name;
                  const patientStatus = patient.patient_status || patient.status;
                  return (
                    <tr key={patientId}>
                      <td><Link className="patient-cell" to={`/patients/${patientId}`}><span className="patient-avatar">{name?.slice(0, 1)?.toUpperCase() || "P"}</span><span><strong>{name}</strong><small>{patient.patient_code}</small></span></Link></td>
                      <td><span className="ward-cell">{patient.ward || "—"}{patient.bed_number ? ` · ${patient.bed_number}` : ""}</span></td>
                      <td><span className="vital-cell">{patient.heart_rate ? `${patient.heart_rate} bpm` : "—"}{patient.spo2 ? ` · ${patient.spo2}% SpO₂` : ""}</span></td>
                      <td><StatusPill status={patientStatus} /></td>
                      <td className="muted-cell">{dateLabel(patient.last_updated_at || patient.updated_at)}</td>
                      <td><Link aria-label={`Open ${name}`} className="row-arrow" to={`/patients/${patientId}`}><ArrowRight size={16} /></Link></td>
                    </tr>
                  );
                })}
              {!loading && !patients.length && <tr><td className="empty-table" colSpan="6"><span className="empty-illustration"><UsersRound size={23} /></span><strong>No patients yet</strong><span>{isAdmin ? "Add your first patient to get started." : "Patients assigned to you will appear here."}</span>{isAdmin && <Link className="button button-secondary button-small" to="/patients"><Plus size={15} /> Add patient</Link>}</td></tr>}
              </tbody>
          </table>
        </div>
      </section>

      <section className="tip-banner">
        <span className="tip-icon"><HeartPulse size={20} /></span>
        <div><strong>Small details make a big difference.</strong><p>Keep patient vitals and care notes up to date for a smoother handover.</p></div>
        <Link className="text-link" to="/patients">Open patients <ArrowRight size={15} /></Link>
      </section>
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
