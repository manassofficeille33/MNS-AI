export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "GROQ_API_KEY is not configured on the server." });
  }
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 6000) {
    return res.status(400).json({ error: "Message is required (maximum 6000 characters)." });
  }
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: "You are MNS AI, a helpful multilingual assistant. Reply in the language used by the user. Be clear, safe, and honest." },
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 900
      })
    });
    const result = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: result.error?.message || "AI provider request failed." });
    }
    const reply = result.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).json({ error: "The AI provider returned an empty response." });
    return res.status(200).json({ reply });
  } catch {
    return res.status(500).json({ error: "Server error while contacting the AI provider." });
  }
}
