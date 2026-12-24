import { EMPTY } from './progress';
import { setStore, uid } from './store';

// Wrong answers are kept once each, keyed by the question text
export const recordResults = (questions, answers) => {
  const now = Date.now();
  setStore('mistakes', (book) => {
    let next = [...book];
    questions.forEach((q, i) => {
      const chosen = answers[i];
      const index = next.findIndex((m) => m.question === q.question);
      if (chosen === q.answer) {
        if (index !== -1) next.splice(index, 1);
        return;
      }
      if (chosen === undefined) return; // skipped is not the same as wrong
      const { question, options, answer, explanation, subject, topic } = q;
      const entry = { id: next[index]?.id || uid(), question, options, answer, explanation, subject, topic, chosen, at: now, times: (next[index]?.times || 0) + 1, note: next[index]?.note || '' };
      if (index === -1) next = [entry, ...next];
      else next[index] = entry;
    });
    return next.slice(0, 300);
  }, EMPTY);
};
