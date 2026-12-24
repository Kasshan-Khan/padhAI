import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from './components/AuthLayout';
import { ErrorNote } from './components/ui';
import { api } from './lib/api';
import { DOMAINS, setSession } from './lib/session';

const DomainSelection = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  const choose = async (domain) => {
    setSelected(domain);
    setError('');
    try {
      setSession(await api('/auth/domain', { domain }));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setSelected('');
    }
  };

  return (
    <AuthLayout title="What are you studying for?" intro="This picks your lectures, teachers and questions. You can change it later in Settings.">
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        {Object.entries(DOMAINS).map(([key, { full, blurb }], i) => (
          <button
            key={key}
            type="button"
            disabled={Boolean(selected)}
            onClick={() => choose(key)}
            className={`option w-full gap-4 px-5 py-4 ${selected === key ? 'option-chosen' : ''}`}
          >
            <span className={`bubble ${selected === key ? 'bubble-filled animate-fill-bubble' : ''}`} style={{ '--bubble': '2.25rem' }}>{'ABC'[i]}</span>
            <span>
              <span className="block font-display font-bold text-xl leading-tight">{full}</span>
              <span className="muted">{blurb}</span>
            </span>
          </button>
        ))}
      </div>
    </AuthLayout>
  );
};

export default DomainSelection;
