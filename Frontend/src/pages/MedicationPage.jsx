import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Check, Clock3, Pill, X } from "lucide-react";
import StatusPill from "../components/StatusPill.jsx";
import { getMedicineSchedules, markSchedule } from "../services/api/hospitalApi.js";
import { getApiError } from "../services/api/client.js";
import "./MedicationPage.css";

export default function MedicationPage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [filter, setFilter] = useState("ALL");

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getMedicineSchedules();
      setSchedules(data || []);
      setError("");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadSchedules(); }, [loadSchedules]);

  async function updateStatus(scheduleId, status) {
    setBusyId(scheduleId);
    setError("");
    try {
      await markSchedule(scheduleId, status);
      await loadSchedules();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyId("");
    }
  }

  const visibleSchedules = schedules.filter((item) => filter === "ALL" || item.status === filter);
  const pendingCount = schedules.filter((item) => item.status === "PENDING").length;

  return (
    <div className="page-stack">
      <section className="page-title-row"><div><span className="page-eyebrow">NURSE WORKSPACE</span><h1>Medication rounds</h1><p>Review and record medication administration.</p></div><span className="schedule-count"><Clock3 size={16} /> {pendingCount} pending</span></section>
      {error && <div className="alert alert-error" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
      <section className="panel directory-panel">
        <div className="directory-toolbar"><div className="panel-heading schedule-heading"><span className="section-icon"><CalendarClock size={19} /></span><div><h2>Scheduled doses</h2><p>Schedules assigned to your patient list.</p></div></div><select aria-label="Filter medication schedules" className="select-control" onChange={(event) => setFilter(event.target.value)} value={filter}><option value="ALL">All doses</option><option value="PENDING">Pending</option><option value="GIVEN">Given</option><option value="MISSED">Missed</option></select></div>
        <div className="schedule-list">
          {loading && <div className="table-message">Loading medication schedules…</div>}
          {!loading && visibleSchedules.map((schedule) => <article className="schedule-card" key={schedule.id}>
            <span className="schedule-medicine-icon"><Pill size={20} /></span>
            <div className="schedule-main"><div className="schedule-title"><strong>Medication dose</strong><StatusPill status={schedule.status} /></div><p>Schedule ID <span className="code-cell">{schedule.id?.slice(0, 8) || "—"}</span></p><span className="schedule-time"><Clock3 size={14} /> {schedule.scheduled_time ? new Date(schedule.scheduled_time).toLocaleString() : "Time not set"}</span>{schedule.remarks && <small className="schedule-remarks">{schedule.remarks}</small>}</div>
            {schedule.status === "PENDING" && <div className="schedule-actions"><button aria-label="Mark dose given" className="button button-success button-small" disabled={busyId === schedule.id} onClick={() => updateStatus(schedule.id, "given")}><Check size={15} /> Given</button><button aria-label="Mark dose missed" className="button button-quiet button-small" disabled={busyId === schedule.id} onClick={() => updateStatus(schedule.id, "missed")}><X size={15} /> Missed</button></div>}
          </article>)}
          {!loading && !visibleSchedules.length && <div className="empty-table schedule-empty"><span className="empty-illustration"><Pill size={23} /></span><strong>No medication schedules</strong><span>{filter === "ALL" ? "Medication doses for your patients will appear here." : `There are no ${filter.toLowerCase()} doses.`}</span></div>}
        </div>
      </section>
      <div className="notice-banner"><span className="tip-icon"><Clock3 size={18} /></span><span>Schedules include the details provided by the care team. Confirm the medication with the patient record before administering.</span></div>
    </div>
  );
}
