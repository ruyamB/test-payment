'use client';

import { useState, useEffect, useMemo } from 'react';

// Category icons map
const categoryIcons = {
  Food: '🍔',
  Utilities: '⚡',
  Shopping: '🛍️',
  Transportation: '🚗',
  Entertainment: '🎬',
  Health: '🏥',
  Others: '📦'
};

// Category colors map (matches CSS variables)
const categoryColors = {
  Food: 'var(--color-food)',
  Utilities: 'var(--color-utilities)',
  Shopping: 'var(--color-shopping)',
  Transportation: 'var(--color-transport)',
  Entertainment: 'var(--color-entertainment)',
  Health: 'var(--color-health)',
  Others: 'var(--color-others)'
};

export default function MonthViewScreen({ month, onBack, onAddEntry, theme, toggleTheme }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null); // Active category selected in chart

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

  const fetchExpenses = async () => {
    try {
      const res = await fetch(`/api/expenses?monthId=${month.id}`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.expenses);
      }
    } catch (err) {
      console.error('Failed to load expenses', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [month.id]);

  const handleDeleteExpense = async (id) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    
    try {
      const res = await fetch(`/api/expenses?id=${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchExpenses();
        setActiveCategory(null);
      }
    } catch (err) {
      console.error('Failed to delete expense', err);
    }
  };

  // 1. AGGREGATE EXPENSES BY CATEGORY
  const { categoryTotals, grandTotal } = useMemo(() => {
    const totals = {
      Food: 0,
      Utilities: 0,
      Shopping: 0,
      Transportation: 0,
      Entertainment: 0,
      Health: 0,
      Others: 0
    };
    
    let total = 0;
    expenses.forEach(e => {
      if (e.type === 'In') return; // skip income transactions for totals and chart segments
      const cat = e.category || 'Others';
      const amt = e.amount || 0;
      if (totals[cat] !== undefined) {
        totals[cat] += amt;
      } else {
        totals['Others'] += amt;
      }
      total += amt;
    });

    return { categoryTotals: totals, grandTotal: total };
  }, [expenses]);

  // 2. PREPARE DATA FOR SVG DONUT CHART
  const chartSegments = useMemo(() => {
    if (grandTotal === 0) return [];
    
    let accumulatedAngle = 0;
    const radius = 70;
    const circumference = 2 * Math.PI * radius; // ~439.8
    
    return Object.entries(categoryTotals)
      .filter(([_, value]) => value > 0)
      .map(([key, value]) => {
        const percentage = (value / grandTotal) * 100;
        const strokeDashoffset = circumference - (percentage / 100) * circumference;
        const rotationAngle = accumulatedAngle;
        
        accumulatedAngle += (percentage / 100) * 360;
        
        return {
          category: key,
          value,
          percentage,
          strokeDasharray: circumference,
          strokeDashoffset,
          rotationAngle,
          color: categoryColors[key]
        };
      });
  }, [categoryTotals, grandTotal]);

  // Set default active category on load or change
  useEffect(() => {
    if (chartSegments.length > 0 && !activeCategory) {
      const sorted = [...chartSegments].sort((a, b) => b.value - a.value);
      setActiveCategory(sorted[0].category);
    } else if (chartSegments.length === 0) {
      setActiveCategory(null);
    }
  }, [chartSegments, activeCategory]);

  const activeCategoryDetail = useMemo(() => {
    if (!activeCategory || categoryTotals[activeCategory] === undefined) {
      return { name: 'Empty', amount: 0, percentage: 0 };
    }
    const amount = categoryTotals[activeCategory];
    const percentage = grandTotal > 0 ? (amount / grandTotal) * 100 : 0;
    return {
      name: activeCategory,
      amount,
      percentage
    };
  }, [activeCategory, categoryTotals, grandTotal]);

  const handlePrint = () => {
    window.print();
  };

  const isFuture = isFutureMonth(month.name);

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* Top Header Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '16px',
        borderBottom: '1px solid rgba(0,0,0,0.05)',
        marginBottom: '10px',
        width: '100%'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <button
            onClick={onBack}
            className="nm-button"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              fontSize: '1rem',
              flexShrink: 0
            }}
          >
            ←
          </button>
          
          <h3 className="nm-inset-sm" style={{
            padding: '8px 12px',
            fontSize: '0.9rem',
            fontWeight: 800,
            color: '#3F51B5', // Indigo color matching folder cards
            letterSpacing: '0.5px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            whiteSpace: 'nowrap',
            borderRadius: '12px'
          }}>
            <span style={{ fontSize: '1rem' }}>📁</span> {month.name}
          </h3>
        </div>
 
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {/* Print Ledger Action */}
          <button
            onClick={handlePrint}
            className="nm-button"
            style={{
              padding: '8px 14px',
              fontSize: '0.85rem',
              borderRadius: '12px',
              color: '#3F51B5',
              fontWeight: 700
            }}
          >
            Export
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
 
      {/* VERTICAL MOBILE VIEW LAYOUT */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        flex: 1,
        overflowY: 'auto',
        padding: '16px 12px 100px 12px',
        marginTop: '10px'
      }}>
        
        {/* INTERACTIVE DONUT CHART SECTION */}
        <div className="nm-outset" style={{
          padding: '24px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '260px',
          position: 'relative'
        }}>
          {grandTotal === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '180px',
              color: 'var(--text-muted)',
              fontSize: '0.9rem',
              fontWeight: 500,
              gap: '8px'
            }}>
              <span>📊 No entries logged yet</span>
              <span style={{ fontSize: '0.75rem' }}>Click the + button to note some expenses!</span>
            </div>
          ) : (
            <div style={{
              position: 'relative',
              width: '180px',
              height: '180px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              {/* Outer Neumorphic circular inset */}
              <div className="nm-inset" style={{
                position: 'absolute',
                top: '-4px',
                left: '-4px',
                right: '-4px',
                bottom: '-4px',
                borderRadius: '50%',
                zIndex: 0
              }} />
              
              {/* SVG Donut Drawing */}
              <svg width="180" height="180" viewBox="0 0 180 180" style={{ transform: 'rotate(-90deg)', zIndex: 1 }}>
                {chartSegments.map((segment) => (
                  <circle
                    key={segment.category}
                    cx="90"
                    cy="90"
                    r="70"
                    fill="transparent"
                    stroke={segment.color}
                    strokeDasharray={segment.strokeDasharray}
                    strokeDashoffset={segment.strokeDashoffset}
                    strokeLinecap="round"
                    style={{
                      transformOrigin: 'center',
                      transform: `rotate(${segment.rotationAngle}deg)`,
                      cursor: 'pointer',
                      transition: 'stroke-width 0.3s ease, filter 0.3s ease',
                      filter: activeCategory === segment.category ? 'drop-shadow(0px 0px 4px rgba(0,0,0,0.15))' : 'none'
                    }}
                    strokeWidth={activeCategory === segment.category ? 24 : 18}
                    onClick={() => setActiveCategory(segment.category)}
                    onMouseEnter={() => setActiveCategory(segment.category)}
                  />
                ))}
              </svg>

              {/* Inner Neumorphic Center Hole */}
              <div className="nm-outset" style={{
                position: 'absolute',
                width: '110px',
                height: '110px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-color)',
                boxShadow: 'var(--nm-shadow-outset-sm)',
                zIndex: 2,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                padding: '10px'
              }}>
                <span style={{
                  fontSize: '1.25rem',
                  marginBottom: '2px'
                }}>
                  {categoryIcons[activeCategoryDetail.name] || '💰'}
                </span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase'
                }}>
                  {activeCategoryDetail.name}
                </span>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginTop: '2px'
                }}>
                  ₹{activeCategoryDetail.amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </h3>
                <span style={{
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  marginTop: '2px'
                }}>
                  {activeCategoryDetail.percentage.toFixed(0)}% of total
                </span>
              </div>
            </div>
          )}

          {/* Grand Total Footer under chart */}
          {grandTotal > 0 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
              marginTop: '24px',
              paddingTop: '16px',
              borderTop: '1px solid rgba(0,0,0,0.04)'
            }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Total Spent:
              </span>
              <span style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: 'var(--color-primary)'
              }}>
                ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}
        </div>

        {/* TRANSACTION LEDGER LOGS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Expenses Ledger
            </h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Parsed logs with real-time NLP categories.
            </span>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            paddingBottom: '20px'
          }}>
            {loading ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="nm-outset-sm" style={{ height: '65px', opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
              ))
            ) : expenses.length === 0 ? (
              <div className="nm-inset-sm" style={{
                padding: '24px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600
              }}>
                Folder is empty. Note an expense below!
              </div>
            ) : (
              expenses.map((expense) => {
                const icon = categoryIcons[expense.category] || '📦';
                const color = categoryColors[expense.category] || 'var(--color-others)';
                const formattedDate = new Date(expense.date).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric'
                });

                return (
                  <div
                    key={expense.id}
                    className="nm-outset-sm animate-scale-up"
                    style={{
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    {/* Category icon block */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                      <div className="nm-inset-sm" style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        fontSize: '1.2rem',
                        flexShrink: 0,
                        border: `1.5px solid ${color}`
                      }}>
                        {icon}
                      </div>
                      
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h4 style={{
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {expense.description}
                        </h4>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                          display: 'inline-block',
                          marginTop: '1px'
                        }}>
                          {formattedDate} • {expense.category}
                        </span>
                      </div>
                    </div>

                    {/* Amount & action button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={{
                        fontSize: '0.9rem',
                        fontWeight: 800,
                        color: expense.type === 'In' ? 'var(--color-success)' : 'var(--text-primary)'
                      }}>
                        {expense.type === 'In' ? '+' : ''}₹{expense.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                      <button
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="nm-button"
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          color: 'var(--color-danger)',
                          fontSize: '0.7rem',
                          padding: 0
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* FLOAT "+ ADD ENTRY" BUTTON (Confined to bottom-right of mobile frame) */}
      <button
        onClick={onAddEntry}
        className="nm-button animate-scale-up"
        style={{
          position: 'absolute',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          boxShadow: 'var(--nm-shadow-outset-lg)',
          fontSize: '1.8rem',
          color: 'var(--color-primary)',
          zIndex: 99,
          backgroundColor: 'var(--bg-color)',
          border: '2px solid rgba(255,255,255,0.6)'
        }}
      >
        +
      </button>

      {/* ==========================================================================
         HIGH-FIDELITY PDF PRINTABLE DOM STRUCTURE
         ========================================================================== */}
      <div id="print-area">
        {/* Printable Business Invoice Header */}
        <div className="print-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#1a202c', letterSpacing: '-1px' }}>
              Pay<span style={{ color: '#5f27cd' }}>UP</span>
            </h1>
            <p style={{ fontSize: '0.9rem', color: '#4a5568', marginTop: '4px', fontWeight: 500 }}>
              Smart Neumorphic Expense Statement
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#2d3748' }}>MONTHLY LOG</h2>
            <p style={{ fontSize: '0.85rem', color: '#718096', marginTop: '2px' }}>
              Folder: <strong>{month.name}</strong>
            </p>
            <p style={{ fontSize: '0.85rem', color: '#718096' }}>
              Generated By: <strong>@{expenses[0]?.userId ? 'User Account' : 'Demo User'}</strong>
            </p>
          </div>
        </div>

        {/* Meta Stats Row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '20px',
          margin: '24px 0',
          padding: '20px',
          background: '#f7fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0'
        }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase' }}>
              Total Expenses
            </span>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a202c', marginTop: '4px' }}>
              ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </h3>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase' }}>
              Total Transactions
            </span>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a202c', marginTop: '4px' }}>
              {expenses.length} entries
            </h3>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase' }}>
              Statement Date
            </span>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a202c', marginTop: '4px' }}>
              {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
            </h3>
          </div>
        </div>

        {/* Category Breakdown Table */}
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#2d3748', marginTop: '30px' }}>
          Category aggregates:
        </h3>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Total Spent</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(categoryTotals)
              .filter(([_, val]) => val > 0)
              .map(([cat, val]) => (
                <tr key={cat}>
                  <td style={{ fontWeight: 600 }}>{cat}</td>
                  <td>₹{val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td>{grandTotal > 0 ? ((val / grandTotal) * 100).toFixed(0) : 0}%</td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* Full Details Ledger Table */}
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#2d3748', marginTop: '40px' }}>
          Chronological Expense Logs:
        </h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Amount (INR)</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', padding: '20px' }}>No records logged.</td>
              </tr>
            ) : (
              expenses.map((expense) => {
                const formattedDate = new Date(expense.date).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });
                return (
                  <tr key={expense.id}>
                    <td>{formattedDate}</td>
                    <td style={{ fontWeight: 600 }}>{expense.description}</td>
                    <td>{expense.category}</td>
                    <td>₹{expense.amount.toFixed(2)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Legal Signatures / Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '80px',
          paddingTop: '20px',
          borderTop: '1px solid #e2e8f0'
        }}>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#a0aec0' }}>
              * Generated securely via PayUP natural language processing ledger systems.
            </p>
            <p style={{ fontSize: '0.75rem', color: '#a0aec0' }}>
              Statement values are formatted in Indian National Rupees (INR).
            </p>
          </div>
          <div style={{ textAlign: 'center', width: '150px' }}>
            <div style={{ borderBottom: '1px solid #4a5568', height: '40px' }} />
            <p style={{ fontSize: '0.8rem', color: '#4a5568', marginTop: '6px', fontWeight: 600 }}>
              Authorized Sign
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
