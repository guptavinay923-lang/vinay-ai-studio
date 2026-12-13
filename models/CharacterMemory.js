
const mongoose = require("mongoose");

const characterMemorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    age: { type: String, default: "", trim: true, maxlength: 40 },
    role: { type: String, default: "", trim: true, maxlength: 300 },

    appearance: {
      face: { type: String, default: "", maxlength: 1000 },
      hair: { type: String, default: "", maxlength: 500 },
      eyes: { type: String, default: "", maxlength: 300 },
      body: { type: String, default: "", maxlength: 500 },
      other: { type: String, default: "", maxlength: 1000 }
    },

    clothing: { type: String, default: "", maxlength: 1000 },
    voice: { type: String, default: "", maxlength: 1000 },
    animationStyle: { type: String, default: "", maxlength: 300 },
    referenceImageId: { type: String, default: "", maxlength: 100 }
  },
  { timestamps: true }
);

characterMemorySchema.index({ user: 1, name: 1 });

module.exports = mongoose.model(
  "CharacterMemory",
  characterMemorySchema
);
