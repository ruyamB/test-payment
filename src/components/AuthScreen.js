'use client';

import { useState } from 'react';

export default function AuthScreen({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        onAuthSuccess(data.user);
      } else {
        setError(data.error || 'Something went wrong');
      }
    } catch (err) {
      setLoading(false);
      setError('Failed to connect to the server');
    }
  };

  return (
    <div className="auth-container animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      justifyContent: 'center',
      padding: '30px',
      gap: '40px'
    }}>
      {/* Title / Logo Area */}
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <img
          src="/payment_asset.png"
          alt="PayUP Branded Asset"
          style={{
            width: '90px',
            height: '90px',
            objectFit: 'contain',
            filter: 'drop-shadow(0px 8px 12px rgba(0,0,0,0.08))',
            animation: 'logoPulse 3s ease-in-out infinite'
          }}
        />
        <h1 className="logo-title" style={{
          fontSize: '2.5rem',
          fontWeight: 800,
          color: 'var(--text-primary)',
          letterSpacing: '-1px',
          textShadow: '3px 3px 6px rgba(0,0,0,0.06), -3px -3px 6px #fff',
          display: 'inline-block',
          padding: '10px 25px',
          borderRadius: '20px',
          background: 'var(--bg-color)',
          boxShadow: 'var(--nm-shadow-outset-sm)'
        }}>
          Pay<span style={{ color: 'var(--color-primary)' }}>UP</span>
        </h1>
        <p style={{
          marginTop: '15px',
          fontSize: '0.9rem',
          color: 'var(--text-secondary)',
          fontWeight: 500
        }}>
          {isLogin ? 'Welcome back! Log in to pay up.' : 'Start tracking expenses elegantly.'}
        </p>
      </div>

      {/* Form Container */}
      <div className="nm-outset animate-scale-up" style={{
        padding: '30px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        {/* Sliding Tab Switcher */}
        <div className="nm-inset-sm" style={{
          display: 'flex',
          padding: '6px',
          position: 'relative',
          borderRadius: '15px'
        }}>
          <button
            onClick={() => { setIsLogin(true); setError(''); }}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              background: isLogin ? 'var(--bg-color)' : 'transparent',
              boxShadow: isLogin ? 'var(--nm-shadow-outset-sm)' : 'none',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: isLogin ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
          >
            Login
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(''); }}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              background: !isLogin ? 'var(--bg-color)' : 'transparent',
              boxShadow: !isLogin ? 'var(--nm-shadow-outset-sm)' : 'none',
              borderRadius: '10px',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: !isLogin ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div className="error-box animate-fade-in" style={{
              padding: '12px',
              borderRadius: '12px',
              background: 'rgba(214, 48, 49, 0.08)',
              border: '1px solid rgba(214, 48, 49, 0.2)',
              color: 'var(--color-danger)',
              fontSize: '0.85rem',
              fontWeight: 500,
              textAlign: 'center'
            }}>
              ⚠️ {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', paddingLeft: '4px' }}>
              Username
            </label>
            <input
              type="text"
              className="nm-input"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoComplete="username"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', paddingLeft: '4px' }}>
              Password
            </label>
            <input
              type="password"
              className="nm-input"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </div>

          <button
            type="submit"
            className="nm-button"
            disabled={loading}
            style={{
              padding: '16px',
              marginTop: '10px',
              fontSize: '1rem',
              background: 'var(--bg-color)',
              color: 'var(--color-primary)',
              borderRadius: '15px',
              border: '1px solid rgba(255,255,255,0.4)',
              boxShadow: 'var(--nm-shadow-outset-sm)'
            }}
          >
            {loading ? 'Processing...' : isLogin ? 'SIGN IN' : 'GET STARTED'}
          </button>
        </form>
      </div>

      {/* Footer text */}
      <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
        {isLogin ? (
          <p>
            Don't have an account?{' '}
            <span
              onClick={() => setIsLogin(false)}
              style={{ color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 600 }}
            >
              Sign Up
            </span>
          </p>
        ) : (
          <p>
            Already a user?{' '}
            <span
              onClick={() => setIsLogin(true)}
              style={{ color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 600 }}
            >
              Log In
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
