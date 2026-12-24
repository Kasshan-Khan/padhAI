const rateLimit = require("express-rate-limit");

const WINDOW_MS = 15 * 60 * 1000;

const limiter = (max, msg, extra = {}) =>
  rateLimit({
    windowMs: WINDOW_MS,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, msg, message: msg, error: msg },
    ...extra,
  });

const apiLimiter = limiter(
  Number(process.env.RATE_LIMIT_MAX) || 300,
  "Too many requests. Please wait a few minutes and try again."
);

// Only failed attempts count, so signing in normally never uses up the allowance.
const authLimiter = limiter(
  Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  "Too many attempts. Please wait 15 minutes and try again.",
  { skipSuccessfulRequests: true }
);

// AI calls cost money and quota, so they get their own, tighter budget.
const aiLimiter = limiter(
  Number(process.env.AI_RATE_LIMIT_MAX) || 60,
  "You have used the AI a lot in the last few minutes. Take a short break and try again."
);

module.exports = { apiLimiter, authLimiter, aiLimiter };
