const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

// Root route for quick browser/health check
app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "Smart Gyan Transcribe Backend",
    hasGeminiKey: Boolean(GEMINI_API_KEY)
  });
});

// POST /api/transcribe-url endpoint expected by the app
app.post("/api/transcribe-url", async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Valid video url is required" });
    }
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY environment variable is not set on server" });
    }

    const prompt = `Analyze this study video URL: ${url}.
If publicly accessible audio/transcript details exist, return the transcript accurately in Hindi or English.
If the platform blocks unauthenticated extraction (such as login-restricted Instagram/Facebook reels), state clearly that direct unauthenticated link extraction was blocked and advise uploading the audio/video file instead. Do NOT invent fake spoken words.`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const apiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!apiRes.ok) {
      return res.status(502).json({ error: `Gemini API failed with status ${apiRes.status}` });
    }

    const data = await apiRes.json();
    const transcript = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
    return res.status(200).json({ transcript });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
