import { Router } from "express";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

async function assertClientInCompany(clientId, companyId) {
  const result = await pool.query("SELECT id FROM clients WHERE id = $1 AND company_id = $2", [clientId, companyId]);
  return result.rows.length > 0;
}

router.get("/", async (req, res) => {
  const { from, to } = req.query;
  const conditions = ["c.company_id = $1"];
  const params = [req.user.company_id];

  if (from) {
    params.push(from);
    conditions.push(`m.meeting_date >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    conditions.push(`m.meeting_date <= $${params.length}`);
  }

  const result = await pool.query(
    `SELECT m.*, c.name AS client_name, c.company AS client_company
     FROM meetings m JOIN clients c ON c.id = m.client_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY m.meeting_date ASC, m.meeting_time ASC`,
    params
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const { clientId, meetingDate, meetingTime, notes } = req.body;
  if (!clientId || !meetingDate || !meetingTime) {
    return res.status(400).json({ error: "clientId, meetingDate, and meetingTime are required." });
  }
  if (!(await assertClientInCompany(clientId, req.user.company_id))) {
    return res.status(404).json({ error: "Client not found." });
  }

  const result = await pool.query(
    `INSERT INTO meetings (client_id, scheduled_by, meeting_date, meeting_time, notes)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [clientId, req.user.id, meetingDate, meetingTime, notes || null]
  );

  await pool.query("UPDATE clients SET status = 'Meeting Scheduled', updated_at = NOW() WHERE id = $1 AND status IN ('New Lead','Contacted')", [
    clientId,
  ]);

  res.status(201).json(result.rows[0]);
});

router.put("/:id", async (req, res) => {
  const owns = await pool.query(
    `SELECT m.id FROM meetings m JOIN clients c ON c.id = m.client_id WHERE m.id = $1 AND c.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!owns.rows[0]) return res.status(404).json({ error: "Meeting not found." });

  const fields = ["meeting_date", "meeting_time", "notes", "status", "reminder_sent"];
  const updates = [];
  const params = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      params.push(req.body[field]);
      updates.push(`${field} = $${params.length}`);
    }
  }
  if (!updates.length) return res.status(400).json({ error: "No fields to update." });

  params.push(req.params.id);
  const result = await pool.query(`UPDATE meetings SET ${updates.join(", ")} WHERE id = $${params.length} RETURNING *`, params);

  if (req.body.status === "Completed") {
    await pool.query("UPDATE clients SET status = 'Meeting Completed', updated_at = NOW() WHERE id = $1", [result.rows[0].client_id]);
  }

  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const owns = await pool.query(
    `SELECT m.id FROM meetings m JOIN clients c ON c.id = m.client_id WHERE m.id = $1 AND c.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!owns.rows[0]) return res.status(404).json({ error: "Meeting not found." });

  await pool.query("DELETE FROM meetings WHERE id = $1", [req.params.id]);
  res.json({ message: "Meeting cancelled." });
});

export default router;
