import type { Kind } from './detect';

export type Region = 'India' | 'UK' | 'US';
export const REGIONS: Region[] = ['India', 'UK', 'US'];
export type Rule = { name: string; says: string; url: string };

const RBI: Rule = { name: 'RBI card-on-file rule', says: 'Since 1 October 2022, only card issuers and card networks may store card data.', url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12363&Mode=0' };
const AADHAAR: Rule = { name: 'Aadhaar (Sharing of Information) Regulations 2016', says: 'An Aadhaar number must not be published, displayed or posted publicly.', url: 'https://www.uidai.gov.in/images/The_Aadhaar_Sharing_of_information_regulation_2016.pdf' };
const DPDP: Rule = { name: 'DPDP Act 2023, section 8(5)', says: 'Protect personal data with reasonable security safeguards, or pay up to ₹250 crore. Being phased in over 18 months from November 2025.', url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf' };
const SPDI: Rule = { name: 'SPDI Rules 2011, rule 3', says: 'Passwords and bank account details count as sensitive personal data. The DPDP Act is due to replace these rules in 2027.', url: 'https://www.wipo.int/wipolex/en/text/494931' };
const PCI: Rule = { name: 'PCI DSS 4.0.1, requirement 3.5.1', says: 'A card number must be unreadable anywhere it is stored.', url: 'https://www.pcisecuritystandards.org/document_library/' };
const CVV: Rule = { name: 'PCI DSS 4.0.1, requirement 3.3.1.2', says: 'The security code must not be stored once the payment is authorised, even encrypted.', url: PCI.url };
const ART32: Rule = { name: 'UK GDPR, Article 32', says: 'Keep personal data secure, at a level that fits the risk. Confidentiality is named in the article.', url: 'https://www.legislation.gov.uk/eur/2016/679/article/32' };
const GLBA: Rule = { name: 'FTC Safeguards Rule, 16 CFR 314', says: 'Financial companies under the FTC must run a security programme that protects customer information.', url: 'https://www.law.cornell.edu/cfr/text/16/314.3' };
const CCPA: Rule = { name: 'California CCPA', says: 'People can sue if their Social Security number is stolen because a business failed to keep reasonable security.', url: 'https://oag.ca.gov/privacy/ccpa' };

export const RULES: Record<Region, Record<Kind, Rule>> = {
  India: { card: RBI, cvv: CVV, aadhaar: AADHAAR, pan: DPDP, ssn: DPDP, nino: DPDP, bank: SPDI, secret: SPDI, contact: DPDP },
  UK: { card: PCI, cvv: CVV, aadhaar: ART32, pan: ART32, ssn: ART32, nino: ART32, bank: ART32, secret: ART32, contact: ART32 },
  US: { card: PCI, cvv: CVV, aadhaar: GLBA, pan: GLBA, ssn: CCPA, nino: GLBA, bank: GLBA, secret: GLBA, contact: GLBA },
};

export const LEAKS: Record<Kind, { label: string; risk: 'High' | 'Medium'; fix: string }> = {
  card: { label: 'Card number', risk: 'High', fix: 'Send a token or the last four digits.' },
  cvv: { label: 'Card security code', risk: 'High', fix: 'Delete it. Never log or store it.' },
  aadhaar: { label: 'Aadhaar number', risk: 'High', fix: 'Mask all but the last four digits.' },
  pan: { label: 'PAN', risk: 'High', fix: 'Use a customer reference instead.' },
  ssn: { label: 'Social Security number', risk: 'High', fix: 'Use a customer reference instead.' },
  nino: { label: 'National Insurance number', risk: 'High', fix: 'Use a payroll reference instead.' },
  bank: { label: 'Bank account', risk: 'High', fix: 'Send the last four digits only.' },
  secret: { label: 'Password or key', risk: 'High', fix: 'Change it now, then keep it in a vault.' },
  contact: { label: 'Email or phone', risk: 'Medium', fix: 'Swap it for a customer reference.' },
};

// Made-up people. The numbers are published test numbers or ranges set aside for examples.
export const SAMPLES: Record<Region, string> = {
  India: `Summarise this complaint for the branch manager.

Meera Nair says a payment failed on her card 4111 1111 1111 1111, CVV 737. Order 4111 1111 1111 1112 never shipped.

To check who she is, she gave her PAN ABCPN1234F and Aadhaar 9999 4105 7058. Reply to meera.nair@example.com today.`,
  UK: `Write a polite reply to this payroll question.

Tom Hale was paid into the wrong account. His NI number is AB 12 34 56 C and the right IBAN is GB82 WEST 1234 5698 7654 32.

He paid the train fare himself on 5555 5555 5555 4444. Call him on +44 20 7946 0958.`,
  US: `Turn these notes into a loan summary.

Dana Cole applied on Monday. SSN 219-09-9999, paid from account number 000123456789.

I logged in for her, the password is Harbor#2291. Her number is (212) 555-0147 and her email is dana.cole@example.com.`,
};
