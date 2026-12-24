import { useState } from 'react';
import Icon from './components/Icon';
import { Busy, ErrorNote, PageHeader, Segmented } from './components/ui';
import { previewSound, SOUNDS } from './lib/ambient';
import { api } from './lib/api';
import { dayKey, formatMinutes } from './lib/dates';
import { DEFAULT_SETTINGS, EMPTY, minutesOn } from './lib/progress';
import { useStore } from './lib/store';
import { beginReady, clock, pauseTimer, resumeTimer, skipPhase, startTimer, stopTimer, useTimer } from './lib/timer';

const PRESETS = [
  { focus: 25, rest: 5, label: '25 / 5' },
  { focus: 50, rest: 10, label: '50 / 10' },
  { focus: 90, rest: 20, label: '90 / 20' },
];

const Dial = ({ left, duration, phase }) => {
  const r = 132;
  const length = 2 * Math.PI * r;
  const progress = duration ? 1 - left / duration : 0;
  return (
    <div className="relative w-[min(76vw,19rem)] aspect-square mx-auto">
      <svg viewBox="0 0 300 300" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="150" cy="150" r={r} fill="none" strokeWidth="14" className="stroke-base-300" />
        <circle
          cx="150" cy="150" r={r} fill="none" strokeWidth="14" strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length * (1 - progress)}
          className={`transition-[stroke-dashoffset] duration-500 ease-linear ${phase === 'focus' ? 'stroke-primary' : 'stroke-info'} ${progress <= 0 ? 'opacity-0' : ''}`}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="timer-digits text-[4.6rem]" role="timer">{clock(left)}</p>
        <p className="font-display font-semibold text-xl muted">{phase === 'focus' ? 'Focus' : 'Break'}</p>
      </div>
    </div>
  );
};

