import { useCallback, useEffect, useRef, useState } from 'react';
import { mathText } from '../lib/mathText';
import { Hills, HillsSmall } from './Art';
import Icon from './Icon';
import { askAboutQuestion } from '../lib/chat';
import { recordResults } from '../lib/mistakes';
import { EMPTY } from '../lib/progress';
import { topicParts } from '../lib/stats';
import { setStore, uid } from '../lib/store';
import { clock } from '../lib/timer';

const LETTERS = ['A', 'B', 'C', 'D'];
const SECONDS_PER_QUESTION = 90;

const bubbleClass = (q, i, chosen, revealed) => {
  if (revealed && i === q.answer) return 'bubble-right';
  if (revealed && i === chosen) return 'bubble-wrong';
  if (i === chosen) return 'bubble-filled';
  return '';
};


// One block for each question. Tap a block to go to it.
const Track = ({ questions, answers, current, onJump }) => (
  <ol className="flex gap-1 sm:gap-1.5 mb-6">
    {questions.map((q, i) => {
      const state = answers[i] === undefined ? (i === current ? 'bg-primary' : 'bg-base-300') : answers[i] === q.answer ? 'bg-success' : 'bg-error';
      return (
        <li key={i} className="flex-1">
          <button type="button" onClick={() => onJump(i)} className="block w-full py-2" aria-current={i === current ? 'step' : undefined} aria-label={`Question ${i + 1}, ${answers[i] === undefined ? 'not answered' : answers[i] === q.answer ? 'right' : 'wrong'}`}>
            <span className={`block rounded-full transition-all ${state} ${i === current ? 'h-3.5' : 'h-2'}`} />
          </button>
        </li>
      );
    })}
  </ol>
);

