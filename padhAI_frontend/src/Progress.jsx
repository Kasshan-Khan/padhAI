import { Link } from 'react-router-dom';
import Icon from './components/Icon';
import StudyGrid from './components/StudyGrid';
import { EmptyState, PageHeader } from './components/ui';
import { DOMAIN_SUBJECTS, SUBJECTS } from './data/subjects';
import { askBanku } from './lib/chat';
import { addDays, formatMinutes } from './lib/dates';
import { accuracyBySubject, activeDays, DEFAULT_SETTINGS, EMPTY, streak } from './lib/progress';
import { useSession } from './lib/session';
import { longestStreak, splitMixed, studyDays, thisMonday, topicAccuracy, weekTotals } from './lib/stats';
import { useStore } from './lib/store';

const percent = (part, whole) => Math.round((part / whole) * 100);

const Figure = ({ label, value, note }) => (
  <div className="px-5 py-4 sm:py-5">
    <p className="muted">{label}</p>
    <p className="font-bold text-3xl sm:text-4xl tabular-nums leading-tight">{value}</p>
    <p className="muted text-[0.95rem] mt-0.5">{note}</p>
  </div>
);

const TopicRow = ({ topic, children }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
    <span className="flex-1 min-w-[10rem]">
      <span className="block font-semibold text-lg leading-snug break-words">{topic.topic}</span>
      <span className="muted">{SUBJECTS[topic.subject]}, {topic.right} of {topic.answered} right</span>
    </span>
    {children}
  </li>
);

const Progress = () => {
  const { domain } = useSession();
  const [sessions] = useStore('sessions', EMPTY);
  const [attempts] = useStore('attempts', EMPTY);
  const [decks] = useStore('decks', EMPTY);
  const [settings] = useStore('settings', DEFAULT_SETTINGS);
  const goal = settings.dailyGoal || DEFAULT_SETTINGS.dailyGoal;

  const log = { sessions, attempts, decks };
  const days = activeDays(log);
  if (days.size === 0) {
    return (
      <>
        <PageHeader title="Progress">Your study days, scores and weak topics in one place.</PageHeader>
        <EmptyState title="Nothing to show yet" action={<Link to="/space/questions" className="btn btn-primary">Practise 10 questions</Link>}>
          Focus with the timer, practise questions or review flashcards, and this page fills up.
        </EmptyState>
      </>
    );
  }

  const monday = thisMonday();
  const now = weekTotals(log, monday);
  const before = weekTotals(log, addDays(monday, -7));
  const subjects = DOMAIN_SUBJECTS[domain];
  const accuracy = accuracyBySubject(splitMixed(attempts).filter((a) => subjects.includes(a.subject)));
  const topics = topicAccuracy(attempts, subjects);
  const weak = topics.filter((t) => t.right / t.answered < 0.7).slice(0, 6);
  const strong = topics.filter((t) => t.right / t.answered >= 0.8).reverse().slice(0, 6);
  const best = longestStreak(days);

  const askForPlan = () => askBanku(`My weakest topics right now:\n${weak.map((t) => `- ${t.topic} (${SUBJECTS[t.subject]}): ${t.right} of ${t.answered} right`).join('\n')}\n\nMake me a short plan to fix these in one week.`);

  return (
    <>
      <PageHeader title="Progress">Your study days, scores and weak topics in one place.</PageHeader>

      <section className="sheet grid grid-cols-2 lg:grid-cols-4 mb-5 [&>*]:border-base-300 [&>*:nth-child(even)]:border-l lg:[&>*:nth-child(3)]:border-l [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-t-0" aria-label="This week">
        <Figure label="Focus this week" value={formatMinutes(now.minutes)} note={`${formatMinutes(before.minutes)} last week`} />
        <Figure label="Questions this week" value={now.questions} note={`${before.questions} last week`} />
        <Figure label="Right this week" value={now.questions ? `${percent(now.right, now.questions)}%` : 'None yet'} note={before.questions ? `${percent(before.right, before.questions)}% last week` : 'No sets last week'} />
        <Figure label="Longest streak" value={`${best} ${best === 1 ? 'day' : 'days'}`} note={`${streak(days)} now, ${days.size} study days in all`} />
      </section>

      <section className="sheet p-5 sm:p-6 mb-5">
        <StudyGrid days={studyDays(log, 26)} goal={goal} />
      </section>

      <div className="grid xl:grid-cols-[1fr_21rem] gap-5 items-start">
        <section className="sheet p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Topics to work on</h2>
            {weak.length > 0 && <button className="btn btn-sm btn-outline" onClick={askForPlan}><Icon name="spark" size={16} /> Ask Banku for a plan</button>}
          </div>
          {weak.length ? (
            <ul className="divide-y divide-base-300 mt-2">
              {weak.map((t) => (
                <TopicRow key={t.key} topic={t}>
                  <Link className="btn btn-sm btn-primary" to={`/space/questions?subject=${t.subject}&topic=${encodeURIComponent(t.topic)}`}>Practise</Link>
                </TopicRow>
              ))}
            </ul>
          ) : (
            <p className="muted mt-2">{topics.length ? 'No weak topics right now. Every topic you have practised is at 70% or more.' : 'Answer at least three questions on a topic and it will be judged here.'}</p>
          )}
          {strong.length > 0 && (
            <>
              <h2 className="text-xl font-bold mt-8">Going well</h2>
              <ul className="divide-y divide-base-300 mt-2">
                {strong.map((t) => <TopicRow key={t.key} topic={t}><span className="font-display font-bold text-xl tabular-nums">{percent(t.right, t.answered)}%</span></TopicRow>)}
              </ul>
            </>
          )}
        </section>

        <section className="sheet p-5 sm:p-6">
          <h2 className="text-xl font-bold mb-3">Accuracy by subject</h2>
          {accuracy.length ? (
            <ul className="space-y-3.5">
              {accuracy.map((row) => (
                <li key={row.subject}>
                  <p className="flex justify-between gap-3"><span>{SUBJECTS[row.subject]}</span><span className="tabular-nums"><strong>{percent(row.score, row.total)}%</strong> <span className="muted">of {row.total}</span></span></p>
                  <div className="h-3 rounded-full bg-base-300 mt-1"><div className="h-full rounded-full bg-primary" style={{ width: `${percent(row.score, row.total)}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Finish a practice set and your score for each subject shows here.</p>
          )}
        </section>
      </div>
    </>
  );
};

export default Progress;
