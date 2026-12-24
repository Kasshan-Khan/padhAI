import { useEffect, useState } from 'react';
import { getStore, setStore, uid, useStore } from './store';
import { DEFAULT_SETTINGS, EMPTY } from './progress';

// The focus timer. The end time is stored, not a countdown, so it stays accurate in a
// background tab and survives a page reload.
export const IDLE = { status: 'idle', phase: 'focus', duration: 25 * 60, left: 25 * 60, endsAt: 0, task: '', focus: 25, rest: 5, plan: null, index: 0 };

const get = () => getStore('timer', IDLE);
const put = (patch) => setStore('timer', { ...get(), ...patch });

export const secondsLeft = (timer) =>
  timer.status === 'running' ? Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000)) : timer.left;

const beginPhase = (phase, minutes, status = 'running') => {
  const duration = minutes * 60;
  put({ phase, duration, left: duration, status, endsAt: Date.now() + duration * 1000 });
};

export const startTimer = ({ task = '', focus = 25, rest = 5, plan = null, index = 0 }) => {
  put({ task, focus, rest, plan, index });
  beginPhase('focus', focus);
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
};

export const pauseTimer = () => put({ status: 'paused', left: secondsLeft(get()) });

export const resumeTimer = () => {
  const { left } = get();
  put({ status: 'running', endsAt: Date.now() + left * 1000 });
};

export const stopTimer = () => {
  const { task, focus, rest } = get();
  put({ ...IDLE, task, focus, rest, duration: focus * 60, left: focus * 60 });
};

const logFocus = (minutes, at = Date.now()) => {
  if (minutes < 1) return;
  const { task } = get();
  setStore('sessions', (list) => [...list, { id: uid(), at, minutes, task }], EMPTY);
};

const nextPhase = (autoStart) => {
  const timer = get();
  if (timer.phase === 'focus') {
    if (timer.rest > 0) return beginPhase('rest', timer.rest, autoStart ? 'running' : 'ready');
  }
  if (timer.plan) {
    const index = timer.index + 1;
    const step = timer.plan[index];
    if (!step) return put({ status: 'done', left: 0, index });
    put({ index, task: step.task, focus: step.focus_minutes, rest: step.break_minutes });
    return beginPhase('focus', step.focus_minutes, 'ready');
  }
  return beginPhase('focus', timer.focus, 'ready');
};

// Ending a focus session early still counts the minutes you did
export const skipPhase = () => {
  const timer = get();
  if (timer.phase === 'focus') logFocus(Math.floor((timer.duration - secondsLeft(timer)) / 60));
  nextPhase(true);
};

export const beginReady = () => resumeTimer();

const chime = () => {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((frequency, i) => {
      const at = context.currentTime + i * 0.18;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.18, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(gain).connect(context.destination);
      osc.start(at);
      osc.stop(at + 0.55);
    });
    setTimeout(() => context.close(), 1500);
  } catch { /* sound is optional */ }
};

const announce = (title, body) => {
  if (getStore('settings', DEFAULT_SETTINGS).sound !== false) chime();
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification(title, { body, icon: '/favicon.png' });
    } catch { /* some mobile browsers only allow this from a service worker */ }
  }
};

// Called by the one <TimerEngine> on the page. Returns what just finished, if anything.
export const tick = () => {
  const timer = get();
  if (timer.status !== 'running' || Date.now() < timer.endsAt) return null;
  const late = Date.now() - timer.endsAt;
  if (timer.phase === 'focus') {
    logFocus(Math.round(timer.duration / 60), timer.endsAt);
    // If the laptop was asleep, wait for the student instead of running the break
    nextPhase(late < 60_000);
    announce('Focus session done', timer.rest ? `Take ${timer.rest} minutes off.` : 'Nice work.');
    return 'focus';
  }
  nextPhase(false);
  announce('Break over', 'Start the next session when you are ready.');
  return 'rest';
};

export const useTimer = () => {
  const [timer] = useStore('timer', IDLE);
  const [, refresh] = useState(0);
  const running = timer.status === 'running';

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => refresh((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [running]);

  return { ...timer, left: secondsLeft(timer) };
};

export const clock = (seconds) => {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
