import { DOMAIN_SUBJECTS, SUBJECTS } from '../data/subjects';
import { dayKey, daysBetween } from './dates';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');

// What is worth doing now, best first. Each step opens a page (to) or starts the timer (task).
export const nextSteps = ({ tasks, due, weak, mistakes, stale, notes, domain, today = dayKey() }) => {
  const open = tasks.filter((t) => !t.completed).sort(byDue);
  const urgent = open.filter((t) => t.due && t.due <= today);
  const later = open.filter((t) => !urgent.includes(t));
  const taskStep = (t) => {
    const late = t.due ? daysBetween(t.due, today) : 0;
    const when = late === 1 ? 'yesterday' : late > 1 ? `${late} days ago` : 'today';
    return { key: t.id, title: t.text, task: t.text, note: t.due && late >= 0 ? `You planned to do this ${when}.` : 'It is on your task list.' };
  };
  const first = DOMAIN_SUBJECTS[domain][0];
  return [
    ...urgent.slice(0, 2).map(taskStep),
    due && { key: 'cards', title: `Go over ${plural(due.count, 'flashcard')}`, note: due.title, to: `/flashcards?deck=${due.id}` },
    weak
      ? { key: 'practice', title: `Practice ${weak.topic}`, note: 'This is your weakest topic right now.', to: `/space/questions?subject=${weak.subject}&topic=${encodeURIComponent(weak.topic)}` }
      : { key: 'practice', title: `Try 10 ${SUBJECTS[first]} questions`, note: 'It takes about 10 minutes.', to: `/space/questions?subject=${first}` },
    mistakes > 0 && { key: 'mistakes', title: `Fix ${plural(Math.min(5, mistakes), 'mistake')}`, note: 'Try the questions you got wrong once more.', to: '/mistakes' },
    ...later.slice(0, 1).map(taskStep),
    stale && { key: 'stale', title: `Revise ${stale.name}`, note: `You last studied this ${daysBetween(stale.last, today)} days ago.`, task: `Revise ${stale.name}` },
    !notes && { key: 'notes', title: 'Make your first notes', note: 'From a lecture or a PDF.', to: '/short-notes' },
  ].filter(Boolean);
};
