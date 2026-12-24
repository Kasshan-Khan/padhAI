import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from './components/Icon';
import Photo from './components/Photo';
import Quiz from './components/Quiz';
import { Busy, ErrorNote, PageHeader, Segmented } from './components/ui';
import { pickQuestions, QUESTIONS } from './data/questions';
import { DOMAIN_SUBJECTS, SUBJECTS } from './data/subjects';
import { askAi } from './lib/ai';
import { accuracyBySubject, EMPTY } from './lib/progress';
import { useSession } from './lib/session';
import { splitMixed } from './lib/stats';
import { getStore, useStore } from './lib/store';
import { subjectStyle } from './lib/tiles';
import { useVisitState } from './lib/useVisit';

const MODES = [
  { value: 'practice', label: 'Practice' },
  { value: 'test', label: 'Mock test' },
];
const SET_SIZES = [10, 20, 30].map((value) => ({ value, label: String(value) }));
const DIFFICULTIES = ['easy', 'medium', 'hard'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

const Questions = () => {
  const { domain } = useSession();
  const subjects = DOMAIN_SUBJECTS[domain];
  const [attempts] = useStore('attempts', EMPTY);
  const [quiz, setQuiz] = useVisitState();
  const [mode, setMode] = useState('practice');
  const [params] = useSearchParams();
  const [subject, setSubject] = useState(params.get('subject') || subjects[0]);
  const [topic, setTopic] = useState((params.get('topic') || '').slice(0, 160));
  const [lastParams, setLastParams] = useState(params);
  if (params !== lastParams && params.get('topic') !== lastParams.get('topic')) { // opened from search while already here
    setLastParams(params);
    setSubject(params.get('subject') || subjects[0]);
    setTopic((params.get('topic') || '').slice(0, 160));
  }
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);
  const [size, setSize] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The same sum as on Today: a mixed set counts towards each of its subjects
  const accuracy = new Map(accuracyBySubject([...splitMixed(attempts), ...attempts.filter((a) => a.subject === 'MIXED')]).map((row) => [row.subject, row]));
  const activeSubject = subjects.includes(subject) ? subject : subjects[0];

  const start = (next) => {
    setQuiz({ ...next, key: Date.now() });
    window.scrollTo(0, 0);
  };

  const startBank = (key) =>
    start({ title: key === 'MIXED' ? 'Mixed practice' : SUBJECTS[key], subject: key, sections: (key === 'MIXED' ? subjects : [key]).map((s) => QUESTIONS[s]), count: size });

  const generate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await askAi('/quiz/generate', { subject: SUBJECTS[activeSubject], topic, difficulty, count });
      const questions = data.questions.map((q) => ({ ...q, subject: activeSubject, topic: topic.trim() }));
      start({ title: topic.trim(), subject: activeSubject, sections: [questions], count: questions.length });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (quiz) {
    return (
      <QuizSession
        key={quiz.key}
        quiz={quiz}
        mode={mode}
        onExit={() => setQuiz(null)}
        onRetry={() => start(quiz)}
      />
    );
  }

  return (
    <>
      <PageHeader title="Questions" actions={<Segmented label="Mode" options={MODES} value={mode} onChange={setMode} />}>
        {mode === 'practice' ? 'See the answer and the reason after each question.' : 'Timed at 90 seconds a question, +4 for right and −1 for wrong. Answers at the end.'}
      </PageHeader>

      <section aria-labelledby="bank">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 id="bank" className="text-2xl font-bold">Question bank</h2>
          <span className="flex items-center gap-2.5"><span className="muted" aria-hidden="true">Set of</span><Segmented label="Questions in a set" options={SET_SIZES} value={size} onChange={setSize} /></span>
        </div>
        <ul className="grid md:grid-cols-2 gap-3 md:gap-5">
          {[...subjects, 'MIXED'].map((key) => {
            const row = accuracy.get(key);
            const total = key === 'MIXED' ? null : QUESTIONS[key].length;
            return (
              <li key={key}>
                <button type="button" onClick={() => startBank(key)} className="tile press w-full flex items-center gap-4 lg:gap-5 text-left overflow-hidden pr-4 sm:pr-5" style={subjectStyle(key)}>
                  <Photo name={key} className="w-24 min-[380px]:w-28 sm:w-44 md:w-28 lg:w-44 h-24 lg:h-28 shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-2xl leading-tight">{key === 'MIXED' ? 'Mixed set' : SUBJECTS[key]}</span>
                    <span className="block text-lg leading-snug">
                      {row ? `${Math.round((row.score / row.total) * 100)}% right so far` : total ? `${total} questions` : 'A bit of everything'}
                    </span>
                  </span>
                  <span className="grid place-items-center w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full bg-base-100 text-base-content"><Icon name="play" size={24} /></span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-10">
        <section className="sheet p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Questions on any topic</h2>
          <p className="muted mt-1 mb-5">Banku writes a fresh set for you. AI can make mistakes, so check a surprising answer against your book.</p>
          <form onSubmit={generate} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text-strong" htmlFor="q-subject">Subject</label>
                <select id="q-subject" className="field" value={activeSubject} onChange={(e) => setSubject(e.target.value)}>
                  {subjects.map((s) => <option key={s} value={s}>{SUBJECTS[s]}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text-strong" htmlFor="q-count">Questions</label>
                <select id="q-count" className="field" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                  {[5, 10, 15].map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label-text-strong" htmlFor="q-topic">Topic</label>
              <input id="q-topic" className="field" placeholder={{ JEE: 'Rotational motion', NEET: 'Human reproduction', ENGINEERING: 'Binary trees' }[domain]} value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} required />
            </div>
            <Segmented label="Difficulty" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
            <ErrorNote>{error}</ErrorNote>
            <button className="btn btn-primary w-full" disabled={busy || !topic.trim()}>
              {busy ? <Busy>Writing questions</Busy> : <><Icon name="spark" /> Write my questions</>}
            </button>
          </form>
        </section>
      </div>

      {attempts.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold mb-3">Recent sets</h2>
          <ul className="sheet px-5 sm:px-6 divide-y divide-base-300">
            {attempts.slice(-6).reverse().map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-3">
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{a.title}</span>
                  <span className="muted">{new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}{a.mode === 'test' ? ', mock test' : ''}</span>
                </span>
                <span className="font-display font-bold text-xl tabular-nums">{a.score}/{a.total}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
};

const NONE_SEEN = {};

// A mixed set has the same number from each subject, one subject after the other, as in the exam
const pickSections = (sections, count, seen) => {
  const each = Math.floor(count / sections.length);
  const extra = count % sections.length;
  return sections.flatMap((list, i) => pickQuestions(list, each + (i < extra ? 1 : 0), seen));
};

const QuizSession = ({ quiz, mode, onExit, onRetry }) => {
  const [questions] = useState(() => pickSections(quiz.sections, quiz.count, getStore('seen', NONE_SEEN)));
  return <Quiz title={quiz.title} subject={quiz.subject} questions={questions} mode={mode} onExit={onExit} onRetry={onRetry} />;
};

export default Questions;
