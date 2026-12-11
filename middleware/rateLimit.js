const requests = new Map();

function rateLimit(options = {}) {
  const windowMs = options.windowMs || 15 * 60 * 1000;
  const maxRequests = options.maxRequests || 100;

  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();

    let record = requests.get(key);

    if (!record || now > record.resetAt) {
      record = {
        count: 0,
        resetAt: now + windowMs
      };
    }

    record.count += 1;
    requests.set(key, record);

    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader(
      "X-RateLimit-Remaining",
      Math.max(0, maxRequests - record.count)
    );

    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message: "Too many requests. Please try again later."
      });
    }

    next();
  };
}

module.exports = rateLimit;
