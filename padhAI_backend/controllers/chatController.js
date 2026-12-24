const asyncHandler = require("../utils/AsyncHandler");
const ApiError = require("../utils/ApiError");
const { callModelServer, generateText } = require("../utils/aiClient");
const { languageRule } = require("../utils/language");
const { str } = require("../utils/validate");

const MAX_TURNS = 12;
const MAX_TURN_LENGTH = 2000;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const GOALS = { JEE: "JEE", NEET: "NEET", ENGINEERING: "an engineering degree" };

const FORMAT = "Format with Markdown: short paragraphs, bullet points, **bold** key terms, and `code` for formulas. Do not use LaTeX.";

// Only recent turns are sent: enough for context without an ever-growing prompt.
const recentTurns = (history) =>
    (Array.isArray(history) ? history : [])
        .filter((turn) => typeof turn?.text === "string" && turn.text.trim())
        .slice(-MAX_TURNS)
        .map((turn) => `${turn.role === "user" ? "User" : "AI"}: ${turn.text.slice(0, MAX_TURN_LENGTH)}`);

const handleChat = asyncHandler(async (req, res) => {
    const message = str(req.body?.message, { name: "Message", max: 4000, required: true });
    const goal = GOALS[req.body?.goal];
    const history = recentTurns(req.body?.history);

    const prompt = [
        "You are Banku, a friendly, encouraging, and intelligent AI tutor.",
        "Your goal is to help students with their studies, answer queries, explain concepts, and give tips.",
        goal ? `The student is preparing for ${goal}. Pitch examples at that level.` : "",
        "Keep your answers clear, concise (under 250 words), and easy to read.",
        FORMAT,
        languageRule(req.body?.language),
        "",
        history.length ? `Conversation history:\n${history.join("\n")}\n` : "",
        `User: ${message}`,
        "AI:",
    ].filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

    res.json({ success: true, reply: await generateText(prompt) });
});

// A photo of a question, a diagram or a page from a book
const handlePhoto = asyncHandler(async (req, res) => {
    const message = str(req.body?.message, { name: "Message", max: 4000 });
    const { mime, data } = req.body?.image || {};
    if (!PHOTO_TYPES.includes(mime) || typeof data !== "string" || !data) {
        throw new ApiError(400, "Send a JPG, PNG or WebP photo");
    }
    if (Buffer.byteLength(data, "base64") > MAX_PHOTO_BYTES) throw new ApiError(413, "That photo is too large");

    const prompt = [
        `You are Banku, a friendly and careful tutor. The student is preparing for ${GOALS[req.user?.domain] || "an entrance exam"} and has sent you a photo.`,
        "If it shows a question: say in one line what is being asked, solve it step by step, check the working, and end with the answer in **bold**.",
        "If it has multiple-choice options, name the right option.",
        "If it shows several questions, solve the first and offer to do the others.",
        "If it shows notes or a diagram, explain the main idea.",
        "If you cannot read it, say so and ask for a sharper photo. Do not guess what it says.",
        "Keep it under 350 words.",
        FORMAT,
        languageRule(req.body?.language),
        message ? `\nThe student says: ${message}` : "",
    ].filter(Boolean).join("\n");

    const answer = await callModelServer("/api/image", { mime, data, prompt });
    if (!answer?.text) throw new ApiError(502, "The AI returned an empty answer. Please try again.");
    res.json({ success: true, reply: answer.text });
});

module.exports = { handleChat, handlePhoto };
