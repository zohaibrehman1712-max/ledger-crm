import { Router } from "express";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

async function assertClientInCompany(clientId, companyId) {
  const result = await pool.query("SELECT id FROM clients WHERE id = $1 AND company_id = $2", [clientId, companyId]);
  return result.rows.length > 0;
}

router.post("/confirm", async (req, res) => {
  const { clientId, contractValue, monthlyDeposit, currency = "AED", contractStartDate, notes, documentUrl } = req.body;
  if (!clientId || !monthlyDeposit || !contractStartDate) {
    return res.status(400).json({ error: "clientId, monthlyDeposit, and contractStartDate are required." });
  }
  if (!(await assertClientInCompany(clientId, req.user.company_id))) {
    return res.status(404).json({ error: "Client not found." });
  }

  try {
    await pool.query("BEGIN");

    const sale = await pool.query(
      `INSERT INTO sales (client_id, outcome, contract_value, monthly_deposit, currency, contract_start_date, notes, document_url, confirmed_by)
       VALUES ($1,'Confirmed',$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [clientId, contractValue || null, monthlyDeposit, currency, contractStartDate, notes || null, documentUrl || null, req.user.id]
    );

    const deposit = await pool.query(
      `INSERT INTO monthly_deposits (client_id, sale_id, amount, currency, start_date) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [clientId, sale.rows[0].id, monthlyDeposit, currency, contractStartDate]
    );

    await pool.query("UPDATE clients SET status = 'Sale Confirmed', updated_at = NOW() WHERE id = $1", [clientId]);
    await pool.query("COMMIT");

    res.status(201).json({ sale: sale.rows[0], deposit: deposit.rows[0] });
  } catch (err) {
    await pool.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to confirm sale." });
  }
});

router.post("/decline", async (req, res) => {
  const { clientId, declineReason, competitor, followUpDate, notes } = req.body;
  if (!clientId || !declineReason) {
    return res.status(400).json({ error: "clientId and declineReason are required." });
  }
  if (!(await assertClientInCompany(clientId, req.user.company_id))) {
    return res.status(404).json({ error: "Client not found." });
  }

  const sale = await pool.query(
    `INSERT INTO sales (client_id, outcome, decline_reason, competitor, follow_up_date, notes, confirmed_by)
     VALUES ($1,'Declined',$2,$3,$4,$5,$6) RETURNING *`,
    [clientId, declineReason, competitor || null, followUpDate || null, notes || null, req.user.id]
  );

  await pool.query("UPDATE clients SET status = 'Sale Declined', updated_at = NOW() WHERE id = $1", [clientId]);

  res.status(201).json(sale.rows[0]);
});

// Update client's pipeline stage (drag and drop between kanban columns)
router.put("/pipeline/:clientId", async (req, res) => {
  const { status } = req.body;
  const validStatuses = [
    "New Lead",
    "Contacted",
    "Meeting Scheduled",
    "Meeting Completed",
    "Proposal Sent",
    "Negotiation",
    "Sale Confirmed",
    "Sale Declined",
  ];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: "Invalid pipeline status." });

  const result = await pool.query("UPDATE clients SET status = $1, updated_at = NOW() WHERE id = $2 AND company_id = $3 RETURNING *", [
    status,
    req.params.clientId,
    req.user.company_id,
  ]);
  if (!result.rows[0]) return res.status(404).json({ error: "Client not found." });
  res.json(result.rows[0]);
});

router.put("/deposits/:id", async (req, res) => {
  const owns = await pool.query(
    `SELECT d.id FROM monthly_deposits d JOIN clients c ON c.id = d.client_id WHERE d.id = $1 AND c.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!owns.rows[0]) return res.status(404).json({ error: "Deposit not found." });

  const { status, amount } = req.body;
  const updates = [];
  const params = [];
  if (status) {
    params.push(status);
    updates.push(`status = $${params.length}`);
  }
  if (amount) {
    params.push(amount);
    updates.push(`amount = $${params.length}`);
  }
  if (!updates.length) return res.status(400).json({ error: "No fields to update." });

  params.push(req.params.id);
  const result = await pool.query(`UPDATE monthly_deposits SET ${updates.join(", ")} WHERE id = $${params.length} RETURNING *`, params);
  res.json(result.rows[0]);
});

export default router;
