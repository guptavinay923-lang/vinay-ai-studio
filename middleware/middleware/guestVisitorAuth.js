
const crypto = require("crypto");
const GuestVisitor = require("../models/GuestVisitor");

const validVisitorId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id || "");

module.exports = async function guestVisitorAuth(req, res, next) {
  try {
    const visitorId = req.params.visitorId || req.body.visitorId;
    const token = req.get("X-Visitor-Token");

    if (!validVisitorId(visitorId) || !token || !/^[0-9a-f]{64}$/i.test(token)) {
      return res.status(401).json({
        success: false,
        message: "Visitor authentication required."
      });
    }

    const visitor = await GuestVisitor.findOne({ visitorId }).lean();

    if (!visitor) {
      return res.status(401).json({
        success: false,
        message: "Invalid visitor session."
      });
    }

    const receivedHash = crypto.createHash("sha256").update(token).digest();
    const storedHash = Buffer.from(visitor.tokenHash, "hex");

    if (
      storedHash.length !== receivedHash.length ||
      !crypto.timingSafeEqual(storedHash, receivedHash)
    ) {
      return res.status(403).json({
        success: false,
        message: "Visitor access denied."
      });
    }

    req.visitorId = visitorId;
    next();
  } catch (error) {
    console.error("Visitor authentication error:", error);
    return res.status(500).json({
      success: false,
      message: "Visitor authentication failed."
    });
  }
};
