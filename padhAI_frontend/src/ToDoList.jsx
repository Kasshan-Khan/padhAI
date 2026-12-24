import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './components/Icon';
import { EmptyState, PageHeader } from './components/ui';
import { dayKey, relativeDay } from './lib/dates';
import { EMPTY } from './lib/progress';
import { uid, useStore } from './lib/store';
import { REPEATS, toggleTask } from './lib/tasks';
import { startTimer } from './lib/timer';
import { toast } from './lib/toast';

const rank = { high: 0, normal: 1, low: 2 };
const byUrgency = (a, b) =>
  (a.due || '9999').localeCompare(b.due || '9999') || (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);

const RepeatOptions = () => REPEATS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>);

const TaskRow = ({ task, onToggle, onSave, onDelete, onFocus }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task);
  const late = !task.completed && task.due && task.due < dayKey();

  if (editing) {
    return (
      <li className="py-3">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.text.trim()) return;
            onSave({ text: draft.text.trim(), due: draft.due, priority: draft.priority, repeat: draft.repeat || '' });
            setEditing(false);
          }}
        >
          <input className="field flex-1 basis-60" aria-label="Task" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} autoFocus />
          <input type="date" className="field w-auto" aria-label="Due date" value={draft.due || ''} onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
          <select className="field w-auto" aria-label="Priority" value={draft.priority || 'normal'} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>
            <option value="high">High priority</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
          <select className="field w-auto" aria-label="Repeat" value={draft.repeat || ''} onChange={(e) => setDraft({ ...draft, repeat: e.target.value })}><RepeatOptions /></select>
          <button className="btn btn-primary btn-sm h-11">Save</button>
          <button type="button" className="btn btn-ghost btn-sm h-11" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-3 py-2.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.text}
        onClick={onToggle}
        className={`bubble ${task.completed ? 'bubble-filled animate-fill-bubble' : 'hover:border-primary'}`}
      >
        {task.completed && <Icon name="check" size={16} strokeWidth={2.6} />}
      </button>
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onToggle}>
        <p className={`text-lg leading-snug break-words ${task.completed ? 'line-through muted' : ''}`}>{task.text}</p>
        {!task.completed && (task.due || task.repeat || task.priority === 'high') && (
          <p className="flex flex-wrap gap-x-3 text-[0.95rem]">
            {task.priority === 'high' && <span className="text-accent font-semibold">High priority</span>}
            {task.due && <span className={late ? 'text-error font-semibold' : 'muted'}>{relativeDay(task.due)}</span>}
            {task.repeat && <span className="muted">{REPEATS.find((r) => r.value === task.repeat)?.label}</span>}
          </p>
        )}
      </div>
      <div className="flex shrink-0">
        {!task.completed && (
          <>
            <button className="btn btn-ghost btn-sm btn-circle" aria-label={`Focus on ${task.text}`} title="Start a focus session" onClick={onFocus}><Icon name="timer" size={19} /></button>
            <button className="btn btn-ghost btn-sm btn-circle" aria-label={`Edit ${task.text}`} title="Edit" onClick={() => { setDraft(task); setEditing(true); }}><Icon name="edit" size={18} /></button>
          </>
        )}
        <button className="btn btn-ghost btn-sm btn-circle" aria-label={`Delete ${task.text}`} title="Delete" onClick={onDelete}><Icon name="trash" size={18} /></button>
      </div>
    </li>
  );
};

