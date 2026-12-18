// The videos. The video files stream from our own Azure storage account
// (rg-countermark), so the site stays small. Posters and captions are served
// from this site, so nothing loads from elsewhere until a video plays.
export const mediaOrigin = 'https://stcountermarkmedia.blob.core.windows.net';
const base = `${mediaOrigin}/media`;

// Short silent clips from the live tests, 1280x720, about 20 s, with short
// captions burned in. Each is cut from the real recordings of its live test. The voiced long videos are kept off the site, for client demos.
export type Clip = { src: string; poster: string; length: string; platform: string; label: string };
const clip = (id: string, platform: string, label: string, date = '2026-12-17'): Clip => {
  const n = `countermark-clip-${id}-${date}`;
  return { src: `${base}/${n}.mp4`, poster: `/media/${n}-poster.webp`, length: '20 s', platform, label };
};
export const clipDatabricks = clip('databricks', 'Databricks', "Genie says 33.9% for gross margin in Q1 of fiscal 2025. Countermark runs 40 questions and scores 83. The report gives the cause: calendar Q1, not fiscal Q1. The fiscal rules go into Genie's instructions, the re-run scores 100, and Genie now says 35.1%.");
export const clipHttp = clip('http', 'HTTP', "The HTTP agent says 33.92%. Countermark runs 40 questions and scores 70. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.");
export const clipFabric = clip('fabric', 'Fabric', "The Fabric data agent says $2,480,483.69 for revenue last quarter. Countermark runs 40 questions and scores 78, with nine failed. The cause: last quarter read as Q4, not Q3. Date rules go into the agent's instructions, the re-run scores 93, and six are fixed.", '2026-12-14');
export const clipMcp = clip('mcp', 'MCP', "The MCP agent says 33.92%. Countermark runs 40 questions and scores 68. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.");

export const clipFoundry = clip('foundry', 'Foundry', "The Foundry agent says the returns rate in 2024 was 0%. Countermark runs 40 questions and scores 50, with 19 failed. The report shows the agent's 0% next to the semantic model's 2.52%. Rules for ratios go into the agent's code, the re-run scores 80, with 12 fixed and 7 still failing, and the agent now says 2.52%.", '2026-12-18');

export const clipDbt = clip('dbt', 'dbt', "The agent says revenue in 2025 was 211,164. Countermark runs 38 questions and scores 37, with 22 failed. The report shows the agent's $16,309.16 next to dbt's 14,650.76. dbt's metric rules go into the agent's instructions file, the re-run scores 50, and revenue for 2025 is still 211,164, with more to fix.", '2026-12-18');

// The clip each platform shows, if it has one. Platforms without a live test have none.
export function platformClip(id: string): Clip | null {
  if (id === 'databricks') return clipDatabricks;
  if (id === 'fabric') return clipFabric;
  if (id === 'http') return clipHttp;
  if (id === 'mcp') return clipMcp;
  if (id === 'foundry') return clipFoundry;
  if (id === 'dbt') return clipDbt;
  return null;
}
