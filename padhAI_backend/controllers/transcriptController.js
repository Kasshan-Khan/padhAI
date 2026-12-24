const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/AsyncHandler");
const { callModelServer } = require("../utils/aiClient");
const { languageRule } = require("../utils/language");
const { str } = require("../utils/validate");

const YoutubeTranscript = asyncHandler(async (req, res) => {
    const youtube_url = str(req.body?.youtube_url, { name: "YouTube URL", max: 300, required: true });
    if (!/(youtube\.com|youtu\.be)\//i.test(youtube_url)) {
        throw new ApiError(400, "That does not look like a YouTube link");
    }
    res.json(await callModelServer("/api/transcript/summary", { youtube_url, language: languageRule(req.body?.language) }));
});

module.exports = { YoutubeTranscript };
