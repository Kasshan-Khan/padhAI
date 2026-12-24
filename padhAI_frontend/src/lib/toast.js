const listeners = new Set();
let id = 0;

// toast('Saved'), toast('Could not save', { type: 'error' }), toast('Deleted', { action: { label: 'Undo', run } })
export const toast = (message, { type = 'info', action, duration } = {}) => {
  const item = { id: (id += 1), message, type, action, duration: duration ?? (action || type === 'error' ? 7000 : 3500) };
  listeners.forEach((fn) => fn(item));
};

export const onToast = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
