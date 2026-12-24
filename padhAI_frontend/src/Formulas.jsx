import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from './components/Icon';
import { PageHeader } from './components/ui';
import { FORMULAS } from './data/formulas';
import { DOMAIN_SUBJECTS, SUBJECTS } from './data/subjects';
import { addDeck, newCard } from './lib/decks';
import { mathText } from './lib/mathText';
import { useSession } from './lib/session';
import { toast } from './lib/toast';

const Formulas = () => {
  const navigate = useNavigate();
  const { domain } = useSession();
  const [params, setParams] = useSearchParams();
  const find = params.get('find') || '';
  const [query, setQuery] = useState(find);
  const [lastFind, setLastFind] = useState(find);
  if (find !== lastFind) { // opened from search while already on this page
    setLastFind(find);
    setQuery(find);
  }
  const subjects = DOMAIN_SUBJECTS[domain];
  const subject = subjects.includes(params.get('subject')) ? params.get('subject') : subjects[0];

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (text) => words.every((w) => text.toLowerCase().includes(w));
  const sections = FORMULAS[subject]
    .map(([title, rows]) => [title, hit(title) ? rows : rows.filter(([name, value]) => hit(`${title} ${name} ${value}`))])
    .filter(([, rows]) => rows.length);

  const makeDeck = (title, rows) => {
    const deck = addDeck(`${title} formulas`, rows.map(([front, back]) => newCard(front, back)));
    toast(`Made ${rows.length} flashcards`, { action: { label: 'Review', run: () => navigate(`/flashcards?deck=${deck.id}`) } });
  };

  return (
    <>
      <PageHeader title="Formula sheets" actions={<button className="btn btn-outline no-print" onClick={() => window.print()}><Icon name="print" /> Print</button>}>
        The ones worth knowing by heart. Turn any block into flashcards.
      </PageHeader>

      <div className="no-print flex flex-wrap items-center gap-2 mb-6">
        {subjects.map((s) => (
          <button key={s} aria-pressed={s === subject} onClick={() => setParams({ subject: s }, { replace: true })} className={`btn btn-sm ${s === subject ? 'btn-primary' : 'btn-outline'}`}>{SUBJECTS[s]}</button>
        ))}
        <input type="search" className="field sm:max-w-xs sm:ml-auto" placeholder="Find a formula" aria-label="Find a formula" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <h2 className="hidden print:block text-2xl font-bold mb-4">{SUBJECTS[subject]}</h2>
      <div className="lg:columns-2 gap-5 print:columns-2">
        {sections.map(([title, rows]) => (
          <section key={title} className="sheet p-5 sm:p-6 mb-5 break-inside-avoid">
            <div className="flex items-start justify-between gap-3 mb-2">
              <h3 className="text-xl font-bold">{title}</h3>
              <button className="btn btn-sm btn-ghost btn-circle no-print -mt-1 -mr-2" aria-label={`Make flashcards from ${title}`} title="Make flashcards" onClick={() => makeDeck(title, rows)}><Icon name="cards" size={19} /></button>
            </div>
            <dl className="divide-y divide-base-300">
              {rows.map(([name, value]) => (
                <div key={name} className="py-2.5">
                  <dt className="muted text-[0.98rem] leading-snug">{mathText(name)}</dt>
                  <dd className="text-lg font-semibold leading-snug mt-0.5">{mathText(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      {sections.length === 0 && <p className="muted py-6">Nothing matches “{query.trim()}” in {SUBJECTS[subject]}.</p>}
    </>
  );
};

export default Formulas;
