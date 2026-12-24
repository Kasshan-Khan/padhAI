import { SYLLABUS } from '../data/syllabus';
import { dayKey, daysBetween } from './dates';

// marks: { 'PHYSICS/Kinematics': { learn: day, practise: day, revise: day } }
// extra: { PHYSICS: ['A chapter the student added'] }, hidden: ['PHYSICS/Chapter not in my syllabus']
export const NO_CHAPTERS = { marks: {}, extra: {}, hidden: [] };
export const STAGES = [
  { key: 'learn', letter: 'L', label: 'Learnt' },
  { key: 'practise', letter: 'P', label: 'Practised' },
  { key: 'revise', letter: 'R', label: 'Revised' },
];
const REVISE_AFTER_DAYS = 21;

export const chaptersFor = (state, subject, today = dayKey()) => {
  const { marks = {}, extra = {}, hidden = [] } = state;
  const own = extra[subject] || [];
  return [...(SYLLABUS[subject] || []), ...own]
    .map((name) => {
      const id = `${subject}/${name}`;
      const mark = marks[id] || {};
      const last = [mark.learn, mark.practise, mark.revise].filter(Boolean).sort().at(-1);
      return {
        id,
        name,
        subject,
        mark,
        own: own.includes(name),
        last,
        stale: Boolean(mark.learn && last && daysBetween(last, today) >= REVISE_AFTER_DAYS),
      };
    })
    .filter((c) => !hidden.includes(c.id));
};

export const chapterProgress = (chapters) => {
  const filled = chapters.reduce((n, c) => n + STAGES.filter((s) => c.mark[s.key]).length, 0);
  return {
    total: chapters.length,
    learnt: chapters.filter((c) => c.mark.learn).length,
    percent: chapters.length ? Math.round((filled / (chapters.length * STAGES.length)) * 100) : 0,
  };
};
