import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import type { Invoice, InvoiceStatus } from "../types";

const STATUSES: InvoiceStatus[] = ["Draft", "Sent", "Paid", "Overdue", "Cancelled"];

export default function InvoiceDetail() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const { data } = await api.get<Invoice>(`/invoices/${id}`);
    setInvoice(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateStatus(status: InvoiceStatus) {
    await api.put(`/invoices/${id}`, { status });
    load();
  }

  if (loading) return <div className="text-sm text-muted">Loading...</div>;
  if (!invoice) return <div className="text-sm text-muted">Invoice not found.</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link to="/invoices" className="text-sm text-accent hover:underline">
          ← Back to invoices
        </Link>
        <div className="flex items-center gap-2">
          <select value={invoice.status} onChange={(e) => updateStatus(e.target.value as InvoiceStatus)} className="rounded-card border border-hairline px-3 py-1.5 text-sm">
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button onClick={() => window.print()} className="rounded-card bg-accent px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-dark">
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl rounded-card border border-hairline bg-surface p-8 print:border-0 print:shadow-none">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="font-display text-xl font-semibold text-ink">{invoice.businessProfile?.name}</h1>
            {invoice.businessProfile?.trn && <p className="text-xs text-muted mt-1">TRN: {invoice.businessProfile.trn}</p>}
            {invoice.businessProfile?.address && <p className="text-xs text-muted whitespace-pre-line">{invoice.businessProfile.address}</p>}
          </div>
          <div className="text-right">
            <p className="font-display text-lg font-semibold text-accent">INVOICE</p>
            <p className="num text-sm text-muted">{invoice.number}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
          <div>
            <p className="text-xs font-medium uppercase text-muted mb-1">Bill to</p>
            <p className="text-ink font-medium">{invoice.client_name}</p>
            {invoice.client_company && <p className="text-muted">{invoice.client_company}</p>}
            {invoice.client_email && <p className="text-muted">{invoice.client_email}</p>}
          </div>
          <div className="text-right">
            <p>
              <span className="text-muted">Issue date: </span>
              <span className="num text-ink">{invoice.issue_date}</span>
            </p>
            {invoice.due_date && (
              <p>
                <span className="text-muted">Due date: </span>
                <span className="num text-ink">{invoice.due_date}</span>
              </p>
            )}
          </div>
        </div>

        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b border-hairline text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Unit price</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.line_items.map((item, i) => (
              <tr key={i} className="border-b border-hairline">
                <td className="py-2 text-ink">{item.description}</td>
                <td className="py-2 text-right num text-muted">{item.quantity}</td>
                <td className="py-2 text-right num text-muted">{item.unitPrice.toFixed(2)}</td>
                <td className="py-2 text-right num text-ink">{(item.quantity * item.unitPrice).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-56 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="num text-ink">
                {invoice.currency} {invoice.subtotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax ({invoice.tax_rate}%)</span>
              <span className="num text-ink">
                {invoice.currency} {invoice.tax_amount}
              </span>
            </div>
            <div className="flex justify-between border-t border-hairline pt-1 font-semibold">
              <span className="text-ink">Total</span>
              <span className="num text-accent">
                {invoice.currency} {invoice.total}
              </span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 pt-4 border-t border-hairline text-sm">
            <p className="text-xs font-medium uppercase text-muted mb-1">Notes</p>
            <p className="text-ink whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
