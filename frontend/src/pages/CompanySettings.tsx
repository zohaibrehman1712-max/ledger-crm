import { FormEvent, useEffect, useState } from "react";
import api from "../api/client";
import type { Company, Employee } from "../types";

export default function CompanySettings() {
  const [company, setCompany] = useState<Company | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [name, setName] = useState("");
  const [trn, setTrn] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function load() {
    const [companyRes, employeesRes] = await Promise.all([api.get<Company>("/company"), api.get<Employee[]>("/users")]);
    setCompany(companyRes.data);
    setName(companyRes.data.name);
    setTrn(companyRes.data.trn || "");
    setAddress(companyRes.data.address || "");
    setEmployees(employeesRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.put("/company", { name, trn, address });
      setMessage("Business details saved.");
      await load();
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't save your business details.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateCode() {
    if (!confirm("Generate a new business code? The old code will stop working for anyone who hasn't joined yet.")) return;
    await api.post("/company/regenerate-join-code");
    await load();
  }

  function copyCode() {
    if (!company) return;
    navigator.clipboard.writeText(company.join_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!company) return <div className="text-sm text-muted">Loading...</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Company</h1>
        <p className="text-sm text-muted mt-1">Business details, tax registration, and your team's invite code.</p>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="font-display text-sm font-semibold text-ink mb-1">Team invite code</h2>
        <p className="text-sm text-muted mb-3">Share this with employees so they can join your workspace at registration.</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 rounded-card bg-paper border border-hairline px-3 py-2 text-sm font-mono tracking-wide">{company.join_code}</code>
          <button onClick={copyCode} className="rounded-card border border-hairline px-3 py-2 text-xs font-medium hover:bg-paper">
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <button onClick={handleRegenerateCode} className="mt-3 text-xs text-danger hover:underline">
          Generate a new code
        </button>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="font-display text-sm font-semibold text-ink mb-3">Business details</h2>
        {message && <div className="mb-3 rounded-card bg-accent-light px-3 py-2 text-sm text-accent-dark">{message}</div>}
        {error && <div className="mb-3 rounded-card bg-danger-light px-3 py-2 text-sm text-danger">{error}</div>}

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Business name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">TRN (Tax Registration Number)</label>
            <input value={trn} onChange={(e) => setTrn(e.target.value)} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" placeholder="100123456700003" />
            <p className="text-xs text-muted mt-1">Shown on invoices and quotes generated for your customers.</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">Address</label>
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className="w-full rounded-card border border-hairline px-3 py-2 text-sm" />
          </div>
          <button type="submit" disabled={busy} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark disabled:opacity-50">
            {busy ? "Saving..." : "Save changes"}
          </button>
        </form>
      </div>

      <div className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="font-display text-sm font-semibold text-ink mb-3">Team ({employees.length})</h2>
        <ul className="divide-y divide-hairline text-sm">
          {employees.map((e) => (
            <li key={e.id} className="flex items-center justify-between py-2">
              <div>
                <p className="text-ink font-medium">{e.name}</p>
                <p className="text-xs text-muted">{e.email}</p>
              </div>
              <span className="text-xs font-medium capitalize text-muted">{e.role}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
