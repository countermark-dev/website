// Countermark for Fabric: plans, the trial and the Marketplace listing.
// Prices, checks, reply times and the trial come from src/data/facts.ts.

import { facts } from './facts';

// The Microsoft Marketplace listing. Empty while there is no listing: the
// /fabric page shows the link only when this is set, and otherwise offers
// the Preview list by email.
export const marketplaceUrl: string = '';
export const previewListSubject = 'Countermark for Fabric Preview list';

const replyPoint = (r: string) => (/business day/.test(r) ? `Support replies within ${r}` : `Support reply time ${r.toLowerCase()}`);

export type Plan = { id: string; name: string; price: string; points: string[]; popular?: boolean };
export const plans: Plan[] = (['team', 'business', 'partner', 'enterprise'] as const).map((id) => {
  const p = facts.plans[id];
  return { id, name: p.name, price: p.price, points: [...p.points, replyPoint(p.supportReply)], popular: id === 'business' || undefined };
});
// Extra checks are metered on Team and Business only.
export const extraCheck = facts.extraCheck;
export const trialDays = facts.trialDays;
