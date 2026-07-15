import { useState } from "react";
import { API_BASE_URL } from "../api/client";

const REPORT_TYPES = [
  { value: "clients", label: "Client list" },
  { value: "sales", label: "Sales outcomes" },
  { value: "deposits", label: "Monthly deposits" },
];

export default function Reports() {
  const [type, setType] = useState("clients");

  function downloadCsv() {
    const token = localStorage.getItem("crm_token");
    const url = `${API_BASE_URL}/reports/export?type=${type}&format=csv`;
    // Use fetch so we can attach the auth header, then trigger a browser download.
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.download = `${type}-report.csv`;
        link.click();
      });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Reports</h1>
        <p className="text-sm text-muted mt-1">Export data for offline analysis or sharing with stakeholders.</p>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5 max-w-md space-y-4">
        <div>
          <label className="block text-xs font-medium text-muted mb-1">Report type</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm">
            {REPORT_TYPES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <button onClick={downloadCsv} className="w-full rounded-card bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-dark">
          Download CSV
        </button>
        <p className="text-xs text-muted">
          Reports export as CSV, which opens directly in Excel, Google Sheets, or Numbers. PDF export can be added as a future enhancement.
        </p>
      </div>
    </div>
  );
}
