import { Router } from "express";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { parseClientExcel } from "../utils/excelParser.js";

const router = Router();
router.use(authenticate);

// GET /api/clients?search=&status=&assignedTo=&sortBy=&sortDir=
router.get("/", async (req, res) => {
  const { search = "", status = "", assignedTo = "", sortBy = "created_at", sortDir = "desc" } = req.query;

  const allowedSort = ["name", "company", "status", "created_at", "last_contact_date"];
  const sortColumn = allowedSort.includes(sortBy) ? sortBy : "created_at";
  const direction = sortDir.toLowerCase() === "asc" ? "ASC" : "DESC";

  const conditions = ["c.company_id = $1"];
  const params = [req.user.company_id];

  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    conditions.push(
      `(LOWER(c.name) LIKE $${params.length} OR LOWER(c.company) LIKE $${params.length} OR LOWER(c.email) LIKE $${params.length} OR c.phone LIKE $${params.length})`
    );
  }
  if (status) {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (assignedTo) {
    params.push(assignedTo);
    conditions.push(`c.assigned_to = $${params.length}`);
  }

  const result = await pool.query(
    `SELECT c.*, u.name AS assigned_to_name
     FROM clients c
     LEFT JOIN users u ON u.id = c.assigned_to
     WHERE ${conditions.join(" AND ")}
     ORDER BY ${sortColumn} ${direction}`,
    params
  );

  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const client = await pool.query(
    `SELECT c.*, u.name AS assigned_to_name FROM clients c LEFT JOIN users u ON u.id = c.assigned_to
     WHERE c.id = $1 AND c.company_id = $2`,
    [req.params.id, req.user.company_id]
  );
  if (!client.rows[0]) return res.status(404).json({ error: "Client not found." });

  const [meetings, sales, deposits, analyses, scripts, invoices, quotes] = await Promise.all([
    pool.query("SELECT * FROM meetings WHERE client_id = $1 ORDER BY meeting_date DESC, meeting_time DESC", [req.params.id]),
    pool.query("SELECT * FROM sales WHERE client_id = $1 ORDER BY created_at DESC", [req.params.id]),
    pool.query("SELECT * FROM monthly_deposits WHERE client_id = $1 ORDER BY start_date DESC", [req.params.id]),
    pool.query("SELECT * FROM ai_analyses WHERE client_id = $1 ORDER BY created_at DESC LIMIT 1", [req.params.id]),
    pool.query("SELECT * FROM ai_scripts WHERE client_id = $1 ORDER BY created_at DESC LIMIT 1", [req.params.id]),
    pool.query("SELECT id, number, status, total, currency, issue_date FROM invoices WHERE client_id = $1 ORDER BY created_at DESC", [req.params.id]),
    pool.query("SELECT id, number, status, total, currency, issue_date FROM quotes WHERE client_id = $1 ORDER BY created_at DESC", [req.params.id]),
  ]);

  res.json({
    ...client.rows[0],
    meetings: meetings.rows,
    sales: sales.rows,
    deposits: deposits.rows,
    latestAnalysis: analyses.rows[0] || null,
    latestScript: scripts.rows[0] || null,
    invoices: invoices.rows,
    quotes: quotes.rows,
  });
});

router.post("/", async (req, res) => {
  const { name, company, email, phone, country, industry, notes, assignedTo } = req.body;
  if (!name) return res.status(400).json({ error: "Client name is required." });

  try {
    if (email) {
      const dupe = await pool.query("SELECT id FROM clients WHERE company_id = $1 AND LOWER(email) = LOWER($2)", [req.user.company_id, email]);
      if (dupe.rows.length) return res.status(409).json({ error: "A client with this email already exists." });
    }

    const result = await pool.query(
      `INSERT INTO clients (company_id, name, company, email, phone, country, industry, notes, assigned_to)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [req.user.company_id, name, company || null, email || null, phone || null, country || null, industry || null, notes || null, assignedTo || req.user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create client." });
  }
});

router.put("/:id", async (req, res) => {
  const fields = ["name", "company", "email", "phone", "country", "industry", "notes", "status", "assigned_to", "last_contact_date"];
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
    `UPDATE clients SET ${updates.join(", ")} WHERE id = $${params.length - 1} AND company_id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Client not found." });
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM clients WHERE id = $1 AND company_id = $2 RETURNING id", [req.params.id, req.user.company_id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Client not found." });
  res.json({ message: "Client deleted." });
});

// POST /api/clients/import/excel  (multipart/form-data, field name: file)
router.post("/import/excel", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded." });

  let parsed;
  try {
    parsed = parseClientExcel(req.file.buffer);
  } catch (err) {
    return res.status(400).json({ error: "Could not read the spreadsheet. Make sure it's a valid .xlsx or .xls file." });
  }

  const { rows, errors } = parsed;
  let imported = 0;
  let duplicates = 0;
  const importErrors = [...errors];

  for (const row of rows) {
    try {
      if (row.email) {
        const dupe = await pool.query("SELECT id FROM clients WHERE company_id = $1 AND LOWER(email) = LOWER($2)", [req.user.company_id, row.email]);
        if (dupe.rows.length) {
          duplicates += 1;
          continue;
        }
      }
      if (row.phone) {
        const dupePhone = await pool.query("SELECT id FROM clients WHERE company_id = $1 AND phone = $2", [req.user.company_id, row.phone]);
        if (dupePhone.rows.length) {
          duplicates += 1;
          continue;
        }
      }

      await pool.query(
        `INSERT INTO clients (company_id, name, company, email, phone, country, industry, notes, extra_fields, assigned_to)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          req.user.company_id,
          row.name,
          row.company || null,
          row.email || null,
          row.phone || null,
          row.country || null,
          row.industry || null,
          row.notes || null,
          JSON.stringify(row.extra_fields || {}),
          req.user.id,
        ]
      );
      imported += 1;
    } catch (err) {
      importErrors.push({ row: row.name, reason: "Failed to insert row." });
    }
  }

  await pool.query(
    `INSERT INTO import_logs (company_id, uploaded_by, file_name, total_rows, imported, duplicates, errors, error_details)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [req.user.company_id, req.user.id, req.file.originalname, rows.length + errors.length, imported, duplicates, importErrors.length, JSON.stringify(importErrors)]
  );

  res.json({
    totalRows: rows.length + errors.length,
    imported,
    duplicates,
    errors: importErrors.length,
    errorDetails: importErrors,
  });
});

export default router;
