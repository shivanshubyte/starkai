export type Feature = { name: string; detail: string; today?: true };
export type Plan = {
  name: string;
  price: { monthly: number; annual: number } | null; // null means a custom price
  about: string;
  badge?: string;
  note?: string;
  around: string[]; // standards the plan is planned around, not certificates StarkAI holds
  features: Feature[];
  without: string[];
};

// `today` marks what the code in this repository really does now. Everything else is shown as planned.
export const PLANS: Plan[] = [
  {
    name: 'Starter', price: { monthly: 0, annual: 0 }, about: 'For founders who want to see what they’re risking.',
    around: ['GDPR', 'SOC 2'],
    features: [
      { name: 'Immediate risk visibility', detail: '100 compliance scans a month', today: true },
      { name: 'Single-jurisdiction protection', detail: '1 region: US, UK or India', today: true },
      { name: 'Core legal coverage', detail: 'UK GDPR, HIPAA and DPDP Act', today: true },
      { name: 'On-demand text analysis', detail: 'Paste text or drop a file', today: true },
      { name: 'Guided remediation', detail: 'Email support' },
      { name: 'Short-term audit trail', detail: '5-day compliance history' },
    ],
    without: ['real-time IDE enforcement', 'contract risk intelligence', 'team governance', 'sovereign deployment'],
  },
  {
    name: 'Growth', price: { monthly: 299, annual: 249 }, about: 'For startups that cannot afford a single compliance failure.', badge: 'Recommended',
    around: ['SOC 2', 'HIPAA', 'DPDP'],
    features: [
      { name: 'Unlimited violation checks', detail: 'Unlimited compliance scans', today: true },
      { name: 'Global jurisdiction coverage', detail: 'US, UK and India', today: true },
      { name: 'Outbound risk checks', detail: 'Real-time email scanning' },
      { name: 'Pre-signature contract intelligence', detail: 'Contract clause auditor' },
      { name: 'Programmatic compliance enforcement', detail: 'Full API access' },
      { name: 'Team-wide governance', detail: '3 team seats' },
      { name: 'Quarterly audit readiness', detail: '90-day compliance history' },
      { name: 'Instant violation alerts', detail: 'Slack integration' },
      { name: 'Accelerated response SLA', detail: 'Priority support' },
    ],
    without: ['VS Code real-time enforcement', 'sovereign deployment', 'custom regulatory rulesets'],
  },
  {
    name: 'Shield', price: { monthly: 999, annual: 799 }, about: 'For scaleups with real regulatory exposure across engineering and legal.',
    around: ['SOC 2 Type II', 'HIPAA', 'ISO 27001', 'DPDP'],
    features: [
      { name: 'Everything in Growth', detail: 'Full Growth feature set' },
      { name: 'Inline code violation enforcement', detail: 'VS Code extension, in real time' },
      { name: 'Pre-commit compliance gating', detail: 'Git commit pre-audit' },
      { name: 'Organisation-wide governance', detail: 'Unlimited team seats' },
      { name: 'Board-ready compliance reports', detail: 'Custom audit documentation' },
      { name: 'Regulator-grade evidence export', detail: 'Full audit trail export' },
      { name: 'Annual regulatory continuity', detail: '1-year compliance history' },
      { name: 'Dedicated incident channel', detail: 'Private Slack workspace' },
      { name: 'Mission-critical SLA', detail: '4-hour response' },
    ],
    without: ['sovereign deployment', 'custom regulatory rulesets'],
  },
  {
    name: 'Sovereign', price: null, about: 'For institutions where a single breach triggers regulatory investigation.', badge: 'By application', note: 'Priced for your setup',
    around: ['SOC 2 Type II', 'FIPS 140-3', 'ISO 27001', 'DPDP Act', 'FCA rules', 'HIPAA BAA'],
    features: [
      { name: 'Everything in Shield', detail: 'Full Shield feature set' },
      { name: 'Air-gapped sovereign deployment', detail: 'On your own machines, no cloud needed', today: true },
      { name: 'Jurisdiction-specific rule engine', detail: 'Custom regulatory rulesets' },
      { name: 'Invisible compliance infrastructure', detail: 'White-label deployment' },
      { name: 'Dedicated Security Architect (24/7)', detail: 'Named compliance engineer' },
      { name: 'Executive legal team onboarding', detail: 'Regulatory training program' },
      { name: 'Perpetual regulatory continuity', detail: 'Unlimited audit history' },
      { name: 'Predictive violation modeling', detail: 'AI risk forecasting engine' },
      { name: 'Zero-downtime SLA', detail: '1-hour response, 99.99% uptime target' },
      { name: 'Institutional procurement support', detail: 'Custom contract and PO invoicing' },
    ],
    without: [],
  },
];

export const SHIELD = PLANS[2].price!.monthly * 12;
// 45 CFR 102.3: one HIPAA violation, from "did not know" to wilful neglect that was not corrected. HHS kept these amounts for 2026.
export const HIPAA = { least: 145, most: 2_190_294, url: 'https://www.law.cornell.edu/cfr/text/45/102.3' };
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
