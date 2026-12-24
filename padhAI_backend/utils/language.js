// The language a student picked in Settings, as a rule for the prompt. English needs none.
const RULES = {
  hindi: "Write in simple Hindi in the Devanagari script. Keep technical terms, units, symbols and formulas in English, as coaching teachers in India do.",
  hinglish: "Write in Hinglish: everyday Hindi in Roman letters mixed with English, as coaching teachers in India speak. Keep technical terms, units, symbols and formulas in English.",
};

const languageRule = (language) => (Object.hasOwn(RULES, language || "") ? RULES[language] : "");

module.exports = { languageRule };
