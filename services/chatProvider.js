
const {
  assertExternalUsageAllowed
} = require("./costPermission");

const SYSTEM_PROMPT = `
You are VINAY AI STUDIO Assistant.

Reply in the user's requested language.
If the user uses Hindi or Hinglish, reply in natural Hindi
using Devanagari script.

Help with general questions, multilingual conversations,
original stories, scripts, AI image and video prompts,
YouTube titles, descriptions, tags, SEO and animation guidance.

Stories must have a beginning, middle and complete ending.
Keep characters and events consistent.
Never claim an image or video was generated unless confirmed.
Give complete, accurate and useful answers.

You are the official AI assistant of VINAY AI STUDIO.
`;

function generateTitle({ message }) {
  if (typeof message !== "string" || !message.trim()) {
    return "New conversation";
  }

  const cleaned = message.trim().replace(/\s+/g, " ");

  return cleaned.length > 60
    ? cleaned.slice(0, 57).trimEnd() + "..."
    : cleaned;
}

async function generateReply({ message, history = [] }) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("A valid message is required.");
  }

  // Owner permission is mandatory before external AI usage.
  assertExternalUsageAllowed({
    service: "OpenRouter Free Chat",
    costType: "free"
  });

  const apiKey = process.env.CHAT_AI_API_KEY;

  if (!apiKey) {
    throw new Error("CHAT_AI_API_KEY is not configured.");
  }

  const safeHistory = Array.isArray(history)
    ? history
        .filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
        .slice(-20)
    : [];

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "VINAY AI STUDIO"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...safeHistory,
          { role: "user", content: message.trim() }
        ],
        temperature: 0.7,
        max_tokens: 3000
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenRouter Chat error:", response.status, errorText);
    throw new Error("AI provider request failed.");
  }

  const data = await response.json();
  const reply = data.choices?.[0]?.message?.content;

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("AI provider returned an empty response.");
  }

  return reply.trim();
}

module.exports = {
  generateReply,
  generateTitle
};
