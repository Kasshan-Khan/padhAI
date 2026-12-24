const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");

dotenv.config();

const connectDB = require("./db/index.js");
const { apiLimiter, authLimiter, aiLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { verifyJWT } = require("./middleware/authMiddleware");
const asyncHandler = require("./utils/AsyncHandler");
const User = require("./models/user.js");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Render and similar hosts sit behind a proxy. Without this every visitor shares
// the proxy's IP address, and so shares one rate limit.
if (isProduction) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

app.use(helmet({
  contentSecurityPolicy: false, // This server only returns JSON
}));

// In production, set CORS_ORIGINS to a comma-separated list of site addresses to let
// only those read the API. While it is empty, every origin is accepted.
const allowedOrigins = isProduction
  ? (process.env.CORS_ORIGINS || "").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean)
  : ["http://localhost:5173", "http://localhost:5174"];
const acceptAnyOrigin = isProduction && allowedOrigins.length === 0;

app.use(cors({
  origin: function (origin, callback) {
    // An unknown origin gets no CORS header, so the browser blocks it
    callback(null, !origin || acceptAnyOrigin || allowedOrigins.includes(origin));
  },
  credentials: true,
}));

app.use("/api/", apiLimiter);

// Uploads need a larger body limit, so these routes are mounted before the global
// JSON parser, and they check the login before reading the upload.
app.use("/api/notes", verifyJWT, aiLimiter, express.json({ limit: "12mb" }), require("./routes/notesRouter"));
app.post("/api/chat/photo", verifyJWT, aiLimiter, express.json({ limit: "6mb" }), require("./controllers/chatController").handlePhoto);

app.use("/api/sync", verifyJWT, express.json({ limit: "4mb" }), require("./routes/syncRouter"));

app.use(express.json({ limit: "200kb" }));

app.get("/api/health", (req, res) => {
  res.json({ message: "Backend running securely 🚀" });
});

// Called once a day by padhAI_frontend/api/keep-awake.js. MongoDB Atlas pauses a free
// cluster that nobody uses for a while, and this read counts as use.
app.get("/api/health/db", asyncHandler(async (req, res) => {
  await User.exists({});
  res.json({ message: "Database awake" });
}));

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth", require("./routes/authRouter"));
app.use("/api/transcript", aiLimiter, require("./routes/transcriptRouter"));
app.use("/api/eisenhower", aiLimiter, require("./routes/eisenhowerRouter"));
app.use("/api/pomodoro", aiLimiter, require("./routes/pomodoroRouter"));
app.use("/api/chat", aiLimiter, require("./routes/chatRouter"));
app.use("/api/quiz", aiLimiter, require("./routes/quizRouter"));
app.use("/api/flashcards", aiLimiter, require("./routes/flashcardsRouter"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed", err);
  });
