// Support: how fast each plan gets a reply. One value per plan, so a change
// is made here and nowhere else. The address is email.support in
// src/site.config.ts. Only Business is set by the owner; the others wait for
// confirmation (docs/legal-flags.md, "Values to confirm").
export type SupportTerm = { plan: string; reply: string };
export const supportTerms: SupportTerm[] = [
  { plan: 'Team', reply: 'Email support, with a reply within 2 business days' },
  { plan: 'Business', reply: 'A reply within one business day' },
  { plan: 'Partner', reply: 'A reply within one business day, for the partner' },
  { plan: 'Enterprise', reply: 'As agreed in the contract' },
];
