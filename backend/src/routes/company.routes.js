import { Router } from "express";
import pool from "../config/db.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/", authorize("admin"), async (req, res) => {
  const result = await pool.query("SELECT * FROM companies WHERE id = $1", [req.user.company_id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Company not found." });
  res.json(result.rows[0]);
});

router.put("/", authorize("admin"), async (req, res) => {
  const { name, trn, address } = req.body;
  const updates = [];
  const params = [];

  if (name !== undefined) {
    params.push(name);
    updates.push(`name = $${params.length}`);
  }
  if (trn !== undefined) {
    params.push(trn);
    updates.push(`trn = $${params.length}`);
  }
  if (address !== undefined) {
    params.push(address);
    updates.push(`address = $${params.length}`);
  }
  if (!updates.length) return res.status(400).json({ error: "No fields to update." });

  params.push(req.user.company_id);
  const result = await pool.query(`UPDATE companies SET ${updates.join(", ")} WHERE id = $${params.length} RETURNING *`, params);
  res.json(result.rows[0]);
});

router.post("/regenerate-join-code", authorize("admin"), async (req, res) => {
  const crypto = await import("crypto");
  const raw = crypto.randomBytes(5).toString("hex").toUpperCase().slice(0, 8);
  const joinCode = `${raw.slice(0, 4)}-${raw.slice(4)}`;

  const result = await pool.query("UPDATE companies SET join_code = $1 WHERE id = $2 RETURNING *", [joinCode, req.user.company_id]);
  res.json(result.rows[0]);
});

export default router;