const ToDoList = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useStore('tasks', EMPTY);
  const [text, setText] = useState('');
  const [due, setDue] = useState('');
  const [priority, setPriority] = useState('normal');
  const [repeat, setRepeat] = useState('');

  const today = dayKey();
  const open = tasks.filter((t) => !t.completed).sort(byUrgency);
  const done = tasks.filter((t) => t.completed).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const sections = [
    ['Late', open.filter((t) => t.due && t.due < today)],
    ['Today', open.filter((t) => t.due === today)],
    ['Coming up', open.filter((t) => t.due && t.due > today)],
    ['No date', open.filter((t) => !t.due)],
  ].filter(([, list]) => list.length);

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setTasks((list) => [...list, { id: uid(), text: text.trim(), completed: false, due: due || (repeat ? today : ''), priority, repeat, createdAt: Date.now() }]);
    setText('');
    setRepeat('');
    setPriority('normal');
  };

  const patch = (id, change) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const remove = (task) => {
    setTasks((list) => list.filter((t) => t.id !== task.id));
    toast('Task deleted', { action: { label: 'Undo', run: () => setTasks((list) => [...list, task]) } });
  };

  const clearDone = () => {
    setTasks((list) => list.filter((t) => !t.completed));
    toast(`Cleared ${done.length} finished`, { action: { label: 'Undo', run: () => setTasks((list) => [...list, ...done]) } });
  };

  const row = (task) => (
    <TaskRow
      key={task.id}
      task={task}
      onToggle={() => setTasks((list) => toggleTask(list, task.id))}
      onSave={(change) => patch(task.id, change)}
      onDelete={() => remove(task)}
      onFocus={() => {
        startTimer({ task: task.text });
        navigate('/pomodoro');
      }}
    />
  );

  return (
    <>
      <PageHeader title="Tasks" actions={open.length > 1 && <button className="btn btn-outline" onClick={() => navigate('/eisenhower')}><Icon name="matrix" /> Prioritise</button>}>
        {tasks.length === 0 ? 'Write down what you need to study.' : open.length === 0 ? 'All done. Enjoy the break.' : `${open.length} to do, ${done.length} finished.`}
      </PageHeader>

      <div className="max-w-3xl mx-auto">
        <form onSubmit={add} className="sheet p-4 mb-8 flex flex-wrap gap-2">
          <input className="field flex-1 basis-full sm:basis-0" placeholder="Revise thermodynamics, solve 20 PYQs" aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="grid grid-cols-2 sm:flex gap-x-2 gap-y-2 sm:gap-x-4 basis-full sm:order-last">
            <label className="flex flex-col sm:flex-row sm:items-center gap-x-2"><span className="muted">Due</span><input type="date" className="field sm:w-auto" value={due} min={today} onChange={(e) => setDue(e.target.value)} /></label>
            <label className="flex flex-col sm:flex-row sm:items-center gap-x-2"><span className="muted">Priority</span>
              <select className="field sm:w-auto" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label className="flex flex-col sm:flex-row sm:items-center gap-x-2 max-sm:col-span-2"><span className="muted">Repeat</span>
              <select className="field sm:w-auto" value={repeat} onChange={(e) => setRepeat(e.target.value)}><RepeatOptions /></select>
            </label>
          </div>
          <button className="btn btn-primary w-full sm:w-auto" disabled={!text.trim()}><Icon name="plus" /> Add task</button>
        </form>

        {tasks.length === 0 && <EmptyState title="Nothing here yet">Start with one small task you can finish today.</EmptyState>}

        {sections.map(([title, list]) => (
          <section key={title} className="mb-7">
            <h2 className={`text-xl font-bold mb-1 ${title === 'Late' ? 'text-error' : ''}`}>{title}</h2>
            <ul className="sheet px-4 sm:px-5 divide-y divide-base-300 mt-2">{list.map(row)}</ul>
          </section>
        ))}

        {done.length > 0 && (
          <details className="mt-8" open={open.length === 0}>
            <summary className="cursor-pointer font-display font-bold text-xl">Finished ({done.length})</summary>
            <ul className="sheet px-4 sm:px-5 divide-y divide-base-300 mt-2">{done.map(row)}</ul>
            <button className="btn btn-sm btn-ghost mt-3" onClick={clearDone}><Icon name="trash" size={17} /> Clear finished</button>
          </details>
        )}
      </div>
    </>
  );
};

export default ToDoList;
