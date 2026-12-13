
const express = require("express");
const CharacterMemory = require("../models/CharacterMemory");
const authMiddleware = require("../middleware/auth");
const { generateScenes } = require("../services/storySceneProvider");

const router = express.Router();

router.use(authMiddleware);

function buildCharacterPrompt(character) {
  const a = character.appearance || {};

  return [
    "CHARACTER CONSISTENCY INSTRUCTIONS:",
    "Keep this character visually and vocally identical in every scene.",
    "Name: " + character.name,
    character.age ? "Age: " + character.age : "",
    character.role ? "Role: " + character.role : "",
    a.face ? "Face: " + a.face : "",
    a.hair ? "Hair: " + a.hair : "",
    a.eyes ? "Eyes: " + a.eyes : "",
    a.body ? "Body: " + a.body : "",
    a.other ? "Other details: " + a.other : "",
    character.clothing ? "Clothing: " + character.clothing : "",
    character.voice ? "Voice: " + character.voice : "",
    character.animationStyle
      ? "Animation style: " + character.animationStyle : "",
    "Do not change this character's appearance or voice."
  ].filter(Boolean).join("\n");
}

router.post("/generate", async (req, res) => {
  try {
    const story = typeof req.body.story === "string"
      ? req.body.story.trim()
      : "";

    const sceneCount = Number(req.body.sceneCount || 5);

    if (!story) {
      return res.status(400).json({
        success: false,
        message: "कृपया पहले अपनी कहानी लिखें।"
      });
    }

    if (story.length > 12000) {
      return res.status(400).json({
        success: false,
        message: "कहानी 12,000 अक्षरों से छोटी रखें।"
      });
    }

    if (!Number.isInteger(sceneCount) ||
        sceneCount < 1 || sceneCount > 30) {
      return res.status(400).json({
        success: false,
        message: "Scenes की संख्या 1 से 30 के बीच रखें।"
      });
    }

    const ids = Array.isArray(req.body.characterIds)
      ? [...new Set(
          req.body.characterIds.filter(
            id => typeof id === "string"
          )
        )].slice(0, 10)
      : [];

    const characters = ids.length
      ? await CharacterMemory.find({
          _id: { $in: ids },
          user: req.user.id
        })
      : [];

    if (ids.length && characters.length !== ids.length) {
      return res.status(400).json({
        success: false,
        message: "चुना गया Character नहीं मिला।"
      });
    }

    const characterMemories = characters.map(character => ({
      name: character.name,
      consistencyPrompt: buildCharacterPrompt(character)
    }));

    const scenes = await generateScenes({
      story,
      sceneCount,
      characterMemories
    });

    return res.json({
      success: true,
      story,
      sceneCount: scenes.length,
      characterMemories,
      scenes
    });

  } catch (error) {
    console.error("Story scenes error:", error);

    return res.status(500).json({
      success: false,
      message: "Scenes Error: " + String(error.message || "Unknown error").slice(0, 500)
    });
  }
});

module.exports = router;
