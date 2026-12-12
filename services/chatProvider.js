
const SYSTEM_PROMPT = `
You are VINAY AI STUDIO Assistant.
Help with general questions, Hindi and multilingual
conversations, stories, scripts, image and video prompts,
YouTube titles, descriptions, tags and SEO.
Reply in the user's language.
Never claim a video or image was generated unless confirmed.
`;

async function generateReply({ message, history = [] }) {
  const apiKey = process.env.CHAT_AI_API_KEY;

  if (!apiKey) {
    throw new Error("CHAT_AI_API_KEY is not configured.");
  }

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "VINAY AI STUDIO"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history,
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenRouter error:", response.status, errorText);
    throw new Error("Free AI provider request failed.");
  }

  const data = await response.json();
  const aiMessage = data.choices?.[0]?.message;
  const content = aiMessage?.content;

  let reply = "";

  if (typeof content === "string") {
    reply = content;
  } else if (Array.isArray(content)) {
    reply = content
      .filter(part => part && typeof part.text === "string")
      .map(part => part.text)
      .join("\n");
  }

  if (!reply.trim()) {
    console.error(
      "OpenRouter returned an empty or unsupported response.",
      {
        hasChoices: Array.isArray(data.choices),
        finishReason: data.choices?.[0]?.finish_reason,
        contentType: typeof content
      }
    );

    throw new Error("AI returned an empty response.");
  }

  return reply.trim();
}

module.exports = { generateReply };
