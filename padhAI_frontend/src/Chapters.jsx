import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './components/Icon';
import { PageHeader, Segmented } from './components/ui';
import { DOMAIN_SUBJECTS, SUBJECTS } from './data/subjects';
import { askBanku } from './lib/chat';
import { chapterProgress, chaptersFor, NO_CHAPTERS, STAGES } from './lib/chapters';
import { dayKey, daysBetween } from './lib/dates';
import { EMPTY } from './lib/progress';
import { useSession } from './lib/session';
import { uid, useStore } from './lib/store';
import { subjectStyle } from './lib/tiles';
import Photo from './components/Photo';
import { toast } from './lib/toast';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'left', label: 'Not learnt' },
  { value: 'stale', label: 'Revise soon' },
];
const SYLLABUS_LINK = { JEE: 'https://jeemain.nta.nic.in', NEET: 'https://neet.nta.nic.in' };

const ago = (day) => {
  const n = daysBetween(day, dayKey());
  if (n <= 0) return 'today';
  return n === 1 ? 'yesterday' : `${n} days ago`;
};

const Chapter = ({ chapter, number, onMark, onTask, onHide }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { name, subject, mark, last, stale } = chapter;

  return (
    <li>
      <div className="flex items-center gap-3 sm:gap-4 py-2.5">
        <span className="w-7 shrink-0 text-right font-display font-semibold muted tabular-nums" aria-hidden="true">{number}</span>
        <button type="button" className="flex-1 min-w-0 text-left rounded-[8px] group" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="text-lg leading-snug group-hover:underline underline-offset-4">{name}</span>
          {stale && <span className="block text-[0.95rem] text-accent font-semibold">Last touched {ago(last)}</span>}
        </button>
        <span className="flex gap-1.5 sm:gap-2.5" style={{ '--bubble': '2.1rem' }}>
          {STAGES.map((stage) => (
            <button
              key={stage.key}
              type="button"
              role="checkbox"
              aria-checked={Boolean(mark[stage.key])}
              aria-label={`${stage.label}: ${name}`}
              title={mark[stage.key] ? `${stage.label} ${ago(mark[stage.key])}` : stage.label}
              onClick={() => onMark(stage.key)}
              className={`bubble transition-colors ${mark[stage.key] ? 'bubble-filled' : 'hover:border-primary'}`}
            >
              {stage.letter}
            </button>
          ))}
        </span>
      </div>
      {open && (
        <div className="flex flex-wrap gap-2 pl-10 sm:pl-11 pb-4">
          <button className="btn btn-sm btn-outline" onClick={() => navigate(`/space/questions?subject=${subject}&topic=${encodeURIComponent(name)}`)}><Icon name="practice" size={17} /> Write questions</button>
          <button className="btn btn-sm btn-outline" onClick={() => askBanku(`Give me a one-page overview of ${name} in ${SUBJECTS[subject]}: the main ideas, key formulas and common mistakes.`)}><Icon name="spark" size={17} /> Ask Banku</button>
          <button className="btn btn-sm btn-outline" onClick={onTask}><Icon name="plus" size={17} /> Add to Tasks</button>
          {mark.revise && <button className="btn btn-sm btn-outline" onClick={() => onMark('revise', true)}><Icon name="check" size={17} /> Revised again today</button>}
          <button className="btn btn-sm btn-ghost" onClick={onHide}>{chapter.own ? 'Delete' : 'Not in my syllabus'}</button>
        </div>
      )}
    </li>
  );
};

