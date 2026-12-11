
const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("ffmpeg-static");
const fs = require("fs");
const path = require("path");

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

function processVideo(inputPath, outputPath, options = {}) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      return reject(new Error("FFmpeg is not installed."));
    }

    if (!inputPath || !outputPath) {
      return reject(new Error("Input and output paths are required."));
    }

    if (!fs.existsSync(inputPath)) {
      return reject(new Error("Input video not found."));
    }

    const outputDirectory = path.dirname(outputPath);

    fs.mkdirSync(outputDirectory, { recursive: true });

    let command = ffmpeg(inputPath);

    if (Number.isFinite(options.start)) {
      command = command.setStartTime(options.start);
    }

    if (Number.isFinite(options.duration)) {
      command = command.setDuration(options.duration);
    }

    if (options.width && options.height) {
      command = command.size(
        `${options.width}x${options.height}`
      );
    }

    command
      .output(outputPath)
      .on("end", () => resolve(outputPath))
      .on("error", error => reject(error))
      .run();
  });
}

module.exports = {
  processVideo
};
