import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from './Icon';
import { pageAt } from '../lib/nav';
import { tileStyle } from '../lib/tiles';

// The coloured band at the top of a tool, with that tool's drawing
export const PageHeader = ({ title, children, actions }) => {
  const { tone, Art } = pageAt(useLocation().pathname);
  return (
    <header className="tile no-print mb-6 md:mb-8 px-5 py-5 md:px-9 md:py-6 grid grid-cols-[1fr_6.5rem] md:grid-cols-[1fr_15rem] items-center gap-x-4" style={tileStyle(tone)}>
      <div className={`max-w-xl ${actions ? 'md:self-end' : 'md:row-span-2'}`}>
        <h1 className="text-[1.75rem] md:text-[2.5rem] font-bold leading-tight">{title}</h1>
        {children && <p className="mt-1 md:text-lg leading-snug">{children}</p>}
      </div>
      <div className="md:row-span-2 [&>svg]:w-full"><Art /></div>
      {actions && <div className="col-span-2 md:col-span-1 flex flex-wrap gap-2 mt-4 md:self-start">{actions}</div>}
    </header>
  );
};

export const EmptyState = ({ title, children, action }) => {
  const { Art } = pageAt(useLocation().pathname);
  return (
    <div className="sheet text-center py-10 px-6 [&>svg]:w-48 [&>svg]:mx-auto [&>svg]:mb-4">
      <Art />
      <h3 className="text-2xl font-bold">{title}</h3>
      {children && <p className="muted text-lg leading-snug mt-1.5 max-w-md mx-auto">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export const ErrorNote = ({ children, onRetry }) =>
  children ? (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-error/10 border border-error/40 px-4 py-3">
      <p className="flex-1 min-w-[12rem]">{children}</p>
      {onRetry && <button type="button" className="btn btn-sm btn-outline" onClick={onRetry}>Try again</button>}
    </div>
  ) : null;

export const Busy = ({ children }) => (
  <span className="inline-flex items-center gap-2.5">
    <span className="loading loading-spinner loading-sm" aria-hidden="true" />
    {children}
  </span>
);

export const Segmented = ({ options, value, onChange, label }) => (
  <div role="radiogroup" aria-label={label} className="inline-flex max-w-full gap-0.5 sm:gap-1 rounded-full bg-base-content/10 p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={value === option.value}
        onClick={() => onChange(option.value)}
        className={`rounded-full whitespace-nowrap px-3 sm:px-4 py-1.5 font-display font-semibold transition-colors ${
          value === option.value ? 'bg-primary text-primary-content' : 'hover:bg-base-content/10'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const Dialog = ({ open, onClose, title, children, wide = false }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[90vh] overflow-y-auto rounded-card bg-base-100 text-base-content border-0 shadow-pop p-0 backdrop:bg-[#0a1a10]/60"
      style={{ width: wide ? 'min(94vw, 44rem)' : 'min(94vw, 30rem)' }}
    >
      {open && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <h2 className="text-2xl font-bold">{title}</h2>
            <button type="button" className="btn btn-sm btn-ghost btn-circle -mt-1 -mr-1" onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
};

// A row of OMR bubbles, used for sessions done, goals met and quiz progress
export const BubbleRow = ({ total, filled, size = '1rem', label }) => (
  <span className="inline-flex flex-wrap gap-1.5" role="img" aria-label={label} style={{ '--bubble': size }}>
    {Array.from({ length: total }, (_, i) => (
      <span key={i} className={`bubble ${i < filled ? 'bubble-filled' : ''}`} />
    ))}
  </span>
);
