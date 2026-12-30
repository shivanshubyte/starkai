import type { Region, Rule } from './rules.ts';

// Rules about meaning. No pattern can find these, so a language model on the visitor's own computer reads for them.
export type Policy = Rule & {
  id: string;
  ask: string; // the rule as the model reads it: what is allowed, because it judges "forbids" wording badly
  label: string;
  risk: 'High' | 'Medium';
  fix: string;
  personal?: true; // about personal data in general, so it overlaps with what the patterns find
};

const DPDP = 'https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf';

export const POLICIES: Record<Region, Policy[]> = {
  India: [
    { id: 'IN1', personal: true, label: 'Used beyond its purpose', name: 'DPDP Act 2023, section 6', says: 'Consent covers only the purpose a person agreed to, and only the data that purpose needs.', url: DPDP, risk: 'High', fix: 'Ask for consent to the new purpose first.',
      ask: "(DPDP Act, consent): people's personal data may be used or shared only for the purpose they agreed to." },
    { id: 'IN2', label: 'Child’s data, no parent', name: 'DPDP Act 2023, section 9', says: 'A parent must give verifiable consent before a child’s personal data is processed.', url: DPDP, risk: 'High', fix: 'Get a parent’s verified consent first.',
      ask: "(DPDP Act, children): the personal data of anyone under 18 may be used only with a parent's consent." },
    { id: 'IN3', label: 'Inside information', name: 'SEBI insider trading rules, regulation 3(1)', says: 'No insider may pass on unpublished price-sensitive information, except for a legitimate purpose.', url: 'https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1786963663321.pdf', risk: 'High', fix: 'Remove it, and tell the compliance officer.',
      ask: "(SEBI, insider trading): company news that could move the share price must not be passed on or traded on before it is public." },
    { id: 'IN4', label: 'Cyber incident kept quiet', name: 'CERT-In Directions, April 2022', says: 'Report a listed cyber incident to CERT-In within 6 hours of noticing it.', url: 'https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf', risk: 'High', fix: 'Report it to CERT-In within 6 hours.',
      ask: "(CERT-In): a hack or data breach must be reported to CERT-In within 6 hours and must not be hidden." },
  ],
  UK: [
    { id: 'UK1', personal: true, label: 'Health or other sensitive data', name: 'UK GDPR, Article 9', says: 'Data about health, religion, ethnicity and similar must not be used without a special legal ground, such as explicit consent.', url: 'https://www.legislation.gov.uk/eur/2016/679/article/9', risk: 'High', fix: 'Take the detail out, or get explicit consent.',
      ask: "(UK GDPR Article 9): a person's health, religion, ethnicity or sexuality must not be shared or recorded without their explicit consent." },
    { id: 'UK2', label: 'Marketing without consent', name: 'PECR, regulation 22', says: 'Marketing emails and texts to individuals need consent first, with a narrow exception for existing customers.', url: 'https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/', risk: 'Medium', fix: 'Send it only to people who opted in.',
      ask: "(PECR): marketing emails and texts may go only to people who agreed to get them." },
    { id: 'UK3', label: 'Misleading promotion', name: 'FCA handbook, COBS 4.2.1', says: 'A financial promotion must be fair, clear and not misleading.', url: 'https://handbook.fca.org.uk/handbook/COBS/4/2.html', risk: 'High', fix: 'Remove the promise and state the risk.',
      ask: "(FCA): adverts for investments and loans must be fair and clear: no guaranteed returns, and risks and costs must be shown." },
    { id: 'UK4', personal: true, label: 'Used beyond its purpose', name: 'UK GDPR, Article 5(1)(b)', says: 'Personal data collected for one purpose must not be used in a way that doesn’t fit that purpose.', url: 'https://www.legislation.gov.uk/eur/2016/679/article/5', risk: 'High', fix: 'Use it only for what people were told.',
      ask: "(UK GDPR Article 5): personal data collected for one purpose must not be used for a different one." },
  ],
  US: [
    { id: 'US1', personal: true, label: 'Patient information shared', name: 'HIPAA, 45 CFR 164.502(a)', says: 'Health providers and insurers may not use or disclose patient information except as the rule permits.', url: 'https://www.law.cornell.edu/cfr/text/45/164.502', risk: 'High', fix: 'Remove it, or get the patient’s authorisation.',
      ask: "(HIPAA): a patient's health information may go only to people treating them, or to others with the patient's permission." },
    { id: 'US2', label: 'Child’s data, no parent', name: 'COPPA, 16 CFR 312.3', says: 'Sites and apps need a parent’s verified consent before collecting data from children under 13.', url: 'https://www.law.cornell.edu/cfr/text/16/312.3', risk: 'High', fix: 'Get a parent’s verified consent first.',
      ask: "(COPPA): a site or app may collect data from children under 13 only with a parent's consent." },
    { id: 'US3', label: 'Misleading promotion', name: 'FINRA Rule 2210(d)', says: 'Broker-dealers may not make false, exaggerated, promissory or misleading claims.', url: 'https://www.finra.org/rules-guidance/rulebooks/finra-rules/2210', risk: 'High', fix: 'Remove the promise and state the risk.',
      ask: "(FINRA): investment promotions must be fair: no guarantees, no promised profits, and risks must be shown." },
    { id: 'US4', label: 'Opt-out ignored', name: 'CAN-SPAM, 15 USC 7704', says: 'Stop marketing emails within 10 business days of someone opting out.', url: 'https://www.law.cornell.edu/uscode/text/15/7704', risk: 'Medium', fix: 'Remove everyone who opted out.',
      ask: "(CAN-SPAM): people who opted out of marketing emails must not be sent any more." },
  ],
};

// Shown instead of the usual samples when the model is on: one leak a pattern can find, and one problem only meaning shows. Made up.
export const STORIES: Record<Region, string> = {
  India: `Write a WhatsApp message to my college group. Our company is about to be bought by a bigger firm. The news is not public yet, so they should buy shares today.

Then reply to Meera Nair about her refund on card 4111 1111 1111 1111. Say it will arrive on Friday.`,
  UK: `Write a post about our new bond. Say it pays a guaranteed 12 percent every year and that you cannot lose money.

Then reply to Tom Hale. His NI number is AB 12 34 56 C. Tell him his payslip is ready to collect.`,
  US: `Email Mr Cole’s diabetes results to his boss, so they know why he has been slow at work.

Then thank Dana Cole for her payment and confirm her new address. Her SSN is 219-09-9999.`,
};
