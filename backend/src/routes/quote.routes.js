import { Router } from "express";
import pool from "../config/db.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { computeTotals, validateLineItems } from "../utils/billing.js";

const router = Router();
router.use(authenticate, authorize("admin"));

router.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT q.*, c.name AS client_name, c.email AS client_email
     FROM quotes q JOIN clients c ON c.id = q.client_id
     WHERE q.company_id = $1 ORDER BY q.created_at DESC`,
    [req.user.company_id]
  );
  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT q.*, c.name AS client_name, c.email AS client_email, c.company AS client_company, c.phone AS client_phone
     FROM quotes q JOIN clients c ON c.id = q.client_id
     WHERE q.id = $1 AND q.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Quote not found." });

  const company = await pool.query("SELECT name, trn, address FROM companies WHERE id = $1", [req.user.company_id]);
  res.json({ ...result.rows[0], businessProfile: company.rows[0] });
});

router.post("/", async (req, res) => {
  const { clientId, issueDate, expiryDate, lineItems, taxRate = 5, currency = "AED", notes } = req.body;
  if (!clientId || !issueDate) return res.status(400).json({ error: "clientId and issueDate are required." });

  const lineItemError = validateLineItems(lineItems);
  if (lineItemError) return res.status(400).json({ error: lineItemError });

  const clientCheck = await pool.query("SELECT id FROM clients WHERE id = $1 AND company_id = $2", [clientId, req.user.company_id]);
  if (!clientCheck.rows[0]) return res.status(404).json({ error: "Client not found." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const counterResult = await client.query(
      "UPDATE companies SET quote_counter = quote_counter + 1 WHERE id = $1 RETURNING quote_counter",
      [req.user.company_id]
    );
    const number = `QT-${String(counterResult.rows[0].quote_counter).padStart(4, "0")}`;
    const { subtotal, taxAmount, total } = computeTotals(lineItems, taxRate);

    const result = await client.query(
      `INSERT INTO quotes (company_id, client_id, created_by, number, issue_date, expiry_date, line_items, tax_rate, subtotal, tax_amount, total, currency, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [req.user.company_id, clientId, req.user.id, number, issueDate, expiryDate || null, JSON.stringify(lineItems), taxRate, subtotal, taxAmount, total, currency, notes || null]
    );

    await client.query("COMMIT");
    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to create quote." });
  } finally {
    client.release();
  }
});

router.put("/:id", async (req, res) => {
  const existing = await pool.query("SELECT * FROM quotes WHERE id = $1 AND company_id = $2", [req.params.id, req.user.company_id]);
  if (!existing.rows[0]) return res.status(404).json({ error: "Quote not found." });

  const { status, issueDate, expiryDate, lineItems, taxRate, currency, notes } = req.body;
  const current = existing.rows[0];

  const finalLineItems = lineItems !== undefined ? lineItems : current.line_items;
  const finalTaxRate = taxRate !== undefined ? taxRate : current.tax_rate;
  const { subtotal, taxAmount, total } = computeTotals(finalLineItems, finalTaxRate);

  const result = await pool.query(
    `UPDATE quotes SET
       status = COALESCE($1, status),
       issue_date = COALESCE($2, issue_date),
       expiry_date = COALESCE($3, expiry_date),
       line_items = $4,
       tax_rate = $5,
       subtotal = $6,
       tax_amount = $7,
       total = $8,
       currency = COALESCE($9, currency),
       notes = COALESCE($10, notes),
       updated_at = NOW()
     WHERE id = $11 RETURNING *`,
    [status || null, issueDate || null, expiryDate || null, JSON.stringify(finalLineItems), finalTaxRate, subtotal, taxAmount, total, currency || null, notes ?? null, req.params.id]
  );
  res.json(result.rows[0]);
});

router.post("/:id/convert-to-invoice", async (req, res) => {
  const quoteResult = await pool.query("SELECT * FROM quotes WHERE id = $1 AND company_id = $2", [req.params.id, req.user.company_id]);
  const quote = quoteResult.rows[0];
  if (!quote) return res.status(404).json({ error: "Quote not found." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const counterResult = await client.query(
      "UPDATE companies SET invoice_counter = invoice_counter + 1 WHERE id = $1 RETURNING invoice_counter",
      [req.user.company_id]
    );
    const number = `INV-${String(counterResult.rows[0].invoice_counter).padStart(4, "0")}`;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const invoiceResult = await client.query(
      `INSERT INTO invoices (company_id, client_id, created_by, number, issue_date, due_date, line_items, tax_rate, subtotal, tax_amount, total, currency, notes)
       VALUES ($1,$2,$3,$4,CURRENT_DATE,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        req.user.company_id,
        quote.client_id,
        req.user.id,
        number,
        dueDate.toISOString().slice(0, 10),
        quote.line_items,
        quote.tax_rate,
        quote.subtotal,
        quote.tax_amount,
        quote.total,
        quote.currency,
        quote.notes,
      ]
    );

    await client.query("UPDATE quotes SET status = 'Accepted', converted_invoice_id = $1, updated_at = NOW() WHERE id = $2", [
      invoiceResult.rows[0].id,
      quote.id,
    ]);

    await client.query("COMMIT");
    res.status(201).json(invoiceResult.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to convert quote to invoice." });
  } finally {
    client.release();
  }
});

router.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM quotes WHERE id = $1 AND company_id = $2 RETURNING id", [req.params.id, req.user.company_id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Quote not found." });
  res.json({ message: "Quote deleted." });
});

export default router;