const Chapters = () => {
  const { domain } = useSession();
  const subjects = DOMAIN_SUBJECTS[domain];
  const [saved, setState] = useStore('chapters', NO_CHAPTERS);
  const [, setTasks] = useStore('tasks', EMPTY);
  const [picked, setPicked] = useState(subjects[0]);
  const [filter, setFilter] = useState('all');
  const [name, setName] = useState('');
  const state = { ...NO_CHAPTERS, ...saved };
  const subject = subjects.includes(picked) ? picked : subjects[0];

  const all = chaptersFor(state, subject);
  const shown = all.filter((c) => filter === 'all' || (filter === 'left' ? !c.mark.learn : c.stale));
  const hiddenHere = state.hidden.filter((id) => id.startsWith(`${subject}/`));
  const update = (change) => setState((s) => change({ ...NO_CHAPTERS, ...s }));

  const mark = (chapter, stage, again) =>
    update((s) => {
      const next = { ...s.marks[chapter.id] };
      if (next[stage] && !again) delete next[stage];
      else next[stage] = dayKey();
      return { ...s, marks: { ...s.marks, [chapter.id]: next } };
    });

  const addTask = (chapter) => {
    setTasks((list) => [...list, { id: uid(), text: `${SUBJECTS[chapter.subject]}: ${chapter.name}`, completed: false, due: '', priority: 'normal', createdAt: Date.now() }]);
    toast('Added to Tasks');
  };

  const hide = (chapter) => {
    const before = state;
    update((s) =>
      chapter.own
        ? { ...s, extra: { ...s.extra, [subject]: s.extra[subject].filter((n) => n !== chapter.name) } }
        : { ...s, hidden: [...s.hidden, chapter.id] }
    );
    toast(chapter.own ? 'Chapter deleted' : 'Chapter hidden', { action: { label: 'Undo', run: () => setState(before) } });
  };

  const add = (e) => {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    if (all.some((c) => c.name.toLowerCase() === value.toLowerCase())) {
      toast('That chapter is already on the list.', { type: 'error' });
      return;
    }
    update((s) => ({ ...s, extra: { ...s.extra, [subject]: [...(s.extra[subject] || []), value] } }));
    setName('');
  };

  return (
    <>
      <PageHeader title="Chapters">Fill a bubble when you have learnt, practiced or revised a chapter. Tap a name for more.</PageHeader>

      <div className="max-w-3xl mx-auto">
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-7" role="radiogroup" aria-label="Subject">
          {subjects.map((key) => {
            const progress = chapterProgress(chaptersFor(state, key));
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={key === subject}
                onClick={() => setPicked(key)}
                className={`tile press overflow-hidden text-left p-2.5 min-[380px]:p-3 sm:p-5 ${key === subject ? 'ring-[2.5px] ring-primary' : ''}`}
                style={subjectStyle(key)}
              >
                <Photo name={key} className="-mx-2.5 -mt-2.5 min-[380px]:-mx-3 min-[380px]:-mt-3 sm:-mx-5 sm:-mt-5 mb-2.5 sm:mb-4 w-[calc(100%+1.25rem)] min-[380px]:w-[calc(100%+1.5rem)] sm:w-[calc(100%+2.5rem)] max-w-none aspect-[3/2]" />
                <span className="block font-bold text-[0.9375rem] min-[380px]:text-base sm:text-2xl leading-tight truncate">{SUBJECTS[key]}</span>
                <span className="block text-[0.95rem] sm:text-base tabular-nums">{progress.learnt} of {progress.total} learnt</span>
                <span className={`block h-2 rounded-full mt-2.5 bg-base-content/15`}><span className={`block h-full rounded-full transition-[width] bg-primary`} style={{ width: `${progress.percent}%` }} /></span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <Segmented label="Show" options={FILTERS} value={filter} onChange={setFilter} />
          <p className="muted text-[0.95rem]" aria-hidden="true"><b>L</b>earnt, <b>P</b>racticed, <b>R</b>evised</p>
        </div>

        <ul className="sheet px-4 sm:px-6 divide-y divide-base-300 empty:hidden">
          {shown.map((chapter) => (
            <Chapter
              key={chapter.id}
              chapter={chapter}
              number={all.indexOf(chapter) + 1}
              onMark={(stage, again) => mark(chapter, stage, again)}
              onTask={() => addTask(chapter)}
              onHide={() => hide(chapter)}
            />
          ))}
        </ul>
        {shown.length === 0 && (
          <p className="muted py-6">{filter === 'left' ? 'You have learnt every chapter here.' : filter === 'stale' ? 'Nothing here yet. Chapters show up three weeks after you last touched them.' : 'No chapters yet. Add one below.'}</p>
        )}

        <form onSubmit={add} className="flex gap-2 mt-5 max-w-lg">
          <input className="field" placeholder="Add your own chapter" aria-label={`Add a ${SUBJECTS[subject]} chapter`} value={name} onChange={(e) => setName(e.target.value)} maxLength={90} />
          <button className="btn btn-primary btn-circle" aria-label="Add chapter" disabled={!name.trim()}><Icon name="plus" /></button>
        </form>

        <p className="muted mt-6">
          {SYLLABUS_LINK[domain] && <>Exam boards change the syllabus, so check it on <a className="underline underline-offset-4" href={SYLLABUS_LINK[domain]} target="_blank" rel="noopener noreferrer">the official site</a>. </>}
          {hiddenHere.length > 0 && (
            <button type="button" className="underline underline-offset-4" onClick={() => update((s) => ({ ...s, hidden: s.hidden.filter((id) => !hiddenHere.includes(id)) }))}>
              Show {hiddenHere.length} hidden {hiddenHere.length === 1 ? 'chapter' : 'chapters'}
            </button>
          )}
        </p>
      </div>
    </>
  );
};

export default Chapters;
