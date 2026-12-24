const axios = require("axios");
const ApiError = require("./ApiError");

const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 90_000;

const baseUrl = () =>
  (process.env.PYTHON_SERVER_URL || "http://localhost:8000").replace(/\/$/, "");

// Every call to the Python model server goes through here, so a slow or broken
// AI service always reaches the client as a readable message, never a stack trace.
const callModelServer = async (path, body) => {
  try {
    const { data } = await axios.post(`${baseUrl()}${path}`, body, {
      timeout: TIMEOUT_MS,
      maxBodyLength: 20 * 1024 * 1024,
    });
    return data;
  } catch (error) {
    const upstream = error.response;
    console.error(`AI service ${path} failed:`, upstream?.data?.error || error.message);

    // 4xx messages are written for the user (bad link, no captions). Pass them on.
    if (upstream && upstream.status >= 400 && upstream.status < 500 && upstream.data?.error) {
      throw new ApiError(upstream.status, upstream.data.error);
    }
    if (error.code === "ECONNABORTED") {
      throw new ApiError(504, "The AI took too long to answer. Please try again.");
    }
    throw new ApiError(503, "The AI service is unavailable right now. Please try again in a minute.");
  }
};

const generateText = async (prompt, { json = false } = {}) => {
  const data = await callModelServer("/api/generate", { prompt, json });
  if (!data?.text) throw new ApiError(502, "The AI returned an empty answer. Please try again.");
  return data.text;
};

const generateJson = async (prompt) => {
  const text = await generateText(prompt, { json: true });
  try {
    const match = text.match(/\{[\s\S]*\}/);
    return JSON.parse(match[0]);
  } catch {
    console.error("AI returned unparseable JSON:", text.slice(0, 500));
    throw new ApiError(502, "The AI answer could not be read. Please try again.");
  }
};

module.exports = { callModelServer, generateText, generateJson };
