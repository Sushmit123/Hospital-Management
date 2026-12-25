import "./StatCard.css";

export default function StatCard({ icon: Icon, label, value, note, tone = "blue" }) {
  return (
    <article className="stat-card">
      <span className={`stat-icon stat-icon-${tone}`}>
        <Icon size={20} strokeWidth={2} />
      </span>
      <div className="stat-copy">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value ?? "—"}</strong>
        {note && <span className="stat-note">{note}</span>}
      </div>
    </article>
  );
}
