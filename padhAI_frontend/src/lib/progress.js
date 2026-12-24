import { addDays, dayKey } from './dates';

export const DEFAULT_SETTINGS = { dailyGoal: 60, examName: '', examDate: '', sound: true, ambient: 'off', volume: 0.5, language: 'english' };
export const EMPTY = [];

const sum = (list) => list.reduce((total, n) => total + n, 0);

export const minutesOn = (sessions, day) =>
  sum(sessions.filter((s) => dayKey(s.at) === day).map((s) => s.minutes));

// A day counts when you focused, practised or reviewed on it. Today only extends the
// streak; it does not break it until the day is over.
export const activeDays = ({ sessions, attempts, decks }) => {
  const days = new Set();
  sessions.forEach((s) => days.add(dayKey(s.at)));
  attempts.forEach((a) => days.add(dayKey(a.at)));
  decks.forEach((deck) => (deck.reviewDays || []).forEach((day) => days.add(day)));
  return days;
};

export const streak = (days, today = dayKey()) => {
  let day = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
};

export const accuracyBySubject = (attempts) => {
  const map = new Map();
  attempts.forEach(({ subject, score, total }) => {
    const row = map.get(subject) || { subject, score: 0, total: 0 };
    row.score += score;
    row.total += total;
    map.set(subject, row);
  });
  return [...map.values()].sort((a, b) => a.score / a.total - b.score / b.total);
};

// Leitner boxes: a right answer moves the card to a longer gap, a wrong one sends it back
export const BOX_GAPS = [0, 1, 3, 7, 16, 35];

export const scheduleCard = (card, rating, today = dayKey()) => {
  const box = card.box || 0;
  const next = rating === 'again' ? 0 : Math.min(BOX_GAPS.length - 1, box + (rating === 'easy' ? 2 : 1));
  return { ...card, box: next, due: addDays(today, BOX_GAPS[next]) };
};

export const dueCards = (deck, today = dayKey()) => deck.cards.filter((c) => !c.due || c.due <= today);
