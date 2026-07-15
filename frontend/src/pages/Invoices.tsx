import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import type { Invoice, InvoiceStatus } from "../types";

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  Draft: "bg-slate-100 text-slate-700",
  Sent: "bg-blue-50 text-blue-700",
  Paid: "bg-accent-light text-accent-dark",
  Overdue: "bg-danger-light text-danger",
  Cancelled: "bg-slate-100 text-slate-500",
};

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data } = await api.get<Invoice[]>("/invoices");
    setInvoices(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Invoices</h1>
          <p className="text-sm text-muted mt-1">{invoices.length} invoice{invoices.length === 1 ? "" : "s"}</p>
        </div>
        <Link to="/invoices/new" className="rounded-card bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark">
          New invoice
        </Link>
      </div>

      <div className="rounded-card border border-hairline bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Issue date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">Loading...</td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted">No invoices yet.</td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-hairline last:border-0 hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <Link to={`/invoices/${inv.id}`} className="font-medium text-ink hover:text-accent num">
                        {inv.number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">{inv.client_name}</td>
                    <td className="px-4 py-3 num text-muted">{inv.issue_date}</td>
                    <td className="px-4 py-3 num text-ink">
                      {inv.currency} {inv.total}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[inv.status]}`}>{inv.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
