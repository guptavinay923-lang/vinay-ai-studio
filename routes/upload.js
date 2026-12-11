
const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm"
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG, WEBP, MP4 and WEBM files are allowed.")
      );
    }

    callback(null, true);
  }
});

router.post(
  "/",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file."
      });
    }

    res.status(501).json({
      success: false,
      message: "File received temporarily. Cloud storage integration is still required."
    });
  }
);

module.exports = router;
