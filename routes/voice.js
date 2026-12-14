
const express = require("express");
const auth = require("../middleware/auth");

const {
  assertExternalUsageAllowed
} = require("../services/costPermission");

const router = express.Router();

const MAYA_URL = process.env.MAYA_TTS_URL;

const ALLOWED_LANGUAGES = [
  "as", "bn", "en", "gu", "hi",
  "kn", "ml", "mr", "or", "pa", "ta", "te"
];

const ALLOWED_VOICES = [
  "Ahana", "Vaidehi", "Malini", "Charvi",
  "Jahnavi", "Anirban", "Nakul", "Vasant",
  "Siddhant", "Satvik", "Abhay", "Nivedita",
  "Ishwari", "Ritvik", "Vrinda", "Sreekar",
  "Kayal", "Shaunak", "Akshat", "Tanushree"
];

router.post("/generate", auth, async (req, res) => {
  try {
    const {
      text,
      language = "hi",
      voice = "Ritvik"
    } = req.body || {};

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter text."
      });
    }

    if (text.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Maximum 10000 characters allowed."
      });
    }

    if (!ALLOWED_LANGUAGES.includes(language)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported language."
      });
    }

    const selectedVoice = ALLOWED_VOICES.find(
      item => item.toLowerCase() === String(voice).toLowerCase()
    );

    if (!selectedVoice) {
      return res.status(400).json({
        success: false,
        message: "Invalid voice selected."
      });
    }

    if (!MAYA_URL) {
      return res.status(503).json({
        success: false,
        message: "Free Maya engine is not connected yet.",
        nextStep: "Configure MAYA_TTS_URL when a free GPU engine is available."
      });
    }

    // Owner permission जरूरी: paid/unknown service default blocked
    assertExternalUsageAllowed({
      service: "Maya Voice Provider",
      costType: "paid"
    });

    const endpoint =
      MAYA_URL.replace(/\/+$/, "") + "/v1/audio/speech";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);

    let response;

    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          input: text.trim(),
          language,
          voice: selectedVoice,
          response_format: "wav",
          normalize: true
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      console.error("Maya provider error:", response.status);

      return res.status(502).json({
        success: false,
        message: "Maya voice generation failed. Please try again."
      });
    }

    const audio = Buffer.from(await response.arrayBuffer());

    if (!audio.length) {
      return res.status(502).json({
        success: false,
        message: "Maya returned empty audio."
      });
    }

    res.set({
      "Content-Type": "audio/wav",
      "Content-Length": audio.length,
      "Content-Disposition": 'attachment; filename="vinay-ai-voice.wav"',
      "Cache-Control": "no-store"
    });

    return res.status(200).send(audio);

  } catch (error) {
    console.error("Voice generation error:", error.message);

    if (error.code === "EXTERNAL_USAGE_NOT_APPROVED") {
      return res.status(403).json({
        success: false,
        message: "Owner permission required before using this voice provider."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Voice generation failed."
    });
  }
});

module.exports = router;
