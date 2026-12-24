const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/user.js");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/AsyncHandler");
const { str } = require("../utils/validate");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const DOMAINS = ["JEE", "NEET", "ENGINEERING"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateToken = (userId) =>
  jwt.sign({ _id: userId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  goal: user.domain,
  picture: user.profilePic,
});

// Accounts created before emails were lower-cased may contain capitals, so look
// for the address exactly as typed as well as in lower case.
const findByEmail = (email) =>
  User.findOne({ email: { $in: [...new Set([email, email.toLowerCase()])] } });

// SIGNUP
exports.signup = asyncHandler(async (req, res) => {
  const name = str(req.body?.name, { name: "Name", max: 80, required: true });
  const email = str(req.body?.email, { name: "Email", max: 254, required: true });
  const password = req.body?.password;
  const goal = str(req.body?.goal, { name: "Goal", max: 20 });

  if (!EMAIL_PATTERN.test(email)) throw new ApiError(400, "Enter a valid email address");
  if (typeof password !== "string" || password.length < 8) {
    throw new ApiError(400, "Use a password with at least 8 characters");
  }
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(password) > 72) throw new ApiError(400, "Use a password of 72 characters or fewer");
  if (goal && !DOMAINS.includes(goal)) throw new ApiError(400, "Choose JEE, NEET or Engineering");

  if (await findByEmail(email)) {
    throw new ApiError(400, "An account with this email already exists. Try logging in.");
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    domain: goal || null,
    authProvider: "local",
  });

  res.status(201).json({ msg: "Signup successful", token: generateToken(user._id), user: publicUser(user) });
});

// LOGIN
exports.login = asyncHandler(async (req, res) => {
  const email = str(req.body?.email, { name: "Email", max: 254, required: true });
  const password = req.body?.password;
  if (typeof password !== "string" || !password) throw new ApiError(400, "Password is required");

  const user = await findByEmail(email);
  const isMatch =
    user && user.authProvider === "local" && (await bcrypt.compare(password, user.password));
  if (!isMatch) throw new ApiError(400, "That email and password do not match");

  res.json({ token: generateToken(user._id), user: publicUser(user) });
});

// GOOGLE AUTH
exports.googleAuth = asyncHandler(async (req, res) => {
  const token = str(req.body?.token, { name: "Google token", max: 5000, required: true });

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    console.error("Google token rejected:", err.message);
    throw new ApiError(401, "Google sign-in failed. Please try again.");
  }

  const { name, email, picture } = payload;
  let user = await findByEmail(email);
  if (!user) {
    user = await User.create({
      name,
      email,
      profilePic: picture,
      authProvider: "google",
      domain: null,
    });
  }

  res.json({ token: generateToken(user._id), user: publicUser(user) });
});

// CURRENT USER
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// UPDATE NAME
exports.updateProfile = asyncHandler(async (req, res) => {
  const name = str(req.body?.name, { name: "Name", max: 80, required: true });
  const user = await User.findByIdAndUpdate(req.user._id, { name }, { returnDocument: "after" });
  res.json({ msg: "Profile updated", user: publicUser(user) });
});

// UPDATE DOMAIN
exports.updateDomain = asyncHandler(async (req, res) => {
  const { domain } = req.body || {};
  if (!DOMAINS.includes(domain)) throw new ApiError(400, "Choose JEE, NEET or Engineering");

  const user = await User.findByIdAndUpdate(req.user._id, { domain }, { returnDocument: "after" });
  res.json({ msg: "Domain updated", user: publicUser(user) });
});
