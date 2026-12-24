import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Hills, HillsSmall } from './components/Art';
import Icon from './components/Icon';
import Photo from './components/Photo';
import Row from './components/Row';
import Navbar from './components/navbar';
import Way from './components/Way';
import { Wordmark } from './components/Brand';
import { ASK, openChat, pageAt } from './lib/nav';
import { DOMAINS, useSession } from './lib/session';
import { DOMAIN_SUBJECTS, SUBJECTS } from './data/subjects';
import banku from './assets/brand/banku.webp';

const examsWith = (subject) => Object.keys(DOMAINS).filter((d) => DOMAIN_SUBJECTS[d].includes(subject)).map((d) => DOMAINS[d].label).join(' and ');

const LETTERS = ['A', 'B', 'C', 'D'];
const SAMPLE = [
  {
    subject: 'PHYSICS',
    question: 'A particle moves in a circle of radius R with constant speed v. The work done by the centripetal force in one complete revolution is:',
    options: ['2πRv', 'mv²/R', '0', 'mv²'],
    answer: 2,
    explanation: 'The centripetal force is always perpendicular to the velocity, so it does no work.',
  },
  {
    subject: 'BIOLOGY',
    question: 'The oxygen released in photosynthesis comes from:',
    options: ['Carbon dioxide', 'Water', 'Glucose', 'Chlorophyll'],
    answer: 1,
    explanation: 'Photolysis of water in photosystem II releases oxygen.',
  },
  {
    subject: 'DSA',
    question: 'The time complexity of binary search is:',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    answer: 1,
    explanation: 'Each comparison halves the part left to search.',
  },
];

// A working slice of the product: three real questions on an answer sheet
const TryIt = ({ loggedIn, index, setIndex }) => {
  const [answers, setAnswers] = useState({});
  const q = SAMPLE[index];
  const chosen = answers[index];
  const answered = chosen !== undefined;
  const right = chosen === q.answer;
  const score = SAMPLE.filter((s, i) => answers[i] === s.answer).length;
  const allDone = Object.keys(answers).length === SAMPLE.length;

  return (
    <div className="sheet p-5 sm:p-8">
      <div className="flex items-center gap-4 mb-4">
        <p className="font-display font-bold text-lg flex-1">Question {index + 1} of 3</p>
        <div className="flex gap-1.5" style={{ '--bubble': '1.6rem' }}>
          {SAMPLE.map((s, i) => (
            <button key={s.question} type="button" onClick={() => setIndex(i)} aria-label={`Question ${i + 1}`} aria-current={i === index} className={`bubble ${answers[i] === undefined ? (i === index ? 'border-primary border-2 text-primary' : '') : answers[i] === s.answer ? 'bubble-right' : 'bubble-wrong'}`}>{i + 1}</button>
          ))}
        </div>
      </div>
      <p className="text-xl sm:text-2xl font-semibold leading-snug font-display">{q.question}</p>
      <div className="mt-4 grid gap-3">
        {q.options.map((option, i) => {
          const isRight = answered && i === q.answer;
          const isWrong = answered && i === chosen && !right;
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => setAnswers({ ...answers, [index]: i })}
              className={`option gap-3.5 px-3.5 py-2 text-lg ${isRight ? 'option-right' : isWrong ? 'option-wrong' : ''}`}
            >
              <span className={`bubble ${isRight ? 'bubble-right animate-fill-bubble' : isWrong ? 'bubble-wrong animate-fill-bubble' : ''}`}>{LETTERS[i]}</span>
              {option}
            </button>
          );
        })}
      </div>
      <div className="min-h-[5.6rem] mt-4" aria-live="polite">
        {answered ? (
          <div className="animate-fade-in-up">
            <p><strong>{right ? 'Right.' : `The answer is ${LETTERS[q.answer]}.`}</strong> {q.explanation}</p>
            {allDone ? (
              <p className="mt-2 font-semibold">{score} of 3. <Link to={loggedIn ? '/space/questions' : '/signup'} className="underline underline-offset-4">{loggedIn ? 'Keep going' : 'Sign up to keep going'}</Link></p>
            ) : (
              <button type="button" className="btn btn-sm btn-primary mt-2.5" onClick={() => setIndex(SAMPLE.findIndex((_, i) => answers[i] === undefined))}>Next question</button>
            )}
          </div>
        ) : (
          <p className="muted">Pick one to see the answer and the reason.</p>
        )}
      </div>
    </div>
  );
};

const WAYS = [
  { ...pageAt('/short-notes'), title: 'Make notes', text: 'From any lecture link or PDF' },
  { ...pageAt('/space/questions'), title: 'Practise', text: 'With the reason for every answer' },
  { ...pageAt('/flashcards'), title: 'Revise', text: 'Flashcards made from your notes' },
  { ...ASK, title: ASK.label, text: 'Send a photo, see how to solve it' },
];

