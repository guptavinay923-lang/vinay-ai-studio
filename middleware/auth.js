
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function authMiddleware(req, res, next) {
  try {
    const ownerEmail = (process.env.OWNER_EMAIL || "")
      .trim()
      .toLowerCase();

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server security is not configured."
      });
    }

    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please login to continue."
      });
    }

    const token = authorization.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid login token."
      });
    }

    const user = await User.findById(decoded.id)
      .select("_id name email role");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found."
      });
    }

    if (
      user.email.trim().toLowerCase() !== ownerEmail ||
      user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. This is a private owner-only platform."
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    return next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired login token."
    });
  }
}

module.exports = authMiddleware;
