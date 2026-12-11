
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    name: "VINAY AI STUDIO",
    status: "Backend is running",
    message: "Welcome to VINAY AI STUDIO API"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy"
  });
});

app.listen(PORT, () => {
  console.log(`VINAY AI STUDIO server running on port ${PORT}`);
});
