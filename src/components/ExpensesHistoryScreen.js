'use client';

import { useState, useEffect } from 'react';

export default function ExpensesHistoryScreen({ user, theme, toggleTheme }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const fetchAllExpenses = async () => {
    try {
      const res = await fetch('/api/expenses');
      if (res.ok) {
        const data = await res.json();
        if (data && data.expenses) {
          setExpenses(data.expenses);
        }
      }
    } catch (err) {
      console.error('Failed to load expenses history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllExpenses();
  }, []);

  const categories = [
    { value: 'ALL', label: '📁 All Categories' },
    { value: 'Food', label: '🍔 Food' },
    { value: 'Utilities', label: '🔌 Utilities' },
    { value: 'Shopping', label: '🛍️ Shopping' },
    { value: 'Transport', label: '🚗 Transport' },
    { value: 'Entertainment', label: '🎬 Entertainment' },
    { value: 'Health', label: '🏥 Health' },
    { value: 'Others', label: '💡 Others' }
  ];

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Food': return 'var(--color-food)';
      case 'Utilities': return 'var(--color-utilities)';
      case 'Shopping': return 'var(--color-shopping)';
      case 'Transport': return 'var(--color-transport)';
      case 'Entertainment': return 'var(--color-entertainment)';
      case 'Health': return 'var(--color-health)';
      default: return 'var(--color-others)';
    }
  };

  const getCategoryEmoji = (cat) => {
    switch (cat) {
      case 'Food': return '🍔';
      case 'Utilities': return '🔌';
      case 'Shopping': return '🛍️';
      case 'Transport': return '🚗';
      case 'Entertainment': return '🎬';
      case 'Health': return '🏥';
      default: return '💡';
    }
  };

  // Filter expenses based on search term & category selection
  const filteredExpenses = expenses.filter(e => {
    const matchesSearch =
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase()) ||
      e.amount.toString().includes(search);
    const matchesCategory = selectedCategory === 'ALL' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate stats
  const totalSpent = filteredExpenses
    .filter(e => e.type !== 'In')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalEarned = filteredExpenses
    .filter(e => e.type === 'In')
    .reduce((sum, e) => sum + e.amount, 0);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px 20px 84px 20px', // Bottom Nav clearance
      overflow: 'hidden'
    }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        width: '100%'
      }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            All Expenses
          </h2>
          <p style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Master Ledger Registry</p>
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

      {/* Summary Outset Card */}
      <div className="nm-outset" style={{
        padding: '16px 20px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--bg-color)'
      }}>
        <div>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>TOTAL OUTFLOW</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--color-danger)', marginTop: '2px' }}>
            ₹{totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div style={{ textAlign: 'right', borderLeft: '1px solid rgba(0,0,0,0.06)', paddingLeft: '20px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>TOTAL INFLOW</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--color-success)', marginTop: '2px' }}>
            ₹{totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>

      {/* Search and Filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
        {/* Search Input */}
        <input
          type="text"
          className="nm-input"
          placeholder="🔍 Search descriptions, categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={loading}
          style={{ width: '100%', padding: '10px 14px', fontSize: '0.85rem' }}
        />

        {/* Category horizontal scrolling selector */}
        <div style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          padding: '4px 4px',
          maskImage: 'linear-gradient(to right, black 85%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, black 85%, transparent 100%)'
        }}>
          {categories.map((cat) => {
            const isSel = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={isSel ? 'nm-inset-sm' : 'nm-button'}
                style={{
                  padding: '6px 14px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: 650,
                  whiteSpace: 'nowrap',
                  boxShadow: isSel ? 'var(--nm-shadow-inset-sm)' : 'var(--nm-shadow-outset-sm)',
                  border: isSel ? 'none' : '1px solid rgba(255,255,255,0.4)',
                  cursor: 'pointer',
                  backgroundColor: 'var(--bg-color)'
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expenses List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '4px 2px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="nm-outset" style={{ height: '70px', opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
          ))
        ) : filteredExpenses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            No expenses found matching the search.
          </div>
        ) : (
          filteredExpenses.map((exp) => (
            <div
              key={exp.id}
              className="nm-outset animate-scale-up"
              style={{
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}
            >
              {/* Left Side Icon + Description */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                {/* Category Icon Emblem */}
                <div
                  className="nm-outset-sm"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: 'var(--bg-color)',
                    borderLeft: `3px solid ${getCategoryColor(exp.category)}`,
                    fontSize: '1.15rem',
                    flexShrink: 0
                  }}
                >
                  {getCategoryEmoji(exp.category)}
                </div>

                <div style={{ minWidth: 0 }}>
                  <h4 style={{
                    fontSize: '0.88rem',
                    fontWeight: 750,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    textOverflow: 'ellipsis',
                    overflow: 'hidden'
                  }} title={exp.description}>
                    {exp.description}
                  </h4>
                  <span style={{ fontSize: '0.68rem', fontWeight: 650, color: 'var(--text-muted)' }}>
                    {formatDate(exp.date)} • {exp.category}
                  </span>
                </div>
              </div>

              {/* Right Side Amount */}
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <span style={{
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  color: exp.type === 'In' ? 'var(--color-success)' : 'var(--text-primary)'
                }}>
                  {exp.type === 'In' ? '+' : '-'}₹{exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
