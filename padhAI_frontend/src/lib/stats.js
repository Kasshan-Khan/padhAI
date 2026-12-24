import { addDays, dayKey, fromDayKey } from './dates';

// What a finished set says about each topic. Skipped questions are not counted:
// running out of time is not the same as not knowing.
export const topicParts = (questions, answers) => {
  const parts = new Map();
  questions.forEach((q, i) => {
    if (answers[i] === undefined) return;
    const topic = (q.topic || '').trim();
    const key = `${q.subject}|${topic.toLowerCase()}`;
    const part = parts.get(key) || { subject: q.subject, topic, right: 0, answered: 0 };
    part.answered += 1;
    if (answers[i] === q.answer) part.right += 1;
    parts.set(key, part);
  });
  return [...parts.values()];
};

// A mixed set belongs to several subjects, so its score is split between them
export const splitMixed = (attempts) =>
  attempts.flatMap((a) => (a.subject === 'MIXED'
    ? (a.parts || []).map((p) => ({ subject: p.subject, score: p.right, total: p.answered }))
    : [a]));

// Accuracy per topic, weakest first. Three answers is the least that says anything.
export const topicAccuracy = (attempts, subjects, least = 3) => {
  const topics = new Map();
  attempts.forEach((a) => (a.parts || []).forEach((p) => {
    if (!p.topic || !subjects.includes(p.subject)) return;
    const key = `${p.subject}|${p.topic.toLowerCase()}`;
    const row = topics.get(key) || { key, subject: p.subject, topic: p.topic, right: 0, answered: 0 };
    row.right += p.right;
    row.answered += p.answered;
    topics.set(key, row);
  }));
  return [...topics.values()]
    .filter((t) => t.answered >= least)
    .sort((a, b) => a.right / a.answered - b.right / b.answered || b.answered - a.answered);
};

const mondayOf = (day) => addDays(day, -((fromDayKey(day).getDay() + 6) % 7));

// One entry per day for the last `weeks` weeks, starting on a Monday
export const studyDays = ({ sessions, attempts, decks }, weeks, today = dayKey()) => {
  const days = new Map();
  const at = (day) => {
    if (!days.has(day)) days.set(day, { minutes: 0, questions: 0, cards: false });
    return days.get(day);
  };
  sessions.forEach((s) => { at(dayKey(s.at)).minutes += s.minutes; });
  attempts.forEach((a) => { at(dayKey(a.at)).questions += a.total; });
  decks.forEach((d) => (d.reviewDays || []).forEach((day) => { at(day).cards = true; }));

  const first = addDays(mondayOf(today), -7 * (weeks - 1));
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const day = addDays(first, i);
    return { day, future: day > today, minutes: 0, questions: 0, cards: false, ...days.get(day) };
  });
};

export const longestStreak = (days) => {
  let best = 0;
  days.forEach((day) => {
    if (days.has(addDays(day, -1))) return;
    let length = 1;
    while (days.has(addDays(day, length))) length += 1;
    best = Math.max(best, length);
  });
  return best;
};

export const weekTotals = ({ sessions, attempts }, from) => {
  const to = addDays(from, 6);
  const inWeek = ({ at }) => dayKey(at) >= from && dayKey(at) <= to;
  const sets = attempts.filter(inWeek);
  return {
    minutes: sessions.filter(inWeek).reduce((sum, s) => sum + s.minutes, 0),
    questions: sets.reduce((sum, a) => sum + a.total, 0),
    right: sets.reduce((sum, a) => sum + a.score, 0),
  };
};

export const thisMonday = () => mondayOf(dayKey());
