import React, { useState } from 'react';
import { Lock, Eye, EyeOff, KeyRound, Coins } from 'lucide-react';

export default function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [masterOnly, setMasterOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: masterOnly ? '' : username,
          password,
          masterOnly,
        }),
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        setError('Server old version par chal raha hai ya invalid response aaya. Server restart karein.');
        setLoading(false);
        return;
      }
      if (!res.ok || !data.ok) {
        setError(data.error || 'Login failed.');
        setLoading(false);
        return;
      }
      onLoginSuccess(data);
    } catch {
      setError('Server se connect nahi ho pa raha. Check karein ki server chal raha hai.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(145deg, #1c1917 0%, #292524 55%, #1c1917 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 420,
          padding: 28,
          borderTop: '4px solid #d4a63a',
          boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#fef8e7',
              border: '1px solid #e9d296',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#9a6b13',
              marginBottom: 10,
            }}
          >
            <Coins size={26} />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, letterSpacing: '0.04em' }}>
            GOLD WHOLESALE — FINE LEDGER
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {masterOnly
              ? 'Master Password se ledger unlock karein'
              : 'Website open karne ke liye Username aur Password enter karein'}
          </p>
        </div>

        {error && (
          <div
            className="alert-warn"
            style={{
              marginBottom: 14,
              color: '#b91c1c',
              background: '#fef2f2',
              borderColor: '#fecaca',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!masterOnly && (
            <div className="field">
              <label>Username</label>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                autoComplete="username"
                autoFocus
              />
            </div>
          )}

          <div className="field">
            <label>{masterOnly ? 'Master Password' : 'Password (or Master Password)'}</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 38 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={masterOnly ? 'Enter master password' : 'Enter password'}
                autoComplete="current-password"
                autoFocus={masterOnly}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  padding: 4,
                }}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ padding: '10px 14px' }}>
            {masterOnly ? <KeyRound size={16} /> : <Lock size={16} />}
            {loading ? 'Checking...' : masterOnly ? 'Unlock with Master Password' : 'Open Ledger'}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button
            type="button"
            onClick={() => {
              setMasterOnly((v) => !v);
              setError('');
              setPassword('');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--gold)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {masterOnly
              ? '← Back to Username & Password Login'
              : 'Forgot Username/Password? Unlock with Master Password'}
          </button>
        </div>
      </div>
    </div>
  );
}
