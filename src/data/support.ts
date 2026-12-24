// Support: how fast each plan gets a reply, from src/data/facts.ts. The
// address is email.support in src/site.config.ts.
import { facts } from './facts';

export type SupportTerm = { plan: string; reply: string };
export const supportTerms: SupportTerm[] = facts.support.replies;
