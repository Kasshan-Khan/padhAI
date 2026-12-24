import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from './components/AuthLayout';
import GoogleLoginButton from './components/GoogleLoginButton';
import PasswordField from './components/PasswordField';
import { Busy, ErrorNote } from './components/ui';
import { api } from './lib/api';
import { setSession, useSession } from './lib/session';

const Login = () => {
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const { loggedIn } = useSession();
  const [notice] = useState(() => sessionStorage.getItem('loginNotice'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => sessionStorage.removeItem('loginNotice'), []);

  if (loggedIn && !busy) return <Navigate to={from || '/dashboard'} replace />;

  const enter = (session) => {
    setSession(session);
    navigate(session.user?.goal ? from || '/dashboard' : '/domain-selection', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      enter(await api('/auth/login', { email, password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" intro={notice || 'Banku kept your place.'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <div>
          <label className="label-text-strong" htmlFor="email">Email</label>
          <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? <Busy>Logging in</Busy> : 'Log in'}</button>
      </form>
      <GoogleLoginButton onSession={enter} onError={setError} />
      <p className="mt-7 text-center">
        New to padhAI? <Link to="/signup" state={{ from }} className="font-semibold underline underline-offset-4">Create an account</Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
