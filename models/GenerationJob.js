const mongoose = require("mongoose");

const generationJobSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null
    },

    prompt: {
      type: String,
      required: true,
      maxlength: 10000
    },

    generationType: {
      type: String,
      enum: [
        "text-to-video",
        "image-to-video"
      ],
      required: true
    },

    style: {
      type: String,
      default: "realistic"
    },

    duration: {
      type: Number,
      min: 1,
      max: 300,
      default: 10
    },

    status: {
      type: String,
      enum: [
        "queued",
        "processing",
        "completed",
        "failed"
      ],
      default: "queued",
      index: true
    },

    provider: {
      type: String,
      default: ""
    },

    providerJobId: {
      type: String,
      default: ""
    },

    videoUrl: {
      type: String,
      default: ""
    },

    errorMessage: {
      type: String,
      default: ""
    },

    startedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

generationJobSchema.index({
  user: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "GenerationJob",
  generationJobSchema
);
