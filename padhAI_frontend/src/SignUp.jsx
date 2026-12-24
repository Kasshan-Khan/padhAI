import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from './components/AuthLayout';
import GoogleLoginButton from './components/GoogleLoginButton';
import PasswordField from './components/PasswordField';
import { Busy, ErrorNote } from './components/ui';
import { api } from './lib/api';
import { DOMAINS, setSession, useSession } from './lib/session';

const Signup = () => {
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const { loggedIn } = useSession();
  const [form, setForm] = useState({ name: '', email: '', password: '', goal: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  if (loggedIn && !busy) return <Navigate to="/dashboard" replace />;

  const enter = (session) => {
    setSession(session);
    navigate(session.user?.goal ? from || '/dashboard' : '/domain-selection', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.goal) {
      setError('Choose what you are studying for.');
      return;
    }
    setBusy(true);
    try {
      const session = await api('/auth/signup', form);
      // A server from before this version creates the account without logging in
      enter(session.token ? session : await api('/auth/login', { email: form.email, password: form.password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your account" intro="Free, and it takes under a minute.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <fieldset>
          <legend className="label-text-strong">I am studying for</legend>
          <div className="grid grid-cols-[1fr_1fr_1.35fr] sm:grid-cols-3 gap-2 sm:gap-2.5">
            {Object.entries(DOMAINS).map(([key, { label }], i) => (
              <label
                key={key}
                className={`option flex-col justify-center gap-1.5 cursor-pointer px-1 py-3 focus-within:ring-2 focus-within:ring-primary/50 focus-within:ring-offset-2 focus-within:ring-offset-base-100 ${form.goal === key ? 'option-chosen' : ''}`}
              >
                <input type="radio" name="goal" value={key} checked={form.goal === key} onChange={() => set('goal')(key)} className="sr-only" />
                <span className={`bubble ${form.goal === key ? 'bubble-filled animate-fill-bubble' : ''}`} style={{ '--bubble': '1.5rem' }}>{'ABC'[i]}</span>
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label-text-strong" htmlFor="name">Name</label>
          <input id="name" type="text" className="field" value={form.name} onChange={(e) => set('name')(e.target.value)} autoComplete="name" maxLength={80} required />
        </div>
        <div>
          <label className="label-text-strong" htmlFor="email">Email</label>
          <input id="email" type="email" className="field" value={form.email} onChange={(e) => set('email')(e.target.value)} autoComplete="email" required />
        </div>
        <PasswordField value={form.password} onChange={set('password')} autoComplete="new-password" minLength={8} hint="At least 8 characters." />
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? <Busy>Creating your account</Busy> : 'Create account'}</button>
      </form>
      <GoogleLoginButton onSession={enter} onError={setError} />
      <p className="mt-7 text-center">
        Already have an account? <Link to="/login" state={{ from }} className="font-semibold underline underline-offset-4">Log in</Link>
      </p>
    </AuthLayout>
  );
};

export default Signup;
