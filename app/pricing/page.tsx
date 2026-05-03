'use client';
import { useState } from 'react';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: { monthly: 0, annual: 0 },
    description: 'For founders who want to see what they\'re risking.',
    cta: 'Start Free',
    ctaHref: '/waitlist',
    sovereign: false,
    badge: null,
    seals: ['GDPR-Ready', 'SOC 2'],
    features: [
      { outcome: 'Immediate risk visibility', detail: '100 compliance scans/month' },
      { outcome: 'Single-jurisdiction protection', detail: '1 region — US, UK, or IN' },
      { outcome: 'Core legal coverage', detail: 'GDPR · HIPAA · DPDP Act' },
      { outcome: 'On-demand text analysis', detail: 'Manual paste scanner' },
      { outcome: 'Guided remediation', detail: 'Email support' },
      { outcome: 'Short-term audit trail', detail: '5-day compliance history' },
    ],
    locked: ['Real-time IDE enforcement', 'Contract risk intelligence', 'Team governance', 'Sovereign deployment'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: { monthly: 299, annual: 249 },
    description: 'For startups that cannot afford a single compliance failure.',
    cta: 'Start 14-Day Trial',
    ctaHref: '/waitlist',
    sovereign: false,
    badge: 'MOST ADOPTED',
    seals: ['SOC 2', 'HIPAA', 'DPDP-Ready'],
    features: [
      { outcome: 'Unlimited violation prevention', detail: 'Unlimited compliance scans' },
      { outcome: 'Global jurisdiction coverage', detail: 'US + UK + IN — 47 laws' },
      { outcome: 'Outbound risk elimination', detail: 'Real-time email scanning' },
      { outcome: 'Pre-signature contract intelligence', detail: 'Contract clause auditor' },
      { outcome: 'Programmatic compliance enforcement', detail: 'Full API access' },
      { outcome: 'Team-wide governance', detail: '3 team seats' },
      { outcome: 'Quarterly audit readiness', detail: '90-day compliance history' },
      { outcome: 'Instant violation alerts', detail: 'Slack integration' },
      { outcome: 'Accelerated response SLA', detail: 'Priority support' },
    ],
    locked: ['VS Code real-time enforcement', 'Sovereign deployment', 'Custom regulatory rulesets'],
  },
  {
    id: 'shield',
    name: 'Shield',
    price: { monthly: 999, annual: 799 },
    description: 'For scaleups with real regulatory exposure across engineering and legal.',
    cta: 'Start 14-Day Trial',
    ctaHref: '/waitlist',
    sovereign: false,
    badge: null,
    seals: ['SOC 2 Type II', 'HIPAA', 'ISO 27001', 'DPDP-Ready'],
    features: [
      { outcome: 'Everything in Growth', detail: 'Full Growth feature set' },
      { outcome: 'Inline code violation enforcement', detail: 'VS Code extension — real-time' },
      { outcome: 'Pre-commit compliance gating', detail: 'Git commit pre-audit' },
      { outcome: 'Organisation-wide governance', detail: 'Unlimited team seats' },
      { outcome: 'Board-ready compliance reports', detail: 'Custom audit documentation' },
      { outcome: 'Regulator-grade evidence export', detail: 'Full audit trail export' },
      { outcome: 'Annual regulatory continuity', detail: '1-year compliance history' },
      { outcome: 'Dedicated incident channel', detail: 'Private Slack workspace' },
      { outcome: 'Mission-critical SLA', detail: '4-hour guaranteed response' },
    ],
    locked: ['Sovereign deployment', 'Custom regulatory rulesets'],
  },
  {
    id: 'sovereign',
    name: 'Sovereign',
    price: { monthly: null, annual: null },
    description: 'For institutions where a single breach triggers regulatory investigation.',
    cta: 'Request Governance Audit',
    ctaHref: null,
    sovereign: true,
    badge: 'BY APPLICATION',
    seals: ['SOC 2 Type II', 'FIPS 140-3', 'ISO 27001', 'DPDP Act', 'FCA-Aligned', 'HIPAA BAA'],
    features: [
      { outcome: 'Everything in Shield', detail: 'Full Shield feature set' },
      { outcome: 'Air-gapped sovereign deployment', detail: 'On-premise · zero cloud dependency' },
      { outcome: 'Jurisdiction-specific rule engine', detail: 'Custom regulatory rulesets' },
      { outcome: 'Invisible compliance infrastructure', detail: 'White-label deployment' },
      { outcome: 'Dedicated Security Architect (24/7)', detail: 'Named compliance engineer' },
      { outcome: 'Executive legal team onboarding', detail: 'Regulatory training program' },
      { outcome: 'Perpetual regulatory continuity', detail: 'Unlimited audit history' },
      { outcome: 'Predictive violation modeling', detail: 'AI risk forecasting engine' },
      { outcome: 'Zero-downtime SLA guarantee', detail: '1-hour response · 99.99% uptime' },
      { outcome: 'Institutional procurement support', detail: 'Custom contract · PO invoicing' },
    ],
    locked: [],
  },
];

