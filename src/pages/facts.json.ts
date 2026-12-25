// /facts.json: the facts in src/data/facts.ts, for the other Countermark
// repos to compare their own copy with.
import type { APIRoute } from 'astro';
import { facts } from '../data/facts';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(facts, null, 2) + '\n', { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
