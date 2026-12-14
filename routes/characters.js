
const express = require("express");
const mongoose = require("mongoose");
const CharacterMemory = require("../models/CharacterMemory");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

function clean(value, max = 1000) {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, max);
}

function getInput(body) {
  const data = {};

  if (body.name !== undefined) data.name = clean(body.name, 80);
  if (body.age !== undefined) data.age = clean(body.age, 40);
  if (body.role !== undefined) data.role = clean(body.role, 300);
  if (body.clothing !== undefined) data.clothing = clean(body.clothing);
  if (body.voice !== undefined) data.voice = clean(body.voice);
  if (body.animationStyle !== undefined) {
    data.animationStyle = clean(body.animationStyle, 300);
  }
  if (body.referenceImageId !== undefined) {
    data.referenceImageId = clean(body.referenceImageId, 100);
  }

  if (body.appearance !== undefined && body.appearance &&
      typeof body.appearance === "object" &&
      !Array.isArray(body.appearance)) {
    data.appearance = {};
    const limits = {
      face: 1000,
      hair: 500,
      eyes: 300,
      body: 500,
      other: 1000
    };

    for (const key of Object.keys(limits)) {
      if (body.appearance[key] !== undefined) {
        data.appearance[key] = clean(
          body.appearance[key],
          limits[key]
        );
      }
    }
  }

  return data;
}

// Reference image must belong to the logged-in user.
async function validateReferenceImage(referenceImageId, userId) {
  if (!referenceImageId) return { valid: true };

  if (!mongoose.Types.ObjectId.isValid(referenceImageId)) {
    return { valid: false, status: 400, message: "Invalid reference image ID." };
  }

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("Database connection is not available.");
  }

  const image = await db.collection("mediaUploads.files").findOne({
    _id: new mongoose.Types.ObjectId(referenceImageId),
    "metadata.ownerId": new mongoose.Types.ObjectId(userId)
  });

  if (!image) {
    return {
      valid: false,
      status: 404,
      message: "Reference image not found in your account."
    };
  }

  return { valid: true };
}

function buildConsistencyPrompt(character) {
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
    "Do not change face, age, hairstyle, body proportions, clothing, colors or voice between scenes."
  ].filter(Boolean).join("\n");
}

// Create character
router.post("/", async (req, res) => {
  try {
    const data = getInput(req.body || {});

    if (!data.name) {
      return res.status(400).json({
        success: false,
        message: "Character name is required."
      });
    }

    const imageCheck = await validateReferenceImage(
      data.referenceImageId,
      req.user.id
    );

    if (!imageCheck.valid) {
      return res.status(imageCheck.status).json({
        success: false,
        message: imageCheck.message
      });
    }

    const character = await CharacterMemory.create({
      ...data,
      user: req.user.id
    });

    return res.status(201).json({
      success: true,
      character,
      consistencyPrompt: buildConsistencyPrompt(character)
    });
  } catch (error) {
    console.error("Create character error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save character."
    });
  }
});

// List owner's characters
router.get("/", async (req, res) => {
  try {
    const characters = await CharacterMemory.find({
      user: req.user.id
    }).sort({ updatedAt: -1 });

    return res.json({ success: true, characters });
  } catch (error) {
    console.error("List characters error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load characters."
    });
  }
});

// Get one character
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID."
      });
    }

    const character = await CharacterMemory.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found."
      });
    }

    return res.json({
      success: true,
      character,
      consistencyPrompt: buildConsistencyPrompt(character)
    });
  } catch (error) {
    console.error("Get character error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load character."
    });
  }
});

// Update character
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID."
      });
    }

    const data = getInput(req.body || {});

    if (data.name !== undefined && !data.name) {
      return res.status(400).json({
        success: false,
        message: "Character name cannot be empty."
      });
    }

    const character = await CharacterMemory.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found."
      });
    }

    const imageCheck = await validateReferenceImage(
      data.referenceImageId,
      req.user.id
    );

    if (!imageCheck.valid) {
      return res.status(imageCheck.status).json({
        success: false,
        message: imageCheck.message
      });
    }

    if (data.appearance) {
      const oldAppearance = character.appearance
        ? (character.appearance.toObject
            ? character.appearance.toObject()
            : character.appearance)
        : {};

      data.appearance = {
        ...oldAppearance,
        ...data.appearance
      };
    }

    Object.assign(character, data);
    await character.save();

    return res.json({
      success: true,
      character,
      consistencyPrompt: buildConsistencyPrompt(character)
    });
  } catch (error) {
    console.error("Update character error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update character."
    });
  }
});

// Delete character
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid character ID."
      });
    }

    const character = await CharacterMemory.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!character) {
      return res.status(404).json({
        success: false,
        message: "Character not found."
      });
    }

    return res.json({
      success: true,
      message: "Character memory deleted."
    });
  } catch (error) {
    console.error("Delete character error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete character."
    });
  }
});

module.exports = router;
