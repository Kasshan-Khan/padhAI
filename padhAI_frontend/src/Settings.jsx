import { useRef, useState } from 'react';
import Icon from './components/Icon';
import { Busy, PageHeader, Segmented } from './components/ui';
import { LANGUAGES } from './lib/ai';
import { api } from './lib/api';
import { dayKey } from './lib/dates';
import { downloadFile } from './lib/files';
import { DEFAULT_SETTINGS } from './lib/progress';
import { clearSession, DOMAINS, setSession, useSession } from './lib/session';
import { exportStore, importStore, useStore } from './lib/store';
import { deleteAccountCopy, syncNow, turnOffSync, turnOnSync, useSyncOn, useSyncStatus } from './lib/sync';
import { toggleTheme, useTheme } from './lib/theme';
import { toast } from './lib/toast';

const Section = ({ title, children }) => (
  <section className="sheet grid md:grid-cols-[11rem_1fr] gap-x-8 gap-y-3 p-6 sm:p-7 mb-6">
    <h2 className="text-xl font-bold">{title}</h2>
    <div className="space-y-5 max-w-lg">{children}</div>
  </section>
);

const Settings = () => {
  const { user, domain } = useSession();
  const { theme } = useTheme();
  const [saved, setSaved] = useStore('settings', DEFAULT_SETTINGS);
  const settings = { ...DEFAULT_SETTINGS, ...saved };
  const [name, setName] = useState(user?.name || '');
  const [busy, setBusy] = useState('');
  const picker = useRef(null);
  const syncing = useSyncOn();
  const sync = useSyncStatus();
  const set = (change) => setSaved({ ...settings, ...change });

  const save = async (key, path, body, message) => {
    setBusy(key);
    try {
      setSession(await api(path, body));
      toast(message, { type: 'success' });
    } catch (err) {
      toast(err.message, { type: 'error' });
    } finally {
      setBusy('');
    }
  };

  const removeCopy = async () => {
    if (!window.confirm('Delete the copy of your study data from your account? What is saved in this browser stays.')) return;
    try {
      await deleteAccountCopy();
      toast('The copy in your account is deleted', { type: 'success' });
    } catch (err) {
      toast(err.message, { type: 'error' });
    }
  };

  const restore = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (!window.confirm(syncing ? 'Restore this backup? It is joined with the data in your account.' : 'Restore this backup? It replaces what is saved in this browser for each section it contains.')) return;
      const names = importStore(backup);
      toast(`Restored ${names.length} sections`, { type: 'success' });
    } catch (err) {
      toast(err instanceof SyntaxError ? 'That file is not a padhAI backup.' : err.message, { type: 'error' });
    }
  };

  return (
    <>
      <PageHeader title="Settings" />

      <div className="max-w-4xl mx-auto">
        <Section title="You">
          <form onSubmit={(e) => { e.preventDefault(); save('name', '/auth/profile', { name }, 'Name saved'); }}>
            <label className="label-text-strong" htmlFor="name">Name</label>
            <div className="flex gap-2">
              <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
              <button className="btn btn-primary" disabled={busy === 'name' || !name.trim() || name.trim() === user?.name}>Save</button>
            </div>
            {user?.email && <p className="muted mt-2">Signed in as {user.email}</p>}
          </form>
          <fieldset disabled={busy === 'domain'}>
            <legend className="label-text-strong">Studying for</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(DOMAINS).map(([key, { label }]) => (
                <button key={key} type="button" aria-pressed={domain === key} className={`btn btn-sm ${domain === key ? 'btn-primary' : 'btn-outline'}`} onClick={() => domain !== key && save('domain', '/auth/domain', { domain: key }, `Switched to ${label}`)}>{label}</button>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section title="Look">
          <Segmented label="Look" options={[{ value: 'padhai-light', label: 'Day' }, { value: 'padhai-dark', label: 'Night' }]} value={theme} onChange={(next) => next !== theme && toggleTheme()} />
        </Section>

        <Section title="Language">
          <Segmented label="Language" options={LANGUAGES} value={settings.language} onChange={(language) => set({ language })} />
          <p className="muted">Banku writes answers, notes, flashcards and questions in this language. Technical terms and formulas stay in English. The question bank and formula sheets are in English.</p>
        </Section>

        <Section title="Exam">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text-strong" htmlFor="exam">Exam name</label>
              <input id="exam" className="field" placeholder="JEE Main" value={settings.examName} onChange={(e) => set({ examName: e.target.value })} maxLength={60} />
            </div>
            <div>
              <label className="label-text-strong" htmlFor="exam-date">Date</label>
              <input id="exam-date" type="date" className="field" min={dayKey()} value={settings.examDate} onChange={(e) => set({ examDate: e.target.value })} />
            </div>
          </div>
          <p className="muted">Shows a countdown on Today. Check the official site for the date.</p>
        </Section>

        <Section title="Focus">
          <div>
            <label className="label-text-strong" htmlFor="goal">Daily goal: {settings.dailyGoal >= 60 ? `${settings.dailyGoal / 60} h` : `${settings.dailyGoal} min`}</label>
            <input id="goal" type="range" min="30" max="600" step="30" className="range range-primary range-sm" value={settings.dailyGoal} onChange={(e) => set({ dailyGoal: Number(e.target.value) })} />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="toggle toggle-primary" checked={settings.sound !== false} onChange={(e) => set({ sound: e.target.checked })} />
            Play a sound when a session ends
          </label>
        </Section>

        <Section title="Your data">
          <div>
            <label className="flex items-center gap-3 cursor-pointer font-semibold">
              <input type="checkbox" className="toggle toggle-primary" checked={syncing} onChange={(e) => (e.target.checked ? turnOnSync() : turnOffSync())} />
              Keep my study data in my account
            </label>
            <p className="muted mt-2">
              {syncing
                ? 'Tasks, notes, flashcards, scores and settings are the same on every device where this is on. Your chat with Banku stays on this device.'
                : 'Your study data is saved in this browser only. Turn this on to have it on your phone and laptop too.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
              {syncing && (
                <p role="status" className={sync.state === 'error' ? 'text-error' : ''}>
                  {sync.state === 'busy' && <Busy>Syncing</Busy>}
                  {sync.state === 'done' && `Up to date at ${new Date(sync.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`}
                  {sync.state === 'error' && `Not synced. ${sync.message}`}
                </p>
              )}
              {syncing && sync.state !== 'busy' && <button className="btn btn-sm btn-outline" onClick={syncNow}><Icon name="reset" size={16} /> Sync now</button>}
              <button className="btn btn-sm btn-ghost" onClick={removeCopy}><Icon name="trash" size={16} /> Delete the copy in my account</button>
            </div>
          </div>
          <p className="muted pt-2">A backup file is a good idea before you clear your browser data.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-outline" onClick={() => downloadFile(`padhai-backup-${dayKey()}.json`, JSON.stringify(exportStore(), null, 2), 'application/json')}><Icon name="download" /> Download backup</button>
            <button className="btn btn-outline" onClick={() => picker.current.click()}><Icon name="upload" /> Restore backup</button>
            <input ref={picker} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
          </div>
        </Section>

        <button className="btn btn-outline mt-2" onClick={() => clearSession({ onPurpose: true })}><Icon name="logout" /> Log out</button>
      </div>
    </>
  );
};

export default Settings;
