
function rateLimit(options = {}) {
  // Every limiter gets its own counter store.
  const requests = new Map();
  const windowMs = options.windowMs || 15 * 60 * 1000;
  const maxRequests = options.maxRequests || 100;
  const keyGenerator = options.keyGenerator || (req => req.ip || "unknown");

  return (req, res, next) => {
    const key = String(keyGenerator(req));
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
