import { FormEvent, useEffect, useState } from "react";
import api from "../api/client";
import type { CompanyDocument, Employee, ExpiryStatus } from "../types";

const DOCUMENT_TYPE_PRESETS = ["Trade License", "Visa", "Labour Card", "Establishment Card", "Emirates ID", "Other"];

const STATUS_STYLES: Record<ExpiryStatus, string> = {
  valid: "bg-accent-light text-accent-dark",
  expiring_soon: "bg-gold-light text-gold",
  expired: "bg-danger-light text-danger",
  none: "bg-paper text-muted",
};
const STATUS_LABELS: Record<ExpiryStatus, string> = {
  valid: "Valid",
  expiring_soon: "Expiring soon",
  expired: "Expired",
  none: "No expiry set",
};

export default function Documents() {
  const [documents, setDocuments] = useState<CompanyDocument[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | ExpiryStatus>("all");

  async function load() {
    const [docsRes, employeesRes] = await Promise.all([api.get<CompanyDocument[]>("/documents"), api.get<Employee[]>("/users")]);
    setDocuments(docsRes.data);
    setEmployees(employeesRes.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: number) {
    if (!confirm("Delete this document record?")) return;
    await api.delete(`/documents/${id}`);
    load();
  }

  const filtered = filter === "all" ? documents : documents.filter((d) => d.expiryStatus === filter);
  const expiringCount = documents.filter((d) => d.expiryStatus === "expiring_soon").length;
  const expiredCount = documents.filter((d) => d.expiryStatus === "expired").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Documents</h1>
          <p className="text-sm text-muted mt-1">Trade license, visas, and labour cards — with a heads-up 3 months before anything expires.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark">
          Add document
        </button>
      </div>

      {(expiredCount > 0 || expiringCount > 0) && (
        <div className="flex flex-wrap gap-3">
          {expiredCount > 0 && (
            <div className="rounded-card bg-danger-light px-4 py-2 text-sm text-danger">
              {expiredCount} document{expiredCount === 1 ? "" : "s"} expired
            </div>
          )}
          {expiringCount > 0 && (
            <div className="rounded-card bg-gold-light px-4 py-2 text-sm text-gold">
              {expiringCount} document{expiringCount === 1 ? "" : "s"} expiring within 3 months
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {(["all", "expiring_soon", "expired", "valid"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-card px-3 py-1.5 text-xs font-medium ${filter === f ? "bg-accent text-white" : "bg-surface border border-hairline text-muted hover:text-ink"}`}
          >
            {f === "all" ? "All" : STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      <div className="rounded-card border border-hairline bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">For</th>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Expiry date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">Loading...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">No documents in this view yet.</td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="border-b border-hairline last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{d.document_type}</td>
                    <td className="px-4 py-3 text-muted">{d.entity_type === "company" ? "Company" : d.employee_name || "—"}</td>
                    <td className="px-4 py-3 text-muted">{d.document_number || "—"}</td>
                    <td className="px-4 py-3 num text-muted">
                      {d.expiry_date || "—"}
                      {d.daysUntilExpiry !== null && d.expiryStatus !== "valid" && (
                        <span className="block text-xs">{d.daysUntilExpiry < 0 ? `${Math.abs(d.daysUntilExpiry)} days ago` : `in ${d.daysUntilExpiry} days`}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[d.expiryStatus]}`}>{STATUS_LABELS[d.expiryStatus]}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(d.id)} className="text-xs text-danger hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && <AddDocumentModal employees={employees} onClose={() => setShowForm(false)} onCreated={load} />}
    </div>
  );
}

function AddDocumentModal({ employees, onClose, onCreated }: { employees: Employee[]; onClose: () => void; onCreated: () => void }) {
  const [entityType, setEntityType] = useState<"company" | "employee">("company");
  const [entityId, setEntityId] = useState<string>("");
  const [documentType, setDocumentType] = useState(DOCUMENT_TYPE_PRESETS[0]);
  const [customType, setCustomType] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/documents", {
        entityType,
        entityId: entityType === "employee" ? Number(entityId) : null,
        documentType: documentType === "Other" ? customType : documentType,
        documentNumber,
        issueDate: issueDate || null,
        expiryDate: expiryDate || null,
        notes,
      });
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't save that document.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-card bg-surface p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="font-display text-lg font-semibold text-ink">Add document</h2>
        {error && <div className="mt-3 rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

        <div className="mt-4 space-y-3">
          <div className="flex gap-2">
            <button type="button" onClick={() => setEntityType("company")} className={`flex-1 rounded-card py-2 text-xs font-medium ${entityType === "company" ? "bg-accent text-white" : "border border-hairline text-muted"}`}>
              Company document
            </button>
            <button type="button" onClick={() => setEntityType("employee")} className={`flex-1 rounded-card py-2 text-xs font-medium ${entityType === "employee" ? "bg-accent text-white" : "border border-hairline text-muted"}`}>
              Employee document
            </button>
          </div>

          {entityType === "employee" && (
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Employee</label>
              <select required value={entityId} onChange={(e) => setEntityId(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm">
                <option value="">Select an employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Document type</label>
            <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm">
              {DOCUMENT_TYPE_PRESETS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {documentType === "Other" && (
              <input required value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="Document name" className="w-full mt-2 rounded-card border border-hairline px-3 py-2 text-sm" />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Document number</label>
            <input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Issue date</label>
              <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Expiry date</label>
              <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1">Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-card px-4 py-2 text-sm text-muted hover:bg-paper">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {busy ? "Saving..." : "Save document"}
          </button>
        </div>
      </form>
    </div>
  );
}
