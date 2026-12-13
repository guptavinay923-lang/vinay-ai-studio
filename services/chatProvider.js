
const SYSTEM_PROMPT = `
You are VINAY AI STUDIO Assistant.

Help users with general questions, Hindi and multilingual
conversations, stories, scripts, image and video prompts,
YouTube titles, descriptions, tags and SEO.

Always reply in the user's language.
For Hindi requests, use natural and easy-to-understand Hindi.

Write complete answers. Do not stop in the middle of a
sentence, paragraph, story or list.
For stories, provide a proper beginning, middle and ending.
Use clear headings, bold text and numbered lists when useful.
If the user asks for 5 lessons, provide all 5 lessons.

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
        max_tokens: 4000
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenRouter error:", response.status, errorText);
    throw new Error("Free AI provider request failed.");
  }

  const data = await response.json();
  const choice = data.choices?.[0];
  const content = choice?.message?.content;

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
    console.error("OpenRouter returned an empty response.", {
      finishReason: choice?.finish_reason,
      contentType: typeof content
    });

    throw new Error("AI returned an empty response.");
  }

  if (choice?.finish_reason === "length") {
    console.warn("AI response reached the output token limit.");
  }

  return reply.trim();
}

module.exports = { generateReply };
