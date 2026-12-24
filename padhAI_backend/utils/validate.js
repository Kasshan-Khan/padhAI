const ApiError = require("./ApiError");

// Request bodies are JSON, so a "string" field can arrive as an object such as
// { "$gt": "" }. Everything that reaches a query or a prompt passes through here.
const str = (value, { name = "Value", max = 500, required = false } = {}) => {
  if (value === undefined || value === null || value === "") {
    if (required) throw new ApiError(400, `${name} is required`);
    return "";
  }
  if (typeof value !== "string") throw new ApiError(400, `${name} must be text`);
  const clean = value.trim();
  if (required && !clean) throw new ApiError(400, `${name} is required`);
  if (clean.length > max) throw new ApiError(400, `${name} is too long (max ${max} characters)`);
  return clean;
};

const strList = (value, { name = "List", maxItems = 40, max = 200 } = {}) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ApiError(400, `${name} must have at least one item`);
  }
  if (value.length > maxItems) throw new ApiError(400, `${name} can have at most ${maxItems} items`);
  return value.map((item) => str(item, { name: `Each item in ${name.toLowerCase()}`, max, required: true }));
};

const int = (value, { min, max, fallback }) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

module.exports = { str, strList, int };
