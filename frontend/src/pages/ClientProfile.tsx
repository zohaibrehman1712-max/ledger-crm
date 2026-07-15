import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import type { ClientDetail } from "../types";
import { useAuth } from "../context/AuthContext";

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-hairline bg-surface p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-sm font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function ClientProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiBusy, setAiBusy] = useState<"analysis" | "script" | null>(null);
  const [aiError, setAiError] = useState("");
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [showConfirmForm, setShowConfirmForm] = useState(false);
  const [showDeclineForm, setShowDeclineForm] = useState(false);

  async function load() {
    const { data } = await api.get<ClientDetail>(`/clients/${id}`);
    setClient(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function runAnalysis() {
    setAiBusy("analysis");
    setAiError("");
    try {
      await api.post(`/ai/clients/${id}/analyze`);
      await load();
    } catch (err: any) {
      setAiError(err.response?.data?.error || "Couldn't generate the analysis.");
    } finally {
      setAiBusy(null);
    }
  }

  async function runScript() {
    setAiBusy("script");
    setAiError("");
    try {
      await api.post(`/ai/clients/${id}/meeting-script`);
      await load();
    } catch (err: any) {
      setAiError(err.response?.data?.error || "Couldn't generate the meeting script.");
    } finally {
      setAiBusy(null);
    }
  }

  if (loading) return <div className="text-muted text-sm">Loading client...</div>;
  if (!client) return <div className="text-muted text-sm">Client not found.</div>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/clients" className="text-sm text-accent hover:underline">
          ← Back to clients
        </Link>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-2">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">{client.name}</h1>
            <p className="text-sm text-muted mt-1">
              {client.company || "No company"} · {client.industry || "Industry unknown"} · {client.country || "Location unknown"}
            </p>
          </div>
          <span className="inline-block w-fit rounded-full bg-accent-light px-3 py-1.5 text-xs font-medium text-accent-dark">{client.status}</span>
        </div>
      </div>

      {aiError && <div className="rounded-card bg-danger-light px-4 py-3 text-sm text-danger">{aiError}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Section
            title="AI client analysis"
            action={
              <button
                onClick={runAnalysis}
                disabled={aiBusy !== null}
                className="rounded-card bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-dark disabled:opacity-50"
              >
                {aiBusy === "analysis" ? "Analyzing..." : client.latestAnalysis ? "Regenerate" : "Generate analysis"}
              </button>
            }
          >
            {client.latestAnalysis ? (
              <div className="space-y-3 text-sm">
                <p className="text-ink">{client.latestAnalysis.summary}</p>
                <div>
                  <p className="text-xs font-medium uppercase text-muted mb-1">Business overview</p>
                  <p className="text-ink">{client.latestAnalysis.business_overview}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted mb-1">Pain points</p>
                  <p className="text-ink">{client.latestAnalysis.pain_points}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted mb-1">Opportunities</p>
                  <p className="text-ink">{client.latestAnalysis.opportunities}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase text-muted mb-1">Recommended strategy</p>
                  <p className="text-ink">{client.latestAnalysis.recommended_strategy}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium uppercase text-muted">Conversion probability</p>
                  <span className="num text-sm font-semibold text-accent">{client.latestAnalysis.conversion_probability}%</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">No analysis yet. Generate one to get a business summary, pain points, and a recommended strategy.</p>
            )}
          </Section>

          <Section
            title="AI meeting script"
            action={
              <button
                onClick={runScript}
                disabled={aiBusy !== null}
                className="rounded-card bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-dark disabled:opacity-50"
              >
                {aiBusy === "script" ? "Writing..." : client.latestScript ? "Regenerate" : "Generate script"}
              </button>
            }
          >
            {client.latestScript ? (
              <div className="space-y-3 text-sm">
                {[
                  ["Introduction", client.latestScript.introduction],
                  ["Icebreaker", client.latestScript.icebreaker],
                  ["Discovery questions", client.latestScript.discovery_questions],
                  ["Objection handling", client.latestScript.objection_handling],
                  ["Product pitch", client.latestScript.product_pitch],
                  ["Closing statement", client.latestScript.closing_statement],
                  ["Follow-up", client.latestScript.follow_up],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <p className="text-xs font-medium uppercase text-muted mb-1">{label}</p>
                    <p className="text-ink whitespace-pre-line">{value}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No script yet. Generate a personalized meeting script tailored to this client.</p>
            )}
          </Section>

          <Section
            title="Meetings"
            action={
              <button onClick={() => setShowMeetingForm((s) => !s)} className="rounded-card border border-hairline px-3 py-1.5 text-xs font-medium hover:bg-paper">
                {showMeetingForm ? "Cancel" : "Schedule meeting"}
              </button>
            }
          >
            {showMeetingForm && <MeetingForm clientId={client.id} onScheduled={() => { setShowMeetingForm(false); load(); }} />}
            {client.meetings.length === 0 ? (
              <p className="text-sm text-muted">No meetings scheduled yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {client.meetings.map((m) => (
                  <li key={m.id} className="flex items-center justify-between border-b border-hairline pb-2 last:border-0">
                    <div>
                      <span className="num font-medium text-ink">{m.meeting_date}</span> <span className="num text-muted">{m.meeting_time}</span>
                      {m.notes && <p className="text-xs text-muted">{m.notes}</p>}
                    </div>
                    <span className="text-xs font-medium text-muted">{m.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Contact details">
            <dl className="text-sm space-y-2">
              <div className="flex justify-between">
                <dt className="text-muted">Email</dt>
                <dd className="text-ink">{client.email || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Phone</dt>
                <dd className="text-ink">{client.phone || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Assigned to</dt>
                <dd className="text-ink">{client.assigned_to_name || "Unassigned"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Imported</dt>
                <dd className="text-ink">{new Date(client.created_at).toLocaleDateString()}</dd>
              </div>
            </dl>
            {client.notes && (
              <div className="mt-3 pt-3 border-t border-hairline">
                <p className="text-xs font-medium uppercase text-muted mb-1">Notes</p>
                <p className="text-sm text-ink">{client.notes}</p>
              </div>
            )}
          </Section>

          <Section title="Sale outcome">
            <div className="flex gap-2 mb-3">
              <button onClick={() => { setShowConfirmForm((s) => !s); setShowDeclineForm(false); }} className="flex-1 rounded-card bg-accent py-2 text-xs font-medium text-white hover:bg-accent-dark">
                Sale confirmed
              </button>
              <button onClick={() => { setShowDeclineForm((s) => !s); setShowConfirmForm(false); }} className="flex-1 rounded-card bg-danger py-2 text-xs font-medium text-white hover:opacity-90">
                Sale declined
              </button>
            </div>
            {showConfirmForm && <ConfirmSaleForm clientId={client.id} onDone={() => { setShowConfirmForm(false); load(); }} />}
            {showDeclineForm && <DeclineSaleForm clientId={client.id} onDone={() => { setShowDeclineForm(false); load(); }} />}

            {client.sales.length > 0 && (
              <ul className="mt-3 space-y-2 text-xs text-muted border-t border-hairline pt-3">
                {client.sales.map((s) => (
                  <li key={s.id}>
                    {s.outcome} · {new Date(s.created_at).toLocaleDateString()}
                    {s.monthly_deposit ? ` · ${s.currency} ${s.monthly_deposit}/mo` : ""}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {user?.role === "admin" && (
            <Section title="Billing">
              <div className="flex gap-2 mb-3">
                <Link to={`/quotes/new?clientId=${client.id}`} className="flex-1 rounded-card border border-hairline py-2 text-center text-xs font-medium hover:bg-paper">
                  New quote
                </Link>
                <Link to={`/invoices/new?clientId=${client.id}`} className="flex-1 rounded-card border border-hairline py-2 text-center text-xs font-medium hover:bg-paper">
                  New invoice
                </Link>
              </div>
              {(client.quotes.length > 0 || client.invoices.length > 0) && (
                <ul className="space-y-1 text-xs text-muted border-t border-hairline pt-3">
                  {client.quotes.map((q) => (
                    <li key={`q-${q.id}`}>
                      <Link to={`/quotes/${q.id}`} className="hover:text-accent">
                        {q.number} (quote) · {q.currency} {q.total} · {q.status}
                      </Link>
                    </li>
                  ))}
                  {client.invoices.map((inv) => (
                    <li key={`i-${inv.id}`}>
                      <Link to={`/invoices/${inv.id}`} className="hover:text-accent">
                        {inv.number} (invoice) · {inv.currency} {inv.total} · {inv.status}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function MeetingForm({ clientId, onScheduled }: { clientId: number; onScheduled: () => void }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/meetings", { clientId, meetingDate: date, meetingTime: time, notes });
      onScheduled();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4 space-y-2 rounded-card bg-paper p-3">
      <div className="grid grid-cols-2 gap-2">
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded-card border border-hairline px-2 py-1.5 text-sm" />
        <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="rounded-card border border-hairline px-2 py-1.5 text-sm" />
      </div>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Meeting notes (optional)" className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" rows={2} />
      <button type="submit" disabled={busy} className="w-full rounded-card bg-accent py-1.5 text-xs font-medium text-white hover:bg-accent-dark disabled:opacity-50">
        {busy ? "Booking..." : "Book meeting"}
      </button>
    </form>
  );
}

function ConfirmSaleForm({ clientId, onDone }: { clientId: number; onDone: () => void }) {
  const [contractValue, setContractValue] = useState("");
  const [monthlyDeposit, setMonthlyDeposit] = useState("");
  const [startDate, setStartDate] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/sales/confirm", { clientId, contractValue, monthlyDeposit, contractStartDate: startDate, notes });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.error || "Couldn't confirm the sale.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-3 space-y-2 rounded-card bg-paper p-3">
      {error && <p className="text-xs text-danger">{error}</p>}
      <input type="number" required placeholder="Monthly deposit amount" value={monthlyDeposit} onChange={(e) => setMonthlyDeposit(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <input type="number" placeholder="Contract value (optional)" value={contractValue} onChange={(e) => setContractValue(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <textarea placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" rows={2} />
      <button type="submit" disabled={busy} className="w-full rounded-card bg-accent py-1.5 text-xs font-medium text-white hover:bg-accent-dark disabled:opacity-50">
        {busy ? "Saving..." : "Confirm sale"}
      </button>
    </form>
  );
}

function DeclineSaleForm({ clientId, onDone }: { clientId: number; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [competitor, setCompetitor] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/sales/decline", { clientId, declineReason: reason, competitor, followUpDate: followUp || null, notes });
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-3 space-y-2 rounded-card bg-paper p-3">
      <input required placeholder="Reason for decline" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <input placeholder="Competitor chosen (optional)" value={competitor} onChange={(e) => setCompetitor(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <input type="date" placeholder="Future follow-up date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" />
      <textarea placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-card border border-hairline px-2 py-1.5 text-sm" rows={2} />
      <button type="submit" disabled={busy} className="w-full rounded-card bg-danger py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50">
        {busy ? "Saving..." : "Record decline"}
      </button>
    </form>
  );
}
