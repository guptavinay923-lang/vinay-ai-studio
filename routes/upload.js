
const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const auth = require("../middleware/auth");

const router = express.Router();

const allowedTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm"
};

const upload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}`);
    }
  }),
  limits: {
    fileSize: 50 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
      return callback(
        new Error("Only JPG, PNG, WEBP, MP4 and WEBM files are allowed.")
      );
    }
    callback(null, true);
  }
});

function getBucket() {
  if (!mongoose.connection.db) {
    throw new Error("Database is not connected.");
  }

  return new mongoose.mongo.GridFSBucket(
    mongoose.connection.db,
    { bucketName: "mediaUploads" }
  );
}

// Upload file securely for the logged-in owner.
router.post("/", auth, (req, res, next) => {
  upload.single("file")(req, res, error => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "File upload failed."
      });
    }
    next();
  });
}, async (req, res) => {
  let tempPath;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file."
      });
    }

    tempPath = req.file.path;

    const extension = allowedTypes[req.file.mimetype];
    const storedName = `${crypto.randomUUID()}${extension}`;

    const bucket = getBucket();

    const fileId = await new Promise((resolve, reject) => {
      const input = fs.createReadStream(tempPath);

      const output = bucket.openUploadStream(storedName, {
        contentType: req.file.mimetype,
        metadata: {
          ownerId: new mongoose.Types.ObjectId(req.user.id),
          originalName: path.basename(req.file.originalname),
          uploadedAt: new Date()
        }
      });

      input.on("error", reject);
      output.on("error", reject);
      output.on("finish", () => resolve(output.id));

      input.pipe(output);
    });

    return res.status(201).json({
      success: true,
      message: "File uploaded securely.",
      file: {
        id: fileId.toString(),
        name: storedName,
        contentType: req.file.mimetype,
        size: req.file.size
      }
    });

  } catch (error) {
    console.error("Upload error:", error.message);

    return res.status(500).json({
      success: false,
      message: "File could not be uploaded."
    });
  } finally {
    if (tempPath) {
      fs.promises.unlink(tempPath).catch(() => {});
    }
  }
});

// Download only files belonging to the logged-in owner.
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID."
      });
    }

    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId(req.params.id);

    const file = await bucket.find({
      _id: fileId,
      "metadata.ownerId": new mongoose.Types.ObjectId(req.user.id)
    }).limit(1).next();

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found."
      });
    }

    res.setHeader(
      "Content-Type",
      file.contentType || "application/octet-stream"
    );
    res.setHeader(
      "Content-Disposition",
      "inline"
    );

    bucket.openDownloadStream(fileId)
      .on("error", error => {
        console.error("Download error:", error.message);
        if (!res.headersSent) {
          res.status(500).end();
        }
      })
      .pipe(res);

  } catch (error) {
    console.error("File retrieval error:", error.message);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Could not retrieve file."
      });
    }
  }
});

module.exports = router;
