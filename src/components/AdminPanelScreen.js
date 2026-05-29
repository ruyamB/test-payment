'use client';

import { useState, useEffect } from 'react';

export default function AdminPanelScreen({ user, onBack, theme, toggleTheme }) {
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [activeTab, setActiveTab] = useState('users'); // users, reports
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        if (data && data.users) {
          setUsers(data.users);
        }
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to load users');
      }
    } catch (err) {
      setError('Failed to connect to the server');
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/admin/reports');
      if (res.ok) {
        const data = await res.json();
        if (data && data.reports) {
          setReports(data.reports);
        }
      }
    } catch (err) {
      console.error('Failed to load bug reports silently', err);
    }
  };

  // Initial fetch on mount & poll every 5 seconds for bug reports auto-updating!
  useEffect(() => {
    fetchUsers();
    fetchReports();

    const interval = setInterval(() => {
      fetchReports();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleDeleteUser = async (targetUserId, targetUsername) => {
    if (!confirm(`Are you absolutely sure you want to delete user @${targetUsername}? This will delete all their months, expenses, and reports permanently.`)) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/admin/users?id=${targetUserId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setSuccess(`User @${targetUsername} was permanently deleted.`);
        fetchUsers(); // refresh list
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete user');
      }
    } catch (err) {
      setError('Failed to contact server');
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

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'UI/UX': return 'var(--color-food)';
      case 'Calculation': return 'var(--color-utilities)';
      case 'Loading': return 'var(--color-shopping)';
      default: return 'var(--color-others)';
    }
  };

  const getCategoryEmoji = (cat) => {
    switch (cat) {
      case 'UI/UX': return '🎨';
      case 'Calculation': return '🔢';
      case 'Loading': return '⌛';
      default: return '💡';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px'
    }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        width: '100%'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={onBack}
            className="nm-button"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              fontSize: '1.1rem',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 0
            }}
            title="Go Back"
          >
            ←
          </button>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Admin Panel
            </h2>
            <p style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>System Oversight Panel</p>
          </div>
        </div>

        <button
          onClick={toggleTheme}
          className="nm-button"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            fontSize: '1.15rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 0
          }}
          title="Toggle Theme"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>

      {/* Sliding Sub-tab Switcher (Neumorphic Inset) */}
      <div className="nm-inset-sm" style={{
        display: 'flex',
        padding: '5px',
        borderRadius: '16px',
        marginBottom: '20px'
      }}>
        <button
          onClick={() => { setActiveTab('users'); setError(''); setSuccess(''); }}
          style={{
            flex: 1,
            padding: '8px',
            border: 'none',
            background: activeTab === 'users' ? 'var(--bg-color)' : 'transparent',
            boxShadow: activeTab === 'users' ? 'var(--nm-shadow-outset-sm)' : 'none',
            borderRadius: '11px',
            fontSize: '0.85rem',
            fontWeight: 700,
            color: activeTab === 'users' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'var(--transition-smooth)'
          }}
        >
          👥 User Accounts ({users.length})
        </button>
        <button
          onClick={() => { setActiveTab('reports'); setError(''); setSuccess(''); }}
          style={{
            flex: 1,
            padding: '8px',
            border: 'none',
            background: activeTab === 'reports' ? 'var(--bg-color)' : 'transparent',
            boxShadow: activeTab === 'reports' ? 'var(--nm-shadow-outset-sm)' : 'none',
            borderRadius: '11px',
            fontSize: '0.85rem',
            fontWeight: 700,
            color: activeTab === 'reports' ? 'var(--text-primary)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'var(--transition-smooth)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          🐞 Bug Reports ({reports.length})
          <span style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-danger)',
            animation: 'pulse 1.5s infinite'
          }} title="Auto-updating Active Poll" />
        </button>
      </div>

      {/* Info Boxes */}
      {error && (
        <div className="error-box animate-fade-in" style={{
          padding: '12px',
          borderRadius: '12px',
          background: 'rgba(214, 48, 49, 0.08)',
          border: '1px solid rgba(214, 48, 49, 0.2)',
          color: 'var(--color-danger)',
          fontSize: '0.85rem',
          fontWeight: 500,
          textAlign: 'center',
          marginBottom: '16px'
        }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div className="animate-fade-in" style={{
          padding: '12px',
          borderRadius: '12px',
          background: 'rgba(16, 172, 132, 0.08)',
          border: '1px solid rgba(16, 172, 132, 0.2)',
          color: 'var(--color-success)',
          fontSize: '0.85rem',
          fontWeight: 650,
          textAlign: 'center',
          marginBottom: '16px'
        }}>
          ✨ {success}
        </div>
      )}

      {/* TAB CONTENT */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '6px 2px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        maxHeight: 'calc(100% - 130px)'
      }}>
        {activeTab === 'users' ? (
          // USER ACCOUNTS TAB
          loading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="nm-outset" style={{ height: '110px', opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
            ))
          ) : users.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              No registered users found.
            </div>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="nm-outset animate-scale-up"
                style={{
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  border: u.id === user.id ? '1px dashed var(--color-primary)' : '1px solid rgba(255,255,255,0.4)'
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 style={{
                      fontSize: '0.95rem',
                      fontWeight: 750,
                      color: 'var(--text-primary)',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      maxWidth: '140px'
                    }} title={u.username}>
                      @{u.username}
                    </h4>
                    <span style={{
                      backgroundColor: getRoleBadgeColor(u.role),
                      color: '#fff',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '8px',
                      letterSpacing: '0.5px'
                    }}>
                      {u.role || 'GUEST'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '10px' }}>
                    <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      📅 Registered: {formatDate(u.createdAt)}
                    </p>
                    {u.role && (
                      <p style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                        ⚡ Activated: {formatDate(u.subscriptionActivatedAt)}
                      </p>
                    )}
                    {u.roleExpiry && (
                      <p style={{ fontSize: '0.68rem', color: 'var(--text-danger)', fontWeight: 600 }}>
                        ⏳ Expires: {formatDate(u.roleExpiry)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                {u.id !== user.id ? (
                  <button
                    onClick={() => handleDeleteUser(u.id, u.username)}
                    className="nm-button"
                    style={{
                      padding: '8px 12px',
                      fontSize: '0.72rem',
                      color: 'var(--color-danger)',
                      fontWeight: 700,
                      borderRadius: '10px',
                      flexShrink: 0
                    }}
                  >
                    Delete
                  </button>
                ) : (
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', flexShrink: 0, paddingRight: '8px' }}>
                    (You)
                  </span>
                )}
              </div>
            ))
          )
        ) : (
          // BUG REPORTS TAB (AUTO-UPDATING)
          reports.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }} className="animate-fade-in">
              ✨ No bug reports logged in the system. Everything is pristine!
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="nm-outset animate-scale-up"
                style={{
                  padding: '18px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  backgroundColor: 'var(--bg-color)',
                  borderLeft: `4px solid ${getCategoryColor(rep.category)}`
                }}
              >
                {/* Header: Emoji + Title */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.25rem' }}>{getCategoryEmoji(rep.category)}</span>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: '1.2' }}>
                      {rep.title}
                    </h4>
                  </div>
                  <span style={{
                    backgroundColor: 'rgba(0,0,0,0.05)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '8px'
                  }}>
                    {rep.category}
                  </span>
                </div>

                {/* Submitter & Date */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  <span>Reporter: <b>@{rep.username}</b></span>
                  <span>{formatDate(rep.createdAt)}</span>
                </div>

                {/* Description Box */}
                <div className="nm-inset-sm" style={{
                  padding: '10px 12px',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  lineHeight: '1.4',
                  borderRadius: '10px',
                  whiteSpace: 'pre-wrap',
                  backgroundColor: 'var(--bg-color)',
                  boxShadow: 'var(--nm-shadow-inset-sm)'
                }}>
                  {rep.description}
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}