const PomodoroPlanner = () => {
  const timer = useTimer();
  const [tasks] = useStore('tasks', EMPTY);
  const [sessions] = useStore('sessions', EMPTY);
  const [settings, setSettings] = useStore('settings', DEFAULT_SETTINGS);
  const [plan, setPlan] = useStore('plan', null);
  const [task, setTask] = useState(timer.task);
  const [preset, setPreset] = useState(0);
  const [hours, setHours] = useState('');
  const openTasks = tasks.filter((t) => !t.completed);
  const [planTasks, setPlanTasks] = useState(() => openTasks.slice(0, 5).map((t) => t.text).join('\n'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const idle = timer.status === 'idle' || timer.status === 'done';
  const { focus, rest } = PRESETS[preset];
  const today = minutesOn(sessions, dayKey());
  const goal = settings.dailyGoal || DEFAULT_SETTINGS.dailyGoal;
  const todaySessions = sessions.filter((s) => dayKey(s.at) === dayKey());
  const planRunning = !idle && timer.plan;
  const { ambient = 'off', volume = 0.5 } = settings;

  // Off the clock, a short sample plays so you can choose. During focus the timer plays it.
  const setSound = (change) => {
    const next = { ambient, volume, ...change };
    setSettings({ ...DEFAULT_SETTINGS, ...settings, ...next });
    if (timer.status !== 'running' || timer.phase !== 'focus') previewSound(next.ambient, next.volume);
  };

  const buildPlan = async (e) => {
    e.preventDefault();
    const list = planTasks.split('\n').map((t) => t.trim()).filter(Boolean);
    setBusy(true);
    setError('');
    try {
      const { data } = await api('/pomodoro/generate', { available_hours: Number(hours), tasks: list, preferences: { focus_length: focus, break_length: rest } });
      setPlan({ schedule: data.schedule, createdAt: Date.now() });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startPlan = (index = 0) => {
    const step = plan.schedule[index];
    startTimer({ task: step.task, focus: step.focus_minutes, rest: step.break_minutes, plan: plan.schedule, index });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHeader title="Focus timer">One task, one session. Time you focus here counts towards your day.</PageHeader>

      <div className="grid xl:grid-cols-[1fr_20rem] gap-5 items-start">
        <section className="sheet p-6 sm:p-8">
          <Dial left={idle ? focus * 60 : timer.left} duration={idle ? focus * 60 : timer.duration} phase={idle ? 'focus' : timer.phase} />

          {idle ? (
            <form
              className="mt-7 max-w-md mx-auto space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                startTimer({ task: task.trim(), focus, rest });
              }}
            >
              {timer.status === 'done' && <p className="text-center font-display font-bold text-xl">Plan finished. Well done.</p>}
              <div className="flex justify-center gap-2" role="radiogroup" aria-label="Session length">
                {PRESETS.map((p, i) => (
                  <button key={p.label} type="button" role="radio" aria-checked={preset === i} aria-label={`${p.focus} minutes focus, ${p.rest} minutes break`} onClick={() => setPreset(i)} className={`btn btn-sm ${preset === i ? 'btn-primary' : 'btn-outline'}`}>{p.label}</button>
                ))}
              </div>
              <div>
                <label className="label-text-strong" htmlFor="focus-task">Working on</label>
                <input id="focus-task" className="field" list="open-tasks" value={task} onChange={(e) => setTask(e.target.value)} placeholder="Optional" maxLength={200} />
                <datalist id="open-tasks">{openTasks.map((t) => <option key={t.id} value={t.text} />)}</datalist>
              </div>
              <button className="btn btn-primary w-full btn-lg"><Icon name="play" size={18} /> Start focusing</button>
            </form>
          ) : (
            <div className="mt-6 text-center">
              <p className="text-xl font-semibold min-h-[1.75rem]">
                {timer.phase === 'focus' ? timer.task || 'Deep work' : 'Stand up, drink some water, look far away.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {timer.status === 'running' && <button className="btn btn-neutral btn-lg" onClick={pauseTimer}><Icon name="pause" /> Pause</button>}
                {timer.status === 'paused' && <button className="btn btn-primary btn-lg" onClick={resumeTimer}><Icon name="play" size={18} /> Resume</button>}
                {timer.status === 'ready' && <button className="btn btn-primary btn-lg" onClick={beginReady}><Icon name="play" size={18} /> Start {timer.phase === 'focus' ? 'next session' : 'break'}</button>}
                <button className="btn btn-outline btn-lg" onClick={skipPhase}><Icon name="skip" /> {timer.phase === 'focus' ? 'Finish early' : 'Skip break'}</button>
                <button className="btn btn-ghost btn-lg" onClick={stopTimer}>Stop</button>
              </div>
              {timer.phase === 'focus' && <p className="muted mt-4">Finishing early still counts the full minutes you did. Stop discards this session.</p>}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="sheet p-5">
            <h2 className="text-lg font-bold">Today</h2>
            <p className="font-display font-bold text-4xl mt-1 tabular-nums">{formatMinutes(today)}</p>
            <p className="muted">{today >= goal ? 'Daily goal reached.' : `${formatMinutes(goal - today)} left to reach your goal.`}</p>
            <progress className="progress progress-primary mt-3 h-2.5" value={Math.min(today, goal)} max={goal} aria-label="Daily goal" />
            {todaySessions.length > 0 && (
              <ul className="mt-4 divide-y divide-base-300 text-[0.98rem]">
                {todaySessions.slice(-5).reverse().map((s) => (
                  <li key={s.id} className="flex justify-between gap-3 py-1.5">
                    <span className="truncate">{s.task || 'Focus session'}</span>
                    <span className="muted shrink-0">{s.minutes} min</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="sheet p-5">
            <h2 className="text-lg font-bold">Background sound</h2>
            <p className="muted mb-3">Plays while you focus, stops in breaks.</p>
            <Segmented label="Background sound" options={SOUNDS} value={ambient} onChange={(value) => setSound({ ambient: value })} />
            {ambient !== 'off' && (
              <label className="block mt-4">
                <span className="label-text-strong">Volume</span>
                <input type="range" min="0.05" max="1" step="0.05" className="range range-primary range-sm" value={volume} onChange={(e) => setSound({ volume: Number(e.target.value) })} />
              </label>
            )}
          </section>
        </aside>
      </div>

      <section className="mt-10 grid xl:grid-cols-[22rem_1fr] gap-8 items-start">
        <form onSubmit={buildPlan} className="sheet p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-bold">Plan the whole day</h2>
            <p className="muted mt-1">Say how long you have and what to cover. Banku splits it into sessions.</p>
          </div>
          <div>
            <label className="label-text-strong" htmlFor="hours">Hours available</label>
            <input id="hours" type="number" min="0.5" max="16" step="0.5" className="field" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="4" required />
          </div>
          <div>
            <label className="label-text-strong" htmlFor="plan-tasks">What to cover, one per line</label>
            <textarea id="plan-tasks" rows="5" className="field" value={planTasks} onChange={(e) => setPlanTasks(e.target.value)} placeholder={'Physics chapter 1\nChemistry revision'} required />
          </div>
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? <Busy>Planning your day</Busy> : <><Icon name="spark" /> Make a plan</>}</button>
        </form>

        {plan?.schedule?.length > 0 ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="text-xl font-bold">
                {plan.schedule.length} sessions, {formatMinutes(plan.schedule.reduce((sum, s) => sum + s.focus_minutes, 0))} of focus
              </h3>
              <div className="flex gap-2">
                <button className="btn btn-sm btn-ghost" onClick={() => setPlan(null)}>Clear</button>
                {!planRunning && <button className="btn btn-sm btn-primary" onClick={() => startPlan()}><Icon name="play" size={14} /> Start plan</button>}
              </div>
            </div>
            <ol className="sheet px-4 py-1 divide-y divide-base-300">
              {plan.schedule.map((step, i) => {
                const past = planRunning && i < timer.index;
                const now = planRunning && i === timer.index;
                return (
                  <li key={i} className={`flex gap-4 py-3.5 px-2 ${now ? 'bg-primary/10' : ''}`}>
                    <span className={`bubble mt-0.5 ${past ? 'bubble-filled' : now ? 'border-primary text-primary' : ''}`}>{past ? <Icon name="check" size={16} /> : i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-lg font-semibold leading-snug ${past ? 'muted line-through' : ''}`}>{step.task}</p>
                      {step.note && <p className="muted">{step.note}</p>}
                    </div>
                    <p className="text-right shrink-0 tabular-nums">{step.focus_minutes} min<span className="block muted text-[0.95rem]">{step.break_minutes ? `${step.break_minutes} min break` : 'no break'}</span></p>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="hidden xl:grid place-items-center h-full min-h-[14rem] rounded-card border-[1.5px] border-dashed border-base-content/25 muted text-center px-8">
            Your session plan will appear here.
          </div>
        )}
      </section>
    </>
  );
};

export default PomodoroPlanner;
