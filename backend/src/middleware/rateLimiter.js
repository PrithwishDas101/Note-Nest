const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 100;
const CLEANUP_INTERVAL = 500;
const MAX_BUCKETS = 10000;

const requests = new Map();
let totalRequests = 0;

const rateLimiter = (req, res, next) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  let entry = requests.get(key);

  if (!entry || now >= entry.resetAt) {
    if (requests.size >= MAX_BUCKETS) {
      // Bound memory use under bursts of unique source IPs.
      const oldestKey = requests.keys().next().value;
      if (oldestKey !== undefined) requests.delete(oldestKey);
    }
    entry = { count: 0, resetAt: now + WINDOW_MS };
    requests.set(key, entry);
  }

  entry.count += 1;
  totalRequests += 1;

  if (totalRequests % CLEANUP_INTERVAL === 0) {
    for (const [ip, bucket] of requests) {
      if (now >= bucket.resetAt) requests.delete(ip);
    }
  }

  const remaining = Math.max(0, MAX_REQUESTS - entry.count);
  res.set({
    "RateLimit-Limit": String(MAX_REQUESTS),
    "RateLimit-Remaining": String(remaining),
    "RateLimit-Reset": String(Math.ceil(entry.resetAt / 1000)),
  });

  if (entry.count > MAX_REQUESTS) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      message: "Too many requests. Please try again later.",
      retryAfter,
    });
  }

  return next();
};

export default rateLimiter;
