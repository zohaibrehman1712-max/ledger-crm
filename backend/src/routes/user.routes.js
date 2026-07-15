import { Router } from "express";
import pool from "../config/db.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/me", async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.groq_api_key, u.company_id, c.name AS company_name
     FROM users u JOIN companies c ON c.id = u.company_id WHERE u.id = $1`,
    [req.user.id]
  );
  const user = result.rows[0];
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company_id: user.company_id,
    companyName: user.company_name,
    hasGroqKey: Boolean(user.groq_api_key),
  });
});

router.put("/groq-key", async (req, res) => {
  const { apiKey } = req.body;
  if (!apiKey || typeof apiKey !== "string") {
    return res.status(400).json({ error: "A Groq API key is required." });
  }
  await pool.query("UPDATE users SET groq_api_key = $1 WHERE id = $2", [apiKey.trim(), req.user.id]);
  res.json({ message: "Groq API key saved.", hasGroqKey: true });
});

router.delete("/groq-key", async (req, res) => {
  await pool.query("UPDATE users SET groq_api_key = NULL WHERE id = $1", [req.user.id]);
  res.json({ message: "Groq API key removed.", hasGroqKey: false });
});

// Admin only: list everyone in the current company (used for assigning documents, etc.)
router.get("/", authorize("admin"), async (req, res) => {
  const result = await pool.query(
    "SELECT id, name, email, role, created_at FROM users WHERE company_id = $1 ORDER BY created_at ASC",
    [req.user.company_id]
  );
  res.json(result.rows);
});

export default router;
