import { GoogleLogin } from '@react-oauth/google';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';

const GoogleLoginButton = ({ onSession, onError }) => {
  const { isDark } = useTheme();

  const handleSuccess = async (response) => {
    try {
      onSession(await api('/auth/google', { token: response.credential }));
    } catch (error) {
      onError(error.message);
    }
  };

  // Without a client id Google shows an error, so leave the button out
  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <div className="flex items-center gap-4 my-6 muted">
        <span className="h-px flex-1 bg-base-300" />
        or
        <span className="h-px flex-1 bg-base-300" />
      </div>
      <div className="flex justify-center min-h-[40px]" style={{ colorScheme: 'light' }}>
        <GoogleLogin
          key={isDark ? 'dark' : 'light'}
          onSuccess={handleSuccess}
          onError={() => onError('Google sign-in was cancelled or blocked. Please try again.')}
          theme={isDark ? 'filled_black' : 'outline'}
          size="large"
          shape="pill"
          text="continue_with"
          // Google wants a fixed width, so narrow phones get a narrower button
          width={String(Math.min(320, window.innerWidth - 84))}
        />
      </div>
    </>
  );
};

export default GoogleLoginButton;
