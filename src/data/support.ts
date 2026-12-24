// Support: how fast each plan gets a reply, as the owner set them. One value
// per plan, so a change is made here and nowhere else. The address is
// email.support in src/site.config.ts.
export type SupportTerm = { plan: string; reply: string };
export const supportTerms: SupportTerm[] = [
  { plan: 'Team', reply: '2 business days' },
  { plan: 'Business', reply: '1 business day' },
  { plan: 'Partner', reply: '1 business day' },
  { plan: 'Enterprise', reply: 'As agreed per deal' },
];
