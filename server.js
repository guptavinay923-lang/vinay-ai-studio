
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDatabase = require("./config/database");
const rateLimit = require("./middleware/rateLimit");

const app = express();
// Trust Render reverse proxy for correct client IP
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

// Security
app.use(helmet());

// CORS
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map(url => url.trim().replace(/\/$/, ""))
  : [];

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Visitor-Token"
  ],
  optionsSuccessStatus: 204
}));

app.use(express.json({ limit: "2mb" }));

// API rate limit
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 100
}));

// Home
app.get("/", (req, res) => {
  res.json({
    name: "VINAY AI STUDIO",
    status: "Server is running"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "VINAY AI STUDIO API is running"
  });
});

// API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/projects", require("./routes/projects"));
app.use("/api/characters", require("./routes/characters"));
app.use("/api/story-scenes", require("./routes/storyScenes"));
app.use("/api/ai", require("./routes/ai"));
app.use("/api/chat", require("./routes/chat"));
app.use("/api/guest-chat", require("./routes/guestChat"));
app.use("/api/upload", require("./routes/upload"));
app.use("/api/editor", require("./routes/editor"));
app.use("/api/voice", require("./routes/voice"));
app.use("/api/thumbnail", require("./routes/thumbnail"));
app.use("/api/usage", require("./routes/usage"));
app.use("/api/generations", require("./routes/generations"));
app.use("/api/subscriptions", require("./routes/subscriptions"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/admin", require("./routes/admin"));

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found."
  });
});

// Error Handler
app.use((error, req, res, next) => {
  console.error("Server error:", error.message);

  res.status(error.status || 500).json({
    success: false,
    message: "Internal server error."
  });
});

// Start Server
async function startServer() {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is missing.");
    }

    await connectDatabase();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`VINAY AI STUDIO running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