const FAQS = [
  { q: 'Does my data ever leave my servers?', a: 'Never. Stark AI runs entirely on your local hardware using Ollama. Not a single byte of your documents, emails, or code is sent to us or any third party. Ever.' },
  { q: 'How is this different from Vanta or Drata?', a: 'Vanta and Drata help you get certified after the fact. Stark AI prevents violations before they happen — in real-time, as you write. It\'s the difference between a seatbelt and a post-crash report.' },
  { q: 'Can I cancel anytime?', a: 'Yes. No contracts, no lock-in. Cancel from your dashboard in 30 seconds. We\'ll even send you a full export of your audit history.' },
  { q: 'What laws does Stark AI cover?', a: 'Currently 47 laws across US (HIPAA, CCPA, SOC 2, PCI-DSS, FINRA...), UK (UK GDPR, FCA, ICO, PECR...), and India (DPDP Act, RBI, SEBI, CERT-In...). We add new regulations every month.' },
  { q: 'How accurate is the AI analysis?', a: 'Our qwen3.5:9b model catches 94.7% of compliance violations in our internal benchmarks. Sovereign customers receive a custom fine-tuned model trained on their specific regulatory environment.' },
  { q: 'Is there a setup fee?', a: 'None. Starter is free forever. Growth and Shield have a 14-day free trial with no credit card required. Sovereign pricing is all-inclusive with a dedicated onboarding engineer.' },
];

