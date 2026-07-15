import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import type { Meeting } from "../types";

const STATUS_COLORS: Record<string, string> = {
  Scheduled: "bg-blue-50 text-blue-700",
  Completed: "bg-accent-light text-accent-dark",
  Rescheduled: "bg-amber-50 text-amber-700",
  Cancelled: "bg-slate-100 text-slate-600",
  Missed: "bg-danger-light text-danger",
};

export default function Meetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data } = await api.get<Meeting[]>("/meetings");
    setMeetings(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: number, status: Meeting["status"]) {
    await api.put(`/meetings/${id}`, { status });
    load();
  }

  async function cancelMeeting(id: number) {
    if (!confirm("Cancel this meeting?")) return;
    await api.delete(`/meetings/${id}`);
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = meetings.filter((m) => m.meeting_date >= today && m.status === "Scheduled");
  const past = meetings.filter((m) => m.meeting_date < today || m.status !== "Scheduled");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Meetings</h1>
        <p className="text-sm text-muted mt-1">Everything scheduled across your pipeline.</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading meetings...</p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted">No upcoming meetings.</p>
            ) : (
              <div className="rounded-card border border-hairline bg-surface divide-y divide-hairline">
                {upcoming.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <Link to={`/clients/${m.client_id}`} className="font-medium text-ink hover:text-accent">
                        {m.client_name}
                      </Link>
                      <p className="text-xs text-muted">{m.client_company}</p>
                      {m.notes && <p className="text-xs text-muted mt-1">{m.notes}</p>}
                    </div>
                    <div className="text-right">
                      <p className="num text-sm text-ink">
                        {m.meeting_date} · {m.meeting_time}
                      </p>
                      <div className="mt-1 flex gap-2 justify-end">
                        <button onClick={() => updateStatus(m.id, "Completed")} className="text-xs text-accent hover:underline">
                          Mark completed
                        </button>
                        <button onClick={() => cancelMeeting(m.id)} className="text-xs text-danger hover:underline">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink">History</h2>
            {past.length === 0 ? (
              <p className="text-sm text-muted">No past meetings.</p>
            ) : (
              <div className="rounded-card border border-hairline bg-surface divide-y divide-hairline">
                {past.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <Link to={`/clients/${m.client_id}`} className="font-medium text-ink hover:text-accent">
                        {m.client_name}
                      </Link>
                      <p className="text-xs text-muted">{m.client_company}</p>
                    </div>
                    <div className="text-right">
                      <p className="num text-sm text-muted">
                        {m.meeting_date} · {m.meeting_time}
                      </p>
                      <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[m.status]}`}>{m.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
