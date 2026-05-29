'use client';

export default function BottomNavBar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'months', label: 'Months', icon: '📁' },
    { id: 'expenses', label: 'Expenses', icon: '📊' },
    { id: 'account', label: 'Account', icon: '👤' }
  ];

  return (
    <div
      className="nm-inset-sm"
      style={{
        display: 'flex',
        padding: '8px 16px',
        position: 'absolute',
        bottom: '16px',
        left: '20px',
        right: '20px',
        borderRadius: '24px',
        height: '68px',
        zIndex: 500,
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--bg-color)',
        border: '1px solid rgba(255,255,255,0.4)',
        boxShadow: 'var(--nm-shadow-inset-sm)'
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={isActive ? 'nm-inset-sm' : 'nm-button'}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              height: '50px',
              border: isActive ? 'none' : '1px solid rgba(255,255,255,0.4)',
              boxShadow: isActive ? 'var(--nm-shadow-inset-sm)' : 'var(--nm-shadow-outset-sm)',
              borderRadius: '16px',
              cursor: 'pointer',
              transition: 'var(--transition-bounce)',
              gap: '4px',
              backgroundColor: 'var(--bg-color)',
              margin: '0 4px'
            }}
          >
            <span style={{ fontSize: '1.15rem' }}>{tab.icon}</span>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: isActive ? 800 : 500,
                color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                letterSpacing: '0.2px'
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
