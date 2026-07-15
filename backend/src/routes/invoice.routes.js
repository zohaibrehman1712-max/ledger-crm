import { Router } from "express";
import pool from "../config/db.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { computeTotals, validateLineItems } from "../utils/billing.js";

const router = Router();
router.use(authenticate, authorize("admin"));

router.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT i.*, c.name AS client_name, c.email AS client_email
     FROM invoices i JOIN clients c ON c.id = i.client_id
     WHERE i.company_id = $1 ORDER BY i.created_at DESC`,
    [req.user.company_id]
  );
  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT i.*, c.name AS client_name, c.email AS client_email, c.company AS client_company, c.phone AS client_phone
     FROM invoices i JOIN clients c ON c.id = i.client_id
     WHERE i.id = $1 AND i.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Invoice not found." });

  const company = await pool.query("SELECT name, trn, address FROM companies WHERE id = $1", [req.user.company_id]);
  res.json({ ...result.rows[0], businessProfile: company.rows[0] });
});

router.post("/", async (req, res) => {
  const { clientId, issueDate, dueDate, lineItems, taxRate = 5, currency = "AED", notes } = req.body;
  if (!clientId || !issueDate) return res.status(400).json({ error: "clientId and issueDate are required." });

  const lineItemError = validateLineItems(lineItems);
  if (lineItemError) return res.status(400).json({ error: lineItemError });

  const clientCheck = await pool.query("SELECT id FROM clients WHERE id = $1 AND company_id = $2", [clientId, req.user.company_id]);
  if (!clientCheck.rows[0]) return res.status(404).json({ error: "Client not found." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const counterResult = await client.query(
      "UPDATE companies SET invoice_counter = invoice_counter + 1 WHERE id = $1 RETURNING invoice_counter",
      [req.user.company_id]
    );
    const number = `INV-${String(counterResult.rows[0].invoice_counter).padStart(4, "0")}`;
    const { subtotal, taxAmount, total } = computeTotals(lineItems, taxRate);

    const result = await client.query(
      `INSERT INTO invoices (company_id, client_id, created_by, number, issue_date, due_date, line_items, tax_rate, subtotal, tax_amount, total, currency, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [req.user.company_id, clientId, req.user.id, number, issueDate, dueDate || null, JSON.stringify(lineItems), taxRate, subtotal, taxAmount, total, currency, notes || null]
    );

    await client.query("COMMIT");
    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to create invoice." });
  } finally {
    client.release();
  }
});

router.put("/:id", async (req, res) => {
  const existing = await pool.query("SELECT * FROM invoices WHERE id = $1 AND company_id = $2", [req.params.id, req.user.company_id]);
  if (!existing.rows[0]) return res.status(404).json({ error: "Invoice not found." });

  const { status, issueDate, dueDate, lineItems, taxRate, currency, notes } = req.body;
  const current = existing.rows[0];

  const finalLineItems = lineItems !== undefined ? lineItems : current.line_items;
  const finalTaxRate = taxRate !== undefined ? taxRate : current.tax_rate;
  const { subtotal, taxAmount, total } = computeTotals(finalLineItems, finalTaxRate);

  const result = await pool.query(
    `UPDATE invoices SET
       status = COALESCE($1, status),
       issue_date = COALESCE($2, issue_date),
       due_date = COALESCE($3, due_date),
       line_items = $4,
       tax_rate = $5,
       subtotal = $6,
       tax_amount = $7,
       total = $8,
       currency = COALESCE($9, currency),
       notes = COALESCE($10, notes),
       updated_at = NOW()
     WHERE id = $11 RETURNING *`,
    [status || null, issueDate || null, dueDate || null, JSON.stringify(finalLineItems), finalTaxRate, subtotal, taxAmount, total, currency || null, notes ?? null, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM invoices WHERE id = $1 AND company_id = $2 RETURNING id", [req.params.id, req.user.company_id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Invoice not found." });
  res.json({ message: "Invoice deleted." });
});

export default router;
