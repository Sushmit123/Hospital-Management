import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, FileUp, HeartPulse, Pill, Plus, UploadCloud } from "lucide-react";
import Modal from "../components/Modal.jsx";
import StatusPill from "../components/StatusPill.jsx";
import {
  createMedicine,
  createVital,
  getMedicines,
  getPatient,
  getReports,
  getVitals,
  uploadReport,
} from "../services/api/hospitalApi.js";
import { API_ORIGIN, getApiError } from "../services/api/client.js";
import "./PatientDetailPage.css";

function asLocalInputDate() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function reportUrl(filePath) {
  if (!filePath) return "#";
  if (filePath.startsWith("http")) return filePath;
  return `${API_ORIGIN}/uploads/${filePath.replace(/^\/+/, "")}`;
}

export default function PatientDetailPage() {
  const { patientId } = useParams();
  const user = useSelector((state) => state.auth.user);
  const isNurse = user?.role === "NURSE";
  const [patient, setPatient] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeModal, setActiveModal] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadPatient = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [patientResponse, vitalsResponse, medicinesResponse, reportsResponse] = await Promise.all([
        getPatient(patientId, isNurse),
        getVitals(patientId),
        getMedicines(patientId),
        getReports(patientId),
      ]);
      const detail = patientResponse.data;
      setPatient(detail.patient || detail);
      setVitals(vitalsResponse.data || detail.latest_vitals || []);
      setMedicines(medicinesResponse.data || detail.medicines || []);
      setReports(reportsResponse.data || []);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [isNurse, patientId]);

  useEffect(() => { loadPatient(); }, [loadPatient]);

  async function submitAction(event, action) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      if (action === "vital") {
        const measuredAt = formData.get("measured_at");
        await createVital(patientId, {
          heart_rate: Number(formData.get("heart_rate")),
          spo2: Number(formData.get("spo2")),
          systolic_bp: Number(formData.get("systolic_bp")),
          diastolic_bp: Number(formData.get("diastolic_bp")),
          measured_at: new Date(measuredAt).toISOString(),
          remarks: formData.get("remarks") || null,
        });
      } else if (action === "medicine") {
        await createMedicine(patientId, {
          medicine_name: formData.get("medicine_name"),
          dosage: formData.get("dosage") || null,
          frequency: formData.get("frequency") || null,
          instructions: formData.get("instructions") || null,
          start_date: formData.get("start_date") ? new Date(formData.get("start_date")).toISOString() : null,
          end_date: formData.get("end_date") ? new Date(formData.get("end_date")).toISOString() : null,
          is_active: true,
        });
      } else {
        const report = new FormData();
        report.append("report_title", formData.get("report_title"));
        report.append("report_type", formData.get("report_type"));
        report.append("description", formData.get("description") || "");
        report.append("file", formData.get("file"));
        await uploadReport(patientId, report);
      }
      setActiveModal("");
      setNotice(action === "vital" ? "Vitals saved successfully." : action === "medicine" ? "Medication added." : "Report uploaded.");
      await loadPatient();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  const latestVital = vitals[0];
  if (loading) return <div className="page-stack"><div className="skeleton-panel" /></div>;

  return (
    <div className="page-stack">
      <Link className="back-link" to="/patients"><ArrowLeft size={16} /> Back to patients</Link>
      {error && <div className="alert alert-error" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
      {notice && <div className="alert alert-success">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
      {!patient ? <section className="panel not-found-panel"><h2>Patient record unavailable</h2><p>We couldn't load this patient. Return to the patient list and try again.</p></section> : <>
        <section className="patient-profile panel">
          <div className="patient-profile-main">
            <span className="profile-avatar">{patient.full_name?.slice(0, 1)?.toUpperCase() || "P"}</span>
            <div><span className="page-eyebrow">PATIENT PROFILE · {patient.patient_code}</span><h1>{patient.full_name}</h1><p>{[patient.gender, patient.blood_group, patient.ward, patient.bed_number && `Bed ${patient.bed_number}`].filter(Boolean).join(" · ") || "Patient details"}</p></div>
          </div>
          <StatusPill status={patient.status} />
        </section>

        <section className="detail-vitals-grid">
          <div className="panel vital-summary">
            <div className="panel-heading"><div><h2>Latest vitals</h2><p>{latestVital?.measured_at ? `Recorded ${new Date(latestVital.measured_at).toLocaleString()}` : "No vitals recorded yet"}</p></div><HeartPulse className="section-icon" size={20} /></div>
            <div className="vital-metrics">
              <div><span>Heart rate</span><strong>{latestVital?.heart_rate ?? "—"}<small>{latestVital?.heart_rate ? " bpm" : ""}</small></strong></div>
              <div><span>Blood pressure</span><strong>{latestVital?.systolic_bp ? `${latestVital.systolic_bp}/${latestVital.diastolic_bp}` : "—"}<small>{latestVital?.systolic_bp ? " mmHg" : ""}</small></strong></div>
              <div><span>Oxygen</span><strong>{latestVital?.spo2 ?? "—"}<small>{latestVital?.spo2 ? "%" : ""}</small></strong></div>
            </div>
            <button className="button button-secondary button-small" onClick={() => setActiveModal("vital")}><Plus size={15} /> Record vitals</button>
          </div>
          <div className="panel patient-info-panel">
            <div className="panel-heading"><div><h2>Care details</h2><p>Quick patient information</p></div></div>
            <div className="patient-info-list"><div><span>Diagnosis</span><strong>{patient.diagnosis || "Not recorded"}</strong></div><div><span>Admission date</span><strong>{patient.admission_date ? new Date(patient.admission_date).toLocaleDateString() : "Not recorded"}</strong></div><div><span>Phone</span><strong>{patient.phone || "Not recorded"}</strong></div><div><span>Address</span><strong>{patient.address || "Not recorded"}</strong></div></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading"><div><h2>Vitals history</h2><p>Recent readings and observations</p></div></div>
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Recorded</th><th>Heart rate</th><th>Blood pressure</th><th>SpO₂</th><th>Notes</th></tr></thead><tbody>
            {vitals.map((vital) => <tr key={vital.id}><td>{vital.measured_at ? new Date(vital.measured_at).toLocaleString() : "—"}</td><td>{vital.heart_rate} bpm</td><td>{vital.systolic_bp}/{vital.diastolic_bp} mmHg</td><td>{vital.spo2}%</td><td className="muted-cell">{vital.remarks || "—"}</td></tr>)}
            {!vitals.length && <tr><td className="table-message" colSpan="5">No vitals have been recorded.</td></tr>}
          </tbody></table></div>
        </section>

        <section className="detail-bottom-grid">
          <div className="panel">
            <div className="panel-heading"><div><h2>Medications</h2><p>Current prescriptions</p></div><button className="button button-secondary button-small" onClick={() => setActiveModal("medicine")}><Plus size={15} /> Add</button></div>
            <div className="compact-list">{medicines.map((medicine) => <div className="compact-list-item" key={medicine.id}><span className="list-icon teal"><Pill size={17} /></span><span className="compact-item-text"><strong>{medicine.medicine_name}</strong><small>{[medicine.dosage, medicine.frequency].filter(Boolean).join(" · ") || "Dosage not specified"}</small></span><StatusPill status={medicine.is_active ? "ACTIVE" : "INACTIVE"} /></div>)}{!medicines.length && <p className="empty-inline">No medications listed.</p>}</div>
          </div>
          <div className="panel">
            <div className="panel-heading"><div><h2>Medical reports</h2><p>Patient documents</p></div><button className="button button-secondary button-small" onClick={() => setActiveModal("report")}><FileUp size={15} /> Upload</button></div>
            <div className="compact-list">{reports.map((report) => <a className="compact-list-item report-item" href={reportUrl(report.file_path)} key={report.id} rel="noreferrer" target="_blank"><span className="list-icon blue"><FileUp size={17} /></span><span className="compact-item-text"><strong>{report.report_title}</strong><small>{report.report_type} · {report.uploaded_at ? new Date(report.uploaded_at).toLocaleDateString() : "Uploaded"}</small></span><ArrowRight size={15} /></a>)}{!reports.length && <p className="empty-inline">No reports uploaded.</p>}</div>
          </div>
        </section>
      </>}

      {activeModal === "vital" && <Modal onClose={() => setActiveModal("")} title="Record patient vitals">
        <form className="modal-form" onSubmit={(event) => submitAction(event, "vital")}><div className="form-grid"><label>Heart rate (bpm)<input min="1" name="heart_rate" required type="number" /></label><label>SpO₂ (%)<input max="100" min="0" name="spo2" required type="number" /></label><label>Systolic BP<input min="1" name="systolic_bp" required type="number" /></label><label>Diastolic BP<input min="1" name="diastolic_bp" required type="number" /></label><label className="form-span-2">Recorded at<input defaultValue={asLocalInputDate()} name="measured_at" required type="datetime-local" /></label><label className="form-span-2">Notes<textarea name="remarks" rows="2" /></label></div><div className="modal-actions"><button className="button button-quiet" onClick={() => setActiveModal("")} type="button">Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Save vitals"}</button></div></form>
      </Modal>}
      {activeModal === "medicine" && <Modal onClose={() => setActiveModal("")} title="Add medication">
        <form className="modal-form" onSubmit={(event) => submitAction(event, "medicine")}><div className="form-grid"><label className="form-span-2">Medicine name<input autoFocus name="medicine_name" required /></label><label>Dosage<input name="dosage" placeholder="e.g. 500 mg" /></label><label>Frequency<input name="frequency" placeholder="e.g. Twice daily" /></label><label>Start date<input name="start_date" type="date" /></label><label>End date<input name="end_date" type="date" /></label><label className="form-span-2">Instructions<input name="instructions" /></label></div><div className="modal-actions"><button className="button button-quiet" onClick={() => setActiveModal("")} type="button">Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Add medication"}</button></div></form>
      </Modal>}
      {activeModal === "report" && <Modal onClose={() => setActiveModal("")} title="Upload medical report">
        <form className="modal-form" onSubmit={(event) => submitAction(event, "report")}><div className="form-grid"><label className="form-span-2">Report title<input autoFocus name="report_title" required /></label><label className="form-span-2">Report type<select name="report_type"><option value="OTHER">Other</option><option value="LAB_REPORT">Lab report</option><option value="PRESCRIPTION">Prescription</option><option value="XRAY">X-ray</option></select></label><label className="form-span-2">Description<textarea name="description" rows="2" /></label><label className="form-span-2 file-drop"><UploadCloud size={22} /><span>Choose a PDF or image to upload (max 10 MB)</span><input accept=".pdf,.png,.jpg,.jpeg" name="file" required type="file" /></label></div><div className="modal-actions"><button className="button button-quiet" onClick={() => setActiveModal("")} type="button">Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Uploading..." : "Upload report"}</button></div></form>
      </Modal>}
    </div>
  );
}
