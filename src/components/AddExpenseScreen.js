'use client';

import { useState, useEffect, useRef } from 'react';
import { parseExpense } from '@/lib/nlpParser';

const categoryIcons = {
  Food: '🍔',
  Utilities: '⚡',
  Shopping: '🛍️',
  Transportation: '🚗',
  Entertainment: '🎬',
  Health: '🏥',
  Others: '📦'
};

const categoryColors = {
  Food: 'var(--color-food)',
  Utilities: 'var(--color-utilities)',
  Shopping: 'var(--color-shopping)',
  Transportation: 'var(--color-transport)',
  Entertainment: 'var(--color-entertainment)',
  Health: 'var(--color-health)',
  Others: 'var(--color-others)'
};

export default function AddExpenseScreen({ month, onBack, onEntryAdded }) {
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState({ amount: 0, category: 'Others', description: 'Expense', type: 'expense' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showOops, setShowOops] = useState(false);

  const textareaRef = useRef(null);

  // 1. LIVE CLIENT-SIDE PARSING
  useEffect(() => {
    const result = parseExpense(rawText);
    setParsed(result);
  }, [rawText]);

  const handleSave = async () => {
    if (!rawText.trim()) {
      setError('Please type in an expense first');
      return;
    }

    if (parsed.amount <= 0) {
      setShowOops(true);
      return;
    }

    // For income, also allow saving
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthId: month.id,
          rawText: rawText.trim()
        })
      });

      if (res.ok) {
        setSuccess(true);
        // Show success animation for 1s, then trigger callback
        setTimeout(() => {
          onEntryAdded();
        }, 1200);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save expense');
      }
    } catch (err) {
      setError('Network connection error');
    } finally {
      setLoading(false);
    }
  };

  // 2. KEYBOARD APPENDFUNCTIONS
  const appendText = (textToAppend) => {
    setRawText(prev => {
      const needsSpace = prev.length > 0 && !prev.endsWith(' ') && !textToAppend.startsWith(' ');
      const newText = prev + (needsSpace ? ' ' : '') + textToAppend;
      // Focus the textarea back
      if (textareaRef.current) {
        setTimeout(() => {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(newText.length, newText.length);
        }, 10);
      }
      return newText;
    });
  };

  const handleBackspace = () => {
    setRawText(prev => {
      const words = prev.trimEnd().split(' ');
      if (words.length <= 1) return '';
      words.pop();
      const newText = words.join(' ') + ' ';
      return newText;
    });
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '20px 24px',
      gap: '20px',
      position: 'relative'
    }}>

      {/* Top Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%'
      }}>
        <button
          onClick={onBack}
          className="nm-button"
          style={{ width: '40px', height: '40px', borderRadius: '50%', fontSize: '1rem' }}
        >
          ←
        </button>
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          {parsed.type === 'income' ? 'Note Income' : 'Note Expense'}
        </h3>
        <div style={{ width: '40px' }} />
      </div>

      {/* Main Text Input Area (Screen 4: Inset Neumorphic Keyboard layout) */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div className="nm-inset" style={{
          padding: '16px 20px',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '8px'
          }}>
            Write Expense naturally:
          </span>
          <textarea
            ref={textareaRef}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. bought shoes at amazon for ₹1500 or spent 150 for coffee"
            style={{
              width: '100%',
              height: '85px',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              resize: 'none',
              fontSize: '0.95rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
              lineHeight: '1.5'
            }}
            autoFocus
          />
          {rawText && (
            <button
              onClick={() => setRawText('')}
              style={{
                position: 'absolute',
                top: '12px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '1.1rem',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* REAL-TIME NLP PARSER VISUALIZATION */}
      <div className="nm-outset" style={{
        padding: '16px 20px',
        borderRadius: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <span style={{
          fontSize: '0.7rem',
          fontWeight: 800,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          Live NLP Parsing Engine:
        </span>

        <div style={{
          display: 'flex',
          gap: '12px',
          overflowX: 'auto',
          paddingBottom: '4px'
        }}>
          {/* AMOUNT CARD */}
          <div className="nm-inset-sm" style={{
            flex: '1 0 90px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: parsed.amount > 0 ? '1.5px solid var(--color-success)' : '1px solid transparent',
            transition: 'var(--transition-bounce)'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>AMOUNT</span>
            <span style={{
              fontSize: '1rem',
              fontWeight: 800,
              color: parsed.amount > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
              marginTop: '4px'
            }}>
              💸 {parsed.type === 'income' ? '+' : ''}₹{parsed.amount.toFixed(2)}
            </span>
          </div>

          {/* TYPE CARD */}
          <div className="nm-inset-sm" style={{
            flex: '0 0 70px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: `1.5px solid ${parsed.type === 'income' ? 'var(--color-success, #27ae60)' : 'var(--color-danger, #e74c3c)'}`,
            transition: 'var(--transition-bounce)'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>TYPE</span>
            <span style={{
              fontSize: '0.8rem',
              fontWeight: 800,
              color: parsed.type === 'income' ? 'var(--color-success, #27ae60)' : 'var(--color-danger, #e74c3c)',
              marginTop: '4px'
            }}>
              {parsed.type === 'income' ? '📈 In' : '📉 Out'}
            </span>
          </div>

          {/* CATEGORY CARD */}
          <div className="nm-inset-sm" style={{
            flex: '1 0 100px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: `1.5px solid ${categoryColors[parsed.category] || 'transparent'}`,
            transition: 'var(--transition-bounce)'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>CATEGORY</span>
            <span style={{
              fontSize: '0.85rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              {categoryIcons[parsed.category] || '📦'} {parsed.category}
            </span>
          </div>

          {/* DESCRIPTION CARD */}
          <div className="nm-inset-sm" style={{
            flex: '2 0 130px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            minWidth: '120px',
            border: rawText.trim() ? '1.5px solid var(--color-primary-light)' : '1px solid transparent',
            transition: 'var(--transition-bounce)'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>DESCRIPTION</span>
            <span style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginTop: '4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
              textAlign: 'center'
            }}>
              📝 {parsed.description}
            </span>
          </div>
        </div>
      </div>

      {/* NEUMORPHIC CUSTOM EXPENSE KEYBOARD */}
      <div className="nm-outset" style={{
        flex: 1,
        padding: '16px',
        borderRadius: '24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: '260px'
      }}>
        {/* Quick Helper Terms Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          marginBottom: '10px'
        }}>
          <button onClick={() => appendText('lunch')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>🍔 Lunch</button>
          <button onClick={() => appendText('coffee')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>☕ Coffee</button>
          <button onClick={() => appendText('rent')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>🏠 Rent</button>
          <button onClick={() => appendText('cab')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>🚗 Cab</button>
          <button onClick={() => appendText('bill')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>⚡ Bill</button>
          <button onClick={() => appendText('amazon')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>🛍️ Amazon</button>
          <button onClick={() => appendText('movie')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>🎬 Movie</button>
          <button onClick={() => appendText('gym')} className="nm-button" style={{ padding: '8px', fontSize: '0.75rem', borderRadius: '10px' }}>💪 Gym</button>
        </div>

        {/* Custom Numeric & Boosters Keyboard layout */}
        <div style={{
          display: 'flex',
          gap: '12px',
          flex: 1
        }}>
          {/* Numbers 1-9 & helpers */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            flex: 3
          }}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
              <button
                key={num}
                onClick={() => appendText(num)}
                className="nm-button"
                style={{ fontSize: '1rem', borderRadius: '12px', padding: '10px' }}
              >
                {num}
              </button>
            ))}
            <button onClick={() => appendText('.')} className="nm-button" style={{ fontSize: '1rem', borderRadius: '12px', padding: '10px' }}>.</button>
            <button onClick={() => appendText('0')} className="nm-button" style={{ fontSize: '1rem', borderRadius: '12px', padding: '10px' }}>0</button>
            <button onClick={handleBackspace} className="nm-button" style={{ fontSize: '0.95rem', borderRadius: '12px', color: 'var(--color-danger)', padding: '10px' }}>⌫</button>
          </div>

          {/* Quick Booster Amounts */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flex: 1
          }}>
            <button onClick={() => appendText('₹100')} className="nm-button" style={{ flex: 1, fontSize: '0.85rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹100</button>
            <button onClick={() => appendText('₹500')} className="nm-button" style={{ flex: 1, fontSize: '0.85rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹500</button>
            <button onClick={() => appendText('₹1000')} className="nm-button" style={{ flex: 1, fontSize: '0.85rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹1000</button>
            <button
              onClick={() => setRawText('')}
              className="nm-button"
              style={{ flex: 1, fontSize: '0.85rem', color: 'var(--color-danger)', borderRadius: '12px' }}
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* ERROR BOX */}
      {error && (
        <div className="error-box animate-fade-in" style={{
          padding: '10px',
          borderRadius: '12px',
          background: 'rgba(214, 48, 49, 0.08)',
          color: 'var(--color-danger)',
          fontSize: '0.8rem',
          fontWeight: 600,
          textAlign: 'center',
          marginTop: '4px'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* SAVE BUTTON */}
      <button
        onClick={handleSave}
        disabled={loading || success}
        className="nm-button animate-scale-up"
        style={{
          width: '100%',
          padding: '16px',
          fontSize: '1rem',
          borderRadius: '18px',
          color: 'var(--color-primary)',
          border: '2px solid rgba(255,255,255,0.6)',
          boxShadow: 'var(--nm-shadow-outset-lg)',
          marginTop: '5px',
          backgroundColor: 'var(--bg-color)'
        }}
      >
        {loading ? 'Adding Entry...' : success ? '🎉 ENTRY ADDED!' : parsed.type === 'income' ? '💰 LOG INCOME' : 'LOG EXPENSE'}
      </button>

      {/* Satisfying overlay on success */}
      {success && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(237, 242, 247, 0.9)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 100,
          borderRadius: '40px',
          gap: '16px'
        }} className="animate-fade-in">
          <div className="nm-outset" style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '3rem',
            color: 'var(--color-success)',
            boxShadow: 'var(--nm-shadow-outset-lg)'
          }}>
            ✓
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Entry Logged!
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Your expense was successfully parsed and saved.
          </p>
        </div>
      )}

      {/* Oops overlay */}
      {showOops && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(237, 242, 247, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 100,
          borderRadius: '40px'
        }} className="animate-fade-in">
          <div className="nm-outset" style={{
            position: 'relative',
            width: '80%',
            maxWidth: '300px',
            padding: '24px',
            borderRadius: '24px',
            backgroundColor: 'var(--bg-color)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}>
            <button
              onClick={() => setShowOops(false)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ×
            </button>
            <div style={{ fontSize: '2.5rem' }}>⚠️</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Oops
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>
              NLP failed to detect an amount. Please write a number or amount.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
