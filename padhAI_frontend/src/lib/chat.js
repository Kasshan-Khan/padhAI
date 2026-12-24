// Lets any page open Banku with a question already asked
export const askBanku = (message) => window.dispatchEvent(new CustomEvent('padhai:ask', { detail: message }));

export const askAboutQuestion = (q, chosen) => {
  const picked = chosen !== undefined && chosen !== q.answer ? `\nI chose: ${q.options[chosen]}` : '';
  askBanku(`Explain this question step by step.\n\n${q.question}\nOptions: ${q.options.join('; ')}\nRight answer: ${q.options[q.answer]}${picked}`);
};
