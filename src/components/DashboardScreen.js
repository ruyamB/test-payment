'use client';

import { useState, useEffect } from 'react';

export default function DashboardScreen({ user, onSelectMonth, onLogout, theme, toggleTheme, onAdminClick }) {
  const [months, setMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMonthName, setNewMonthName] = useState('');
  const [modalError, setModalError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchMonths = async () => {
    try {
      const res = await fetch('/api/months');
      if (res.ok) {
        const data = await res.ok ? await res.json() : null;
        if (data && data.months) {
          setMonths(data.months);
        }
      }
    } catch (err) {
      console.error('Failed to load months', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonths();
  }, []);

  const handleCreateMonth = async (e) => {
    e.preventDefault();
    if (!newMonthName.trim()) {
      setModalError('Please enter a month name');
      return;
    }
    
    // Validate format (e.g., "MAY 26" or "May 2026")
    const cleanName = newMonthName.trim().toUpperCase();

    // Block future months (next month or later) entirely
    if (isFutureMonth(cleanName)) {
      setModalError('Blocked: You cannot create a card folder for next month or future months!');
      return;
    }
    
    setCreating(true);
    setModalError('');
    
    try {
      const res = await fetch('/api/months', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName })
      });
      
      const data = await res.json();
      if (res.ok) {
        setNewMonthName('');
        setShowAddModal(false);
        fetchMonths(); // Refresh list
        onSelectMonth(data.month); // Jump to details of created month
      } else {
        setModalError(data.error || 'Failed to create month card');
      }
    } catch (err) {
      setModalError('Network error');
    } finally {
      setCreating(false);
    }
  };

  // Timezone-safe helper to parse a month card name (like "JULY 26") and compare it to the current IST month
  const isFutureMonth = (monthName) => {
    if (!monthName) return false;
    
    const clean = monthName.trim().toUpperCase();
    const parts = clean.split(' ');
    if (parts.length < 2) return false;
    
    const mName = parts[0];
    const yPart = parts[1];
    
    const shortMonths = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const longMonths = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    
    let mIndex = shortMonths.indexOf(mName.substring(0, 3));
    if (mIndex === -1) {
      mIndex = longMonths.indexOf(mName);
    }
    if (mIndex === -1) return false;
    
    let year = parseInt(yPart);
    if (isNaN(year)) return false;
    if (year < 100) {
      year += 2000;
    }
    
    // Get current date in IST
    const todayISTStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
    
    const [tYear, tMonth] = todayISTStr.split('-').map(Number);
    const sMonthNum = mIndex + 1;
    
    const diffMonths = (year - tYear) * 12 + (sMonthNum - tMonth);
    return diffMonths > 0;
  };

  // Helper to suggest current month name like "MAY 26" based on Indian Standard Time (IST)
  const getSuggestedMonth = () => {
    const todayISTStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
    
    const [year, monthNum] = todayISTStr.split('-').map(Number);
    const monthsList = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const m = monthsList[monthNum - 1];
    const y = year.toString().slice(-2);
    return `${m} ${y}`;
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px'
    }}>
      {/* Top Bar / Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
        width: '100%',
        gap: '12px'
      }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 650, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>HELLO,</span>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginTop: '2px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            width: '100%'
          }} title={`@${user?.username}`}>
            @{user?.username}
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          {user?.role === 'Admin' && (
            <button
              onClick={onAdminClick}
              className="nm-button"
              style={{
                padding: '10px 16px',
                fontSize: '0.85rem',
                borderRadius: '12px',
                color: 'var(--color-primary)',
                fontWeight: 700,
                border: '1px solid rgba(63, 81, 181, 0.2)'
              }}
            >
              Admin Panel
            </button>
          )}
          <button
            onClick={onLogout}
            className="nm-button"
            style={{
              padding: '10px 16px',
              fontSize: '0.85rem',
              borderRadius: '12px',
              color: 'var(--color-danger)',
              fontWeight: 700
            }}
          >
            Logout
          </button>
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
      </div>

      {/* Main Grid Title */}
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Expense Folders
        </h3>
        <p style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Select a workspace or add a new one.</p>
      </div>

      {/* Month Folders Grid */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '8px 4px',
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '20px',
        alignContent: 'start',
        maxHeight: 'calc(100% - 150px)'
      }}>
        {/* ADD MONTH Folder Button (Neumorphic Outset with + inside) */}
        <div
          onClick={() => {
            setNewMonthName(getSuggestedMonth());
            setShowAddModal(true);
          }}
          className="nm-outset animate-scale-up"
          style={{
            height: '140px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: 'pointer',
            border: '2px dashed var(--text-muted)',
            backgroundColor: 'transparent',
            boxShadow: 'var(--nm-shadow-outset-sm)',
            transition: 'var(--transition-bounce)',
            gap: '12px'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'none';
          }}
        >
          <div className="nm-outset-sm" style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '1.5rem',
            color: '#3F51B5',
            fontWeight: 'bold',
            boxShadow: 'var(--nm-shadow-outset-sm)',
            backgroundColor: 'var(--bg-color)'
          }}>
            +
          </div>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Add Month</span>
        </div>

        {loading ? (
          // Loader cards
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="nm-outset" style={{ height: '140px', opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
          ))
        ) : (
          months.map((month) => (
            <div
              key={month.id}
              onClick={() => onSelectMonth(month)}
              className="nm-outset animate-scale-up"
              style={{
                height: '140px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'var(--transition-bounce)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
              }}
            >
              {/* Folder Icon / Month Code */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '1.2rem', color: '#ffbe76' }}>📁</span>
                  <span style={{
                    fontSize: '0.95rem',
                    fontWeight: 850,
                    color: '#3F51B5', // beautiful royal indigo/blue color matching screenshot
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase'
                  }}>
                    {month.name.split(' ')[0]}
                  </span>
                </div>
                {month.name.split(' ')[1] && (
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    '{month.name.split(' ')[1]}
                  </span>
                )}
              </div>

              {/* Summary Stats */}
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {month.entryCount} entries
                </span>
                <h4 style={{
                  fontSize: '1.2rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginTop: '4px'
                }}>
                  ₹{month.totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h4>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Neumorphic Modal Overlay for Adding Month */}
      {showAddModal && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.15)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 100,
          padding: '20px'
        }} onClick={() => setShowAddModal(false)}>
          <div
            className="nm-outset-lg animate-scale-up"
            style={{
              width: '100%',
              maxWidth: '340px',
              padding: '28px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              backgroundColor: 'var(--bg-color)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center' }}>
              Create Month Card
            </h4>
            
            {modalError && (
              <div style={{
                padding: '10px',
                borderRadius: '8px',
                background: 'rgba(214, 48, 49, 0.08)',
                color: 'var(--color-danger)',
                fontSize: '0.8rem',
                fontWeight: 500,
                textAlign: 'center'
              }}>
                {modalError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Month & Year Code (e.g. JUN 26)
              </label>
              <input
                type="text"
                className="nm-input"
                placeholder="e.g. JUN 26"
                value={newMonthName}
                onChange={(e) => setNewMonthName(e.target.value)}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: '14px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="nm-button"
                style={{ flex: 1, padding: '12px', borderRadius: '12px', fontSize: '0.9rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateMonth}
                disabled={creating}
                className="nm-button"
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  fontSize: '0.9rem',
                  color: 'var(--color-primary)'
                }}
              >
                {creating ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
