interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: "default" | "gold" | "danger";
}

export default function StatCard({ label, value, sublabel, accent = "default" }: StatCardProps) {
  const accentClass =
    accent === "gold" ? "text-gold" : accent === "danger" ? "text-danger" : "text-accent";

  return (
    <div className="rounded-card border border-hairline bg-surface p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={`num mt-2 text-2xl font-semibold ${accentClass}`}>{value}</p>
      {sublabel && <p className="mt-1 text-xs text-muted">{sublabel}</p>}
    </div>
  );
}
