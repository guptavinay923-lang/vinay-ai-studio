const express = require("express");
const multer = require("multer");
const { randomUUID } = require("crypto");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const auth = require("../middleware/auth");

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
      return callback(new Error("File type not supported."));
    }
    callback(null, true);
  }
});

const storageClient = new S3Client({
  region: process.env.STORAGE_REGION || "auto",
  endpoint: process.env.STORAGE_ENDPOINT,
  credentials: {
    accessKeyId: process.env.STORAGE_ACCESS_KEY,
    secretAccessKey: process.env.STORAGE_SECRET_KEY
  }
});

router.post("/", auth, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file."
      });
    }

    if (
      !process.env.STORAGE_ENDPOINT ||
      !process.env.STORAGE_BUCKET ||
      !process.env.STORAGE_ACCESS_KEY ||
      !process.env.STORAGE_SECRET_KEY
    ) {
      return res.status(503).json({
        success: false,
        message: "Cloud storage is not configured yet."
      });
    }

    const extension = req.file.originalname
      .split(".")
      .pop()
      .replace(/[^a-zA-Z0-9]/g, "");

    const fileKey = `users/${req.user.id}/${randomUUID()}.${extension}`;

    await storageClient.send(
      new PutObjectCommand({
        Bucket: process.env.STORAGE_BUCKET,
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      })
    );

    res.status(201).json({
      success: true,
      message: "File uploaded successfully.",
      file: {
        key: fileKey,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
