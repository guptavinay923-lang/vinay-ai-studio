const SYSTEM_PROMPT = `
You are VINAY AI STUDIO Assistant.

Your job is to help users with:
1. General questions and answers.
2. Hindi and multilingual conversations.
3. Story and script writing.
4. AI image and video prompts.
5. YouTube titles, descriptions, tags and SEO.
6. Animation and video creation guidance.

Reply naturally in the language used by the user.
Be helpful, clear, accurate and friendly.
Never claim that a video or image has been generated
unless the generation service confirms it.
`;

async function generateReply({ message, history = [] }) {
  const apiKey = process.env.CHAT_AI_API_KEY;
  const apiUrl = process.env.CHAT_AI_API_URL;

  // Never make paid or unconfigured requests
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
    throw new Error("AI provider request failed.");
  }

  const data = await response.json();

  // OpenAI-compatible response format
  const reply = data.choices?.[0]?.message?.content;

  if (!reply || typeof reply !== "string") {
    throw new Error("AI provider returned an invalid response.");
  }

  return reply;
}

module.exports = {
  generateReply
};
