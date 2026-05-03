'use client';
import { useState, useEffect, useRef } from 'react';

const REGIONS: Record<string, {
  name: string; flag: string; currencySymbol: string;
  primaryLaw: string; tagline: string;
  laws: string[]; color: string;
  threats: { type: string; msg: string; file: string }[];
  fineAmount: string;
}> = {
  US: {
    name: 'United States', flag: '🇺🇸', currencySymbol: '$',
    primaryLaw: 'HIPAA · CCPA · SOC 2', tagline: 'Built for American enterprise compliance.',
    color: '#4A90E2', fineAmount: '$8.7M',
    laws: ['HIPAA', 'CCPA', 'SOC 2', 'FedRAMP', 'FISMA', 'PCI-DSS', 'NIST CSF', 'CIS Controls', 'GLBA', 'COPPA', 'FERPA', 'FINRA'],
    threats: [
      { type: 'HIPAA', msg: 'Patient PHI found in unencrypted email draft', file: 'patient_email.txt' },
      { type: 'CCPA', msg: 'Consumer data sold without opt-out mechanism', file: 'analytics.js' },
      { type: 'SOC 2', msg: 'Unencrypted API key committed to repository', file: 'config.env' },
      { type: 'PCI-DSS', msg: 'Raw card number logged in payment service', file: 'payment.log' },
      { type: 'FINRA', msg: 'Unapproved communication with retail investor', file: 'email_draft.msg' },
    ],
  },
  UK: {
    name: 'United Kingdom', flag: '🇬🇧', currencySymbol: '£',
    primaryLaw: 'UK GDPR · FCA · ICO', tagline: 'ICO-aligned. FCA-ready. Built for British business.',
    color: '#5b8fff', fineAmount: '£4.1M',
    laws: ['UK GDPR', 'FCA', 'ICO', 'Cyber Essentials', 'NIS2', 'DORA', 'PCI-DSS', 'PECR', 'DPA 2018', 'FRC', 'PRA', 'CBEST'],
    threats: [
      { type: 'UK GDPR', msg: 'Personal data transferred outside UK without safeguards', file: 'export_pipeline.py' },
      { type: 'FCA', msg: 'Financial promotion missing required risk warning', file: 'marketing_email.html' },
      { type: 'ICO', msg: 'Cookie consent bypassed on landing page', file: 'cookies.js' },
      { type: 'PECR', msg: 'Marketing SMS sent without prior consent', file: 'sms_campaign.csv' },
      { type: 'DORA', msg: 'Third-party ICT risk not documented', file: 'vendor_contract.pdf' },
    ],
  },
  IN: {
    name: 'India', flag: '🇮🇳', currencySymbol: '₹',
    primaryLaw: 'DPDP Act · RBI · SEBI', tagline: 'First AI compliance shield built for the DPDP Act.',
    color: '#ff9f3f', fineAmount: '₹3.2Cr',
    laws: ['DPDP Act', 'RBI Guidelines', 'SEBI', 'IT Act 2000', 'PCI-DSS', 'ISO 27001', 'IRDAI', 'TRAI', 'MeitY', 'CERT-In', 'NPCI', 'UPI Compliance'],
    threats: [
      { type: 'DPDP Act', msg: 'Aadhaar number stored without explicit consent', file: 'kyc_records.db' },
      { type: 'RBI', msg: 'Customer financial data shared with third party', file: 'api_response.json' },
      { type: 'SEBI', msg: 'UPSI leak risk in internal communication', file: 'board_email.msg' },
      { type: 'IT Act', msg: 'Sensitive personal data processed without policy', file: 'user_data.csv' },
      { type: 'CERT-In', msg: 'Cyber incident not reported within 6-hour window', file: 'incident_log.txt' },
    ],
  },
};

const COMPLIANCE_LOGOS = ['SOC 2', 'HIPAA', 'GDPR', 'ISO 27001', 'PCI-DSS', 'DPDP Act', 'FCA', 'CCPA', 'NIST', 'UK GDPR', 'CERT-In', 'FedRAMP', 'SEBI', 'FINRA', 'PECR', 'FERPA'];
const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM'];

