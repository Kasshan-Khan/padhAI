import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './components/Icon';
import Quiz, { QuestionReview } from './components/Quiz';
import { EmptyState, PageHeader } from './components/ui';
import { pickQuestions } from './data/questions';
import { SUBJECTS } from './data/subjects';
import { EMPTY } from './lib/progress';
import { useStore } from './lib/store';
import { toast } from './lib/toast';
import { useVisitState } from './lib/useVisit';

const MistakeBook = () => {
  const [book, setBook] = useStore('mistakes', EMPTY);
  const [subject, setSubject] = useState('ALL');
  const [quiz, setQuiz] = useVisitState();

  const subjects = [...new Set(book.map((m) => m.subject))];
  const shown = subject === 'ALL' || !subjects.includes(subject) ? book : book.filter((m) => m.subject === subject);

  const practise = () => {
    window.scrollTo(0, 0);
    setQuiz({ key: Date.now(), questions: pickQuestions(shown, 15) });
  };

  if (quiz) {
    return <Quiz key={quiz.key} title="Mistake book" subject="MIXED" questions={quiz.questions} onExit={() => setQuiz(null)} onRetry={() => setQuiz({ ...quiz, key: Date.now() })} />;
  }

  const remove = (item) => {
    setBook((list) => list.filter((m) => m.id !== item.id));
    toast('Removed from your mistake book', { action: { label: 'Undo', run: () => setBook((list) => [item, ...list]) } });
  };

  const setNote = (id, note) => setBook((list) => list.map((m) => (m.id === id ? { ...m, note } : m)));

  return (
    <>
      <PageHeader title="Mistake book" actions={shown.length > 0 && <button className="btn btn-primary" onClick={practise}><Icon name="play" size={16} /> Practise {shown.length > 1 ? `these ${Math.min(15, shown.length)}` : 'this one'}</button>}>
        Every question you get wrong lands here. Answer it right in any set and it leaves.
      </PageHeader>

      {book.length === 0 ? (
        <EmptyState title="No mistakes waiting" action={<Link to="/space/questions" className="btn btn-primary">Practise questions</Link>}>
          Wrong answers from practice and mock tests will collect here.
        </EmptyState>
      ) : (
        <div className="max-w-3xl mx-auto">
          {subjects.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-5">
              {['ALL', ...subjects].map((key) => (
                <button key={key} onClick={() => setSubject(key)} aria-pressed={subject === key} className={`btn btn-sm ${subject === key ? 'btn-primary' : 'btn-outline'}`}>
                  {key === 'ALL' ? 'All' : SUBJECTS[key] || 'Other'} ({key === 'ALL' ? book.length : book.filter((m) => m.subject === key).length})
                </button>
              ))}
            </div>
          )}
          <div className="space-y-8">
            {shown.map((m) => (
              <div key={m.id}>
                <QuestionReview q={m} chosen={m.chosen} />
                <div className="flex flex-wrap items-center gap-3 mt-4 px-1">
                  <input className="field flex-1 min-w-[12rem] py-1.5" placeholder="Why did you miss it? Leave yourself a note" aria-label="Note to yourself" defaultValue={m.note} onBlur={(e) => e.target.value !== m.note && setNote(m.id, e.target.value)} />
                  {m.times > 1 && <span className="font-semibold text-error">Missed {m.times} times</span>}
                  <button className="btn btn-sm btn-ghost" onClick={() => remove(m)}><Icon name="trash" size={17} /> Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default MistakeBook;
