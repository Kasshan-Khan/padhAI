import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Hills, HillsSmall } from './components/Art';
import Icon from './components/Icon';
import Way from './components/Way';
import { DOMAIN_SUBJECTS } from './data/subjects';
import { chaptersFor, NO_CHAPTERS } from './lib/chapters';
import { dayKey, daysBetween, formatMinutes } from './lib/dates';
import { ASK, openChat, pageAt } from './lib/nav';
import { nextSteps } from './lib/next';
import { activeDays, DEFAULT_SETTINGS, dueCards, EMPTY, minutesOn, streak } from './lib/progress';
import { useSession } from './lib/session';
import { topicAccuracy } from './lib/stats';
import { useStore } from './lib/store';
import { clock, startTimer, useTimer } from './lib/timer';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
};

// Today: one thing to do next, then four ways to study
const Dashboard = () => {
  const navigate = useNavigate();
  const { user, domain } = useSession();
  const timer = useTimer();
  const [tasks] = useStore('tasks', EMPTY);
  const [sessions] = useStore('sessions', EMPTY);
  const [attempts] = useStore('attempts', EMPTY);
  const [decks] = useStore('decks', EMPTY);
  const [mistakes] = useStore('mistakes', EMPTY);
  const [notes] = useStore('notes', EMPTY);
  const [chapters] = useStore('chapters', NO_CHAPTERS);
  const [saved] = useStore('settings', DEFAULT_SETTINGS);
  const [turn, setTurn] = useState(0);
  const { dailyGoal: goal, examDate, examName } = { ...DEFAULT_SETTINGS, ...saved };

  const today = dayKey();
  const subjects = DOMAIN_SUBJECTS[domain];
  const minutes = minutesOn(sessions, today);
  const run = streak(activeDays({ sessions, attempts, decks }));
  const countdown = examDate ? daysBetween(today, examDate) : null;
  const dueDecks = decks.map((d) => ({ id: d.id, title: d.title, count: dueCards(d).length })).filter((d) => d.count).sort((a, b) => b.count - a.count);
  const cards = dueDecks.reduce((sum, d) => sum + d.count, 0);

  const steps = nextSteps({
    tasks, domain,
    due: dueDecks[0],
    weak: topicAccuracy(attempts, subjects).find((t) => t.right / t.answered < 0.7),
    mistakes: mistakes.length,
    stale: subjects.flatMap((s) => chaptersFor(chapters, s)).filter((c) => c.stale).sort((a, b) => a.last.localeCompare(b.last))[0],
    notes: notes.length,
  });
  const running = timer.status !== 'idle' && timer.status !== 'done';
  const step = running
    ? { title: timer.phase === 'focus' ? timer.task || 'Your focus session' : 'Take your break', note: `${clock(timer.left)} left on the timer.`, to: '/pomodoro' }
    : steps[turn % steps.length];
  const go = () => {
    if (step.task) startTimer({ task: step.task });
    navigate(step.to || '/pomodoro');
  };

  const progress = Math.min(1, minutes / goal);
  const sun = { progress, label: progress >= 1 ? 'Goal reached' : `${formatMinutes(minutes)} studied`, goal: `Goal ${formatMinutes(goal)}` };
  const ways = [
    { ...pageAt('/short-notes'), title: 'Make notes', text: 'From a lecture or PDF' },
    { ...pageAt('/space/questions'), title: 'Practise', text: 'Questions with answers' },
    { ...pageAt('/flashcards'), title: 'Revise', text: cards ? `${cards} ${cards === 1 ? 'flashcard' : 'flashcards'} waiting` : 'With flashcards' },
    { ...ASK, title: ASK.label, text: 'Type it or send a photo', onClick: openChat },
  ];

  return (
    <>
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 mb-5">
        <h1 className="text-[1.75rem] md:text-4xl font-bold">{greeting()}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
        <p className="flex flex-wrap gap-x-7 muted [&_b]:text-base-content">
          {countdown > 0 && <span><b>{countdown} {countdown === 1 ? 'day' : 'days'}</b> to {examName || 'your exam'}</span>}
          {countdown === 0 && <span><b>{examName || 'Your exam'}</b> is today</span>}
          {(countdown === null || countdown < 0) && <Link to="/settings" className="underline underline-offset-4">Add your exam date</Link>}
          {run > 1 && <span><b>{run} days</b> in a row</span>}
        </p>
      </header>

      <section className="scene md:min-h-[23rem]" aria-label="What to do next">
        <Hills {...sun} />
        <div className="relative px-6 pt-6 md:pl-12 md:pr-0 md:pt-11 md:pb-[5.5rem] md:max-w-[28rem] xl:max-w-[33rem]" aria-live="polite">
          <p className="text-lg font-semibold">{running ? 'You are in a session' : 'Do this next'}</p>
          <h2 className="mt-1.5 mb-2 pb-1 text-[2.125rem] md:text-[2.875rem] font-bold leading-[1.06] tracking-[-0.01em] line-clamp-3 [overflow-wrap:anywhere]">{step.title}</h2>
          <p className="text-lg muted">{step.note}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5">
            <button type="button" className="btn btn-primary btn-lg" onClick={go}><Icon name={running ? 'timer' : 'play'} size={18} strokeWidth={2.4} />{running ? 'Open timer' : 'Start'}</button>
            {!running && steps.length > 1 && <button type="button" className="link-line py-2.5 px-1" onClick={() => setTurn(turn + 1)}>Something else</button>}
          </div>
        </div>
        <HillsSmall {...sun} />
        <p className="sr-only">{progress >= 1 ? 'You reached your focus goal for today.' : `Focus today: ${formatMinutes(minutes)} of ${formatMinutes(goal)}.`}</p>
      </section>

      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 mt-3 md:mt-5">
        {ways.map((way) => <li key={way.title}><Way {...way} /></li>)}
      </ul>
    </>
  );
};

export default Dashboard;
