import "./StatusPill.css";

export default function StatusPill({ status }) {
  const label = (status || "UNKNOWN").toLowerCase().replaceAll("_", " ");
  return <span className={`status-pill status-${label.replaceAll(" ", "-")}`}>{label}</span>;
}
