import type { LineItem } from "../types";

export default function LineItemsEditor({ items, onChange }: { items: LineItem[]; onChange: (items: LineItem[]) => void }) {
  function update(index: number, field: keyof LineItem, value: string) {
    const next = items.map((item, i) =>
      i === index ? { ...item, [field]: field === "description" ? value : Number(value) } : item
    );
    onChange(next);
  }

  function addRow() {
    onChange([...items, { description: "", quantity: 1, unitPrice: 0 }]);
  }

  function removeRow(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);

  return (
    <div className="space-y-2">
      <div className="hidden sm:grid grid-cols-12 gap-2 text-xs font-medium uppercase text-muted px-1">
        <span className="col-span-6">Description</span>
        <span className="col-span-2">Qty</span>
        <span className="col-span-3">Unit price</span>
        <span className="col-span-1"></span>
      </div>
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-center">
          <input
            required
            value={item.description}
            onChange={(e) => update(i, "description", e.target.value)}
            placeholder="Item or service"
            className="col-span-12 sm:col-span-6 rounded-card border border-hairline px-2 py-1.5 text-sm"
          />
          <input
            type="number"
            min={1}
            required
            value={item.quantity}
            onChange={(e) => update(i, "quantity", e.target.value)}
            className="col-span-4 sm:col-span-2 rounded-card border border-hairline px-2 py-1.5 text-sm"
          />
          <input
            type="number"
            min={0}
            step="0.01"
            required
            value={item.unitPrice}
            onChange={(e) => update(i, "unitPrice", e.target.value)}
            className="col-span-6 sm:col-span-3 rounded-card border border-hairline px-2 py-1.5 text-sm"
          />
          <button type="button" onClick={() => removeRow(i)} className="col-span-2 sm:col-span-1 text-xs text-danger hover:underline">
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={addRow} className="text-xs font-medium text-accent hover:underline">
        + Add line item
      </button>
      <p className="text-sm text-muted num pt-1">Subtotal: {subtotal.toFixed(2)}</p>
    </div>
  );
}
