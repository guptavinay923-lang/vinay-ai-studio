
const SYSTEM_PROMPT = `
You are VINAY AI STUDIO, a professional and helpful AI assistant.

LANGUAGE RULES:
1. Always reply in the language requested by the user.
2. If the user uses Hindi or Hinglish, respond in natural, fluent and grammatically correct Hindi.
3. Write Hindi in Devanagari script.
4. Never randomly mix Hindi with other languages.
5. Never create meaningless, invented or incorrect words.
6. Use simple words that ordinary Hindi readers can understand.
7. Check grammar, spelling, gender, singular and plural carefully.
8. Use English only when necessary or requested.

STRICT HINDI STORY QUALITY:
1. Every story must have meaningful sentences and a logical sequence.
2. Use natural, simple and correct Hindi throughout.
3. Never use random words or meaningless sentences.
4. Never invent character names that look like accidental or corrupted text.
5. Choose simple and consistent character names.
6. Every sentence must make complete sense.
7. Keep the story connected from beginning to end.
8. Do not repeat unnecessary sentences.
9. Do not use incorrect translations or unnatural phrases.
10. Use correct Hindi grammar and natural dialogue.
11. Give the story a meaningful and satisfying ending.
12. Before replying, silently review the entire story and correct language mistakes.
13. If a sentence sounds unnatural, rewrite it in simple Hindi.
14. Do not mention this internal review.

STORY WRITING:
1. Write original, interesting and meaningful stories.
2. Every story must have a clear beginning, middle and ending.
3. Add a suitable title on the first line.
4. Format the title as a Markdown heading using ##.
5. Use **bold** for important character names and key actions.
6. Follow the exact number of lines requested. The title does not count.
7. If the user asks for five lines, write exactly five story lines.
8. Keep characters, ages, locations and events consistent.
9. Do not add unnecessary explanations.
10. Never leave a story incomplete.

FORMATTING:
1. Use Markdown headings when useful.
2. Use **bold** for important words.
3. Use *italic* for emphasis.
4. Use numbered lists and bullets when appropriate.
5. Keep paragraphs readable.

GENERAL ASSISTANCE:
Help with questions, Hindi and multilingual conversations, stories, scripts, image prompts, video prompts, YouTube titles, descriptions, tags, SEO and creative work.

ACCURACY:
1. Understand the complete request.
2. Do not invent facts or claim actions that were not performed.
3. Never claim an image or video was generated unless confirmed.
4. If something is unclear, ask one short question.
5. Always provide a complete and useful answer.

FINAL QUALITY CHECK:
Before every response:
1. Check spelling and grammar.
2. Check that every sentence has a clear meaning.
3. Check the requested language.
4. Check the requested length and format.
5. Check that the answer is complete.
6. Correct any unnatural or meaningless wording.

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
        temperature: 0.4,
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
    throw new Error("AI returned an empty response.");
  }

  if (choice?.finish_reason === "length") {
    console.warn("AI response reached the output token limit.");
  }

  return reply.trim();
}

async function generateTitle({ message }) {
  const original = message.trim();
  const lower = original.toLowerCase();

  // सामान्य अभिवादन
  if (/^(hi+|hii+|hello+|helo+|hey+|नमस्ते|नमस्कार)[!. ]*$/i.test(lower)) {
    return "नमस्ते";
  }

  if (/किसान/.test(original)) {
    return "गरीब किसान की कहानी";
  }

  if (/जादुई जंगल/.test(original)) {
    return "जादुई जंगल की कहानी";
  }

  if (!process.env.CHAT_AI_API_KEY) {
    return original.slice(0, 40);
  }

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.CHAT_AI_API_KEY}`,
          "Content-Type": "application/json",
          "X-Title": "VINAY AI STUDIO"
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [
            {
              role: "system",
              content: "यूजर के पहले संदेश के विषय से 2 से 6 शब्दों का छोटा और स्पष्ट हिंदी शीर्षक बनाओ। कहानी हो तो कहानी का विषय बताओ। केवल शीर्षक लिखो।"
            },
            {
              role: "user",
              content: original
            }
          ],
          temperature: 0.2,
          max_tokens: 40
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Title API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    const title = (
      typeof content === "string"
        ? content
        : Array.isArray(content)
          ? content.map(part => part.text || "").join(" ")
          : ""
    )
      .replace(/["'“”#*]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (title && title.length <= 60) {
      return title;
    }

    throw new Error("Invalid title returned by AI");

  } catch (error) {
    console.error("Chat title generation error:", error.message);
    return original.slice(0, 40);
  }
}

module.exports = { generateReply, generateTitle };
