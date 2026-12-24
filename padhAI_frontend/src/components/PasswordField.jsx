import { useState } from 'react';

const PasswordField = ({ value, onChange, autoComplete, hint, minLength }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="label-text-strong" htmlFor="password">Password</label>
      <div className="relative">
        <input
          id="password"
          type={visible ? 'text' : 'password'}
          className="field pr-16"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={minLength}
          aria-describedby={hint ? 'password-hint' : undefined}
          required
        />
        <button type="button" className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 font-semibold rounded-md hover:bg-base-300/60" onClick={() => setVisible(!visible)} aria-pressed={visible}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && <p id="password-hint" className="mt-1.5 text-[0.95rem] muted">{hint}</p>}
    </div>
  );
};

export default PasswordField;