// The answer sheet: every question as a row of four bubbles, like the printed one
const AnswerSheet = ({ questions, answers, current, flagged, revealed, onJump }) => (
  <div className="sheet p-4">
    <h2 className="text-lg font-bold mb-3">Answer sheet</h2>
    <ol className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-1 gap-x-4 gap-y-1" style={{ '--bubble': '1.35rem' }}>
      {questions.map((q, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => onJump(i)}
            aria-current={i === current ? 'step' : undefined}
            aria-label={`Question ${i + 1}, ${answers[i] === undefined ? 'not answered' : `answered ${LETTERS[answers[i]]}`}${flagged.has(i) ? ', marked for review' : ''}`}
            className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 ${i === current ? 'bg-primary/15' : 'hover:bg-base-300/50'}`}
          >
            <span className="w-6 text-right font-display font-semibold tabular-nums">{i + 1}</span>
            <span className="flex gap-1.5">
              {q.options.map((_, o) => (
                <span key={o} className={`bubble ${bubbleClass(q, o, answers[i], revealed(i))}`}>{LETTERS[o]}</span>
              ))}
            </span>
            {flagged.has(i) && <Icon name="flag" size={16} className="text-accent ml-auto" />}
          </button>
        </li>
      ))}
    </ol>
  </div>
);

export const QuestionReview = ({ q, chosen, number }) => (
  <article className="sheet p-5 sm:p-6">
    <h3 className="text-xl font-semibold leading-snug">{number ? `${number}. ` : ''}{mathText(q.question)}</h3>
    <ul className="mt-4 space-y-2">
      {q.options.map((option, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className={`bubble ${bubbleClass(q, i, chosen, true)}`}>{LETTERS[i]}</span>
          <span className={i === q.answer ? 'font-semibold' : ''}>
            {mathText(option)}
            {i === q.answer && <span className="text-success"> (right answer)</span>}
            {i === chosen && i !== q.answer && <span className="text-error font-semibold"> (your answer)</span>}
          </span>
        </li>
      ))}
    </ul>
    {q.explanation && <p className="mt-4 rounded-2xl bg-base-100 px-4 py-3">{mathText(q.explanation)}</p>}
    <button className="btn btn-sm btn-ghost mt-3 -ml-2" onClick={() => askAboutQuestion(q, chosen)}><Icon name="spark" size={17} /> Ask Banku to explain</button>
  </article>
);

const Result = ({ questions, answers, seconds, mode, onRetry, onExit }) => {
  const right = questions.filter((q, i) => answers[i] === q.answer).length;
  const skipped = questions.filter((_, i) => answers[i] === undefined).length;
  const wrong = questions.length - right - skipped;
  const percent = Math.round((right / questions.length) * 100);
  const sun = { progress: percent / 100, label: `${percent}%`, goal: 'Full marks' };
  const [onlyWrong, setOnlyWrong] = useState(right < questions.length);
  const shown = questions.map((q, i) => ({ q, i })).filter(({ q, i }) => !onlyWrong || answers[i] !== q.answer);

  return (
    <div className="max-w-4xl mx-auto">
      <section className="scene md:min-h-[21rem]">
        <Hills {...sun} />
        <div className="relative px-6 pt-6 md:pl-11 md:pr-0 md:pt-10 md:pb-24 md:max-w-[25rem]">
          <h1 className="text-4xl md:text-5xl font-bold">{right} of {questions.length} right</h1>
          <p className="mt-2 text-lg leading-snug">
            {percent === 100 ? 'Full marks. Try a harder set next.' : percent >= 70 ? 'Well done. Look at the ones you missed.' : 'Good to find these now. Read the reasons, then try again.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={onRetry}><Icon name="reset" /> Try again</button>
            <button className="btn btn-outline" onClick={onExit}>Done</button>
          </div>
        </div>
        <HillsSmall {...sun} />
      </section>
      <dl className="flex flex-wrap gap-x-12 gap-y-3 mt-6 px-1">
        {[
          mode === 'test' && ['Marks', `${right * 4 - wrong} / ${questions.length * 4}`],
          ['Wrong', wrong],
          ['Skipped', skipped],
          ['Time', clock(seconds)],
        ].filter(Boolean).map(([label, value]) => (
          <div key={label}>
            <dt className="muted">{label}</dt>
            <dd className="font-display font-bold text-3xl tabular-nums leading-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-9 mb-4">
        <h2 className="text-2xl font-bold">Review</h2>
        {right > 0 && right < questions.length && (
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            Only the ones I missed
          </label>
        )}
      </div>
      {wrong > 0 && <p className="muted mb-4">{wrong === 1 ? 'The wrong one is' : `The ${wrong} wrong ones are`} saved in your mistake book.</p>}
      <div className="space-y-4">
        {shown.map(({ q, i }) => <QuestionReview key={i} q={q} chosen={answers[i]} number={i + 1} />)}
      </div>
    </div>
  );
};

const Quiz = ({ title, subject, questions, mode = 'practice', onExit, onRetry }) => {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState(() => new Set());
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const saved = useRef(false);
  const test = mode === 'test';
  const limit = questions.length * SECONDS_PER_QUESTION;
  const q = questions[current];
  const revealed = useCallback((i) => !test && answers[i] !== undefined, [test, answers]);
  const answeredCount = Object.keys(answers).length;
  const last = current === questions.length - 1;

  useEffect(() => {
    if (finished) return undefined;
    const started = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(id);
  }, [finished]);

  // Hides the links to the other tools while you answer
  useEffect(() => {
    if (finished) return undefined;
    document.body.classList.add('in-quiz');
    return () => document.body.classList.remove('in-quiz');
  }, [finished]);

  const finish = useCallback(() => {
    if (saved.current) return;
    saved.current = true;
    setFinished(true);
    window.scrollTo(0, 0);
    if (!Object.keys(answers).length) return;
    const score = questions.filter((item, i) => answers[i] === item.answer).length;
    recordResults(questions, answers);
    setStore('seen', (old) => {
      const next = { ...old };
      questions.forEach((item, i) => { if (item.id && answers[i] !== undefined) next[item.id] = (next[item.id] || 0) + 1; });
      return next;
    }, {});
    setStore('attempts', (list) => [...list, { id: uid(), at: Date.now(), subject, title, score, total: questions.length, seconds, mode, parts: topicParts(questions, answers) }].slice(-500), EMPTY);
  }, [answers, questions, seconds, subject, title, mode]);

  const timeUp = test && seconds >= limit;
  useEffect(() => {
    if (!timeUp || finished) return undefined;
    const id = setTimeout(finish, 0);
    return () => clearTimeout(id);
  }, [timeUp, finished, finish]);

  const choose = useCallback((option) => {
    if (finished || revealed(current)) return;
    setAnswers((prev) => {
      if (test && prev[current] === option) {
        const next = { ...prev };
        delete next[current]; // tapping a filled bubble again clears it
        return next;
      }
      return { ...prev, [current]: option };
    });
  }, [current, finished, revealed, test]);

  const move = useCallback((step) => setCurrent((i) => Math.min(questions.length - 1, Math.max(0, i + step))), [questions.length]);

  useEffect(() => {
    if (finished) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      const option = '1234'.indexOf(e.key) !== -1 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && option >= 0 && option < questions[current].options.length) choose(option);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose, move, finished, questions, current]);

  if (finished) {
    return <Result questions={questions} answers={answers} seconds={test ? Math.min(seconds, limit) : seconds} mode={mode} onRetry={onRetry} onExit={onExit} />;
  }

  const left = limit - seconds;
  const isRevealed = revealed(current);
  const gotItRight = answers[current] === q.answer;

  return (
    <div>
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${test ? 'mb-5' : 'mb-2'}`}>
        <button className="btn btn-ghost btn-sm -ml-3" onClick={onExit}><Icon name="back" size={18} /> Leave</button>
        <h1 className="text-xl font-bold flex-1 min-w-[10rem]">{title}</h1>
        <p className={`timer-digits text-2xl ${test && left < 60 ? 'text-error' : ''}`} aria-label={test ? 'Time left' : 'Time taken'}>{clock(test ? left : seconds)}</p>
      </div>

      {!test && <Track questions={questions} answers={answers} current={current} onJump={setCurrent} />}

      <div className={test ? 'grid xl:grid-cols-[1fr_17rem] gap-5 items-start' : 'max-w-3xl mx-auto'}>
        <div>
          <section className="sheet p-5 sm:p-8" key={current}>
            <div className="flex justify-between gap-4 muted mb-3">
              <p>Question {current + 1} of {questions.length}{q.topic ? `, ${q.topic}` : ''}</p>
              <button
                type="button"
                className={`flex items-center gap-1.5 font-semibold ${flagged.has(current) ? 'text-accent' : 'hover:text-base-content'}`}
                aria-pressed={flagged.has(current)}
                onClick={() => setFlagged((set) => {
                  const next = new Set(set);
                  if (!next.delete(current)) next.add(current);
                  return next;
                })}
              >
                <Icon name="flag" size={17} /> {flagged.has(current) ? 'Marked' : 'Mark'}
              </button>
            </div>
            <h2 className="text-[1.375rem] sm:text-[1.625rem] font-semibold leading-snug">{mathText(q.question)}</h2>

            <div className="mt-6 space-y-3.5" role="radiogroup" aria-label="Options">
              {q.options.map((option, i) => {
                const chosen = answers[current] === i;
                const right = isRevealed && i === q.answer;
                const wrong = isRevealed && chosen && !right;
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={isRevealed}
                    onClick={() => choose(i)}
                    className={`option w-full gap-4 px-4 py-3 ${right ? 'option-right' : wrong ? 'option-wrong' : chosen ? 'option-chosen' : ''}`}
                  >
                    <span className={`bubble ${bubbleClass(q, i, answers[current], isRevealed)} ${chosen || right ? 'animate-fill-bubble' : ''}`} style={{ '--bubble': '2rem' }}>{LETTERS[i]}</span>
                    <span className="text-lg flex-1">{mathText(option)}</span>
                    {right && <Icon name="check" className="text-success" />}
                    {wrong && <Icon name="close" className="text-error" />}
                  </button>
                );
              })}
            </div>

            <div aria-live="polite">
              {isRevealed && (
                <div className={`mt-6 rounded-2xl px-5 py-4 flex gap-4 animate-fade-in-up ${gotItRight ? 'bg-success/15' : 'bg-error/10'}`}>
                  <Icon name={gotItRight ? 'check' : 'close'} size={26} strokeWidth={2.6} className={`shrink-0 mt-0.5 ${gotItRight ? 'text-success' : 'text-error'}`} />
                  <div>
                    <p className={`font-bold text-xl ${gotItRight ? 'text-success' : 'text-error'}`}>{gotItRight ? 'Right' : `Not quite. The answer is ${LETTERS[q.answer]}.`}</p>
                    {q.explanation && <p className="mt-0.5">{mathText(q.explanation)}</p>}
                    <button className="btn btn-sm btn-ghost mt-1.5 -ml-3" onClick={() => askAboutQuestion(q, answers[current])}><Icon name="spark" size={17} /> Ask Banku to explain</button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <div className="flex justify-between gap-3 mt-7">
            <button className="btn btn-outline" disabled={current === 0} onClick={() => move(-1)}>Previous</button>
            {last ? (
              <button className="btn btn-primary" onClick={finish}>{test ? 'Submit test' : 'See result'}</button>
            ) : (
              <button className="btn btn-primary" onClick={() => move(1)}>Next <Icon name="arrow" size={18} /></button>
            )}
          </div>
        </div>

        <aside className={`space-y-3 ${test ? 'xl:sticky xl:top-8' : 'mt-6'}`}>
          {test && <AnswerSheet questions={questions} answers={answers} current={current} flagged={flagged} revealed={revealed} onJump={setCurrent} />}
          <p className="muted text-[0.95rem] px-1">
            {answeredCount} of {questions.length} answered.
            <span className="hidden lg:inline"> Keys: A to D to answer, arrows to move.</span>
          </p>
          {!last && answeredCount > 0 && (
            <button className="btn btn-sm btn-ghost underline underline-offset-4" onClick={finish}>{test ? 'Submit now' : 'Finish now'}</button>
          )}
        </aside>
      </div>
    </div>
  );
};

export default Quiz;
