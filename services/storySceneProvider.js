
const {
  assertExternalUsageAllowed
} = require("./costPermission");

function extractJSON(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("AI का जवाब खाली है।");
  }

  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end <= start) {
    throw new Error("AI ने सही JSON नहीं दिया।");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callAI(apiKey, messages, maxTokens = 7000) {
  // OpenRouter Free request से पहले Owner permission जाँचें
  assertExternalUsageAllowed({
    service: "OpenRouter Free Story Scenes",
    costType: "free"
  });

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
        messages,
        temperature: 0.2,
        max_tokens: maxTokens,
        response_format: {
          type: "json_object"
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Story AI provider error:", response.status, errorText);
    throw new Error(`AI Provider Error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("AI का जवाब खाली है।");
  }

  return content;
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

पूरी कहानी को वीडियो बनाने योग्य Scenes में बदलो।

नियम:
1. कहानी का क्रम और अर्थ बिल्कुल मत बदलो।
2. ठीक ${sceneCount} Scenes बनाओ।
3. हर Scene में visualDescription, Hindi voiceover,
   dialogue, imagePrompt और videoPrompt लिखो।
4. कहानी में अपनी तरफ से नया पात्र मत जोड़ो।
5. सभी पात्रों का चेहरा, उम्र, बाल, कपड़े और आवाज
   हर Scene में एक जैसे रखो।
6. Animation style सभी Scenes में समान रखो।
7. कहानी का पूरा और सही अंत लिखो।
8. सभी विवरण स्पष्ट और उपयोगी हों।
9. सभी JSON values सही JSON strings हों।
10. Strings के अंदर quotation marks और नई पंक्तियों को
    JSON नियमों के अनुसार escape करो।

Character Memory:
${characterInstructions || "पात्रों का रूप कहानी के अनुसार स्थिर रखो।"}

केवल वैध JSON दो। JSON का प्रारूप:

{
  "scenes": [
    {
      "sceneNumber": 1,
      "title": "Scene का नाम",
      "duration": "10 seconds",
      "visualDescription": "दृश्य का वर्णन",
      "voiceover": "हिंदी में Voiceover",
      "dialogue": "पात्रों के संवाद",
      "imagePrompt": "Detailed image prompt",
      "videoPrompt": "Detailed animation prompt",
      "characterConsistency": "Character consistency instructions"
    }
  ]
}

JSON के बाहर कोई टेक्स्ट मत लिखना।
`;

  const messages = [
    {
      role: "system",
      content: systemPrompt
    },
    {
      role: "user",
      content: `कहानी:\n${story}\n\nकुल Scenes: ${sceneCount}`
    }
  ];

  let content;

  // पहली कोशिश और खाली जवाब पर एक पुनः कोशिश
  try {
    content = await callAI(apiKey, messages);
  } catch (firstError) {
    console.error("First scene generation attempt failed:", firstError.message);
    content = await callAI(apiKey, messages);
  }

  let result;

  try {
    result = extractJSON(content);
  } catch (parseError) {
    console.error("Scene JSON parse failed:", parseError.message);

    // गलत JSON को ठीक करवाने की कोशिश
    const repairMessages = [
      {
        role: "system",
        content: `तुम JSON repair expert हो।
दिए गए JSON को ठीक करो।
सभी हिंदी शब्द और कहानी का अर्थ सुरक्षित रखो।
केवल वैध JSON लौटाओ।
JSON का format {"scenes": [...]} होना चाहिए।`
      },
      {
        role: "user",
        content: `इस JSON को ठीक करो:\n${content}`
      }
    ];

    const repairedContent = await callAI(
      apiKey,
      repairMessages,
      7000
    );

    result = extractJSON(repairedContent);
  }

  if (!result || !Array.isArray(result.scenes)) {
    throw new Error("AI ने Scenes की सही सूची नहीं दी।");
  }

  if (result.scenes.length !== sceneCount) {
    throw new Error(
      `AI ने ${sceneCount} की जगह ${result.scenes.length} Scenes बनाए।`
    );
  }

  const requiredFields = [
    "title",
    "duration",
    "visualDescription",
    "voiceover",
    "dialogue",
    "imagePrompt",
    "videoPrompt",
    "characterConsistency"
  ];

  result.scenes.forEach((scene, index) => {
    if (!scene || typeof scene !== "object") {
      throw new Error(`Scene ${index + 1} गलत है।`);
    }

    requiredFields.forEach(field => {
      if (typeof scene[field] !== "string" || !scene[field].trim()) {
        throw new Error(
          `Scene ${index + 1} में ${field} उपलब्ध नहीं है।`
        );
      }
    });

    scene.sceneNumber = index + 1;
  });

  return result.scenes;
}

module.exports = { generateScenes };
