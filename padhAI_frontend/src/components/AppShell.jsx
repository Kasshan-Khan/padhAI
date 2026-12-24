import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon';
import { ThemeButton, Wordmark } from './Brand';
import { api } from '../lib/api';
import { NAV, openChat, sectionOf } from '../lib/nav';
import { useOfflineCopy, useOnline } from '../lib/offline';
import { setSession, useSession } from '../lib/session';
import { clock, useTimer } from '../lib/timer';

const TimerChip = ({ timer }) => (
  <Link
    to="/pomodoro"
    className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 mr-1 ${timer.phase === 'focus' ? 'bg-accent text-accent-content' : 'bg-info text-base-100'}`}
    aria-label={`${timer.phase === 'focus' ? 'Focus' : 'Break'}, ${clock(timer.left)} left. Open the timer`}
  >
    <Icon name={timer.status === 'running' ? 'timer' : 'pause'} size={18} />
    <span className="timer-digits text-lg">{clock(timer.left)}</span>
  </Link>
);

// The other tools in this section. On phones, one link back is enough.
const SubNav = ({ section }) => (
  <nav className="subnav no-print mb-5" aria-label={section.label}>
    <Link to={section.to} className="lg:hidden inline-flex items-center gap-1.5 -ml-1 py-1 font-semibold muted"><Icon name="back" size={18} /> {section.label}</Link>
    <ul className="hidden lg:flex gap-7">
      {section.items.map(({ to, label }) => (
        <li key={to}><NavLink to={to} className={({ isActive }) => `block py-1 border-b-2 ${isActive ? 'border-primary font-semibold' : 'border-transparent muted hover:text-base-content'}`}>{label}</NavLink></li>
      ))}
    </ul>
  </nav>
);

const AppShell = () => {
  const { pathname } = useLocation();
  const { user } = useSession();
  const timer = useTimer();
  const needsUser = !user;
  const online = useOnline();
  useOfflineCopy();

  // Logins from older versions saved a token but no name
  useEffect(() => {
    if (needsUser) api('/auth/me').then(setSession).catch(() => {});
  }, [needsUser]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const section = sectionOf(pathname);
  const timing = timer.status !== 'idle' && timer.status !== 'done';

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[95] focus:top-3 focus:left-3 btn btn-primary">Skip to content</a>

      <header className="no-print sticky top-0 z-40 bg-base-100">
        <div className="page h-16 lg:h-20 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center">
          <Link to="/dashboard" className="w-fit"><Wordmark className="h-8 lg:h-9" /></Link>
          <nav className="hidden lg:flex gap-1" aria-label="Main">
            {NAV.map((s) => (
              <NavLink key={s.to} to={s.to} className={`rounded-full px-[1.125rem] py-2 ${s === section ? 'bg-base-200 font-bold' : 'font-medium muted hover:text-base-content'}`}>{s.label}</NavLink>
            ))}
          </nav>
          <div className="flex items-center justify-end">
            {timing && pathname !== '/pomodoro' && <TimerChip timer={timer} />}
            <button type="button" className="btn btn-ghost btn-circle" aria-label="Search" title="Search (Ctrl K)" onClick={() => window.dispatchEvent(new CustomEvent('padhai:search'))}><Icon name="search" size={21} /></button>
            <button type="button" className="btn btn-ghost btn-circle" aria-label="Ask Banku, your AI tutor" title="Ask a doubt" onClick={openChat}><Icon name="chat" size={21} /></button>
            <ThemeButton className={timing ? 'hidden min-[480px]:inline-flex' : ''} />
            <Link to="/settings" aria-label="Settings and account" className="ml-1.5 shrink-0 grid place-items-center w-10 h-10 rounded-full overflow-hidden bg-primary text-primary-content font-display font-bold">
              {user?.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" /> : (user?.name || 'Y')[0].toUpperCase()}
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="page pt-2 lg:pt-3 pb-28 lg:pb-16">
        {!online && (
          <p role="status" className="no-print mb-5 rounded-2xl bg-sand px-4 py-2.5">
            <strong>No internet.</strong> Saved notes, flashcards, formula sheets and the question bank still work. Banku needs a connection.
          </p>
        )}
        {section?.items && section.to !== pathname && <SubNav section={section} />}
        <Outlet />
      </main>

      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-base-100 border-t border-base-300 pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        {NAV.map((s) => (
          <NavLink key={s.to} to={s.to} className={`grid justify-items-center gap-0.5 pt-2.5 pb-2 text-[0.8125rem] ${s === section ? 'text-primary font-bold' : 'font-medium muted'}`}>
            <Icon name={s.icon} size={23} />{s.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default AppShell;