const TERMINAL_LOGS = [
  '✓ Auditing Contract #8821... 0 vulnerabilities found',
  '✓ Scanning email draft... GDPR Art.6 — clean',
  '✗ BLOCKED: PII in outbound payload — config.js:147',
  '✓ Commit 3fa91c2 scanned... SOC2 CC6.1 — compliant',
  '✓ Auditing Contract #8822... 0 vulnerabilities found',
  '✗ BLOCKED: Unencrypted credential — .env:23',
  '✓ API response validated... HIPAA §164 — clean',
  '✓ Auditing Contract #8823... 0 vulnerabilities found',
  '✗ BLOCKED: Cross-border transfer — UK GDPR Art.46',
  '✓ Scanning PR #291... CCPA opt-out present — clean',
  '✓ Auditing Contract #8824... 0 vulnerabilities found',
  '✓ Email audit complete... CAN-SPAM §5 — compliant',
  '✗ BLOCKED: UPSI leak risk — board_memo.docx:3',
  '✓ Auditing Contract #8825... 0 vulnerabilities found',
  '✓ RBI guidelines check... transaction_log.csv — clean',
];

function useCountUp(target: number, duration = 2200, decimals = 0) {
  const [val, setVal] = useState(0);
  const started = useRef(false);
  useEffect(() => { started.current = false; setVal(0); }, [target]);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 4);
      setVal(parseFloat((ease * target).toFixed(decimals)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration, decimals]);
  return val;
}

function StatCard({ label, value, prefix, suffix, decimals = 0, accent }: {
  label: string; value: number; prefix: string; suffix: string; decimals?: number; accent: string;
}) {
  const count = useCountUp(value, 2200, decimals);
  return (
    <div style={{ background: `${accent}06`, border: `1px solid ${accent}20`, borderRadius: '20px', padding: '28px 24px', position: 'relative', overflow: 'hidden', transition: 'border-color 0.5s' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', background: `linear-gradient(90deg, transparent, ${accent}90, transparent)` }} />
      <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: `${accent}99`, marginBottom: '10px', textTransform: 'uppercase' as const }}>{label}</div>
      <div style={{ fontSize: '38px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', color: '#fff', lineHeight: 1 }}>
        {prefix}{count >= 1000 ? Math.round(count).toLocaleString() : count}{suffix}
      </div>
    </div>
  );
}

