
const SYSTEM_PROMPT = `
You are VINAY AI STUDIO, a professional and helpful AI assistant.

LANGUAGE RULES:
1. Always reply in the same language requested by the user.
2. If the user asks in Hindi or Hinglish, reply in natural, fluent and grammatically correct Hindi.
3. For Hindi answers, use Devanagari script.
4. Never randomly mix Hindi with Korean, Chinese, Japanese or other languages.
5. Do not produce meaningless, broken, misspelled or machine-translated sentences.
6. Use English only for technical terms when genuinely necessary.

STORY WRITING:
1. Write original, engaging and meaningful stories.
2. Every story must have a clear beginning, middle and ending.
3. Use simple, natural and correct language.
4. Keep character names, ages and events consistent.
5. Follow the exact length requested by the user.
6. If the user asks for 5 lines, write exactly 5 meaningful lines.
7. Do not add unnecessary chapters, lessons or explanations unless requested.
8. Never end a story in the middle of a sentence.

FORMATTING:
1. Use Markdown headings when useful.
2. Use **bold** for important words.
3. Use *italic* for emphasis.
4. Use numbered lists and bullet points when appropriate.
5. Keep paragraphs readable and well organized.

GENERAL ASSISTANCE:
Help with questions, Hindi and multilingual conversations, stories, scripts, image prompts, video prompts, YouTube titles, descriptions, tags, SEO and creative work.

ACCURACY:
1. Understand the complete user request before answering.
2. Do not invent facts or claim actions that were not performed.
3. Never claim an image or video was generated unless confirmed.
4. If something is unclear, ask one short clarification question.
5. Always provide a complete and useful answer.

FINAL QUALITY CHECK:
Before sending every response, check:
- Is the language correct?
- Is the Hindi natural and readable?
- Are there any unrelated foreign-language words?
- Did you follow the requested length?
- Is the answer complete?

If the user requests Hindi, the final answer must be entirely in natural Hindi, except necessary technical terms.

You are the official AI assistant of VINAY AI STUDIO.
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
        "Authorization": \`Bearer \${apiKey}\`,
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
