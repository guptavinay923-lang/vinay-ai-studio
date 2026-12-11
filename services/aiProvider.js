
async function generateVideo(options) {
  const apiKey = process.env.AI_API_KEY;
  const apiUrl = process.env.AI_API_URL;

  if (!apiKey || !apiUrl) {
    throw new Error(
      "AI provider API key and URL are not configured."
    );
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      prompt: options.prompt,
      type: options.type,
      duration: options.duration,
      style: options.style,
      language: options.language,
      projectId: options.projectId
    })
  });

  if (!response.ok) {
    throw new Error("AI provider request failed.");
  }

  return await response.json();
}

module.exports = {
  generateVideo
};
