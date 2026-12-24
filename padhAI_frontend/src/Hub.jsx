import { useLocation } from 'react-router-dom';
import Photo from './components/Photo';
import Way from './components/Way';
import { DOMAIN_SUBJECTS } from './data/subjects';
import { chapterProgress, chaptersFor, NO_CHAPTERS } from './lib/chapters';
import { dayKey, formatMinutes } from './lib/dates';
import { ASK, NAV, openChat } from './lib/nav';
import { dueCards, EMPTY, minutesOn } from './lib/progress';
import { useSession } from './lib/session';
import { useStore } from './lib/store';

const QUESTION = { '/learn': 'What do you want to learn from?', '/practice': 'How do you want to practice?', '/plan': 'What do you want to plan?' };

// Learn, Practice and Plan: one picture tile for each tool
const Hub = () => {
  const { pathname } = useLocation();
  const { domain } = useSession();
  const [notes] = useStore('notes', EMPTY);
  const [mistakes] = useStore('mistakes', EMPTY);
  const [decks] = useStore('decks', EMPTY);
  const [tasks] = useStore('tasks', EMPTY);
  const [sessions] = useStore('sessions', EMPTY);
  const [chapters] = useStore('chapters', NO_CHAPTERS);

  const section = NAV.find((s) => s.to === pathname);
  const due = decks.reduce((sum, d) => sum + dueCards(d).length, 0);
  const open = tasks.filter((t) => !t.completed).length;
  const syllabus = chapterProgress(DOMAIN_SUBJECTS[domain].flatMap((s) => chaptersFor(chapters, s)));
  const today = minutesOn(sessions, dayKey());
  const status = {
    '/short-notes': notes.length ? `${notes.length} saved so far` : 'From a lecture or PDF',
    '/formulas': 'Every formula, by chapter',
    '/space/lectures': 'Full courses on YouTube',
    '/space/teachers': 'Who to learn it from',
    '/space/questions': 'Practice sets and mock tests',
    '/mistakes': mistakes.length ? `${mistakes.length} to try again` : 'Nothing to fix',
    '/flashcards': due ? `${due} waiting today` : 'For quick revision',
    '/chapters': `${syllabus.learnt} of ${syllabus.total} learnt`,
    '/todo': open ? `${open} to do` : 'Nothing planned yet',
    '/pomodoro': today ? `${formatMinutes(today)} studied today` : 'Study without distractions',
    '/eisenhower': 'Sort what matters first',
  };

  return (
    <>
      <header className="sheet overflow-hidden mb-3 md:mb-5 md:grid md:grid-cols-[2fr_3fr] md:items-center">
        <h1 className="px-6 py-5 md:pl-9 lg:pl-11 text-[1.75rem] lg:text-[2.5rem] font-bold">{QUESTION[pathname]}</h1>
        <Photo name={section.to.slice(1)} className="w-full h-40 sm:h-52 lg:h-60" />
      </header>
      <ul className="grid grid-cols-2 gap-3 md:gap-5">
        {section.items.map(({ to, label, tone, Art }) => (
          <li key={to}><Way to={to} title={label} text={status[to]} tone={tone} Art={Art} wide /></li>
        ))}
        {pathname === '/practice' && <li><Way onClick={openChat} title={ASK.label} text="Type it or send a photo" tone={ASK.tone} Art={ASK.Art} wide /></li>}
      </ul>
    </>
  );
};

export default Hub;
