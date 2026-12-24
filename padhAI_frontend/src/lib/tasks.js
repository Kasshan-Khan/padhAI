import { addDays, dayKey } from './dates';
import { uid } from './store';

export const REPEATS = [
  { value: '', label: 'Never' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
];

// The next date after today, so finishing a late task does not create another late one
export const nextDue = (task, today = dayKey()) => {
  const step = task.repeat === 'weekly' ? 7 : 1;
  let day = addDays(task.due || today, step);
  while (day <= today) day = addDays(day, step);
  return day;
};

// Ticks a task, or unticks it. A repeating task leaves its next one behind, and takes it
// back if the tick was a mistake.
export const toggleTask = (tasks, id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return tasks;
  if (task.completed) {
    return tasks
      .filter((t) => !(t.from === id && !t.completed))
      .map((t) => (t.id === id ? { ...t, completed: false, doneAt: null } : t));
  }
  const next = tasks.map((t) => (t.id === id ? { ...t, completed: true, doneAt: Date.now() } : t));
  if (task.repeat) next.push({ ...task, id: uid(), from: id, completed: false, doneAt: null, due: nextDue(task), createdAt: Date.now() });
  return next;
};
