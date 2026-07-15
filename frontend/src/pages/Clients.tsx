import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import ImportModal from "../components/ImportModal";
import AddClientModal from "../components/AddClientModal";
import { PIPELINE_STAGES, type Client } from "../types";

const STATUS_COLORS: Record<string, string> = {
  "New Lead": "bg-slate-100 text-slate-700",
  Contacted: "bg-blue-50 text-blue-700",
  "Meeting Scheduled": "bg-amber-50 text-amber-700",
  "Meeting Completed": "bg-amber-100 text-amber-800",
  "Proposal Sent": "bg-purple-50 text-purple-700",
  Negotiation: "bg-purple-100 text-purple-800",
  "Sale Confirmed": "bg-accent-light text-accent-dark",
  "Sale Declined": "bg-danger-light text-danger",
};

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState("desc");
  const [showImport, setShowImport] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await api.get<Client[]>("/clients", { params: { search, status, sortBy, sortDir } });
    setClients(data);
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, sortBy, sortDir]);

  async function handleDelete(id: number) {
    if (!confirm("Delete this client? This cannot be undone.")) return;
    await api.delete(`/clients/${id}`);
    load();
  }

  function toggleSort(column: string) {
    if (sortBy === column) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortDir("asc");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Clients</h1>
          <p className="text-sm text-muted mt-1">{clients.length} client{clients.length === 1 ? "" : "s"} in your workspace</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowImport(true)} className="rounded-card border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-paper">
            Import Excel
          </button>
          <button onClick={() => setShowAdd(true)} className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark">
            Add client
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, company, email, or phone..."
          className="flex-1 rounded-card border border-hairline bg-surface px-3 py-2 text-sm"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-card border border-hairline bg-surface px-3 py-2 text-sm">
          <option value="">All stages</option>
          {PIPELINE_STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-card border border-hairline bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 cursor-pointer" onClick={() => toggleSort("name")}>
                  Name {sortBy === "name" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="px-4 py-3 cursor-pointer hidden md:table-cell" onClick={() => toggleSort("company")}>
                  Company {sortBy === "company" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="px-4 py-3 hidden lg:table-cell">Contact</th>
                <th className="px-4 py-3 cursor-pointer" onClick={() => toggleSort("status")}>
                  Status {sortBy === "status" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="px-4 py-3 hidden lg:table-cell">Assigned</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    Loading clients...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    No clients yet. Import an Excel file or add one manually to get started.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id} className="border-b border-hairline last:border-0 hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <Link to={`/clients/${c.id}`} className="font-medium text-ink hover:text-accent">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted">{c.company || "—"}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted">
                      <div>{c.email || "—"}</div>
                      <div className="text-xs">{c.phone || ""}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted">{c.assigned_to_name || "Unassigned"}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(c.id)} className="text-xs text-danger hover:underline">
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

      {showImport && <ImportModal onClose={() => setShowImport(false)} onImported={load} />}
      {showAdd && <AddClientModal onClose={() => setShowAdd(false)} onCreated={load} />}
    </div>
  );
}
