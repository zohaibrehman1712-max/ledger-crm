import { DragEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { PIPELINE_STAGES, type Client, type PipelineStatus } from "../types";

const STAGE_ACCENTS: Record<PipelineStatus, string> = {
  "New Lead": "border-t-slate-400",
  Contacted: "border-t-blue-400",
  "Meeting Scheduled": "border-t-amber-400",
  "Meeting Completed": "border-t-amber-500",
  "Proposal Sent": "border-t-purple-400",
  Negotiation: "border-t-purple-600",
  "Sale Confirmed": "border-t-accent",
  "Sale Declined": "border-t-danger",
};

export default function Pipeline() {
  const [clients, setClients] = useState<Client[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data } = await api.get<Client[]>("/clients");
    setClients(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function handleDrop(e: DragEvent, stage: PipelineStatus) {
    e.preventDefault();
    if (dragging === null) return;
    const clientId = dragging;
    setClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, status: stage } : c)));
    api.put(`/sales/pipeline/${clientId}`, { status: stage }).catch(load);
    setDragging(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Pipeline</h1>
        <p className="text-sm text-muted mt-1">Drag clients between stages to update their status.</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted">Loading pipeline...</p>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const stageClients = clients.filter((c) => c.status === stage);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, stage)}
                className={`w-64 shrink-0 rounded-card border-t-4 ${STAGE_ACCENTS[stage]} bg-surface border border-hairline`}
              >
                <div className="px-3 py-3 border-b border-hairline">
                  <p className="text-sm font-medium text-ink">{stage}</p>
                  <p className="text-xs text-muted">{stageClients.length} client{stageClients.length === 1 ? "" : "s"}</p>
                </div>
                <div className="p-2 space-y-2 min-h-[120px]">
                  {stageClients.map((c) => (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => setDragging(c.id)}
                      className="cursor-grab rounded-card border border-hairline bg-paper p-3 text-sm active:cursor-grabbing"
                    >
                      <Link to={`/clients/${c.id}`} className="font-medium text-ink hover:text-accent">
                        {c.name}
                      </Link>
                      <p className="text-xs text-muted">{c.company || "No company"}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
