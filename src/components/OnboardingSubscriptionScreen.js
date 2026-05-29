'use client';

import { useState } from 'react';

export default function OnboardingSubscriptionScreen({ user, onSubscribeSuccess, onLogout }) {
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Selected plan state for Checkout Modal
  const [selectedPlan, setSelectedPlan] = useState(null); // { name, price, role, duration }
  const [showCheckout, setShowCheckout] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardError, setCardError] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const plans = [
    {
      name: 'Fling',
      price: 19,
      duration: '1 month',
      role: 'FLING',
      desc: 'Ideal for short-term tracking and testing our ledger features.',
      emoji: '⚡'
    },
    {
      name: 'Fwb',
      price: 59,
      duration: '3 months',
      role: 'FWB',
      desc: 'Perfect balance of steady tracking with zero commitments.',
      emoji: '💬'
    },
    {
      name: 'Situationship',
      price: 99,
      duration: '6 months',
      role: 'SNSP',
      desc: 'Deep causal relationships with premium expense analysis.',
      emoji: '💞',
      popular: true
    },
    {
      name: 'Serious',
      price: 199,
      duration: '1 year',
      role: 'SERIOUS',
      desc: 'Ultimate long-term commitment to financial clarity.',
      emoji: '💍'
    }
  ];

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code');
      return;
    }

    setCouponError('');
    setCouponSuccess('');
    setApplyingCoupon(true);

    try {
      const res = await fetch('/api/auth/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ couponCode: couponCode.trim() })
      });

      const data = await res.json();
      setApplyingCoupon(false);

      if (res.ok) {
        setCouponSuccess(`Coupon applied successfully! Role assigned: "${data.user.role}"`);
        setTimeout(() => {
          onSubscribeSuccess(data.user);
        }, 1200);
      } else {
        setCouponError(data.error || 'Failed to apply coupon');
      }
    } catch (err) {
      setApplyingCoupon(false);
      setCouponError('Network error, please try again.');
    }
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (cardNumber.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3) {
      setCardError('Please enter valid credit card details.');
      return;
    }

    setCardError('');
    setProcessingPayment(true);

    try {
      const res = await fetch('/api/auth/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: selectedPlan.role })
      });

      const data = await res.json();
      setProcessingPayment(false);

      if (res.ok) {
        setPaymentSuccess(true);
        setTimeout(() => {
          onSubscribeSuccess(data.user);
        }, 1500);
      } else {
        setCardError(data.error || 'Simulated payment transaction failed.');
      }
    } catch (err) {
      setProcessingPayment(false);
      setCardError('Payment gateway connection error.');
    }
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiry = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return `${v.slice(0, 2)}/${v.slice(2, 4)}`;
    }
    return v;
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      padding: '24px',
      overflowY: 'auto'
    }}>
      {/* Title Header */}
      <div style={{ textAlign: 'center', marginBottom: '24px', marginTop: '10px' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Activate Pay<span style={{ color: 'var(--color-primary)' }}>UP</span> Access
        </h2>
        <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.4' }}>
          Select a subscription tier or enter an active coupon code to begin tracking expenses.
        </p>
      </div>

      {/* Coupon Code Panel */}
      <div className="nm-outset" style={{ padding: '20px 16px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
          🏷️ Have a Coupon Code?
        </h3>
        <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            className="nm-input"
            placeholder="Enter active coupon"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            style={{ flex: 1, padding: '10px 14px', fontSize: '0.9rem', textTransform: 'uppercase' }}
            disabled={applyingCoupon || processingPayment}
          />
          <button
            type="submit"
            className="nm-button"
            style={{ padding: '0 16px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
            disabled={applyingCoupon || processingPayment}
          >
            {applyingCoupon ? 'Applying...' : 'Apply'}
          </button>
        </form>

        {couponError && (
          <div className="error-box animate-fade-in" style={{
            marginTop: '12px',
            padding: '8px 12px',
            borderRadius: '8px',
            background: 'rgba(214, 48, 49, 0.08)',
            border: '1px solid rgba(214, 48, 49, 0.15)',
            color: 'var(--color-danger)',
            fontSize: '0.8rem',
            fontWeight: 500,
            textAlign: 'center'
          }}>
            ⚠️ {couponError}
          </div>
        )}

        {couponSuccess && (
          <div className="animate-fade-in" style={{
            marginTop: '12px',
            padding: '8px 12px',
            borderRadius: '8px',
            background: 'rgba(16, 172, 132, 0.08)',
            border: '1px solid rgba(16, 172, 132, 0.15)',
            color: 'var(--color-success)',
            fontSize: '0.8rem',
            fontWeight: 600,
            textAlign: 'center'
          }}>
            ✨ {couponSuccess}
          </div>
        )}
      </div>

      {/* Subscription Grid Title */}
      <div style={{ marginBottom: '14px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Subscription Tiers
        </h3>
        <p style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Choose a card folder membership duration.</p>
      </div>

      {/* Subscription Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '16px',
        marginBottom: '32px'
      }}>
        {plans.map((p) => (
          <div
            key={p.role}
            className="nm-outset"
            onClick={() => {
              setSelectedPlan(p);
              setShowCheckout(true);
            }}
            style={{
              padding: '16px 14px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
              position: 'relative',
              height: '190px',
              border: p.popular ? '2px solid var(--color-primary)' : '1px solid rgba(255,255,255,0.4)',
              transition: 'var(--transition-bounce)'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
          >
            {p.popular && (
              <span style={{
                position: 'absolute',
                top: '-10px',
                right: '12px',
                backgroundColor: 'var(--color-primary)',
                color: '#fff',
                fontSize: '0.65rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '8px',
                letterSpacing: '0.5px'
              }}>
                POPULAR
              </span>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.25rem' }}>{p.emoji}</span>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {p.duration}
                </span>
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '8px' }}>
                {p.name}
              </h4>
              <p style={{ fontSize: '0.68rem', fontWeight: 500, color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.2' }}>
                {p.desc}
              </p>
            </div>

            <div style={{ marginTop: '10px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>INR</span>
              <h5 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-primary)', display: 'inline-block', marginLeft: '4px' }}>
                ₹{p.price}
              </h5>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Log out */}
      <div style={{ marginTop: 'auto', textAlign: 'center', paddingBottom: '10px' }}>
        <button
          onClick={onLogout}
          className="nm-button"
          style={{
            padding: '12px 28px',
            fontSize: '0.85rem',
            color: 'var(--color-danger)',
            fontWeight: 700,
            borderRadius: '16px'
          }}
        >
          Logout Account
        </button>
      </div>

      {/* Simulated Checkout Modal */}
      {showCheckout && selectedPlan && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.15)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '24px'
        }} onClick={() => { if (!processingPayment && !paymentSuccess) setShowCheckout(false); }}>
          <div
            className="nm-outset-lg animate-scale-up"
            style={{
              width: '100%',
              maxWidth: '350px',
              padding: '24px',
              backgroundColor: 'var(--bg-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {paymentSuccess ? (
              <div style={{
                textAlign: 'center',
                padding: '30px 10px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px'
              }} className="animate-fade-in">
                <div className="nm-outset" style={{
                  width: '70px',
                  height: '70px',
                  borderRadius: '50%',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: 'var(--bg-color)',
                  color: 'var(--color-success)',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  boxShadow: 'var(--nm-shadow-outset-sm)'
                }}>
                  ✓
                </div>
                <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Payment Success!
                </h4>
                <p style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Simulated transaction cleared. Redirecting to your tracking dashboard...
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ textAlign: 'center', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '14px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    CHECKOUT MEMBERSHIP
                  </span>
                  <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                    {selectedPlan.name} Tier
                  </h4>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-primary)', marginTop: '4px' }}>
                    ₹{selectedPlan.price} / {selectedPlan.duration}
                  </p>
                </div>

                {cardError && (
                  <div style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'rgba(214, 48, 49, 0.08)',
                    color: 'var(--color-danger)',
                    fontSize: '0.78rem',
                    fontWeight: 500,
                    textAlign: 'center'
                  }}>
                    ⚠️ {cardError}
                  </div>
                )}

                {/* Card Number Input */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Card Number
                  </label>
                  <input
                    type="text"
                    className="nm-input"
                    placeholder="4111 2222 3333 4444"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    disabled={processingPayment}
                    required
                    style={{ fontSize: '0.9rem', padding: '10px 14px' }}
                  />
                </div>

                {/* Expiry and CVV */}
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Expiry
                    </label>
                    <input
                      type="text"
                      className="nm-input"
                      placeholder="MM/YY"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      disabled={processingPayment}
                      required
                      style={{ fontSize: '0.9rem', padding: '10px 14px', textAlign: 'center' }}
                    />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      CVV
                    </label>
                    <input
                      type="password"
                      className="nm-input"
                      placeholder="•••"
                      maxLength={3}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/[^0-9]/g, ''))}
                      disabled={processingPayment}
                      required
                      style={{ fontSize: '0.9rem', padding: '10px 14px', textAlign: 'center' }}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '14px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowCheckout(false)}
                    className="nm-button"
                    disabled={processingPayment}
                    style={{ flex: 1, padding: '12px', borderRadius: '12px', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="nm-button"
                    disabled={processingPayment}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '12px',
                      fontSize: '0.85rem',
                      color: 'var(--color-primary)'
                    }}
                  >
                    {processingPayment ? 'Paying...' : `Pay ₹${selectedPlan.price}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
