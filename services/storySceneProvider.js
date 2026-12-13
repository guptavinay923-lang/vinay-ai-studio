
function extractJSON(text) {
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1) {
    throw new Error("AI ने सही JSON नहीं दिया।");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

async function generateScenes({
  story,
  sceneCount,
  characterMemories = []
}) {
  const apiKey = process.env.CHAT_AI_API_KEY;

  if (!apiKey) {
    throw new Error("CHAT_AI_API_KEY सेट नहीं है।");
  }

  const characterInstructions = characterMemories
    .map(item => item.consistencyPrompt)
    .join("\n\n");

  const systemPrompt = `
तुम VINAY AI STUDIO के Professional Story-to-Scenes Director हो।

तुम्हारा काम पूरी कहानी को वीडियो निर्माण के लिए Scenes में बदलना है।

नियम:
1. पूरी कहानी ध्यान से पढ़ो।
2. कहानी का क्रम और अर्थ मत बदलो।
3. ठीक उतने Scenes बनाओ जितने माँगे गए हैं।
4. हर Scene में दृश्य का स्पष्ट वर्णन हो।
5. हर Scene का Hindi Voiceover लिखो।
6. जरूरी संवाद भी हिंदी में लिखो।
7. हर Scene के लिए Image Prompt लिखो।
8. हर Scene के लिए Video Animation Prompt लिखो।
9. सभी पात्रों का चेहरा, उम्र, बाल, कपड़े और आवाज़ एक जैसे रखो।
10. कहानी में नया पात्र अपनी तरफ से मत जोड़ो।
11. Animation Style हर Scene में एक जैसा रखो।
12. Image और Video Prompt स्पष्ट और विस्तार से लिखो।
13. Voiceover स्वाभाविक हिंदी में हो।
14. कहानी का अंत पूरा होना चाहिए।

Character Memory:
${characterInstructions || "इस कहानी के पात्रों का रूप कहानी के अनुसार स्थिर रखो।"}

केवल इस JSON संरचना में उत्तर दो:

{
  "scenes": [
    {
      "sceneNumber": 1,
      "title": "Scene का नाम",
      "duration": "10 seconds",
      "visualDescription": "दृश्य का वर्णन",
      "voiceover": "हिंदी में Voiceover",
      "dialogue": "पात्रों के संवाद",
      "imagePrompt": "Detailed image generation prompt",
      "videoPrompt": "Detailed video animation prompt",
      "characterConsistency": "Character consistency instructions"
    }
  ]
}

JSON के बाहर कोई अतिरिक्त टेक्स्ट मत लिखना।
`;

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
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content:
              "कहानी:\\n" + story +
              "\\n\\nकुल Scenes: " + sceneCount
          }
        ],
  temperature: 0.4,
max_tokens: 7000,
response_format: {
  type: "json_object"
}
      })
    }
  );

  if (!response.ok) {
    console.error(
      "Story AI provider error:",
      response.status,
      await response.text()
    );
    throw new Error("AI Scene Generator अभी जवाब नहीं दे पाया।");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("AI का जवाब खाली है।");
  }

  const result = extractJSON(content);

  if (!Array.isArray(result.scenes) ||
      result.scenes.length !== sceneCount) {
    throw new Error("AI ने सही संख्या में Scenes नहीं बनाए।");
  }

  return result.scenes;
}

module.exports = { generateScenes };
