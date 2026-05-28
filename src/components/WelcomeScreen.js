'use client';

export default function WelcomeScreen() {
  const characters = ['P', 'a', 'y', 'U', 'P'];
  
  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'var(--bg-color)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999,
      borderRadius: 'inherit',
      padding: '24px',
      gap: '24px',
      transition: 'background-color 0.4s ease'
    }}>
      {/* Floating 3D Payment Asset Graphic */}
      <div style={{
        width: '130px',
        height: '130px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        filter: 'drop-shadow(0px 10px 15px rgba(0,0,0,0.1))',
        animation: 'logoPulse 2.4s ease-in-out infinite'
      }}>
        <img
          src="/payment_asset.png"
          alt="PayUP Security Asset"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain'
          }}
        />
      </div>

      {/* Central Pulsing Neumorphic Emblem Card */}
      <div className="nm-outset" style={{
        padding: '12px 30px',
        borderRadius: '20px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'var(--bg-color)'
      }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 900,
          color: 'var(--text-primary)',
          letterSpacing: '-1.5px',
          textShadow: '2px 2px 4px rgba(0,0,0,0.06), -2px -2px 4px #fff'
        }}>
          {characters.map((char, index) => (
            <span
              key={index}
              className={`welcome-char char-${index + 1}`}
              style={{
                color: (char === 'U' || char === 'P' && index === 4) ? 'var(--color-primary)' : 'inherit'
              }}
            >
              {char}
            </span>
          ))}
        </h1>
      </div>

      {/* Subtitle */}
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <p style={{
          fontSize: '0.75rem',
          fontWeight: 800,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '2.5px',
          opacity: 0.8
        }}>
          NLP Expense Ledger
        </p>
      </div>

      {/* Inset Neumorphic Loading Progress Bar */}
      <div className="nm-inset-sm" style={{
        width: '160px',
        height: '8px',
        borderRadius: '8px',
        padding: '2px',
        overflow: 'hidden',
        marginTop: '6px'
      }}>
        <div className="welcome-progress-bar" />
      </div>
    </div>
  );
}
