// Each platform's release stage and limitations, in one place:
// src/data/platforms.json. The sidebar, the platform pages, the platforms
// page, the home page, the docs home and the roadmap all read it, and
// scripts/check-stages.mjs fails the build when a page or the CLI README
// shows anything else. Stages are defined on /docs/release-stages.
import data from './platforms.json';

export type Stage = 'ga' | 'preview' | 'planned';

export interface Platform {
  id: string;
  href: string;
  name: string;
  short: string;
  /** The name in the docs menu. */
  nav: string;
  icon: 'hex' | 'plug' | 'grid' | 'db' | 'flake' | 'layers';
  tile: string;
  vendor?: string;
  stage: Stage;
  /** One short line under the stage, or null. */
  limitations: string | null;
  /** What you can test, in one sentence. */
  benefit: string;
  /** Where the right answers come from. */
  truth: string;
  /** How Countermark asks the agent. */
  asks: string;
  /** What you need before you start. */
  need: string[];
  /** The how-to guide for testing an agent on it. */
  guide: string | null;
}

export const stages = data.stages as Record<Stage, { name: string; short: string; text: string }>;
export const platforms = data.platforms as Platform[];
export const built = platforms.filter((p) => p.stage !== 'planned');
export const planned = platforms.filter((p) => p.stage === 'planned');
export const byId = (id: string) => platforms.find((p) => p.id === id);
