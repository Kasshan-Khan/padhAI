import { useSyncExternalStore } from 'react';

const listeners = new Set();
const current = () => document.documentElement.dataset.theme || 'padhai-light';

export const toggleTheme = () => {
  const next = current() === 'padhai-dark' ? 'padhai-light' : 'padhai-dark';
  // Swap every colour at once instead of letting each element fade at its own speed
  const root = document.documentElement;
  root.classList.add('theme-swap');
  root.dataset.theme = next;
  setTimeout(() => root.classList.remove('theme-swap'), 60);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'padhai-dark' ? '#121815' : '#ffffff');
  localStorage.setItem('theme', next);
  listeners.forEach((fn) => fn());
};

export const useTheme = () => {
  const theme = useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, current);
  return { theme, isDark: theme === 'padhai-dark' };
};
