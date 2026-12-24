// Local calendar days as YYYY-MM-DD. toISOString() would shift the date in India.
export const dayKey = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const fromDayKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key, n) => {
  const d = fromDayKey(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const daysBetween = (from, to) => Math.round((fromDayKey(to) - fromDayKey(from)) / 86_400_000);

export const formatDay = (key, options = { day: 'numeric', month: 'short' }) =>
  fromDayKey(key).toLocaleDateString('en-IN', options);

export const relativeDay = (key) => {
  const diff = daysBetween(dayKey(), key);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return `${-diff} days late`;
  if (diff < 7) return formatDay(key, { weekday: 'long' });
  return formatDay(key);
};

export const formatMinutes = (minutes) => {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const rest = m % 60;
  return rest ? `${Math.floor(m / 60)} h ${rest} min` : `${Math.floor(m / 60)} h`;
};
