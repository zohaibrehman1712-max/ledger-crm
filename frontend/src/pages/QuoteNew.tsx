import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/client";
import LineItemsEditor from "../components/LineItemsEditor";
import type { Client, LineItem } from "../types";

export default function QuoteNew() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState(searchParams.get("clientId") || "");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState("");
  const [taxRate, setTaxRate] = useState(5);
  const [currency, setCurrency] = useState("AED");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ description: "", quantity: 1, unitPrice: 0 }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<Client[]>("/clients").then(({ data }) => setClients(data));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/quotes", { clientId, issueDate, expiryDate: expiryDate || null, lineItems: items, taxRate, currency, notes });
      navigate(`/quotes/${data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't create the quote.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">New quote</h1>
        <p className="text-sm text-muted mt-1">Send a quote now, convert it to an invoice later with one click.</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-card border border-hairline bg-surface p-5 space-y-4">
        {error && <div className="rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

        <div>
          <label className="block text-xs font-medium text-muted mb-1">Client</label>
          <select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm">
            <option value="">Select a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.company ? `— ${c.company}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Issue date</label>
            <input type="date" required value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Expires on</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-2">Line items</label>
          <LineItemsEditor items={items} onChange={setItems} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Tax rate (%)</label>
            <input type="number" min={0} step="0.01" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Currency</label>
            <input value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-1">Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
        </div>

        <button type="submit" disabled={busy} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
          {busy ? "Creating..." : "Create quote"}
        </button>
      </form>
    </div>
  );
}
