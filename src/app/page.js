'use client';

import { useState, useEffect } from 'react';
import WelcomeScreen from '@/components/WelcomeScreen';
import AuthScreen from '@/components/AuthScreen';
import DashboardScreen from '@/components/DashboardScreen';
import MonthViewScreen from '@/components/MonthViewScreen';
import AddExpenseScreen from '@/components/AddExpenseScreen';
import OnboardingSubscriptionScreen from '@/components/OnboardingSubscriptionScreen';
import AdminPanelScreen from '@/components/AdminPanelScreen';
import BottomNavBar from '@/components/BottomNavBar';
import AccountScreen from '@/components/AccountScreen';
import ExpensesHistoryScreen from '@/components/ExpensesHistoryScreen';

export default function Home() {
  const [theme, setTheme] = useState('light');
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  const [showWelcome, setShowWelcome] = useState(true);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeScreen, setActiveScreen] = useState('dashboard'); // dashboard, monthView, addEntry
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [activeTab, setActiveTab] = useState('months'); // months, expenses, account

  // 1. Initial splash screen timeout (2.5 seconds)
  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowWelcome(false);
    }, 2500);
    return () => clearTimeout(splashTimer);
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

    if (!user.role) {
      return (
        <OnboardingSubscriptionScreen
          user={user}
          onSubscribeSuccess={(updatedUser) => {
            setUser(updatedUser);
            setActiveScreen('dashboard');
          }}
          onLogout={handleLogout}
        />
      );
    }

    if (activeScreen === 'admin') {
      return (
        <AdminPanelScreen
          user={user}
          onBack={() => setActiveScreen('dashboard')}
          theme={theme}
          toggleTheme={toggleTheme}
        />
      );
    }

    if (activeTab === 'expenses') {
      return (
        <ExpensesHistoryScreen
          user={user}
          theme={theme}
          toggleTheme={toggleTheme}
        />
      );
    }

    if (activeTab === 'account') {
      return (
        <AccountScreen
          user={user}
          onLogout={handleLogout}
          theme={theme}
          toggleTheme={toggleTheme}
        />
      );
    }

    switch (activeScreen) {
      case 'dashboard':
        return (
          <DashboardScreen
            user={user}
            theme={theme}
            toggleTheme={toggleTheme}
            onSelectMonth={(month) => {
              setSelectedMonth(month);
              setActiveScreen('monthView');
            }}
            onLogout={handleLogout}
            onAdminClick={() => setActiveScreen('admin')}
          />
        );
      case 'monthView':
        return (
          <MonthViewScreen
            month={selectedMonth}
            theme={theme}
            toggleTheme={toggleTheme}
            onBack={() => setActiveScreen('dashboard')}
            onAddEntry={() => setActiveScreen('addEntry')}
          />
        );
      case 'addEntry':
        return (
          <AddExpenseScreen
            month={selectedMonth}
            theme={theme}
            toggleTheme={toggleTheme}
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
            theme={theme}
            toggleTheme={toggleTheme}
            onSelectMonth={(month) => {
              setSelectedMonth(month);
              setActiveScreen('monthView');
            }}
            onLogout={handleLogout}
            onAdminClick={() => setActiveScreen('admin')}
          />
        );
    }
  };

  return (
    <main className={`app-container ${theme}-theme`}>
      <div className="dashboard-panel animate-scale-up" style={{ position: 'relative' }}>
        {showWelcome && <WelcomeScreen />}

        {renderScreen()}
        
        {user && user.role && activeScreen === 'dashboard' && (
          <BottomNavBar activeTab={activeTab} setActiveTab={setActiveTab} />
        )}
      </div>
    </main>
  );
}
