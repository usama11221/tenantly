import { Role } from '../common/roles';

export const DEMO_PASSWORD = 'demo1234';

export const DEMO_ORGS = [
  { key: 'acme', name: 'Acme Corp', slug: 'acme', color: '#b8f5d0' },
  { key: 'globex', name: 'Globex Inc', slug: 'globex', color: '#cdb4ff' },
];

export const DEMO_USERS: { email: string; name: string; orgs: [string, Role][] }[] = [
  { email: 'owner@acme.test', name: 'Ava Owner', orgs: [['acme', Role.Owner]] },
  { email: 'admin@acme.test', name: 'Adam Admin', orgs: [['acme', Role.Admin]] },
  { email: 'member@acme.test', name: 'Mia Member', orgs: [['acme', Role.Member]] },
  { email: 'viewer@acme.test', name: 'Victor Viewer', orgs: [['acme', Role.Viewer]] },
  { email: 'owner@globex.test', name: 'Grace Owner', orgs: [['globex', Role.Owner]] },
  { email: 'consultant@demo.test', name: 'Casey Consultant', orgs: [['acme', Role.Member], ['globex', Role.Admin]] },
];

export const DEMO_DOCS: Record<string, { title: string; category: string; body: string }[]> = {
  acme: [
    { title: 'Refund policy', category: 'Support', body: 'Customers can request a full refund within 30 days of purchase. After 30 days, we offer account credit instead of cash refunds. Annual plans cancelled mid-term are refunded pro rata for unused full months. Refunds are processed within 5 business days to the original payment method. Support agents can approve refunds up to $500; larger refunds need a team lead.' },
    { title: 'Support SLAs', category: 'Support', body: 'Priority 1 incidents (service down) get a first response within 30 minutes, 24/7. Priority 2 issues get a response within 4 business hours. Priority 3 questions are answered within 1 business day. Enterprise customers have a named account manager and a shared Slack channel. Every ticket must be tagged with a product area before it is closed.' },
    { title: 'New hire onboarding checklist', category: 'People', body: 'On day one, new hires get their laptop, a company email and access to Slack, Notion and Linear. In week one they meet their buddy, finish security training and ship one small change to production. By day 30 they should own one feature area and have had a check-in with their manager. Engineers pair with a senior engineer for their first two on-call shifts.' },
    { title: 'Q1 product roadmap', category: 'Product', body: 'Q1 focuses on three themes. First, the new analytics dashboard with exportable reports, launching in February. Second, single sign-on with Okta and Google Workspace for enterprise plans. Third, a mobile app beta for iOS and Android in March. Usage-based pricing is being researched but will not ship in Q1.' },
  ],
  globex: [
    { title: 'Security incident runbook', category: 'Engineering', body: 'If you suspect a security incident, page the on-call security engineer immediately through PagerDuty. Do not delete logs or restart affected machines. The incident commander opens a private channel and assigns roles within 15 minutes. Customers are notified within 72 hours if personal data is affected. A blameless postmortem is published within 5 business days.' },
    { title: 'Expense policy', category: 'Finance', body: 'Employees can expense work travel, client meals up to $75 per person and one conference per year. Laptops and monitors are provided by IT and should not be expensed. Submit receipts within 30 days through the finance portal. Expenses over $1,000 need approval from a director before purchase.' },
    { title: 'Hiring process', category: 'People', body: 'Our hiring process has four stages: a 30-minute recruiter call, a take-home exercise capped at 3 hours, a technical interview with two engineers and a values interview with a manager. Every candidate gets a decision within 5 business days of the final interview. Referral bonuses are paid after the new hire completes 90 days.' },
  ],
};
