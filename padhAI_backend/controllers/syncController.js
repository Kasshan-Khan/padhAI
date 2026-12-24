const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/AsyncHandler");
const StudyData = require("../models/studyData.js");

const NAMES = ["tasks", "notes", "decks", "attempts", "seen", "mistakes", "sessions", "chapters", "matrix", "plan", "settings"];
const MAX_LENGTH = 3_000_000;

const idFor = (req, name) => `${req.user._id}:${name}`;

const checkName = (name) => {
  if (!NAMES.includes(name)) throw new ApiError(404, "There is no study data with that name");
  return name;
};

// Which kinds are stored, and at which version. The browser compares these with its own.
const list = asyncHandler(async (req, res) => {
  const docs = await StudyData.find({ _id: { $in: NAMES.map((name) => idFor(req, name)) } }).select("version").lean();
  const versions = Object.fromEntries(docs.map((doc) => [doc._id.split(":")[1], doc.version]));
  res.json({ success: true, versions });
});

const read = asyncHandler(async (req, res) => {
  const doc = await StudyData.findById(idFor(req, checkName(req.params.name))).lean();
  res.json({ success: true, json: doc?.json ?? null, version: doc?.version ?? 0 });
});

// Saves only if nobody else saved since the version the browser last saw. Otherwise it
// answers 409, and the browser merges the two copies and tries again.
const save = asyncHandler(async (req, res) => {
  const _id = idFor(req, checkName(req.params.name));
  const { json, version } = req.body || {};
  if (typeof json !== "string" || !Number.isInteger(version) || version < 0) throw new ApiError(400, "Study data must be sent as text with a version");
  if (json.length > MAX_LENGTH) throw new ApiError(413, "That is too much data to keep in your account");
  try {
    JSON.parse(json);
  } catch {
    throw new ApiError(400, "Study data could not be read");
  }

  if (version === 0) {
    try {
      await StudyData.create({ _id, json, version: 1 });
    } catch (error) {
      if (error.code === 11000) throw new ApiError(409, "This was changed on another device");
      throw error;
    }
  } else {
    const result = await StudyData.updateOne({ _id, version }, { $set: { json }, $inc: { version: 1 } });
    if (result.matchedCount === 0) throw new ApiError(409, "This was changed on another device");
  }
  res.json({ success: true, version: version + 1 });
});

const remove = asyncHandler(async (req, res) => {
  await StudyData.deleteMany({ _id: { $in: NAMES.map((name) => idFor(req, name)) } });
  res.json({ success: true });
});

module.exports = { list, read, save, remove };
