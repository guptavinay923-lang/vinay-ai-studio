
const mongoose = require("mongoose");

async function connectDatabase() {
  try {
    if (!process.env.DATABASE_URL) {
      console.log("Database URL is not configured yet.");
      return false;
    }

    await mongoose.connect(process.env.DATABASE_URL);

    console.log("VINAY AI STUDIO database connected.");
    return true;
  } catch (error) {
    console.error("Database connection failed:", error.message);
    throw error;
  }
}

module.exports = connectDatabase;
