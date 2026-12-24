const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/AsyncHandler");
const { generateJson } = require("../utils/aiClient");
const { languageRule } = require("../utils/language");
const { str, int } = require("../utils/validate");

const DIFFICULTIES = ["easy", "medium", "hard"];

// The model sometimes returns a malformed question. Drop it instead of showing it.
const cleanQuestion = (q) => {
    const options = Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()) : [];
    const answer = Number(q?.answer);
    const valid =
        typeof q?.question === "string" && q.question.trim() &&
        options.length === 4 && options.every(Boolean) && new Set(options).size === 4 &&
        Number.isInteger(answer) && answer >= 0 && answer < 4;
    return valid
        ? { question: q.question.trim(), options, answer, explanation: String(q.explanation || "").trim() }
        : null;
};

const generateQuiz = asyncHandler(async (req, res) => {
    const subject = str(req.body?.subject, { name: "Subject", max: 60 });
    const text = str(req.body?.text, { name: "Text", max: 30_000 });
    const topic = str(req.body?.topic, { name: "Topic", max: 160, required: !text });
    const count = int(req.body?.count, { min: 3, max: 15, fallback: 5 });
    const difficulty = DIFFICULTIES.includes(req.body?.difficulty) ? req.body.difficulty : "medium";
    const language = languageRule(req.body?.language);
    const domain = req.user?.domain || "college entrance";

    const prompt = `Write ${count} multiple-choice questions for a student preparing for ${domain} exams.

Subject: ${subject || "General"}
${topic ? `Topic: ${topic}` : ""}
Difficulty: ${difficulty}
${text ? `Ask only about this material:\n"""\n${text}\n"""` : ""}

Rules:
- Exactly 4 options per question, with exactly one correct option.
- "answer" is the index (0 to 3) of the correct option. Vary its position.
- Work each question out before choosing the answer, and check that the explanation agrees with it.
- "explanation" says in 1 to 3 sentences why the answer is right.
- Write formulas in plain text (x², √2, F = ma). Do not use LaTeX.
${language ? `- ${language}\n` : ""}- Return only JSON, with no Markdown.${language ? " Keep the JSON keys in English." : ""}

{"questions":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"..."}]}`;

    const data = await generateJson(prompt);
    const questions = (Array.isArray(data.questions) ? data.questions : []).map(cleanQuestion).filter(Boolean);
    if (!questions.length) throw new ApiError(502, "The AI could not write questions on that topic. Try rewording it.");

    res.json(new ApiResponse(200, { questions }, "Quiz generated"));
});

module.exports = { generateQuiz };