export default function StarkAI() {
  const [region, setRegion] = useState<'US' | 'UK' | 'IN'>('US');
  const [threats, setThreats] = useState<{ id: number; type: string; msg: string; file: string; severity: string; time: string }[]>([]);
  const [tick, setTick] = useState(0);
  const [liveCount, setLiveCount] = useState(1247893);
  const [scanText, setScanText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<null | { safe: boolean; issues: string[] }>(null);
  const [dismissed, setDismissed] = useState(false);
  const [hoveredCard, setHoveredCard] = useState('');
  const [terminalLines, setTerminalLines] = useState<{ text: string; id: number }[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalIdx = useRef(0);
  const logCounter = useRef(0);

  const R = REGIONS[region];
  const accent = R.color;

  useEffect(() => {
    const lang = navigator.language || '';
    if (lang.includes('en-GB') || lang.includes('en-gb')) setRegion('UK');
    else if (lang.includes('en-IN') || lang.includes('hi')) setRegion('IN');
    else setRegion('US');
  }, []);

  useEffect(() => {
    setThreats(R.threats.map((t, i) => ({ ...t, id: i, severity: SEVERITIES[i % 3], time: i === 0 ? 'just now' : `${i * 14}s ago` })));
    setScanResult(null);
  }, [region]);

  useEffect(() => {
    const i = setInterval(() => {
      setTick(t => t + 1);
      setLiveCount(c => c + Math.floor(Math.random() * 4 + 1));
    }, 1600);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    if (tick > 0 && tick % 6 === 0) {
      const src = R.threats[Math.floor(Math.random() * R.threats.length)];
      setThreats(prev => [{ ...src, id: Date.now(), severity: SEVERITIES[Math.floor(Math.random() * 3)], time: 'just now' }, ...prev.slice(0, 5)]);
    }
  }, [tick, region]);

  // Terminal logs
  useEffect(() => {
    const i = setInterval(() => {
      const line = TERMINAL_LOGS[terminalIdx.current % TERMINAL_LOGS.length];
      terminalIdx.current++;
      logCounter.current++;
      setTerminalLines(prev => [...prev.slice(-20), { text: line, id: logCounter.current }]);
      if (terminalRef.current) terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }, 900);
    return () => clearInterval(i);
  }, []);

  const handleScan = () => {
    if (!scanText.trim()) return;
    setScanning(true); setScanResult(null);
    setTimeout(() => {
      const issues: string[] = [];
      const t = scanText.toLowerCase();
      if (t.includes('password') || t.includes('passwd')) issues.push(`⚠ Plaintext credential — ${region === 'UK' ? 'UK GDPR Art. 32' : region === 'IN' ? 'DPDP Act §8' : 'SOC 2 CC6.1'} violation`);
      if (t.includes('ssn') || t.includes('social security')) issues.push('⚠ SSN pattern detected — HIPAA §164.514 breach risk');
      if (t.includes('aadhaar') || t.includes('aadhar')) issues.push('⚠ Aadhaar found — DPDP Act §9 + IT Act §43A violation');
      if (t.includes('collect') && t.includes('data')) issues.push(`⚠ Data collection without consent — ${region === 'IN' ? 'DPDP Act' : region === 'UK' ? 'UK GDPR Art. 6' : 'CCPA §1798.100'}`);
      if (t.includes('share') && (t.includes('data') || t.includes('info'))) issues.push(`⚠ Data sharing without safeguards — ${region === 'UK' ? 'ICO Transfer Restriction' : region === 'IN' ? 'DPDP Act §16' : 'CCPA opt-out required'}`);
      if (t.includes('marketing') || t.includes('promote')) issues.push(`⚠ Marketing without consent — ${region === 'UK' ? 'PECR §6' : region === 'IN' ? 'TRAI DND' : 'CAN-SPAM §5'}`);
      setScanResult({ safe: issues.length === 0, issues });
      setScanning(false);
    }, 1800);
  };

  const sc = (s: string) => s === 'CRITICAL' ? '#ff3b3b' : s === 'HIGH' ? '#ff9500' : '#ffd60a';

  const stackCards = [
    { label: 'Code', icon: '{ }', desc: 'Every commit, pre-audited' },
    { label: 'Contracts', icon: '📄', desc: 'Clauses checked before signing' },
    { label: 'Emails', icon: '✉', desc: 'Outbound risk eliminated' },
    { label: 'APIs', icon: '⚡', desc: 'Responses validated live' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#030507', color: '#f0f4f8', fontFamily: "'SF Pro Display','Helvetica Neue',sans-serif", overflowX: 'hidden' }}>

      {/* Ambient glows */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '-20%', right: '15%', width: '800px', height: '800px', background: `radial-gradient(circle, ${accent}0c 0%, transparent 60%)`, borderRadius: '50%', transition: 'background 0.8s' }} />
        <div style={{ position: 'absolute', bottom: '0%', left: '-15%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)', borderRadius: '50%' }} />
      </div>

      {/* URGENCY BANNER */}
      {!dismissed && (
        <div style={{ background: `linear-gradient(90deg, ${accent}10, transparent 40%, ${accent}10)`, borderBottom: `1px solid ${accent}18`, padding: '9px 40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', position: 'relative', zIndex: 10 }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ff3b3b', boxShadow: '0 0 8px #ff3b3b', flexShrink: 0 }} />
          <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', letterSpacing: '0.04em' }}>
            <strong style={{ color: '#fff' }}>247 companies</strong> in {R.name} faced compliance fines last quarter.
            <span style={{ color: accent, marginLeft: '8px', fontWeight: 700, transition: 'color 0.5s' }}>Is yours next? →</span>
          </span>
          <button onClick={() => setDismissed(true)} style={{ position: 'absolute', right: '20px', background: 'none', border: 'none', color: 'rgba(255,255,255,0.25)', cursor: 'pointer', fontSize: '18px', lineHeight: 1 }}>×</button>
        </div>
      )}

      {/* NAV */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(3,5,7,0.92)', backdropFilter: 'blur(28px)', padding: '0 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: `linear-gradient(135deg, ${accent}, #6366f1)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 900, color: '#000', transition: 'background 0.5s' }}>S</div>
          <span style={{ fontWeight: 800, fontSize: '17px', letterSpacing: '-0.03em' }}>STARK<span style={{ color: accent, transition: 'color 0.5s' }}>AI</span></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* SEGMENTED CONTROL */}
          <div style={{ position: 'relative', display: 'flex', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '100px', padding: '3px', gap: '2px' }}>
            {(['US', 'UK', 'IN'] as const).map(r => (
              <button key={r} onClick={() => setRegion(r)} style={{
                position: 'relative', zIndex: 1,
                background: region === r ? `${REGIONS[r].color}22` : 'transparent',
                border: region === r ? `1px solid ${REGIONS[r].color}50` : '1px solid transparent',
                borderRadius: '100px', padding: '5px 14px', cursor: 'pointer',
                fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em',
                color: region === r ? REGIONS[r].color : 'rgba(255,255,255,0.35)',
                transition: 'all 0.25s',
              }}>{REGIONS[r].flag} {r}</button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#00ffc8', boxShadow: '0 0 10px #00ffc8', animation: 'breathe 2.5s ease-in-out infinite' }} />
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em' }}>LIVE</span>
          </div>

          <button style={{
            background: `linear-gradient(180deg, ${accent}ee, ${accent}bb)`,
            color: '#000', border: 'none', borderRadius: '20px',
            padding: '8px 20px', fontSize: '12px', fontWeight: 800,
            cursor: 'pointer', letterSpacing: '0.05em',
            boxShadow: `0 0 20px ${accent}35`, transition: 'all 0.3s',
          }}>REQUEST DEMO</button>
        </div>
      </nav>

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* ── HERO ── */}
        <div style={{ padding: '96px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>

          {/* Live badge */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '48px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: `${accent}10`, border: `1px solid ${accent}28`, borderRadius: '100px', padding: '6px 16px', transition: 'all 0.5s' }}>
              <span style={{ fontSize: '13px' }}>{R.flag}</span>
              <span style={{ fontSize: '11px', letterSpacing: '0.12em', color: accent, fontWeight: 700, transition: 'color 0.5s' }}>{R.primaryLaw}</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'rgba(255,59,59,0.07)', border: '1px solid rgba(255,59,59,0.18)', borderRadius: '100px', padding: '6px 16px' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ff3b3b', boxShadow: '0 0 8px #ff3b3b', animation: 'breathe 1.8s ease-in-out infinite' }} />
              <span style={{ fontSize: '11px', letterSpacing: '0.1em', color: '#ff7070', fontWeight: 700 }}>{liveCount.toLocaleString()} DOCS AUDITED TODAY</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '60px', alignItems: 'start' }}>
            <div>
              {/* SLOGAN */}
              <h1 style={{ fontSize: 'clamp(56px, 8vw, 104px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', lineHeight: 0.88, margin: '0 0 32px', background: 'linear-gradient(160deg, #ffffff 30%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Shield your<br />company.
              </h1>

              <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.45)', maxWidth: '480px', lineHeight: 1.75, margin: '0 0 10px', fontWeight: 400 }}>
                {R.tagline}
              </p>
              <p style={{ fontSize: '13px', color: 'rgba(255,90,90,0.85)', marginBottom: '40px', fontWeight: 600 }}>
                ⚠ Average {R.name} compliance fine in 2024: <strong style={{ color: '#ff7070' }}>{R.fineAmount}</strong> — most were preventable.
              </p>

              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '36px' }}>
                {/* SHIELD BUTTON WITH GLOW */}
                <button style={{
                  background: `linear-gradient(180deg, ${accent}ee, ${accent}bb)`,
                  color: '#000', border: 'none', borderRadius: '14px',
                  padding: '17px 36px', fontSize: '14px', fontWeight: 800,
                  cursor: 'pointer', letterSpacing: '0.04em',
                  boxShadow: `0 0 40px ${accent}40, 0 4px 20px rgba(0,0,0,0.4)`,
                  display: 'flex', alignItems: 'center', gap: '10px',
                  transition: 'all 0.3s',
                }}>
                  <span style={{ fontSize: '16px' }}>🛡</span>
                  SHIELD MY COMPANY — FREE
                </button>
                <button style={{ background: 'transparent', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '17px 28px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>WATCH DEMO ▶</button>
              </div>

              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                {['No credit card', '14-day free trial', 'Setup in 4 min', 'Data stays on your server'].map(t => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: accent, fontSize: '12px', transition: 'color 0.5s' }}>✓</span>
                    <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>{t}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* STACK CARDS — right side */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '220px' }}>
              <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)', marginBottom: '4px', fontWeight: 700 }}>STARK SHIELDS</div>
              {stackCards.map(card => (
                <div
                  key={card.label}
                  onMouseEnter={() => setHoveredCard(card.label)}
                  onMouseLeave={() => setHoveredCard('')}
                  style={{
                    padding: '16px 20px', borderRadius: '14px',
                    background: hoveredCard === card.label ? `${accent}10` : 'rgba(255,255,255,0.025)',
                    border: hoveredCard === card.label ? `1px solid ${accent}50` : '1px solid rgba(255,255,255,0.07)',
                    backdropFilter: 'blur(20px)',
                    boxShadow: hoveredCard === card.label ? `0 0 24px ${accent}15` : 'none',
                    cursor: 'default', transition: 'all 0.25s',
                    display: 'flex', alignItems: 'center', gap: '14px',
                  }}>
                  <span style={{ fontSize: '18px', opacity: 0.8 }}>{card.icon}</span>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '2px' }}>{card.label}</div>
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)' }}>{card.desc}</div>
                  </div>
                  <div style={{ marginLeft: 'auto', width: '6px', height: '6px', borderRadius: '50%', background: hoveredCard === card.label ? accent : 'rgba(255,255,255,0.15)', boxShadow: hoveredCard === card.label ? `0 0 8px ${accent}` : 'none', transition: 'all 0.25s' }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── COMPLIANCE MARQUEE ── */}
        <div style={{ margin: '80px 0 0', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '20px 0', overflow: 'hidden' }}>
          <div style={{ display: 'flex', animation: 'marquee 30s linear infinite', width: 'max-content', gap: '0' }}>
            {[...COMPLIANCE_LOGOS, ...COMPLIANCE_LOGOS].map((logo, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '32px', padding: '0 32px', whiteSpace: 'nowrap' as const }}>
                <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.15em', color: 'rgba(255,255,255,0.2)' }}>{logo}</span>
                <span style={{ color: 'rgba(255,255,255,0.08)', fontSize: '16px' }}>·</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── LIVE THREAT FEED ── */}
        <div style={{ padding: '80px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '10px', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)', fontWeight: 700 }}>LIVE INTERCEPTS · {R.flag} {R.name.toUpperCase()}</span>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.18)' }}>Updates in real-time</span>
          </div>
          <div style={{ border: '1px solid rgba(255,255,255,0.07)', borderRadius: '20px', overflow: 'hidden', background: 'rgba(255,255,255,0.012)', backdropFilter: 'blur(24px)' }}>
            <div style={{ padding: '14px 22px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,59,59,0.03)' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ff3b3b', boxShadow: '0 0 12px #ff3b3b', animation: 'breathe 1.5s ease-in-out infinite' }} />
              <span style={{ fontSize: '11px', letterSpacing: '0.12em', fontWeight: 700 }}>STARK IS BLOCKING RIGHT NOW</span>
              <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>ALL AUTO-BLOCKED</span>
            </div>
            {threats.map((t, i) => (
              <div key={t.id} style={{ padding: '13px 22px', borderBottom: i < threats.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', background: i === 0 ? 'rgba(255,59,59,0.025)' : 'transparent', transition: 'background 0.5s' }}>
                <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.1em', color: sc(t.severity), background: `${sc(t.severity)}18`, border: `1px solid ${sc(t.severity)}30`, borderRadius: '5px', padding: '2px 7px', whiteSpace: 'nowrap' as const }}>{t.severity}</span>
                <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.1em', color: accent, background: `${accent}12`, border: `1px solid ${accent}25`, borderRadius: '5px', padding: '2px 7px', whiteSpace: 'nowrap' as const, transition: 'all 0.5s' }}>{t.type}</span>
                <span style={{ flex: 1, fontSize: '13px', color: 'rgba(255,255,255,0.65)', minWidth: '160px' }}>{t.msg}</span>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.18)', whiteSpace: 'nowrap' as const, fontFamily: 'monospace' }}>{t.file}</span>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.18)', whiteSpace: 'nowrap' as const }}>{t.time}</span>
                <span style={{ fontSize: '9px', fontWeight: 800, color: '#000', background: '#00ffc8', borderRadius: '5px', padding: '2px 9px', whiteSpace: 'nowrap' as const }}>BLOCKED ✓</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '10px', textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.18)' }}>
            This is happening at companies like yours, right now. Most don't have Stark.
          </div>
        </div>

        {/* ── STATS ── */}
        <div style={{ padding: '80px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
            <StatCard label="Documents Audited" value={1247893} prefix="" suffix="" accent={accent} />
            <StatCard label="Violations Blocked" value={94231} prefix="" suffix="" accent={accent} />
            <StatCard label="Risk Eliminated" value={2.4} prefix={R.currencySymbol} suffix="B" decimals={1} accent={accent} />
            <StatCard label="Compliance Score" value={99.7} prefix="" suffix="%" decimals={1} accent={accent} />
          </div>
        </div>

        {/* ── LIVE SCANNER ── */}
        <div style={{ padding: '80px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ border: `1px solid ${accent}18`, borderRadius: '24px', overflow: 'hidden', background: `${accent}03`, backdropFilter: 'blur(24px)' }}>
            <div style={{ padding: '28px 32px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: accent, marginBottom: '7px', fontWeight: 700, transition: 'color 0.5s' }}>TRY IT — NO SIGNUP NEEDED</div>
              <h2 style={{ fontSize: '26px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: '0 0 5px' }}>Paste anything. See what you're risking.</h2>
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.28)', margin: 0 }}>Scanned against {R.laws.length} {R.name} laws in under 2 seconds. Nothing leaves your browser.</p>
            </div>
            <div style={{ padding: '28px 32px' }}>
              <textarea value={scanText} onChange={e => setScanText(e.target.value)}
                placeholder={`Try: "We collect user emails for marketing" · "Store SSN in database" · any contract clause...`}
                style={{ width: '100%', minHeight: '110px', background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px 16px', color: '#fff', fontSize: '14px', lineHeight: 1.7, resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }}
              />
              <div style={{ display: 'flex', gap: '12px', marginTop: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button onClick={handleScan} disabled={scanning} style={{ background: scanning ? `${accent}35` : `linear-gradient(180deg, ${accent}ee, ${accent}bb)`, color: '#000', border: 'none', borderRadius: '10px', padding: '13px 26px', fontSize: '13px', fontWeight: 800, cursor: scanning ? 'not-allowed' : 'pointer', letterSpacing: '0.04em', boxShadow: scanning ? 'none' : `0 0 20px ${accent}30`, transition: 'all 0.3s' }}>
                  {scanning ? '🔍 SCANNING...' : `RUN ${R.name.toUpperCase()} SCAN →`}
                </button>
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.2)' }}>{R.laws.slice(0, 4).join(' · ')} + {R.laws.length - 4} more</span>
              </div>
              {scanResult && (
                <div style={{ marginTop: '18px', padding: '18px 20px', borderRadius: '12px', background: scanResult.safe ? 'rgba(0,255,200,0.05)' : 'rgba(255,59,59,0.05)', border: `1px solid ${scanResult.safe ? 'rgba(0,255,200,0.18)' : 'rgba(255,59,59,0.18)'}` }}>
                  {scanResult.safe
                    ? <div style={{ color: '#00ffc8', fontWeight: 700, fontSize: '14px' }}>✓ Clean. No {R.name} violations detected.</div>
                    : <>
                        <div style={{ color: '#ff4444', fontWeight: 700, fontSize: '14px', marginBottom: '10px' }}>⚠ {scanResult.issues.length} violation{scanResult.issues.length > 1 ? 's' : ''} found</div>
                        {scanResult.issues.map((issue, i) => (<div key={i} style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)', marginBottom: '7px', paddingLeft: '12px', borderLeft: '2px solid #ff4444' }}>{issue}</div>))}
                        <div style={{ marginTop: '14px', padding: '10px 14px', background: `${accent}0e`, borderRadius: '8px', fontSize: '13px', color: accent, fontWeight: 600, transition: 'color 0.5s' }}>💡 Stark AI blocks this automatically — before it causes a fine.</div>
                      </>
                  }
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── LAW COVERAGE ── */}
        <div style={{ padding: '80px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: accent, marginBottom: '10px', fontWeight: 700, transition: 'color 0.5s' }}>COVERAGE · {R.flag} {R.name.toUpperCase()}</div>
            <h2 style={{ fontSize: '34px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: 0 }}>{R.laws.length} laws. All enforced. Simultaneously.</h2>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '9px', justifyContent: 'center' }}>
            {R.laws.map(law => (
              <div key={law} style={{ padding: '8px 18px', borderRadius: '100px', border: `1px solid ${accent}18`, background: `${accent}05`, fontSize: '12px', fontWeight: 700, letterSpacing: '0.07em', color: 'rgba(255,255,255,0.45)', transition: 'all 0.3s' }}>{law}</div>
            ))}
          </div>
        </div>

        {/* ── TERMINAL ── */}
        <div style={{ padding: '80px 48px 0', maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)', fontWeight: 700 }}>STARK AUDIT ENGINE — LIVE OUTPUT</div>
          </div>
          <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.07)', background: '#0a0c0e' }}>
            {/* Terminal titlebar */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px', background: '#0d1012' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ff5f57' }} />
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#febc2e' }} />
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#28c840' }} />
              <span style={{ marginLeft: '12px', fontSize: '11px', color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', letterSpacing: '0.05em' }}>stark-audit-engine · {R.name}</span>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#28c840', boxShadow: '0 0 6px #28c840', animation: 'breathe 2s ease-in-out infinite' }} />
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em' }}>RUNNING</span>
              </div>
            </div>
            {/* Terminal body */}
            <div ref={terminalRef} style={{ height: '220px', overflowY: 'auto', padding: '16px 20px', fontFamily: 'monospace', fontSize: '12px', lineHeight: 1.8, scrollBehavior: 'smooth' }}>
              {terminalLines.map(line => (
                <div key={line.id} style={{ color: line.text.startsWith('✓') ? 'rgba(0,255,200,0.7)' : '#ff6b6b', letterSpacing: '0.02em' }}>
                  <span style={{ color: 'rgba(255,255,255,0.2)', marginRight: '10px', userSelect: 'none' }}>$</span>{line.text}
                </div>
              ))}
              <div style={{ color: 'rgba(255,255,255,0.3)' }}><span style={{ animation: 'blink 1s step-end infinite' }}>█</span></div>
            </div>
          </div>
        </div>

        {/* ── FOOTER CTA ── */}
        <div style={{ padding: '100px 48px 80px', textAlign: 'center', position: 'relative', overflow: 'hidden', marginTop: '80px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '700px', height: '350px', background: `radial-gradient(ellipse, ${accent}0e 0%, transparent 65%)`, pointerEvents: 'none', transition: 'background 0.5s' }} />
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: accent, marginBottom: '16px', fontWeight: 700, transition: 'color 0.5s' }}>JOIN 200+ ENTERPRISES · 🇺🇸 · 🇬🇧 · 🇮🇳</div>
            <h2 style={{ fontSize: 'clamp(36px, 5vw, 68px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', margin: '0 0 16px', background: 'linear-gradient(160deg, #fff 40%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Shield your company.
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '15px', marginBottom: '40px' }}>
              From Mumbai to Manchester to Manhattan — one shield. Every law.
            </p>
            <button style={{
              background: `linear-gradient(180deg, ${accent}ee, ${accent}bb)`,
              color: '#000', border: 'none', borderRadius: '14px',
              padding: '20px 52px', fontSize: '15px', fontWeight: 800,
              cursor: 'pointer', letterSpacing: '0.04em',
              boxShadow: `0 0 60px ${accent}35, 0 4px 24px rgba(0,0,0,0.5)`,
              display: 'inline-flex', alignItems: 'center', gap: '10px',
              transition: 'all 0.3s',
            }}>
              <span style={{ fontSize: '18px' }}>🛡</span>
              SHIELD MY COMPANY — IT'S FREE →
            </button>
            <div style={{ marginTop: '20px', fontSize: '12px', color: 'rgba(255,255,255,0.18)' }}>
              No credit card · 14-day trial · Cancel anytime · {R.flag} {R.name} laws included
            </div>
          </div>
        </div>

      </div>

      <style>{`
        @keyframes breathe { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.35;transform:scale(0.7)} }
        @keyframes marquee { from{transform:translateX(0)} to{transform:translateX(-50%)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        *{box-sizing:border-box;margin:0;padding:0}
        textarea::placeholder{color:rgba(255,255,255,0.18)}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:2px}
      `}</style>
    </div>
  );
}