import { useEffect } from 'react';
import { playSound, stopSound } from '../lib/ambient';
import { DEFAULT_SETTINGS } from '../lib/progress';
import { useStore } from '../lib/store';
import { clock, tick, useTimer } from '../lib/timer';
import { toast } from '../lib/toast';

const TITLE = document.title;

// Runs on every page, so the timer keeps going while you read notes or practice
const TimerEngine = () => {
  const { status, phase, left } = useTimer();
  const [settings] = useStore('settings', DEFAULT_SETTINGS);
  const { ambient = 'off', volume = 0.5 } = settings;
  const focusing = status === 'running' && phase === 'focus';

  useEffect(() => {
    if (focusing) playSound(ambient, volume);
    else stopSound();
  }, [focusing, ambient, volume]);

  useEffect(() => {
    const run = () => {
      const finished = tick();
      if (finished === 'focus') toast('Focus session logged. Break time.', { type: 'success' });
      if (finished === 'rest') toast('Break over. Start the next session when you are ready.');
    };
    run();
    const id = setInterval(run, 1000);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

  useEffect(() => {
    document.title = status === 'running' ? `${clock(left)} ${phase === 'focus' ? 'Focus' : 'Break'} | padhAI` : TITLE;
  }, [status, phase, left]);

  return null;
};

export default TimerEngine;
