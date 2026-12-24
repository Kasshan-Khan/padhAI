import { Link } from 'react-router-dom';
import { useSession } from '../lib/session';
import { ThemeButton, Wordmark } from './Brand';

// Top bar for the public pages. Signed-in pages use AppShell.
const Navbar = () => {
  const { loggedIn } = useSession();
  return (
    <header className="no-print page w-full h-16 lg:h-20 flex items-center justify-between">
      <Link to="/" className="py-2"><Wordmark /></Link>
      <nav className="flex items-center gap-1 sm:gap-2">
        <ThemeButton />
        {loggedIn ? (
          <Link to="/dashboard" className="btn btn-primary">Open padhAI</Link>
        ) : (
          <>
            <Link to="/login" className="btn btn-ghost">Log in</Link>
            <Link to="/signup" className="btn btn-primary hidden sm:inline-flex">Sign up free</Link>
          </>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
