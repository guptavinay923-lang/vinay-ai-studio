require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDatabase = require("./config/database");
const rateLimit = require("./middleware/rateLimit");

const app = express();
const PORT = process.env.PORT || 3000;

// Security
app.use(helmet());
app.use(cors());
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

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/projects", require("./routes/projects"));
app.use("/api/ai", require("./routes/ai"));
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

// Error handler
app.use((error, req, res, next) => {
  console.error(error);

  res.status(error.status || 500).json({
    success: false,
    message: error.message || "Internal server error."
  });
});

// Start server
async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`VINAY AI STUDIO running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
