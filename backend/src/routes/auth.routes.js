import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const router = Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, company_id: user.company_id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function generateJoinCode() {
  // e.g. "K3F7-9QRT" — easy to read aloud/type, unlikely to collide.
  const raw = crypto.randomBytes(5).toString("hex").toUpperCase().slice(0, 8);
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

async function emailTaken(email) {
  const result = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1)", [email]);
  return result.rows.length > 0;
}

// Admin sign-up: creates a brand-new company workspace plus its first admin user.
router.post("/register-business", async (req, res) => {
  const { name, email, password, companyName, trn } = req.body;
  if (!name || !email || !password || !companyName) {
    return res.status(400).json({ error: "Name, email, password, and business name are required." });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const client = await pool.connect();
  try {
    if (await emailTaken(email)) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    await client.query("BEGIN");

    let joinCode = generateJoinCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const clash = await client.query("SELECT id FROM companies WHERE join_code = $1", [joinCode]);
      if (clash.rows.length === 0) break;
      joinCode = generateJoinCode();
    }

    const companyResult = await client.query(
      `INSERT INTO companies (name, trn, join_code) VALUES ($1,$2,$3) RETURNING *`,
      [companyName, trn || null, joinCode]
    );
    const company = companyResult.rows[0];

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (company_id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,'admin')
       RETURNING id, company_id, name, email, role, created_at`,
      [company.id, name, email, passwordHash]
    );

    await client.query("COMMIT");

    const user = userResult.rows[0];
    const token = signToken(user);
    res.status(201).json({ user: { ...user, companyName: company.name }, company, token });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to create your business workspace." });
  } finally {
    client.release();
  }
});

// Employee sign-up: joins an existing company using the admin-issued join code.
router.post("/register-employee", async (req, res) => {
  const { name, email, password, joinCode } = req.body;
  if (!name || !email || !password || !joinCode) {
    return res.status(400).json({ error: "Name, email, password, and business code are required." });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  try {
    if (await emailTaken(email)) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const companyResult = await pool.query("SELECT * FROM companies WHERE join_code = $1", [joinCode.trim().toUpperCase()]);
    const company = companyResult.rows[0];
    if (!company) {
      return res.status(404).json({ error: "That business code wasn't found. Double-check it with your admin." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await pool.query(
      `INSERT INTO users (company_id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,'employee')
       RETURNING id, company_id, name, email, role, created_at`,
      [company.id, name, email, passwordHash]
    );

    const user = userResult.rows[0];
    const token = signToken(user);
    res.status(201).json({ user: { ...user, companyName: company.name }, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create your account." });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const result = await pool.query(
      `SELECT u.*, c.name AS company_name FROM users u JOIN companies c ON c.id = u.company_id WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: "Incorrect email or password." });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: "Incorrect email or password." });

    const token = signToken(user);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company_id: user.company_id,
        companyName: user.company_name,
        hasGroqKey: Boolean(user.groq_api_key),
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to log in." });
  }
});

export default router;
