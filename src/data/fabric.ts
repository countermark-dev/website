// Countermark for Fabric: plans, the trial and the Marketplace listing.
// The words follow the glossary (console-api docs/glossary.md). Prices,
// checks and support times are the glossary's; the trial rules are the
// licence service's (console-api docs/architecture.md, Trials).

// The Microsoft Marketplace listing. Empty until the listing is live: the
// /fabric page shows the link only when this is set, and until then offers
// the Preview list by email instead.
export const marketplaceUrl: string = '';
export const previewListSubject = 'Countermark for Fabric Preview list';

export type Plan = { id: string; name: string; price: string; points: string[]; popular?: boolean };
export const plans: Plan[] = [
  { id: 'team', name: 'Team', price: '$299 a month or $2,990 a year', points: ['5 checks', '12 months of history', 'Schedules, alerts and sign-off reports', 'Support replies within 2 business days'] },
  { id: 'business', name: 'Business', price: '$1,490 a month or $14,900 a year', popular: true, points: ['25 checks', 'Everything in Team', 'Unlimited history', 'Audit export', 'Support replies within 1 business day'] },
  { id: 'partner', name: 'Partner', price: '$99 per client tenant per month', points: ['For Microsoft partners', '5 checks per client', 'Support replies within 1 business day'] },
  { id: 'enterprise', name: 'Enterprise', price: 'From $25,000 a year', points: ['Private offers only', 'Support reply time as agreed per deal'] },
];
// Extra checks are metered on Team and Business only (plans.ts in console-api).
export const extraCheck = '$49 per check per month';
export const trialDays = 7;
