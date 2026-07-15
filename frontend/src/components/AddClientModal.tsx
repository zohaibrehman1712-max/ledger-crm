import { FormEvent, useState } from "react";
import api from "../api/client";

export default function AddClientModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: "", company: "", email: "", phone: "", country: "", industry: "", notes: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post("/clients", form);
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't create the client.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-lg rounded-card bg-surface p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="font-display text-lg font-semibold text-ink">Add client</h2>
        {error && <div className="mt-3 rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-muted mb-1">Name *</label>
            <input required value={form.name} onChange={(e) => update("name", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Company</label>
            <input value={form.company} onChange={(e) => update("company", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Industry</label>
            <input value={form.industry} onChange={(e) => update("industry", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Email</label>
            <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => update("phone", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-muted mb-1">Country</label>
            <input value={form.country} onChange={(e) => update("country", e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-muted mb-1">Notes</label>
            <textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} rows={3} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-card px-4 py-2 text-sm text-muted hover:bg-paper">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {busy ? "Saving..." : "Save client"}
          </button>
        </div>
      </form>
    </div>
  );
}
