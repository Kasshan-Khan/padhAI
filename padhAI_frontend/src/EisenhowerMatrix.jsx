import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './components/Icon';
import { Busy, ErrorNote, PageHeader } from './components/ui';
import { api } from './lib/api';
import { dayKey } from './lib/dates';
import { EMPTY } from './lib/progress';
import { uid, useStore } from './lib/store';
import { tileStyle } from './lib/tiles';
import { startTimer } from './lib/timer';
import { toast } from './lib/toast';

const QUADRANTS = [
  { key: 'urgent_important', title: 'Do now', hint: 'Urgent and important', tone: 'peach' },
  { key: 'not_urgent_important', title: 'Schedule', hint: 'Important, not urgent', tone: 'sage' },
  { key: 'urgent_not_important', title: 'Keep it short', hint: 'Urgent, not important', tone: 'sand' },
  { key: 'not_urgent_not_important', title: 'Drop or later', hint: 'Neither', tone: 'clay' },
];

const REFLECTIONS = [
  ['q1_deadlines', 'Which have hard deadlines?', 'Physics test on Friday'],
  ['q2_goal_impact', 'Which move your marks the most?', 'Organic chemistry, my weak area'],
  ['q3_postpone', 'What can wait a week?', 'Cleaning up old notes'],
  ['q6_consequences', 'What hurts most if you skip it?', 'Assignment has 20 marks'],
];

const EisenhowerMatrix = () => {
  const navigate = useNavigate();
  const [saved, setTasks] = useStore('tasks', EMPTY);
  const [matrix, setMatrix] = useStore('matrix', null);
  const [text, setText] = useState(() => saved.filter((t) => !t.completed).map((t) => t.text).join('\n'));
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(null);

  const list = [...new Set(text.split('\n').map((t) => t.trim()).filter(Boolean))];

  const sortWithAi = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api('/eisenhower/generate', { tasks: list, answers });
      setMatrix(data);
      setTimeout(() => document.getElementById('matrix')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Works without the AI: deadlines and priority from My Tasks decide the box
  const sortMyself = () => {
    const soon = dayKey(Date.now() + 2 * 86_400_000);
    const next = Object.fromEntries(QUADRANTS.map((q) => [q.key, []]));
    list.forEach((item) => {
      const task = saved.find((t) => t.text === item);
      const urgent = Boolean(task?.due && task.due <= soon);
      const important = task ? task.priority !== 'low' : true;
      next[`${urgent ? 'urgent' : 'not_urgent'}_${important ? 'important' : 'not_important'}`].push(item);
    });
    setMatrix(next);
  };

  const moveTo = (item, key) => {
    if (!item) return;
    setMatrix((current) => {
      const next = Object.fromEntries(QUADRANTS.map((q) => [q.key, current[q.key].filter((t) => t !== item)]));
      next[key].push(item);
      return next;
    });
  };

  const saveToTasks = () => {
    const priorities = { urgent_important: 'high', not_urgent_important: 'normal', urgent_not_important: 'normal', not_urgent_not_important: 'low' };
    setTasks((tasks) => {
      const next = [...tasks];
      QUADRANTS.forEach(({ key }) => matrix[key].forEach((item) => {
        const index = next.findIndex((t) => t.text === item && !t.completed);
        const change = { priority: priorities[key], ...(key === 'urgent_important' ? { due: next[index]?.due || dayKey() } : {}) };
        if (index === -1) next.push({ id: uid(), text: item, completed: false, createdAt: Date.now(), ...change });
        else next[index] = { ...next[index], ...change };
      }));
      return next;
    });
    toast('Priorities saved to Tasks', { type: 'success', action: { label: 'Open', run: () => navigate('/todo') } });
  };

  return (
    <>
      <PageHeader title="Priorities">Sort a pile of work by what is urgent and what matters. Start at the top left.</PageHeader>

      <form onSubmit={sortWithAi} className="sheet p-5 sm:p-6 grid lg:grid-cols-2 gap-x-8 gap-y-5">
        <div className="flex flex-col">
          <label className="label-text-strong" htmlFor="matrix-tasks">Everything on your plate, one per line</label>
          <textarea id="matrix-tasks" className="field flex-1 min-h-[11rem]" value={text} onChange={(e) => setText(e.target.value)} placeholder={'Study physics chapter 1\nEmail the professor\nFinish lab record'} />
        </div>
        <fieldset className="space-y-3">
          <legend className="label-text-strong">Help Banku decide (optional)</legend>
          {REFLECTIONS.map(([key, label, example]) => (
            <div key={key}>
              <label className="block mb-1" htmlFor={key}>{label}</label>
              <input id={key} className="field py-1.5" value={answers[key] || ''} placeholder={example} maxLength={300} onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })} />
            </div>
          ))}
        </fieldset>
        <div className="lg:col-span-2 space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={busy || !list.length}>{busy ? <Busy>Sorting</Busy> : <><Icon name="spark" /> Sort with Banku</>}</button>
            <button type="button" className="btn btn-outline" disabled={busy || !list.length} onClick={sortMyself}>Sort by due date and priority</button>
          </div>
        </div>
      </form>

      {matrix && (
        <section id="matrix" className="mt-9 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-2xl font-bold">Your matrix</h2>
            <div className="flex gap-2">
              <button className="btn btn-sm btn-ghost" onClick={() => setMatrix(null)}>Clear</button>
              <button className="btn btn-sm btn-primary" onClick={saveToTasks}>Save to Tasks</button>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-3 md:gap-5">
            {QUADRANTS.map(({ key, title, hint, tone }) => (
              <div
                key={key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => { moveTo(dragging, key); setDragging(null); }}
                className="tile p-5 min-h-[9.5rem]"
                style={tileStyle(tone)}
              >
                <h3 className="text-2xl font-bold">{title}</h3>
                <p className="mb-3">{hint}</p>
                <ul className="space-y-2">
                  {matrix[key].map((item) => (
                    <li key={item} draggable onDragStart={() => setDragging(item)} className="flex items-center gap-2 rounded-2xl bg-base-100 text-base-content pl-3.5 pr-1.5 py-1.5 cursor-grab active:cursor-grabbing">
                      <span className="flex-1 min-w-0 break-words">{item}</span>
                      <select className="bg-transparent rounded-md py-1 text-[0.95rem] max-w-[6.5rem]" aria-label={`Move ${item}`} value={key} onChange={(e) => moveTo(item, e.target.value)}>
                        {QUADRANTS.map((q) => <option key={q.key} value={q.key} className="bg-base-100">{q.title}</option>)}
                      </select>
                      {key === 'urgent_important' && (
                        <button className="btn btn-ghost btn-sm btn-circle" aria-label={`Focus on ${item}`} title="Start a focus session" onClick={() => { startTimer({ task: item }); navigate('/pomodoro'); }}><Icon name="timer" size={18} /></button>
                      )}
                    </li>
                  ))}
                  {matrix[key].length === 0 && <li>Nothing here.</li>}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default EisenhowerMatrix;
