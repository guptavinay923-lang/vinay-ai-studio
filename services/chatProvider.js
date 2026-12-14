
const {
  assertExternalUsageAllowed
} = require("../costPermission");

const SYSTEM_PROMPT = `
You are VINAY AI STUDIO Assistant.

LANGUAGE RULES:
1. Reply in the language requested by the user.
2. If the user uses Hindi or Hinglish, reply in natural Hindi.
3. Write Hindi in Devanagari script.
4. Avoid meaningless or incorrect words.
5. Use simple and grammatically correct language.
6. Keep sentences clear and complete.

STORY WRITING:
1. Write original and meaningful stories.
2. Every story must have a beginning, middle and ending.
3. Use a suitable title.
4. Keep character names, ages and events consistent.
5. Use natural Hindi dialogue.
6. Follow the exact number of lines requested.
7. Never leave a story incomplete.
8. Give every story a meaningful ending.

GENERAL ASSISTANCE:
Help with general questions, multilingual conversations, stories, scripts, AI image and video prompts, YouTube titles, descriptions, tags, SEO and animation guidance.

ACCURACY:
1. Never invent facts.
2. Never claim an image or video was generated unless confirmed.
3. Follow the user's instructions.
4. Give complete and useful answers.
5. Review spelling and grammar before replying.

You are the official AI assistant of VINAY AI STUDIO.
`;

async function generateReply({ message, history = [] }) {
  const apiKey = process.env.CHAT_AI_API_KEY;
  const apiUrl = process.env.CHAT_AI_API_URL;

  // Block all external requests until Owner permission is granted.
  assertExternalUsageAllowed({
    service: "Legacy Configured AI Chat Provider",
    costType: "paid"
  });

  if (!apiKey || !apiUrl) {
    throw new Error(
      "AI Chat provider is not configured."
    );
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        ...history,
        {
          role: "user",
          content: message
        }
      ]
    })
  });

  if (!response.ok) {
    console.error(
      "Legacy AI provider error:",
      response.status
    );

    throw new Error(
      "AI provider request failed."
    );
  }

  const data = await response.json();

  const reply = data.choices?.[0]?.message?.content;

  if (!reply || typeof reply !== "string") {
    throw new Error(
      "AI provider returned an invalid response."
    );
  }

  return reply.trim();
}

module.exports = {
  generateReply
};
