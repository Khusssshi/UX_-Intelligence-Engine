const express = require("express");
const cors = require("cors");
const multer = require("multer");
require("dotenv").config();

const validateUX = require("./utils/validator");
const generateHTML = require("./utils/generator");

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const AI_PROMPT = `Extract form fields from this UI image and return structured JSON in this format:
{
  "fields": [
    { "label": "Email", "type": "email", "required": true }
  ]
}
Rules:
- Detect field types correctly (email, password, tel, text, select)
- Add required if visible
- Output ONLY JSON`;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

function extractJSONObject(text) {
  if (!text || typeof text !== "string") {
    return null;
  }

  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const source = fencedMatch ? fencedMatch[1] : text;
  const firstBrace = source.indexOf("{");
  const lastBrace = source.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  return source.slice(firstBrace, lastBrace + 1);
}

app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: "error",
        errors: ["No image uploaded. Please choose a screenshot file."]
      });
    }

    if (!ALLOWED_IMAGE_TYPES.has(req.file.mimetype)) {
      return res.status(400).json({
        status: "error",
        errors: ["Unsupported image type. Use PNG, JPG, JPEG, or WEBP."]
      });
    }

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        status: "error",
        errors: ["Server is missing GEMINI_API_KEY configuration"]
      });
    }

    const imageBase64 = req.file.buffer.toString("base64");
    const geminiUrl =
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

    const aiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: AI_PROMPT },
              {
                inlineData: {
                  mimeType: req.file.mimetype,
                  data: imageBase64
                }
              }
            ]
          }
        ]
      })
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok) {
      const message = aiData?.error?.message || "Gemini API request failed";
      return res.status(aiRes.status).json({ status: "error", errors: [message] });
    }

    const aiText = aiData?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("\n")
      .trim();

    console.log("Gemini raw response:", aiText || "[empty]");

    if (!aiText) {
      return res.status(502).json({
        status: "error",
        errors: ["AI returned an empty response. Try another screenshot."]
      });
    }

    const jsonString = extractJSONObject(aiText);

    if (!jsonString) {
      return res.status(502).json({
        status: "error",
        errors: ["AI output did not contain valid JSON."]
      });
    }

    let ux;
    try {
      ux = JSON.parse(jsonString);
    } catch (parseError) {
      return res.status(502).json({
        status: "error",
        errors: [`Failed to parse AI JSON: ${parseError.message}`]
      });
    }

    const errors = validateUX(ux);
    if (errors.length > 0) {
      return res.status(422).json({ status: "error", errors, ux });
    }

    return res.json({ status: "success", ux });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      errors: [`Upload pipeline failed: ${error.message}`]
    });
  }
});

app.post("/generate", (req, res) => {
  const ux = req.body;

  const errors = validateUX(ux);

  if (errors.length > 0) {
    return res.json({ status: "error", errors });
  }

  const html = generateHTML(ux);

  res.json({ status: "success", html });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});