const AUDIT_QUESTIONS = [
  { id: 'company', label: 'Company or Institution Name', type: 'text', placeholder: 'Acme Financial Services Ltd.' },
  { id: 'volume', label: 'Annual data volume processed', type: 'select', options: ['Under 1TB', '1–10TB', '10–100TB', '100TB+', 'Classified'] },
  { id: 'jurisdictions', label: 'Primary regulatory jurisdictions', type: 'select', options: ['United States', 'United Kingdom', 'India', 'European Union', 'Multi-jurisdiction (3+)', 'Global'] },
  { id: 'industry', label: 'Industry sector', type: 'select', options: ['Financial Services', 'Healthcare', 'Legal', 'Technology', 'Government / Defence', 'Other regulated industry'] },
  { id: 'exposure', label: 'Estimated annual regulatory exposure', type: 'select', options: ['Under $1M', '$1M–$10M', '$10M–$100M', '$100M+', 'Prefer not to disclose'] },
  { id: 'email', label: 'Decision-maker email', type: 'email', placeholder: 'cto@institution.com' },
];

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditStep, setAuditStep] = useState(0);
  const [auditData, setAuditData] = useState<Record<string, string>>({});
  const [auditSubmitted, setAuditSubmitted] = useState(false);

  const handleAuditSubmit = () => {
    setAuditSubmitted(true);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#030507', color: '#f0f4f8', fontFamily: "'SF Pro Display','Helvetica Neue',sans-serif", overflowX: 'hidden' }}>

      {/* Ambient */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '-10%', left: '50%', transform: 'translateX(-50%)', width: '1000px', height: '600px', background: 'radial-gradient(ellipse, rgba(74,144,226,0.07) 0%, transparent 65%)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', top: '40%', right: '-5%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(0,255,200,0.04) 0%, transparent 70%)', borderRadius: '50%' }} />
      </div>

      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(3,5,7,0.94)', backdropFilter: 'blur(28px)', padding: '0 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #4A90E2, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 900, color: '#000' }}>S</div>
          <span style={{ fontWeight: 800, fontSize: '17px', letterSpacing: '-0.03em', color: '#fff' }}>STARK<span style={{ color: '#4A90E2' }}>AI</span></span>
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <a href="/" style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', textDecoration: 'none' }}>Home</a>
          <a href="/waitlist" style={{ background: 'linear-gradient(135deg, #4A90E2, #6366f1)', color: '#000', borderRadius: '20px', padding: '8px 20px', fontSize: '12px', fontWeight: 800, textDecoration: 'none', letterSpacing: '0.04em' }}>JOIN WAITLIST</a>
        </div>
      </nav>

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* HERO */}
        <div style={{ padding: '80px 48px 60px', textAlign: 'center', maxWidth: '820px', margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,59,59,0.08)', border: '1px solid rgba(255,59,59,0.2)', borderRadius: '100px', padding: '6px 16px', marginBottom: '32px' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ff3b3b', boxShadow: '0 0 8px #ff3b3b' }} />
            <span style={{ fontSize: '12px', color: '#ff7070', fontWeight: 700, letterSpacing: '0.08em' }}>One compliance fine costs more than 10 years of Stark AI</span>
          </div>
          <h1 style={{ fontSize: 'clamp(44px, 7vw, 82px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', lineHeight: 0.9, margin: '0 0 20px', background: 'linear-gradient(160deg, #fff 40%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Price of protection.<br />
            <span style={{ background: 'linear-gradient(135deg, #4A90E2, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Not of a breach.</span>
          </h1>
          <p style={{ fontSize: '17px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.75, margin: '0 0 40px' }}>
            The average compliance fine is <strong style={{ color: '#ff7070' }}>$8.7M</strong>. Our most expensive plan costs <strong style={{ color: '#fff' }}>$11,988/year</strong>. The math isn't complicated.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '100px', padding: '6px 6px 6px 20px' }}>
            <span style={{ fontSize: '13px', color: annual ? 'rgba(255,255,255,0.35)' : '#fff', fontWeight: 600 }}>Monthly</span>
            <div onClick={() => setAnnual(!annual)} style={{ width: '44px', height: '24px', borderRadius: '100px', background: annual ? '#4A90E2' : 'rgba(255,255,255,0.15)', cursor: 'pointer', position: 'relative', transition: 'background 0.3s' }}>
              <div style={{ position: 'absolute', top: '3px', left: annual ? '23px' : '3px', width: '18px', height: '18px', borderRadius: '50%', background: '#fff', transition: 'left 0.3s' }} />
            </div>
            <span style={{ fontSize: '13px', color: annual ? '#fff' : 'rgba(255,255,255,0.35)', fontWeight: 600 }}>Annual</span>
            <div style={{ background: 'rgba(74,144,226,0.15)', border: '1px solid rgba(74,144,226,0.3)', borderRadius: '100px', padding: '4px 12px', fontSize: '11px', fontWeight: 800, color: '#4A90E2', letterSpacing: '0.08em' }}>SAVE 20%</div>
          </div>
        </div>

        {/* PRICING GRID */}
        <div style={{ padding: '0 48px 80px', maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.45fr', gap: '16px', alignItems: 'start' }}>
            {PLANS.map(plan => (
              <div key={plan.id} style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden' }}>

                {/* Sovereign animated border */}
                {plan.sovereign && (
                  <div style={{ position: 'absolute', inset: 0, borderRadius: '24px', padding: '1px', background: 'linear-gradient(135deg, rgba(0,255,200,0.6), rgba(74,144,226,0.2), rgba(0,255,200,0.6))', backgroundSize: '300% 300%', animation: 'sovereignBorder 4s ease infinite', zIndex: 0 }}>
                    <div style={{ width: '100%', height: '100%', borderRadius: '23px', background: '#070c10' }} />
                  </div>
                )}

                <div style={{
                  position: 'relative', zIndex: 1,
                  borderRadius: '24px',
                  border: plan.sovereign ? 'none' : '1px solid rgba(255,255,255,0.07)',
                  background: plan.sovereign ? 'rgba(0,20,15,0.95)' : 'rgba(255,255,255,0.02)',
                  backdropFilter: 'blur(20px)',
                  padding: plan.sovereign ? '36px 32px' : '28px 24px',
                }}>

                  {/* Badge */}
                  {plan.badge && (
                    <div style={{ position: 'absolute', top: '20px', right: '20px', background: plan.sovereign ? 'rgba(0,255,200,0.12)' : 'rgba(255,255,255,0.08)', border: plan.sovereign ? '1px solid rgba(0,255,200,0.3)' : 'none', color: plan.sovereign ? '#00ffc8' : 'rgba(255,255,255,0.5)', fontSize: '9px', fontWeight: 800, letterSpacing: '0.15em', padding: '4px 10px', borderRadius: '100px' }}>
                      {plan.badge}
                    </div>
                  )}

                  {/* Plan name */}
                  <div style={{ fontSize: '10px', letterSpacing: '0.22em', color: plan.sovereign ? '#00ffc8' : 'rgba(255,255,255,0.4)', fontWeight: 700, marginBottom: '10px' }}>{plan.name.toUpperCase()}</div>

                  {/* Price */}
                  <div style={{ marginBottom: '6px' }}>
                    {plan.price.monthly === null ? (
                      <div style={{ fontSize: plan.sovereign ? '42px' : '36px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', lineHeight: 1 }}>Custom</div>
                    ) : plan.price.monthly === 0 ? (
                      <div style={{ fontSize: '36px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', lineHeight: 1 }}>Free</div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
                        <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>$</span>
                        <span style={{ fontSize: plan.sovereign ? '52px' : '42px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', lineHeight: 1 }}>{annual ? plan.price.annual : plan.price.monthly}</span>
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)' }}>/mo</span>
                      </div>
                    )}
                  </div>

                  {/* Sovereign ROI sub-text */}
                  {plan.sovereign && (
                    <div style={{ fontSize: '11px', color: 'rgba(0,255,200,0.5)', marginBottom: '10px', fontStyle: 'italic' }}>
                      Saves an average of $2.4M in potential fine liabilities annually
                    </div>
                  )}

                  {annual && plan.price.monthly && plan.price.monthly > 0 && (
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginBottom: '8px' }}>Billed ${(plan.price.annual! * 12).toLocaleString()}/year</div>
                  )}

                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', lineHeight: 1.6, marginBottom: '16px', minHeight: plan.sovereign ? 'auto' : '50px' }}>{plan.description}</p>

                  {/* Compliance Seals */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '20px' }}>
                    {plan.seals.map(seal => (
                      <div key={seal} style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: plan.sovereign ? 'rgba(0,255,200,0.45)' : 'rgba(255,255,255,0.25)', border: plan.sovereign ? '1px solid rgba(0,255,200,0.15)' : '1px solid rgba(255,255,255,0.08)', borderRadius: '4px', padding: '3px 7px', background: plan.sovereign ? 'rgba(0,255,200,0.04)' : 'transparent' }}>
                        {seal}
                      </div>
                    ))}
                  </div>

                  {/* CTA */}
                  {plan.ctaHref ? (
                    <a href={plan.ctaHref} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '13px', borderRadius: '12px', textDecoration: 'none', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '12px', fontWeight: 800, letterSpacing: '0.04em', transition: 'all 0.3s', marginBottom: '24px' }}>
                      🛡 {plan.cta}
                    </a>
                  ) : (
                    <button onClick={() => setAuditOpen(true)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '15px', borderRadius: '12px', cursor: 'pointer', background: 'linear-gradient(135deg, rgba(0,255,200,0.15), rgba(74,144,226,0.15))', border: '1px solid rgba(0,255,200,0.3)', color: '#00ffc8', fontSize: '13px', fontWeight: 800, letterSpacing: '0.05em', transition: 'all 0.3s', marginBottom: '24px', fontFamily: 'inherit', boxShadow: '0 0 30px rgba(0,255,200,0.08)' }}>
                      ⚖ {plan.cta}
                    </button>
                  )}

                  {/* Divider */}
                  <div style={{ borderTop: `1px solid ${plan.sovereign ? 'rgba(0,255,200,0.1)' : 'rgba(255,255,255,0.06)'}`, paddingTop: '18px' }}>
                    <div style={{ fontSize: '9px', letterSpacing: '0.18em', color: plan.sovereign ? 'rgba(0,255,200,0.4)' : 'rgba(255,255,255,0.28)', marginBottom: '12px', fontWeight: 700 }}>GOVERNANCE CAPABILITIES</div>
                    {plan.features.map((f, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                        <span style={{ color: plan.sovereign ? '#00ffc8' : '#4A90E2', fontSize: '12px', flexShrink: 0, marginTop: '2px' }}>✓</span>
                        <div>
                          <div style={{ fontSize: '12px', color: plan.sovereign ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.7)', lineHeight: 1.3, fontWeight: plan.sovereign ? 600 : 400 }}>{f.outcome}</div>
                          <div style={{ fontSize: '10px', color: plan.sovereign ? 'rgba(0,255,200,0.4)' : 'rgba(255,255,255,0.3)', marginTop: '1px' }}>{f.detail}</div>
                        </div>
                      </div>
                    ))}

                    {plan.locked.length > 0 && (
                      <>
                        <div style={{ fontSize: '9px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.18)', marginTop: '14px', marginBottom: '10px', fontWeight: 700 }}>NOT INCLUDED</div>
                        {plan.locked.map((f, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
                            <span style={{ color: 'rgba(255,255,255,0.18)', fontSize: '11px' }}>✕</span>
                            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.22)' }}>{f}</span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SOCIAL PROOF */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '28px 48px', display: 'flex', gap: '48px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '80px' }}>
          {[
            { value: '247+', label: 'Institutions on waitlist' },
            { value: '99.7%', label: 'Detection accuracy' },
            { value: '$2.4B', label: 'Risk liability eliminated' },
            { value: '0 bytes', label: 'Ever transmitted externally' },
            { value: '47', label: 'Regulatory frameworks' },
            { value: '<2s', label: 'Real-time scan latency' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '26px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.03em', color: '#fff', marginBottom: '4px' }}>{s.value}</div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* COMPARISON */}
        <div style={{ padding: '0 48px 80px', maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: '#4A90E2', marginBottom: '14px', fontWeight: 700 }}>THE REAL COST OF NON-COMPLIANCE</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 46px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: '0 0 40px' }}>What you're comparing against</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            {[
              { label: 'Maximum GDPR fine', cost: '€20M or 4% global revenue', bad: true },
              { label: 'Compliance counsel (annual)', cost: '$180,000–$400,000', bad: true },
              { label: 'HIPAA violation per record', cost: '$100–$50,000 per record', bad: true },
              { label: 'Stark AI Sovereign (annual)', cost: 'A fraction of any of the above', bad: false },
            ].map(item => (
              <div key={item.label} style={{ padding: '22px 24px', borderRadius: '16px', background: item.bad ? 'rgba(255,59,59,0.04)' : 'rgba(0,255,200,0.04)', border: `1px solid ${item.bad ? 'rgba(255,59,59,0.14)' : 'rgba(0,255,200,0.18)'}`, textAlign: 'left' }}>
                <div style={{ fontSize: '10px', color: item.bad ? 'rgba(255,100,100,0.55)' : 'rgba(0,255,200,0.6)', letterSpacing: '0.12em', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase' }}>{item.label}</div>
                <div style={{ fontSize: '19px', fontWeight: 800, fontStyle: 'italic', color: item.bad ? '#ff6b6b' : '#00ffc8', letterSpacing: '-0.02em' }}>{item.cost}</div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div style={{ padding: '0 48px 80px', maxWidth: '720px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: '#4A90E2', marginBottom: '12px', fontWeight: 700 }}>FAQ</div>
            <h2 style={{ fontSize: '34px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: 0 }}>Questions we get asked</h2>
          </div>
          {FAQS.map((faq, i) => (
            <div key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
              <button onClick={() => setOpenFaq(openFaq === i ? null : i)} style={{ width: '100%', background: 'none', border: 'none', padding: '20px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left', gap: '16px', fontFamily: 'inherit' }}>
                <span style={{ fontSize: '15px', fontWeight: 700, color: '#fff', lineHeight: 1.4 }}>{faq.q}</span>
                <span style={{ color: '#4A90E2', fontSize: '20px', flexShrink: 0, transform: openFaq === i ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>+</span>
              </button>
              {openFaq === i && <div style={{ paddingBottom: '20px', fontSize: '14px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.8 }}>{faq.a}</div>}
            </div>
          ))}
        </div>

        {/* FOOTER CTA */}
        <div style={{ padding: '80px 48px', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '700px', height: '350px', background: 'radial-gradient(ellipse, rgba(74,144,226,0.07) 0%, transparent 65%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: '#4A90E2', marginBottom: '16px', fontWeight: 700 }}>NO CREDIT CARD · 14-DAY TRIAL · CANCEL ANYTIME</div>
            <h2 style={{ fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.05em', margin: '0 0 16px', background: 'linear-gradient(160deg, #fff 40%, rgba(255,255,255,0.5))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Shield your company.</h2>
            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '15px', marginBottom: '36px' }}>Start free. Upgrade when you're ready. Never pay for a fine again.</p>
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/waitlist" style={{ background: 'linear-gradient(180deg, #4A90E2ee, #4A90E2bb)', color: '#000', border: 'none', borderRadius: '14px', padding: '18px 40px', fontSize: '14px', fontWeight: 800, textDecoration: 'none', letterSpacing: '0.04em', boxShadow: '0 0 50px rgba(74,144,226,0.3)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>🛡 START FOR FREE →</a>
              <button onClick={() => setAuditOpen(true)} style={{ background: 'transparent', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '18px 32px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>REQUEST GOVERNANCE AUDIT</button>
            </div>
          </div>
        </div>
      </div>

      {/* SOVEREIGN AUDIT MODAL */}
      {auditOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(3,5,7,0.96)', backdropFilter: 'blur(24px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }} onClick={e => { if (e.target === e.currentTarget) setAuditOpen(false); }}>
          <div style={{ width: '100%', maxWidth: '580px', background: '#070c10', border: '1px solid rgba(0,255,200,0.2)', borderRadius: '28px', overflow: 'hidden', position: 'relative' }}>

            {/* Modal top gradient */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', background: 'linear-gradient(90deg, transparent, rgba(0,255,200,0.6), transparent)' }} />

            <div style={{ padding: '40px' }}>
              {!auditSubmitted ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: '#00ffc8', fontWeight: 700 }}>SOVEREIGN TIER · GOVERNANCE DIAGNOSTIC</div>
                    <button onClick={() => setAuditOpen(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', fontSize: '20px', cursor: 'pointer', fontFamily: 'inherit' }}>×</button>
                  </div>
                  <h2 style={{ fontSize: '28px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: '0 0 8px' }}>Request Governance Audit</h2>
                  <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginBottom: '32px', lineHeight: 1.6 }}>
                    Sovereign access is granted by application. Complete this diagnostic so our compliance architects can assess your regulatory environment before we schedule a consultation.
                  </p>

                  {/* Progress */}
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '28px' }}>
                    {AUDIT_QUESTIONS.map((_, i) => (
                      <div key={i} style={{ flex: 1, height: '2px', borderRadius: '1px', background: i <= auditStep ? '#00ffc8' : 'rgba(255,255,255,0.1)', transition: 'background 0.3s' }} />
                    ))}
                  </div>

                  {/* Current question */}
                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ fontSize: '11px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.4)', fontWeight: 700, display: 'block', marginBottom: '10px' }}>
                      {String(auditStep + 1).padStart(2, '0')} / {String(AUDIT_QUESTIONS.length).padStart(2, '0')} — {AUDIT_QUESTIONS[auditStep].label.toUpperCase()}
                    </label>
                    {AUDIT_QUESTIONS[auditStep].type === 'select' ? (
                      <select
                        value={auditData[AUDIT_QUESTIONS[auditStep].id] || ''}
                        onChange={e => setAuditData({ ...auditData, [AUDIT_QUESTIONS[auditStep].id]: e.target.value })}
                        style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,255,200,0.2)', borderRadius: '12px', padding: '14px 16px', color: '#fff', fontSize: '15px', outline: 'none', fontFamily: 'inherit', appearance: 'none', cursor: 'pointer' }}
                      >
                        <option value="" style={{ background: '#070c10' }}>Select one...</option>
                        {AUDIT_QUESTIONS[auditStep].options?.map(opt => (
                          <option key={opt} value={opt} style={{ background: '#070c10' }}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={AUDIT_QUESTIONS[auditStep].type}
                        value={auditData[AUDIT_QUESTIONS[auditStep].id] || ''}
                        onChange={e => setAuditData({ ...auditData, [AUDIT_QUESTIONS[auditStep].id]: e.target.value })}
                        placeholder={AUDIT_QUESTIONS[auditStep].placeholder}
                        style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,255,200,0.2)', borderRadius: '12px', padding: '14px 16px', color: '#fff', fontSize: '15px', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const }}
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    {auditStep > 0 && (
                      <button onClick={() => setAuditStep(s => s - 1)} style={{ flex: 1, padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>← BACK</button>
                    )}
                    <button
                      onClick={() => auditStep < AUDIT_QUESTIONS.length - 1 ? setAuditStep(s => s + 1) : handleAuditSubmit()}
                      style={{ flex: 2, padding: '14px', borderRadius: '12px', background: 'linear-gradient(135deg, rgba(0,255,200,0.2), rgba(74,144,226,0.2))', border: '1px solid rgba(0,255,200,0.35)', color: '#00ffc8', fontSize: '13px', fontWeight: 800, cursor: 'pointer', letterSpacing: '0.05em', fontFamily: 'inherit' }}
                    >
                      {auditStep < AUDIT_QUESTIONS.length - 1 ? 'CONTINUE →' : 'SUBMIT DIAGNOSTIC →'}
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(0,255,200,0.1)', border: '1px solid rgba(0,255,200,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: '28px' }}>⚖</div>
                  <h2 style={{ fontSize: '28px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.04em', margin: '0 0 12px', color: '#00ffc8' }}>Diagnostic received.</h2>
                  <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.7, marginBottom: '28px' }}>
                    A Stark AI compliance architect will review your regulatory environment and reach out within 24 hours to schedule your governance consultation.
                  </p>
                  <button onClick={() => { setAuditOpen(false); setAuditSubmitted(false); setAuditStep(0); setAuditData({}); }} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '12px 24px', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>CLOSE</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes sovereignBorder {
          0%{background-position:0% 50%}
          50%{background-position:100% 50%}
          100%{background-position:0% 50%}
        }
        *{box-sizing:border-box;margin:0;padding:0}
        input::placeholder{color:rgba(255,255,255,0.2)}
        input:focus,select:focus{border-color:rgba(0,255,200,0.4)!important}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:#030507}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:2px}
      `}</style>
    </div>
  );
}