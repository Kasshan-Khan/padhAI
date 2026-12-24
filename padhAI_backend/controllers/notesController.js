const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/AsyncHandler");
const { callModelServer, generateText } = require("../utils/aiClient");
const { languageRule } = require("../utils/language");
const { str } = require("../utils/validate");

const MAX_FILE_BYTES = 8 * 1024 * 1024;

const NOTES_RULES = `Write study notes in Markdown for a student revising for an exam.
- Start with a "## " heading that names the topic.
- Group ideas under "### " headings with bullet points.
- Put key terms in **bold** and formulas in \`code\`. Do not use LaTeX.
- Use a table when comparing things.
- End with a "### Quick recap" list of 3 to 5 points.
- Only use what the material says. Do not invent facts.`;

const generateNotes = asyncHandler(async (req, res) => {
    const { file } = req.body || {};
    const language = languageRule(req.body?.language);
    const rules = language ? `${NOTES_RULES}\n- ${language}` : NOTES_RULES;

    if (file) {
        if (file.mime !== "application/pdf" || typeof file.data !== "string") {
            throw new ApiError(400, "Only PDF files can be uploaded this way");
        }
        if (Buffer.byteLength(file.data, "base64") > MAX_FILE_BYTES) {
            throw new ApiError(413, "PDFs can be up to 8 MB");
        }
        const data = await callModelServer("/api/notes/document", {
            data: file.data,
            mime: file.mime,
            prompt: rules,
        });
        return res.json({ success: true, notes: data.text });
    }

    const text = str(req.body?.text, { name: "Text", max: 60_000, required: true });
    if (text.length < 80) throw new ApiError(400, "There is too little text to make notes from. Add at least 80 characters.");

    const notes = await generateText(`Write study notes from the material below.\n\n${rules}\n\nMaterial:\n"""\n${text}\n"""`);
    res.json({ success: true, notes });
});

module.exports = { generateNotes };
