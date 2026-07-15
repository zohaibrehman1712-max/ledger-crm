// Computes subtotal / tax / total from a line items array server-side,
// so totals can never be spoofed by the client.
export function computeTotals(lineItems, taxRate) {
  const items = Array.isArray(lineItems) ? lineItems : [];
  const subtotal = items.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    return sum + qty * price;
  }, 0);
  const rate = Number(taxRate) || 0;
  const taxAmount = Math.round(subtotal * (rate / 100) * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;
  return { subtotal: Math.round(subtotal * 100) / 100, taxAmount, total };
}

export function validateLineItems(lineItems) {
  if (!Array.isArray(lineItems) || lineItems.length === 0) return "At least one line item is required.";
  for (const item of lineItems) {
    if (!item.description || Number(item.quantity) <= 0 || Number(item.unitPrice) < 0) {
      return "Each line item needs a description, a positive quantity, and a non-negative unit price.";
    }
  }
  return null;
}
