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

export default function AddExpenseScreen({ month, onBack, onEntryAdded, theme, toggleTheme }) {
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState({ amount: 0, category: 'Others', description: 'Expense', type: 'Out' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const textareaRef = useRef(null);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN'; // perfectly calibrated for Indian English and rupees!

    recognition.onstart = () => {
      setIsListening(true);
      setError('');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setRawText(prev => {
        const needsSpace = prev.length > 0 && !prev.endsWith(' ');
        return prev + (needsSpace ? ' ' : '') + transcript;
      });
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error', event.error);
      if (event.error !== 'no-speech') {
        setError(`Speech error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error('Failed to start recognition', err);
      }
    }
  };

  // Helper to format date into YYYY-MM-DD string in Asia/Kolkata timezone (IST)
  const getISTDateString = (dateObj) => {
    const d = dateObj || new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(d);
  };

  const [expenseDate, setExpenseDate] = useState(() => getISTDateString(new Date()));
  const [dateWarning, setDateWarning] = useState('');

  // 1. LIVE CLIENT-SIDE PARSING
  useEffect(() => {
    const result = parseExpense(rawText);
    setParsed(result);
  }, [rawText]);

  // DATE VALIDATION EFFECT (ALWAYS USE IST)
  useEffect(() => {
    if (!expenseDate) return;
    
    // Parse selected date and today's date in IST
    const todayISTStr = getISTDateString(new Date());
    
    const [tYear, tMonth] = todayISTStr.split('-').map(Number);
    const [sYear, sMonth] = expenseDate.split('-').map(Number);
    
    // Calculate month difference
    const diffMonths = (sYear - tYear) * 12 + (sMonth - tMonth);
    
    if (diffMonths > 0) {
      setDateWarning('🚩 Next Month Flag: You cannot add expenses for next month or future months!');
    } else if (diffMonths < -3) {
      setDateWarning('🚩 Past Months Limit: You can only add expenses for the last 3 months.');
    } else {
      setDateWarning('');
    }
  }, [expenseDate]);

  const handleSave = async () => {
    if (!rawText.trim()) {
      setError('Please type in an expense first');
      return;
    }

    if (parsed.amount <= 0) {
      setError('NLP failed to detect an amount. Please write a number or amount.');
      return;
    }

    if (dateWarning) {
      setError(dateWarning);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthId: month.id,
          rawText: rawText.trim(),
          date: expenseDate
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
          style={{ width: '40px', height: '40px', borderRadius: '50%', fontSize: '1rem', flexShrink: 0 }}
        >
          ←
        </button>
        
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', flex: 1 }}>
          Note Expense
        </h3>

        <button
          onClick={toggleTheme}
          className="nm-button"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            fontSize: '1.1rem',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 0,
            flexShrink: 0
          }}
          title="Toggle Theme"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>

      {/* Main Text Input Area (Screen 4: Inset Neumorphic Keyboard layout) */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div className="nm-inset" style={{
          padding: '14px 18px',
          borderRadius: '20px',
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
            marginBottom: '6px'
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
              height: '75px',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              resize: 'none',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
              lineHeight: '1.4',
              paddingRight: '36px'
            }}
            autoFocus
          />
          {rawText && (
            <button
              onClick={() => setRawText('')}
              style={{
                position: 'absolute',
                top: '12px',
                right: '48px',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '1.1rem',
                cursor: 'pointer',
                fontWeight: 'bold',
                zIndex: 11
              }}
            >
              ×
            </button>
          )}

          {isListening && (
            <div style={{
              position: 'absolute',
              top: '12px',
              left: '18px',
              right: '18px',
              bottom: '12px',
              backgroundColor: 'var(--bg-color)',
              borderRadius: '16px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px',
              zIndex: 15,
              fontWeight: 700,
              fontSize: '0.85rem',
              color: '#3F51B5',
              boxShadow: 'var(--nm-shadow-inset-sm)'
            }} className="animate-fade-in">
              <span style={{ animation: 'pulse 1.2s infinite', fontSize: '1.2rem' }}>🎙️</span>
              <span>Listening to your voice... Speak now!</span>
            </div>
          )}

          {/* Interactive Neumorphic Speech mic button */}
          <button
            onClick={toggleListening}
            className={`nm-button ${isListening ? 'nm-inset' : 'nm-outset-sm'}`}
            style={{
              position: 'absolute',
              bottom: '12px',
              right: '16px',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'var(--bg-color)',
              border: isListening ? '1.5px solid var(--color-danger)' : '1px solid rgba(162, 48, 237, 0.2)',
              boxShadow: isListening ? '0 0 10px rgba(238, 82, 83, 0.4)' : 'var(--nm-shadow-outset-sm)',
              zIndex: 20,
              cursor: 'pointer',
              outline: 'none',
              padding: 0
            }}
            type="button"
            title={isListening ? 'Stop Listening' : 'Add expense using voice!'}
          >
            <span style={{
              fontSize: '1rem',
              animation: isListening ? 'pulse 1.2s infinite' : 'none'
            }}>
              {isListening ? '🛑' : '🎙️'}
            </span>
          </button>
        </div>

        {/* Sleek inline Date Selector capsule */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '4px 6px' }}>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '1px'
          }}>
            Date (IST):
          </span>
          <input
            type="date"
            className="nm-inset-sm"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            style={{
              padding: '6px 12px',
              fontSize: '0.8rem',
              borderRadius: '10px',
              border: 'none',
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-color)',
              outline: 'none',
              fontWeight: 600,
              width: '130px',
              textAlign: 'center'
            }}
          />
        </div>

        {/* Date Warning Flag */}
        {dateWarning && (
          <div className="animate-fade-in" style={{
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(214, 48, 49, 0.08)',
            border: '1.5px solid rgba(214, 48, 49, 0.3)',
            color: 'var(--color-danger)',
            fontSize: '0.75rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '2px'
          }}>
            <span>{dateWarning}</span>
          </div>
        )}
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
            flex: '1 0 80px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: parsed.amount > 0 ? '1.5px solid var(--color-success)' : '1px solid transparent',
            transition: 'var(--transition-bounce)',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>AMOUNT</span>
            <span style={{
              fontSize: '0.9rem',
              fontWeight: 800,
              color: parsed.amount > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
              marginTop: '4px'
            }}>
              💸 ₹{parsed.amount.toFixed(0)}
            </span>
          </div>

          {/* TYPE CARD */}
          <div className="nm-inset-sm" style={{
            flex: '1 0 80px',
            padding: '10px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: parsed.type === 'In' ? '1.5px solid var(--color-success)' : '1.5px solid var(--color-danger)',
            transition: 'var(--transition-bounce)',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>TYPE</span>
            <span style={{
              fontSize: '0.9rem',
              fontWeight: 800,
              color: parsed.type === 'In' ? 'var(--color-success)' : 'var(--color-danger)',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              {parsed.type === 'In' ? '📈 In' : '📉 Out'}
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
            transition: 'var(--transition-bounce)',
            justifyContent: 'center'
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
        </div>
      </div>

      {/* NEUMORPHIC CUSTOM EXPENSE KEYBOARD */}
      <div className="nm-outset" style={{
        flex: 1,
        padding: '12px 14px',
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
          <button onClick={() => appendText('lunch')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>🍔</span>
            <span style={{ fontWeight: 700 }}>Lunch</span>
          </button>
          <button onClick={() => appendText('coffee')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>☕</span>
            <span style={{ fontWeight: 700 }}>Coffee</span>
          </button>
          <button onClick={() => appendText('rent')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>🏠</span>
            <span style={{ fontWeight: 700 }}>Rent</span>
          </button>
          <button onClick={() => appendText('cab')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>🚗</span>
            <span style={{ fontWeight: 700 }}>Cab</span>
          </button>
          <button onClick={() => appendText('bill')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>⚡</span>
            <span style={{ fontWeight: 700 }}>Bill</span>
          </button>
          <button onClick={() => appendText('amazon')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>🛍️</span>
            <span style={{ fontWeight: 700 }}>Amazon</span>
          </button>
          <button onClick={() => appendText('movie')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>🎬</span>
            <span style={{ fontWeight: 700 }}>Movie</span>
          </button>
          <button onClick={() => appendText('gym')} className="nm-button" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '6px 4px', fontSize: '0.65rem', borderRadius: '10px', minHeight: '46px' }}>
            <span style={{ fontSize: '0.95rem' }}>💪</span>
            <span style={{ fontWeight: 700 }}>Gym</span>
          </button>
        </div>
 
        {/* Custom Numeric & Boosters Keyboard layout */}
        <div style={{
          display: 'flex',
          gap: '10px',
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
                style={{ fontSize: '1rem', borderRadius: '12px', padding: '8px' }}
              >
                {num}
              </button>
            ))}
            <button onClick={() => appendText('.')} className="nm-button" style={{ fontSize: '1rem', borderRadius: '12px', padding: '8px' }}>.</button>
            <button onClick={() => appendText('0')} className="nm-button" style={{ fontSize: '1rem', borderRadius: '12px', padding: '8px' }}>0</button>
            <button onClick={handleBackspace} className="nm-button" style={{ fontSize: '0.95rem', borderRadius: '12px', color: 'var(--color-danger)', padding: '8px' }}>⌫</button>
          </div>
 
          {/* Quick Booster Amounts */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flex: 1
          }}>
            <button onClick={() => appendText('₹100')} className="nm-button" style={{ flex: 1, fontSize: '0.8rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹100</button>
            <button onClick={() => appendText('₹500')} className="nm-button" style={{ flex: 1, fontSize: '0.8rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹500</button>
            <button onClick={() => appendText('₹1000')} className="nm-button" style={{ flex: 1, fontSize: '0.8rem', color: 'var(--color-primary)', borderRadius: '12px' }}>+₹1000</button>
            <button
              onClick={() => setRawText('')}
              className="nm-button"
              style={{ flex: 1, fontSize: '0.8rem', color: 'var(--color-danger)', borderRadius: '12px' }}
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
        disabled={loading || success || !!dateWarning}
        className="nm-button animate-scale-up"
        style={{
          width: '100%',
          padding: '16px',
          fontSize: '1rem',
          borderRadius: '18px',
          color: !!dateWarning ? 'var(--text-muted)' : 'var(--color-primary)',
          border: '2px solid rgba(255,255,255,0.6)',
          boxShadow: 'var(--nm-shadow-outset-lg)',
          marginTop: '5px',
          backgroundColor: 'var(--bg-color)',
          cursor: !!dateWarning ? 'not-allowed' : 'pointer',
          opacity: !!dateWarning ? 0.6 : 1
        }}
      >
        {loading ? 'Adding Entry...' : success ? '🎉 ENTRY ADDED!' : !!dateWarning ? '🚩 INVALID DATE' : 'LOG EXPENSE'}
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
    </div>
  );
}
