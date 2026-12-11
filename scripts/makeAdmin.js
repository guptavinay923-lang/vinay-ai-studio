
require("dotenv").config();

const mongoose = require("mongoose");
const connectDatabase = require("../config/database");
const User = require("../models/User");

async function makeAdmin() {
  try {
    if (!process.env.ADMIN_EMAIL) {
      throw new Error("ADMIN_EMAIL is missing in environment settings.");
    }

    const connected = await connectDatabase();

    if (!connected) {
      throw new Error("Database connection is not configured.");
    }

    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();

    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "admin" } },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new Error(
        "User not found. Register this email first, then run this script."
      );
    }

    console.log("Admin account successfully created for:", user.email);
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

makeAdmin();
