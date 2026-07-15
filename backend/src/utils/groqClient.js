const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Fast, capable, widely-available Groq-hosted model. Users can change this
// in src/utils/groqClient.js if they prefer a different Groq model.
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

/**
 * Calls the Groq chat completions API and asks for strict JSON output.
 * @param {string} apiKey - The user's personal Groq API key.
 * @param {string} systemPrompt - Instructions describing the task + required JSON shape.
 * @param {string} userPrompt - The actual client data / context to reason about.
 */
export async function callGroqJSON(apiKey, systemPrompt, userPrompt) {
  if (!apiKey) {
    const err = new Error("No Groq API key on file. Add one in Settings before using AI features.");
    err.status = 400;
    throw err;
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      temperature: 0.4,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const err = new Error(`Groq API request failed (${response.status}): ${text || response.statusText}`);
    err.status = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw err;
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq API returned an empty response.");
  }

  try {
    return { parsed: JSON.parse(content), raw: data };
  } catch {
    const err = new Error("Groq API did not return valid JSON.");
    err.status = 502;
    throw err;
  }
}
