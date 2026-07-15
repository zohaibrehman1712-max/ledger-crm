import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/client";
import type { Quote, QuoteStatus } from "../types";

const STATUSES: QuoteStatus[] = ["Draft", "Sent", "Accepted", "Declined", "Expired"];

export default function QuoteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);

  async function load() {
    const { data } = await api.get<Quote>(`/quotes/${id}`);
    setQuote(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateStatus(status: QuoteStatus) {
    await api.put(`/quotes/${id}`, { status });
    load();
  }

  async function convertToInvoice() {
    setConverting(true);
    try {
      const { data } = await api.post(`/quotes/${id}/convert-to-invoice`);
      navigate(`/invoices/${data.id}`);
    } finally {
      setConverting(false);
    }
  }

  if (loading) return <div className="text-sm text-muted">Loading...</div>;
  if (!quote) return <div className="text-sm text-muted">Quote not found.</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link to="/quotes" className="text-sm text-accent hover:underline">
          ← Back to quotes
        </Link>
        <div className="flex items-center gap-2">
          {quote.converted_invoice_id ? (
            <Link to={`/invoices/${quote.converted_invoice_id}`} className="rounded-card border border-hairline px-3 py-1.5 text-sm hover:bg-paper">
              View invoice
            </Link>
          ) : (
            <button onClick={convertToInvoice} disabled={converting} className="rounded-card border border-hairline px-3 py-1.5 text-sm hover:bg-paper disabled:opacity-50">
              {converting ? "Converting..." : "Convert to invoice"}
            </button>
          )}
          <select value={quote.status} onChange={(e) => updateStatus(e.target.value as QuoteStatus)} className="rounded-card border border-hairline px-3 py-1.5 text-sm">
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
            <h1 className="font-display text-xl font-semibold text-ink">{quote.businessProfile?.name}</h1>
            {quote.businessProfile?.trn && <p className="text-xs text-muted mt-1">TRN: {quote.businessProfile.trn}</p>}
            {quote.businessProfile?.address && <p className="text-xs text-muted whitespace-pre-line">{quote.businessProfile.address}</p>}
          </div>
          <div className="text-right">
            <p className="font-display text-lg font-semibold text-accent">QUOTE</p>
            <p className="num text-sm text-muted">{quote.number}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
          <div>
            <p className="text-xs font-medium uppercase text-muted mb-1">Prepared for</p>
            <p className="text-ink font-medium">{quote.client_name}</p>
            {quote.client_company && <p className="text-muted">{quote.client_company}</p>}
            {quote.client_email && <p className="text-muted">{quote.client_email}</p>}
          </div>
          <div className="text-right">
            <p>
              <span className="text-muted">Issue date: </span>
              <span className="num text-ink">{quote.issue_date}</span>
            </p>
            {quote.expiry_date && (
              <p>
                <span className="text-muted">Valid until: </span>
                <span className="num text-ink">{quote.expiry_date}</span>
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
            {quote.line_items.map((item, i) => (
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
                {quote.currency} {quote.subtotal}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax ({quote.tax_rate}%)</span>
              <span className="num text-ink">
                {quote.currency} {quote.tax_amount}
              </span>
            </div>
            <div className="flex justify-between border-t border-hairline pt-1 font-semibold">
              <span className="text-ink">Total</span>
              <span className="num text-accent">
                {quote.currency} {quote.total}
              </span>
            </div>
          </div>
        </div>

        {quote.notes && (
          <div className="mt-8 pt-4 border-t border-hairline text-sm">
            <p className="text-xs font-medium uppercase text-muted mb-1">Notes</p>
            <p className="text-ink whitespace-pre-line">{quote.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
