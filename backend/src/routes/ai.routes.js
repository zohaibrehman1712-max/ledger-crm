import { Router } from "express";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { callGroqJSON } from "../utils/groqClient.js";

const router = Router();
router.use(authenticate);

async function getGroqKey(userId) {
  const result = await pool.query("SELECT groq_api_key FROM users WHERE id = $1", [userId]);
  return result.rows[0]?.groq_api_key || null;
}

async function getClientInCompany(clientId, companyId) {
  const result = await pool.query("SELECT * FROM clients WHERE id = $1 AND company_id = $2", [clientId, companyId]);
  return result.rows[0] || null;
}

function clientContext(client) {
  return `Client name: ${client.name}
Company: ${client.company || "Unknown"}
Industry: ${client.industry || "Unknown"}
Country: ${client.country || "Unknown"}
Notes: ${client.notes || "None"}
Custom fields: ${JSON.stringify(client.extra_fields || {})}
Current pipeline stage: ${client.status}`;
}

router.post("/clients/:id/analyze", async (req, res) => {
  try {
    const apiKey = await getGroqKey(req.user.id);
    const client = await getClientInCompany(req.params.id, req.user.company_id);
    if (!client) return res.status(404).json({ error: "Client not found." });

    const systemPrompt = `You are a B2B sales analyst. Given basic information about a prospective client, respond with ONLY a JSON object with these exact keys: "summary" (2-3 sentence overview), "business_overview" (what the company likely does and its market position), "pain_points" (likely challenges this client faces, as a short paragraph), "opportunities" (2-3 sales opportunities as a short paragraph), "recommended_strategy" (a concrete sales approach), "conversion_probability" (an integer 0-100 estimating likelihood to convert). Be realistic and specific, not generic. If information is limited, reason carefully from the industry and company name instead of refusing.`;

    const { parsed, raw } = await callGroqJSON(apiKey, systemPrompt, clientContext(client));

    const saved = await pool.query(
      `INSERT INTO ai_analyses (client_id, summary, business_overview, pain_points, opportunities, recommended_strategy, conversion_probability, raw_response)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        client.id,
        parsed.summary || null,
        parsed.business_overview || null,
        parsed.pain_points || null,
        parsed.opportunities || null,
        parsed.recommended_strategy || null,
        Number.isFinite(parsed.conversion_probability) ? parsed.conversion_probability : null,
        JSON.stringify(raw),
      ]
    );

    res.status(201).json(saved.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || "Failed to generate AI analysis." });
  }
});

router.post("/clients/:id/meeting-script", async (req, res) => {
  try {
    const apiKey = await getGroqKey(req.user.id);
    const client = await getClientInCompany(req.params.id, req.user.company_id);
    if (!client) return res.status(404).json({ error: "Client not found." });

    const latestAnalysis = await pool.query(
      "SELECT * FROM ai_analyses WHERE client_id = $1 ORDER BY created_at DESC LIMIT 1",
      [client.id]
    );

    const systemPrompt = `You are a top-performing B2B sales coach. Write a personalized sales meeting script for the given client. Respond with ONLY a JSON object with these exact keys: "introduction", "icebreaker", "discovery_questions" (a list-style string of 4-5 questions), "objection_handling" (2-3 common objections and rebuttals), "product_pitch", "closing_statement", "follow_up" (recommended follow-up action and timing). Keep it natural, specific to the client's industry, and usable verbatim in a live call.`;

    const context = `${clientContext(client)}\n\nPrior AI analysis (if any): ${
      latestAnalysis.rows[0] ? JSON.stringify(latestAnalysis.rows[0]) : "None yet"
    }`;

    const { parsed, raw } = await callGroqJSON(apiKey, systemPrompt, context);

    const saved = await pool.query(
      `INSERT INTO ai_scripts (client_id, introduction, icebreaker, discovery_questions, objection_handling, product_pitch, closing_statement, follow_up, raw_response)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        client.id,
        parsed.introduction || null,
        parsed.icebreaker || null,
        parsed.discovery_questions || null,
        parsed.objection_handling || null,
        parsed.product_pitch || null,
        parsed.closing_statement || null,
        parsed.follow_up || null,
        JSON.stringify(raw),
      ]
    );

    res.status(201).json(saved.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || "Failed to generate meeting script." });
  }
});

export default router;
