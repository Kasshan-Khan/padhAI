const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/AsyncHandler");
const { generateJson } = require("../utils/aiClient");
const { languageRule } = require("../utils/language");
const { str, int } = require("../utils/validate");

const generateFlashcards = asyncHandler(async (req, res) => {
    const topic = str(req.body?.topic, { name: "Topic", max: 160 });
    const text = str(req.body?.text, { name: "Text", max: 30_000 });
    const count = int(req.body?.count, { min: 4, max: 25, fallback: 10 });
    const language = languageRule(req.body?.language);
    if (!topic && !text) throw new ApiError(400, "Enter a topic or some notes");

    const prompt = `Write ${count} flashcards for a student preparing for ${req.user?.domain || "college entrance"} exams.
${topic ? `Topic: ${topic}` : ""}
${text ? `Use only this material:\n"""\n${text}\n"""` : ""}

Rules:
- "front" is one specific question or prompt. "back" is its answer in at most 40 words.
- One idea per card. No duplicate cards.
- Write formulas in plain text. Do not use LaTeX.
- "title" is a deck name of at most 6 words.
${language ? `- ${language}\n` : ""}- Return only JSON, with no Markdown.${language ? " Keep the JSON keys in English." : ""}

{"title":"...","cards":[{"front":"...","back":"..."}]}`;

    const data = await generateJson(prompt);
    const cards = (Array.isArray(data.cards) ? data.cards : [])
        .map((c) => ({ front: String(c?.front || "").trim(), back: String(c?.back || "").trim() }))
        .filter((c) => c.front && c.back);
    if (!cards.length) throw new ApiError(502, "The AI could not make cards from that. Try a different topic.");

    res.json(new ApiResponse(200, { title: String(data.title || topic || "New deck").slice(0, 80), cards }, "Flashcards generated"));
});

module.exports = { generateFlashcards };
