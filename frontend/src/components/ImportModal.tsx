import { useState } from "react";
import api from "../api/client";

interface ImportSummary {
  totalRows: number;
  imported: number;
  duplicates: number;
  errors: number;
  errorDetails: { row?: number | string; reason: string }[];
}

export default function ImportModal({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState("");

  async function handleUpload() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post<ImportSummary>("/clients/import/excel", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSummary(data);
      onImported();
    } catch (err: any) {
      setError(err.response?.data?.error || "Import failed. Check the file format and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-card bg-surface p-6">
        <h2 className="font-display text-lg font-semibold text-ink">Import clients from Excel</h2>
        <p className="text-sm text-muted mt-1">Upload a .xlsx or .xls file. We'll match columns like Name, Company, Email, Phone, and Country automatically.</p>

        {!summary && (
          <>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-4 w-full text-sm"
            />
            {error && <div className="mt-3 rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-card px-4 py-2 text-sm text-muted hover:bg-paper">
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || busy}
                className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50"
              >
                {busy ? "Importing..." : "Import"}
              </button>
            </div>
          </>
        )}

        {summary && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-card bg-accent-light p-3">
                <p className="num text-lg font-semibold text-accent-dark">{summary.imported}</p>
                <p className="text-xs text-muted">Imported</p>
              </div>
              <div className="rounded-card bg-gold-light p-3">
                <p className="num text-lg font-semibold text-gold">{summary.duplicates}</p>
                <p className="text-xs text-muted">Duplicates skipped</p>
              </div>
              <div className="rounded-card bg-danger-light p-3">
                <p className="num text-lg font-semibold text-danger">{summary.errors}</p>
                <p className="text-xs text-muted">Errors</p>
              </div>
            </div>

            {summary.errorDetails.length > 0 && (
              <div className="max-h-32 overflow-y-auto rounded-card border border-hairline p-2 text-xs text-muted">
                {summary.errorDetails.map((d, i) => (
                  <p key={i}>
                    Row {d.row}: {d.reason}
                  </p>
                ))}
              </div>
            )}

            <button onClick={onClose} className="w-full rounded-card bg-accent py-2 text-sm font-medium text-white hover:bg-accent-dark">
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
