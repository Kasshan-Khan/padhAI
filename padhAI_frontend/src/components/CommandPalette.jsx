import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DOMAIN_SUBJECTS, SUBJECTS } from '../data/subjects';
import { chaptersFor, NO_CHAPTERS } from '../lib/chapters';
import { askBanku } from '../lib/chat';
import { mathText } from '../lib/mathText';
import { ALL_LINKS } from '../lib/nav';
import { EMPTY } from '../lib/progress';
import { useSession } from '../lib/session';
import { useStore } from '../lib/store';
import { toggleTheme } from '../lib/theme';
import Icon from './Icon';

const CommandPalette = () => {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const { loggedIn, domain } = useSession();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [notes] = useStore('notes', EMPTY);
  const [decks] = useStore('decks', EMPTY);
  const [tasks] = useStore('tasks', EMPTY);
  const [chapters] = useStore('chapters', NO_CHAPTERS);
  const [formulas, setFormulas] = useState(null);

  useEffect(() => {
    if (!loggedIn) return undefined;
    const open = () => {
      setQuery('');
      setIndex(0);
      // Fetched the first time search opens, so other pages do not wait for it
      import('../data/formulas').then((m) => setFormulas(m.FORMULAS)).catch(() => {});
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('padhai:search', open);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('padhai:search', open);
    };
  }, [loggedIn]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const words = q.split(/\s+/);
    const hit = (text) => words.every((w) => text.toLowerCase().includes(w));
    const subjects = DOMAIN_SUBJECTS[domain];
    const pages = ALL_LINKS.filter((l) => hit(l.label)).map((l) => ({ key: l.to, icon: l.icon, label: l.label, run: () => navigate(l.to) }));
    if (!q) return pages;
    return [
      ...pages,
      ...notes.filter((n) => hit(`${n.title} ${n.content}`)).slice(0, 5).map((n) => ({ key: n.id, icon: 'notes', label: n.title, kind: 'Note', run: () => navigate(`/short-notes?note=${n.id}`) })),
      ...decks.filter((d) => hit(d.title)).slice(0, 5).map((d) => ({ key: d.id, icon: 'cards', label: d.title, kind: 'Deck', run: () => navigate(`/flashcards?deck=${d.id}`) })),
      ...tasks.filter((t) => !t.completed && hit(t.text)).slice(0, 5).map((t) => ({ key: t.id, icon: 'tasks', label: t.text, kind: 'Task', run: () => navigate('/todo') })),
      ...subjects
        .flatMap((s) => (formulas?.[s] || []).flatMap(([title, rows]) => rows.filter(([name]) => hit(`${name} ${title}`)).map(([name, value]) => ({ s, name, value }))))
        .slice(0, 6)
        .map(({ s, name, value }) => ({ key: `f-${s}-${name}-${value}`, icon: 'formula', label: name, detail: value, run: () => navigate(`/formulas?subject=${s}&find=${encodeURIComponent(name)}`) })),
      ...subjects
        .flatMap((s) => chaptersFor(chapters, s))
        .filter((c) => hit(c.name))
        .slice(0, 5)
        .map((c) => ({ key: c.id, icon: 'chapters', label: c.name, kind: 'Practice', run: () => navigate(`/space/questions?subject=${c.subject}&topic=${encodeURIComponent(c.name)}`) })),
      ...subjects.filter((s) => hit(SUBJECTS[s])).map((s) => ({ key: s, icon: 'practice', label: `Practice ${SUBJECTS[s]}`, run: () => navigate('/space/questions') })),
      ...(hit('switch theme dark light') ? [{ key: 'theme', icon: 'sun', label: 'Switch theme', run: toggleTheme }] : []),
      { key: 'ask', icon: 'spark', label: `Ask Banku “${query.trim()}”`, run: () => askBanku(query.trim()) },
    ];
  }, [query, notes, decks, tasks, chapters, formulas, domain, navigate]);

  const active = Math.min(index, results.length - 1);

  useEffect(() => {
    document.getElementById(`result-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (item) => {
    dialog.current.close();
    item?.run();
  };

  if (!loggedIn) return null;

  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="mx-auto mt-[12vh] w-[min(94vw,34rem)] rounded-card bg-base-100 text-base-content border-0 shadow-pop p-0 backdrop:bg-[#0a1a10]/60"
    >
      <div className="flex items-center gap-3 px-5 border-b-2 border-base-200">
        <Icon name="search" className="muted" />
        <input
          className="flex-1 bg-transparent py-4 text-lg outline-none placeholder:text-base-content/60"
          style={{ outline: 'none' }}
          placeholder="Search notes, formulas, chapters and tasks"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `result-${active}` : undefined}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((active + 1) % results.length); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((active - 1 + results.length) % results.length); }
            if (e.key === 'Enter') { e.preventDefault(); run(results[active]); }
          }}
        />
      </div>
      <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {results.map((item, i) => (
          <li
            key={item.key}
            id={`result-${i}`}
            role="option"
            aria-selected={i === active}
            onPointerMove={() => setIndex(i)}
            onClick={() => run(item)}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 cursor-pointer ${i === active ? 'bg-primary text-primary-content' : ''}`}
          >
            <Icon name={item.icon} />
            <span className="flex-1 min-w-0">
              <span className="block truncate">{item.label}</span>
              {item.detail && <span className="block truncate font-semibold">{mathText(item.detail)}</span>}
            </span>
            {item.kind && <span className="text-sm opacity-80">{item.kind}</span>}
          </li>
        ))}
      </ul>
    </dialog>
  );
};

export default CommandPalette;
