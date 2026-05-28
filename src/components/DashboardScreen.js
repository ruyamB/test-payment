'use client';

import { useState, useEffect } from 'react';

export default function DashboardScreen({ user, onSelectMonth, onLogout }) {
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

  // Helper to suggest current month name like "MAY 26"
  const getSuggestedMonth = () => {
    const monthsList = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const now = new Date();
    const m = monthsList[now.getMonth()];
    const y = now.getFullYear().toString().slice(-2);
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
        marginBottom: '32px'
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>HELLO,</span>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
            @{user?.username}
          </h2>
        </div>
        <button
          onClick={onLogout}
          className="nm-button"
          style={{
            padding: '10px 16px',
            fontSize: '0.85rem',
            borderRadius: '12px',
            color: 'var(--color-danger)',
            gap: '6px'
          }}
        >
          Logout
        </button>
      </div>

      {/* Main Grid Title */}
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Expense Folders
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Select a workspace or add a new one.</p>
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
            color: 'var(--color-primary)',
            fontWeight: 'bold',
            boxShadow: 'var(--nm-shadow-outset-sm)',
            backgroundColor: 'var(--bg-color)'
          }}>
            +
          </div>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Add Month</span>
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
                <span style={{
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  color: 'var(--color-primary)',
                  letterSpacing: '0.5px',
                  background: 'rgba(108, 92, 231, 0.08)',
                  padding: '4px 10px',
                  borderRadius: '8px'
                }}>
                  📂 {month.name.split(' ')[0]}
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  '26
                </span>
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
