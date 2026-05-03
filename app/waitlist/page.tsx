'use client';
import { useState } from 'react';

export default function Waitlist() {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [region, setRegion] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [count] = useState(247);

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company, region }),
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#030507', color: '#f0f4f8', fontFamily: "'SF Pro Display','Helvetica Neue',sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', position: 'relative', overflow: 'hidden' }}>

      {/* Ambient glow */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-20%', left: '50%', transform: 'translateX(-50%)', width: '800px', height: '800px', background: 'radial-gradient(circle, rgba(74,144,226,0.08) 0%, transparent 65%)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '-10%', left: '20%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)', borderRadius: '50%' }} />
      </div>

      {/* Nav */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, padding: '0 40px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(3,5,7,0.9)', backdropFilter: 'blur(24px)', borderBottom: '1px solid rgba(255,255,255,0.06)', zIndex: 100 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #4A90E2, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 900, color: '#000' }}>S</div>
          <span style={{ fontWeight: 800, fontSize: '17px', letterSpacing: '-0.03em', color: '#fff' }}>STARK<span style={{ color: '#4A90E2' }}>AI</span></span>
        </a>
        <a href="/" style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', textDecoration: 'none' }}>← Back to home</a>
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '560px', textAlign: 'center' }}>

        {!submitted ? (
          <>
            {/* Social proof */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(74,144,226,0.08)', border: '1px solid rgba(74,144,226,0.2)', borderRadius: '100px', padding: '6px 16px', marginBottom: '36px' }}>
              <div style={{ display: 'flex', gap: '-4px' }}>
                {['#4A90E2', '#6366f1', '#ff9f3f', '#5b8fff'].map((c, i) => (
                  <div key={i} style={{ width: '20px', height: '20px', borderRadius: '50%', background: c, border: '2px solid #030507', marginLeft: i > 0 ? '-6px' : '0' }} />
                ))}
              </div>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', letterSpacing: '0.05em' }}>
                <strong style={{ color: '#fff' }}>{count} companies</strong> already on the list
              </span>
            </div>

            {/* Headline */}
            <h1 style={{ fontSize: 'clamp(40px, 7vw, 72px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', lineHeight: 0.9, margin: '0 0 20px', background: 'linear-gradient(160deg, #fff 40%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Shield your<br />company.
            </h1>

            <p style={{ fontSize: '17px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.75, margin: '0 0 12px' }}>
              Be first in line when Stark AI launches. Get early access, founding member pricing, and direct input on what we build.
            </p>

            {/* Loss aversion */}
            <p style={{ fontSize: '13px', color: 'rgba(255,100,100,0.8)', marginBottom: '40px', fontWeight: 600 }}>
              ⚠ Average compliance fine in 2024: <strong style={{ color: '#ff7070' }}>$8.7M</strong> — most were preventable.
            </p>

            {/* Form */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '32px', textAlign: 'left' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '11px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.4)', fontWeight: 700, display: 'block', marginBottom: '8px' }}>WORK EMAIL *</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  placeholder="you@company.com"
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '14px 16px', color: '#fff', fontSize: '15px', outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '11px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.4)', fontWeight: 700, display: 'block', marginBottom: '8px' }}>COMPANY NAME</label>
                <input
                  type="text"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  placeholder="Acme Inc."
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '14px 16px', color: '#fff', fontSize: '15px', outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ fontSize: '11px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.4)', fontWeight: 700, display: 'block', marginBottom: '8px' }}>YOUR REGION</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[{ code: 'US', flag: '🇺🇸', label: 'United States' }, { code: 'UK', flag: '🇬🇧', label: 'United Kingdom' }, { code: 'IN', flag: '🇮🇳', label: 'India' }].map(r => (
                    <button key={r.code} onClick={() => setRegion(r.code)} style={{ flex: 1, padding: '10px 8px', borderRadius: '10px', border: region === r.code ? '1px solid rgba(74,144,226,0.5)' : '1px solid rgba(255,255,255,0.08)', background: region === r.code ? 'rgba(74,144,226,0.12)' : 'rgba(255,255,255,0.03)', color: region === r.code ? '#4A90E2' : 'rgba(255,255,255,0.4)', fontSize: '12px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}>
                      {r.flag} {r.code}
                    </button>
                  ))}
                </div>
              </div>

              {error && <div style={{ fontSize: '13px', color: '#ff6b6b', marginBottom: '12px' }}>{error}</div>}

              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{ width: '100%', background: loading ? 'rgba(74,144,226,0.4)' : 'linear-gradient(180deg, #4A90E2ee, #4A90E2bb)', color: '#000', border: 'none', borderRadius: '12px', padding: '16px', fontSize: '14px', fontWeight: 800, cursor: loading ? 'not-allowed' : 'pointer', letterSpacing: '0.04em', boxShadow: '0 0 40px rgba(74,144,226,0.3)', transition: 'all 0.3s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontFamily: 'inherit' }}>
                <span style={{ fontSize: '16px' }}>🛡</span>
                {loading ? 'JOINING...' : 'JOIN THE WAITLIST →'}
              </button>

              <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.2)' }}>
                No spam. No credit card. Unsubscribe anytime.
              </div>
            </div>

            {/* Benefits */}
            <div style={{ display: 'flex', gap: '20px', marginTop: '28px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {['Early access', 'Founding pricing', '🇺🇸 · 🇬🇧 · 🇮🇳 coverage', 'Zero data retention'].map(b => (
                <div key={b} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#4A90E2', fontSize: '12px' }}>✓</span>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>{b}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* SUCCESS STATE */
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(74,144,226,0.12)', border: '1px solid rgba(74,144,226,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 32px', fontSize: '36px' }}>🛡</div>
            <h1 style={{ fontSize: 'clamp(36px, 6vw, 60px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', lineHeight: 0.9, margin: '0 0 20px', background: 'linear-gradient(160deg, #fff 40%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              You're shielded.
            </h1>
            <p style={{ fontSize: '17px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.75, margin: '0 0 8px' }}>
              You're #{count + 1} on the Stark AI waitlist.
            </p>
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.3)', margin: '0 0 40px' }}>
              We'll email you the moment early access opens. In the meantime — tell someone who needs this.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  const text = `Just joined the waitlist for Stark AI — an AI compliance shield that audits every email, contract and line of code against US, UK and Indian law in real-time. 🛡\n\nlocalhost:3000/waitlist`;
                  navigator.clipboard?.writeText(text);
                }}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '14px 24px', color: 'rgba(255,255,255,0.7)', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                COPY SHARE TEXT
              </button>
              <a href="/" style={{ background: 'linear-gradient(180deg, #4A90E2ee, #4A90E2bb)', borderRadius: '12px', padding: '14px 24px', color: '#000', fontSize: '13px', fontWeight: 800, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                TRY THE SCANNER →
              </a>
            </div>
          </div>
        )}
      </div>

      <style>{`
        input::placeholder { color: rgba(255,255,255,0.2); }
        input:focus { border-color: rgba(74,144,226,0.4) !important; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
      `}</style>
    </div>
  );
}