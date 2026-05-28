'use client';

import { useState, useEffect } from 'react';
import WelcomeScreen from '@/components/WelcomeScreen';
import AuthScreen from '@/components/AuthScreen';
import DashboardScreen from '@/components/DashboardScreen';
import MonthViewScreen from '@/components/MonthViewScreen';
import AddExpenseScreen from '@/components/AddExpenseScreen';

export default function Home() {
  const [theme, setTheme] = useState('light');
  const [showWelcome, setShowWelcome] = useState(true);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeScreen, setActiveScreen] = useState('dashboard'); // dashboard, monthView, addEntry
  const [selectedMonth, setSelectedMonth] = useState(null);

  // 1. Initial splash screen timeout (2.5 seconds)
  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowWelcome(false);
    }, 2500);
    return () => clearTimeout(splashTimer);
  }, []);

  // 2. Load theme choice from local storage
  useEffect(() => {
    const savedTheme = localStorage.getItem('payup-theme') || 'light';
    setTheme(savedTheme);
  }, []);

  // 3. Check active session on load
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setUser(data.user);
            setActiveScreen('dashboard');
          }
        }
      } catch (err) {
        console.error('Session check failed', err);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const nextTheme = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('payup-theme', nextTheme);
      return nextTheme;
    });
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        setUser(null);
        setSelectedMonth(null);
        setActiveScreen('dashboard');
      }
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  // Render content based on state
  const renderScreen = () => {
    if (loading) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '400px',
          gap: '20px'
        }} className="animate-fade-in">
          {/* Neumorphic spinner */}
          <div className="nm-outset" style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            animation: 'pulse 1.5s infinite'
          }}>
            <div className="nm-inset-sm" style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-color)'
            }} />
          </div>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Loading PayUP...
          </span>
        </div>
      );
    }

    if (!user) {
      return <AuthScreen onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
    }

    switch (activeScreen) {
      case 'dashboard':
        return (
          <DashboardScreen
            user={user}
            onSelectMonth={(month) => {
              setSelectedMonth(month);
              setActiveScreen('monthView');
            }}
            onLogout={handleLogout}
          />
        );
      case 'monthView':
        return (
          <MonthViewScreen
            month={selectedMonth}
            onBack={() => setActiveScreen('dashboard')}
            onAddEntry={() => setActiveScreen('addEntry')}
          />
        );
      case 'addEntry':
        return (
          <AddExpenseScreen
            month={selectedMonth}
            onBack={() => setActiveScreen('monthView')}
            onEntryAdded={() => {
              setActiveScreen('monthView');
            }}
          />
        );
      default:
        return (
          <DashboardScreen
            user={user}
            onSelectMonth={(month) => {
              setSelectedMonth(month);
              setActiveScreen('monthView');
            }}
            onLogout={handleLogout}
          />
        );
    }
  };

  return (
    <main className={`app-container ${theme}-theme`}>
      <div className="dashboard-panel animate-scale-up" style={{ position: 'relative' }}>
        {showWelcome && <WelcomeScreen />}
        
        {/* Manual Neumorphic Light/Dark Theme Switcher */}
        {!showWelcome && (
          <button
            onClick={toggleTheme}
            className="nm-button"
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              zIndex: 9999,
              fontSize: '1.1rem',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'var(--bg-color)',
              border: '1px solid rgba(255,255,255,0.4)',
              boxShadow: 'var(--nm-shadow-outset-sm)'
            }}
            title="Toggle light/dark mode"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        )}

        {renderScreen()}
      </div>
    </main>
  );
}
