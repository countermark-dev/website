// The videos. The video files stream from our own Azure storage account
// (rg-countermark), so the site stays small. Posters and captions are served
// from this site, so nothing loads from elsewhere until a video plays.
export const mediaOrigin = 'https://stcountermarkmedia.blob.core.windows.net';
const base = `${mediaOrigin}/media`;

export const demoFabric = {
  // 1920x1080, the 1:26 Fabric demo, captions only. Shown on /docs/fabric.
  src: `${base}/demo-fabric.mp4`,
  poster: '/media/demo-fabric-poster.webp',
  captions: '/media/demo-fabric.vtt',
  length: '1:26',
};

// Short silent clips from the live tests, 1280x720, about 20 s, with short
// captions burned in. Each is cut from the real recordings of December 17,
// 2026. The voiced long videos are kept off the site, for client demos.
export type Clip = { src: string; poster: string; length: string; platform: string; label: string };
const clip = (id: string, platform: string, label: string, date = '2026-12-17'): Clip => {
  const n = `countermark-clip-${id}-${date}`;
  return { src: `${base}/${n}.mp4`, poster: `/media/${n}-poster.webp`, length: '20 s', platform, label };
};
export const clipDatabricks = clip('databricks', 'Databricks', "Genie says 33.9% for gross margin in Q1 of fiscal 2025. Countermark runs 40 questions and scores 83. The report gives the cause: calendar Q1, not fiscal Q1. The fiscal rules go into Genie's instructions, the re-run scores 100, and Genie now says 35.1%.");
export const clipHttp = clip('http', 'HTTP', "The HTTP agent says 33.92%. Countermark runs 40 questions and scores 70. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.");
export const clipMcp = clip('mcp', 'MCP', "The MCP agent says 33.92%. Countermark runs 40 questions and scores 68. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.");

// The clip each platform shows, if it has one. Fabric keeps its older video
// until it's redone; platforms without a live test have none.
export function platformClip(id: string): Clip | null {
  if (id === 'databricks') return clipDatabricks;
  if (id === 'http') return clipHttp;
  if (id === 'mcp') return clipMcp;
  return null;
}