const Home = () => {
  const { loggedIn } = useSession();
  const [index, setIndex] = useState(0);
  const start = loggedIn ? '/dashboard' : '/signup';

  return (
    <>
      <Navbar />
      <main className="page">
        <section className="scene md:min-h-[33rem] md:flex md:items-start">
          <Hills progress={0.9} />
          <div className="relative px-6 pt-8 md:pl-14 md:pr-0 md:pt-16 md:pb-28 md:max-w-[26rem] lg:max-w-[46rem]">
            <h1 className="text-[clamp(2rem,10.6vw,2.75rem)] lg:text-[3.25rem] xl:text-[4rem] font-bold leading-[1.02] tracking-[-0.015em]"><span className="lg:block">Stop reading.</span> <span className="lg:block">Start understanding.</span></h1>
            <p className="mt-4 text-lg lg:text-xl max-w-md">Turn any lecture or chapter into notes, flashcards and questions. For JEE, NEET and engineering.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to={start} className="btn btn-primary btn-lg">{loggedIn ? 'Open padhAI' : 'Start for free'}</Link>
              <a href="#try" className="link-line py-2">Try a question</a>
            </div>
          </div>
          <HillsSmall progress={0.55} />
        </section>

        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 mt-3 md:mt-5">
          {WAYS.map((way) => <li key={way.title}><Way {...way} to={!loggedIn ? start : way.to} onClick={openChat} /></li>)}
        </ul>

        <section id="try" className="scroll-mt-6 pt-20 lg:pt-28 grid lg:grid-cols-[1fr_1.25fr] gap-x-16 gap-y-7 items-center">
          <div>
            <h2 className="text-4xl lg:text-5xl font-bold">Try one right now</h2>
            <p className="mt-3 text-lg muted max-w-sm">Three real questions. You see the reason as soon as you answer.</p>
            <Photo name={SAMPLE[index].subject} className="hidden lg:block w-80 mt-8 rounded-card aspect-[3/2]" />
          </div>
          <TryIt loggedIn={loggedIn} index={index} setIndex={setIndex} />
        </section>

        <section className="pt-20 lg:pt-28 grid lg:grid-cols-[1.25fr_1fr] gap-x-16 gap-y-7 items-center">
          <div className="lg:order-2">
            <h2 className="text-4xl lg:text-5xl font-bold">Stuck? Send a photo</h2>
            <p className="mt-3 text-lg muted max-w-sm">Banku, your AI tutor, solves it with you step by step.</p>
            {loggedIn
              ? <button type="button" className="btn btn-outline mt-5" onClick={openChat}><Icon name="camera" size={19} /> Ask a doubt</button>
              : <Link to="/signup" className="btn btn-outline mt-5"><Icon name="camera" size={19} /> Ask a doubt</Link>}
          </div>
          <div className="bg-sage rounded-card p-4 sm:p-7 space-y-3">
            <div className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-[5px] bg-primary p-2.5">
              <div className="rounded-[10px] bg-[#fffdf5] text-[#1c2a21] px-4 py-3 font-serif lining-nums leading-snug">
                <p>14. A 5 kg block is pulled along a floor by a 20 N horizontal force. Friction is 5 N. The acceleration is</p>
                <p className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5"><span>(a) 1 m/s²</span><span>(b) 3 m/s²</span><span>(c) 4 m/s²</span><span>(d) 5 m/s²</span></p>
              </div>
            </div>
            <div className="md w-fit max-w-[92%] rounded-2xl rounded-bl-[5px] bg-base-100 px-4 py-3">
              <ol>
                <li>Friction acts against the pull, so the net force is <code>20 − 5 = 15 N</code></li>
                <li>From the second law, <code>a = F/m = 15/5</code></li>
              </ol>
              <p><strong>The answer is (b), 3 m/s².</strong></p>
            </div>
          </div>
        </section>

        <section className="pt-20 lg:pt-28">
          <Row label="subjects" title={<h2 className="text-4xl lg:text-5xl font-bold">Made for your exam</h2>}>
            {Object.entries(SUBJECTS).map(([key, name]) => (
              <li key={key} className="w-[72%] sm:w-72">
                <Photo name={key} className="w-full aspect-[4/5] rounded-card" />
                <h3 className="text-2xl font-bold mt-3 leading-tight">{name}</h3>
                <p className="muted">{examsWith(key)}</p>
              </li>
            ))}
          </Row>
        </section>

        <section className="mt-20 lg:mt-28 rounded-card bg-primary text-primary-content px-6 sm:px-12 pt-10 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6">
          <div className="sm:pb-11 text-center sm:text-left">
            <h2 className="text-4xl lg:text-5xl font-bold">Your next chapter is waiting</h2>
            <Link to={start} className="btn btn-lg mt-6 border-0 bg-base-100 text-base-content hover:bg-base-200">{loggedIn ? 'Open padhAI' : 'Create a free account'}</Link>
          </div>
          <img src={banku} alt="Banku the monkey, waving you in" width="477" height="640" loading="lazy" className="h-48 w-auto" />
        </section>
      </main>

      <footer className="page pt-8 pb-28 sm:pb-8 sm:pr-28 min-[1400px]:pr-8 flex flex-wrap items-center justify-between gap-4">
        <Wordmark className="h-8" />
        <nav className="flex gap-6 font-semibold" aria-label="Footer">
          {loggedIn ? (
            <Link to="/dashboard" className="hover:underline underline-offset-4">Open padhAI</Link>
          ) : (
            <>
              <Link to="/login" className="hover:underline underline-offset-4">Log in</Link>
              <Link to="/signup" className="hover:underline underline-offset-4">Sign up</Link>
            </>
          )}
        </nav>
        <p className="muted">© {new Date().getFullYear()} padhAI</p>
      </footer>
    </>
  );
};

export default Home;
