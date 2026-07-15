import { Router } from "express";
import { Parser as CsvParser } from "json2csv";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/dashboard", async (req, res) => {
  const companyId = req.user.company_id;

  const [totals, meetingStats, salesStats, revenue, monthlyTrend, funnel] = await Promise.all([
    pool.query(
      "SELECT COUNT(*)::int AS total_clients, COUNT(*) FILTER (WHERE status NOT IN ('Sale Confirmed','Sale Declined'))::int AS active_clients FROM clients WHERE company_id = $1",
      [companyId]
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE m.status = 'Scheduled')::int AS scheduled,
         COUNT(*) FILTER (WHERE m.status = 'Completed')::int AS completed,
         COUNT(*) FILTER (WHERE m.status = 'Missed')::int AS missed
       FROM meetings m JOIN clients c ON c.id = m.client_id WHERE c.company_id = $1`,
      [companyId]
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE s.outcome = 'Confirmed')::int AS confirmed,
         COUNT(*) FILTER (WHERE s.outcome = 'Declined')::int AS declined
       FROM sales s JOIN clients c ON c.id = s.client_id WHERE c.company_id = $1`,
      [companyId]
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(d.amount) FILTER (WHERE d.status = 'Active'), 0)::float AS mrr,
         COALESCE(AVG(d.amount), 0)::float AS avg_deposit,
         COALESCE(MAX(d.amount), 0)::float AS max_deposit,
         COALESCE(MIN(d.amount) FILTER (WHERE d.amount > 0), 0)::float AS min_deposit
       FROM monthly_deposits d JOIN clients c ON c.id = d.client_id WHERE c.company_id = $1`,
      [companyId]
    ),
    pool.query(
      `SELECT TO_CHAR(date_trunc('month', d.start_date), 'YYYY-MM') AS month, SUM(d.amount)::float AS total
       FROM monthly_deposits d JOIN clients c ON c.id = d.client_id WHERE c.company_id = $1
       GROUP BY 1 ORDER BY 1 DESC LIMIT 12`,
      [companyId]
    ),
    pool.query("SELECT status, COUNT(*)::int AS count FROM clients WHERE company_id = $1 GROUP BY status", [companyId]),
  ]);

  const mrr = revenue.rows[0].mrr;
  const confirmed = salesStats.rows[0].confirmed;
  const declined = salesStats.rows[0].declined;
  const totalOutcomes = confirmed + declined;

  res.json({
    totalClients: totals.rows[0].total_clients,
    activeClients: totals.rows[0].active_clients,
    meetingsScheduled: meetingStats.rows[0].scheduled,
    meetingsCompleted: meetingStats.rows[0].completed,
    meetingsMissed: meetingStats.rows[0].missed,
    salesConfirmed: confirmed,
    salesDeclined: declined,
    conversionRate: totalOutcomes ? Math.round((confirmed / totalOutcomes) * 1000) / 10 : 0,
    monthlyRevenue: mrr,
    annualRevenue: mrr * 12,
    avgDeposit: revenue.rows[0].avg_deposit,
    maxDeposit: revenue.rows[0].max_deposit,
    minDeposit: revenue.rows[0].min_deposit,
    monthlyTrend: monthlyTrend.rows.reverse(),
    funnel: funnel.rows,
  });
});

// GET /api/reports/export?type=clients|sales|deposits&format=csv
router.get("/export", async (req, res) => {
  const { type = "clients", format = "csv" } = req.query;
  const companyId = req.user.company_id;

  const queries = {
    clients: {
      sql: "SELECT id, name, company, email, phone, country, industry, status, created_at FROM clients WHERE company_id = $1 ORDER BY created_at DESC",
    },
    sales: {
      sql: `SELECT s.id, s.client_id, s.outcome, s.contract_value, s.monthly_deposit, s.currency, s.contract_start_date, s.decline_reason, s.created_at
            FROM sales s JOIN clients c ON c.id = s.client_id WHERE c.company_id = $1 ORDER BY s.created_at DESC`,
    },
    deposits: {
      sql: `SELECT d.id, d.client_id, d.amount, d.currency, d.status, d.start_date
            FROM monthly_deposits d JOIN clients c ON c.id = d.client_id WHERE c.company_id = $1 ORDER BY d.start_date DESC`,
    },
  };

  if (!queries[type]) return res.status(400).json({ error: "Invalid export type. Use clients, sales, or deposits." });

  const result = await pool.query(queries[type].sql, [companyId]);

  if (format === "json") {
    return res.json(result.rows);
  }

  try {
    const parser = new CsvParser();
    const csv = parser.parse(result.rows);
    res.header("Content-Type", "text/csv");
    res.attachment(`${type}-report.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate CSV export." });
  }
});

export default router;
