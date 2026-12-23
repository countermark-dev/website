// Countermark for Fabric: plans, the trial and the Marketplace listing.
// The words follow the glossary (console-api docs/glossary.md).

// The Microsoft Marketplace listing. Empty until the listing is live: the
// /fabric page shows the link only when this is set.
export const marketplaceUrl: string = '';

export type Plan = { id: string; name: string; price: string; points: string[] };
export const plans: Plan[] = [
  { id: 'team', name: 'Team', price: '$299 a month or $2,990 a year', points: ['5 checks'] },
  { id: 'business', name: 'Business', price: '$1,490 a month or $14,900 a year', points: ['25 checks', 'Unlimited history', 'Audit export', 'Support within one business day'] },
  { id: 'partner', name: 'Partner', price: '$99 per client tenant per month', points: ['For Microsoft partners', '5 checks per client'] },
  { id: 'enterprise', name: 'Enterprise', price: 'From $25,000 a year', points: ['Private offers only'] },
];
export const extraCheck = '$49 each per month';
export const trialDays = 7;
