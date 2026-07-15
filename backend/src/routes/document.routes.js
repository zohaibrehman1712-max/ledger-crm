import { Router } from "express";
import pool from "../config/db.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, authorize("admin"));

const EXPIRY_WARNING_DAYS = 90;

function withStatus(doc) {
  if (!doc.expiry_date) return { ...doc, expiryStatus: "none", daysUntilExpiry: null };
  const days = Math.ceil((new Date(doc.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
  const expiryStatus = days < 0 ? "expired" : days <= EXPIRY_WARNING_DAYS ? "expiring_soon" : "valid";
  return { ...doc, expiryStatus, daysUntilExpiry: days };
}

router.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT d.*, u.name AS employee_name
     FROM documents d LEFT JOIN users u ON u.id = d.entity_id
     WHERE d.company_id = $1
     ORDER BY d.expiry_date ASC NULLS LAST`,
    [req.user.company_id]
  );
  res.json(result.rows.map(withStatus));
});

router.get("/summary", async (req, res) => {
  const result = await pool.query("SELECT expiry_date FROM documents WHERE company_id = $1 AND expiry_date IS NOT NULL", [req.user.company_id]);
  const withComputed = result.rows.map((r) => withStatus(r));
  res.json({
    expiringSoon: withComputed.filter((d) => d.expiryStatus === "expiring_soon").length,
    expired: withComputed.filter((d) => d.expiryStatus === "expired").length,
  });
});

router.post("/", async (req, res) => {
  const { entityType, entityId, documentType, documentNumber, issueDate, expiryDate, notes } = req.body;
  if (!entityType || !documentType) return res.status(400).json({ error: "entityType and documentType are required." });
  if (!["company", "employee"].includes(entityType)) return res.status(400).json({ error: "entityType must be 'company' or 'employee'." });
  if (entityType === "employee" && !entityId) return res.status(400).json({ error: "entityId (the employee) is required for employee documents." });

  if (entityId) {
    const check = await pool.query("SELECT id FROM users WHERE id = $1 AND company_id = $2", [entityId, req.user.company_id]);
    if (!check.rows[0]) return res.status(400).json({ error: "That employee wasn't found in your company." });
  }

  const result = await pool.query(
    `INSERT INTO documents (company_id, entity_type, entity_id, document_type, document_number, issue_date, expiry_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.user.company_id, entityType, entityType === "employee" ? entityId : null, documentType, documentNumber || null, issueDate || null, expiryDate || null, notes || null]
  );
  res.status(201).json(withStatus(result.rows[0]));
});

router.put("/:id", async (req, res) => {
  const fields = ["document_type", "document_number", "issue_date", "expiry_date", "notes"];
  const updates = [];
  const params = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      params.push(req.body[field]);
      updates.push(`${field} = $${params.length}`);
    }
  }
  if (!updates.length) return res.status(400).json({ error: "No fields to update." });

  params.push(req.params.id, req.user.company_id);
  updates.push("updated_at = NOW()");

  const result = await pool.query(
    `UPDATE documents SET ${updates.join(", ")} WHERE id = $${params.length - 1} AND company_id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Document not found." });
  res.json(withStatus(result.rows[0]));
});

router.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM documents WHERE id = $1 AND company_id = $2 RETURNING id", [req.params.id, req.user.company_id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Document not found." });
  res.json({ message: "Document deleted." });
});

export default router;
