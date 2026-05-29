'use client';

import { useState } from 'react';

export default function AccountScreen({ user, onLogout, theme, toggleTheme }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('UI/UX');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category
        })
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        setSuccess('Bug report submitted successfully! Thank you.');
        setTitle('');
        setDescription('');
        setCategory('UI/UX');
      } else {
        setError(data.error || 'Failed to submit report.');
      }
    } catch (err) {
      setLoading(false);
      setError('Failed to submit report. Please check your network.');
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'Admin': return 'var(--color-entertainment)';
      case 'Tester': return 'var(--color-success)';
      case 'Temp': return '#f1c40f';
      case 'FLING': return '#3F51B5';
      case 'FWB': return '#9b5de5';
      case 'SNSP': return '#ff9f43';
      case 'SERIOUS': return '#ee5253';
      default: return 'var(--text-muted)';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px 20px 84px 20px', // Extra bottom padding for BottomNavBar clearance
      overflowY: 'auto'
    }}>
      {/* Title Header */}
      <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '10px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          My Account
        </h2>
        <p style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Manage your profile & report issues</p>
      </div>

      {/* Profile Overview Card */}
      <div className="nm-outset" style={{ padding: '20px 18px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '0.7rem', fontWeight: 650, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>USERNAME</span>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px', wordBreak: 'break-all' }}>
              @{user?.username}
            </h3>
          </div>
          <span style={{
            backgroundColor: getRoleBadgeColor(user?.role),
            color: '#fff',
            fontSize: '0.7rem',
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: '10px',
            letterSpacing: '0.5px',
            textTransform: 'uppercase',
            boxShadow: '0 4px 6px rgba(0,0,0,0.06)'
          }}>
            {user?.role || 'Guest'}
          </span>
        </div>

        <div style={{ borderTop: '1px solid rgba(0,0,0,0.04)', paddingTop: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Activated:</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{formatDate(user?.subscriptionActivatedAt)}</span>
          </div>
          {user?.roleExpiry && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <span style={{ color: 'var(--text-danger)', fontWeight: 500 }}>Expires:</span>
              <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>{formatDate(user?.roleExpiry)}</span>
            </div>
          )}
        </div>

        {/* Quick Settings: Theme & Logout */}
        <div style={{ display: 'flex', gap: '14px', marginTop: '4px' }}>
          <button
            onClick={toggleTheme}
            className="nm-button"
            style={{
              flex: 1,
              padding: '12px',
              borderRadius: '14px',
              fontSize: '0.85rem',
              display: 'flex',
              gap: '6px',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <span>{theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}</span>
          </button>
          
          <button
            onClick={onLogout}
            className="nm-button"
            style={{
              flex: 1,
              padding: '12px',
              borderRadius: '14px',
              fontSize: '0.85rem',
              color: 'var(--color-danger)',
              fontWeight: 700,
              display: 'flex',
              gap: '6px',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <span>🚪 Logout</span>
          </button>
        </div>
      </div>

      {/* Report a Bug Form */}
      <div className="nm-outset" style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            🐞 Report a Bug
          </h3>
          <p style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-secondary)', marginTop: '4px' }}>
            Encountered an issue? Describe it to the administrator panel.
          </p>
        </div>

        {error && (
          <div className="error-box animate-fade-in" style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'rgba(214, 48, 49, 0.08)',
            border: '1px solid rgba(214, 48, 49, 0.15)',
            color: 'var(--color-danger)',
            fontSize: '0.8rem',
            fontWeight: 500,
            textAlign: 'center'
          }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="animate-fade-in" style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'rgba(16, 172, 132, 0.08)',
            border: '1px solid rgba(16, 172, 132, 0.15)',
            color: 'var(--color-success)',
            fontSize: '0.8rem',
            fontWeight: 650,
            textAlign: 'center'
          }}>
            ✨ {success}
          </div>
        )}

        <form onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Bug Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Short Summary / Title
            </label>
            <input
              type="text"
              className="nm-input"
              placeholder="e.g. Calculation error on June sheet"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={loading}
              required
              style={{ fontSize: '0.85rem', padding: '10px 14px' }}
            />
          </div>

          {/* Bug Category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Category
            </label>
            <div className="nm-inset-sm" style={{ padding: '2px', borderRadius: '14px' }}>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <option value="UI/UX" style={{ backgroundColor: 'var(--bg-color)' }}>🎨 UI / Layout Issue</option>
                <option value="Calculation" style={{ backgroundColor: 'var(--bg-color)' }}>🔢 Calculation Error</option>
                <option value="Loading" style={{ backgroundColor: 'var(--bg-color)' }}>⌛ Loading / Delay</option>
                <option value="Other" style={{ backgroundColor: 'var(--bg-color)' }}>💡 Other / Request</option>
              </select>
            </div>
          </div>

          {/* Bug Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Describe the Bug
            </label>
            <textarea
              className="nm-input"
              rows={4}
              placeholder="Please provide steps to reproduce or details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              required
              style={{
                fontSize: '0.85rem',
                padding: '10px 14px',
                resize: 'none',
                fontFamily: 'inherit',
                lineHeight: '1.4'
              }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="nm-button"
            disabled={loading}
            style={{
              padding: '12px',
              borderRadius: '14px',
              marginTop: '6px',
              fontSize: '0.9rem',
              color: 'var(--color-primary)'
            }}
          >
            {loading ? 'Submitting...' : 'Submit Bug Report'}
          </button>
        </form>
      </div>
    </div>
  );
}
