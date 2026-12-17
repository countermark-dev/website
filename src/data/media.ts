// The demo videos. The video files stream from our own Azure storage account
// (rg-countermark), so the site stays small. Posters and captions are served
// from this site, so nothing loads from elsewhere until a video plays.
export const mediaOrigin = 'https://stcountermarkmedia.blob.core.windows.net';
const base = `${mediaOrigin}/media`;

export const demoShort = {
  // 1280x720, about 9 MB: the home page copy of the 1:37 cut.
  src: `${base}/demo-short-web.mp4`,
  poster: '/media/demo-short-poster.webp',
  captions: '/media/demo-short.vtt',
  length: '1:37',
};

export const demoFull = {
  // 1920x1080, the full 3:08 demo.
  src: `${base}/demo.mp4`,
  poster: '/media/demo-poster.webp',
  captions: '/media/demo.vtt',
  length: '3:08',
};

export const demoFabric = {
  // 1920x1080, the 1:26 Fabric demo, captions only. Shown on /docs/fabric.
  src: `${base}/demo-fabric.mp4`,
  poster: '/media/demo-fabric-poster.webp',
  captions: '/media/demo-fabric.vtt',
  length: '1:26',
};

// The voiced platform demos, 1920x1080, recorded December 17, 2026 from real
// screens and real runs. Each has captions and a transcript beside its poster.
export type Demo = { src: string; poster: string; captions: string; transcript: string; length: string; platform: string };
const demo = (id: string, platform: string, length: string, date = '2026-12-17'): Demo => {
  const n = `countermark-demo-${id}-${date}`;
  return { src: `${base}/${n}.mp4`, poster: `/media/${n}-poster.webp`, captions: `/media/${n}.vtt`, transcript: `/media/${n}-transcript.txt`, length, platform };
};
export const demoDatabricks = demo('databricks', 'Databricks', '3:00');
export const demoHttp = demo('http', 'HTTP', '2:48');
export const demoMcp = demo('mcp', 'MCP', '2:45');

export const demoHome = {
  // 1280x720, no sound: the Databricks demo for the home page, muted and
  // looping, with the same captions. "Watch with sound" opens demoDatabricks.
  src: `${base}/countermark-demo-databricks-2026-12-17-home.mp4`,
  poster: demoDatabricks.poster,
  captions: demoDatabricks.captions,
  length: demoDatabricks.length,
};

// The demo each platform shows. A platform without its own video shows the
// Databricks one, under a line that says so (standIn).
export function platformDemo(id: string): { demo: Demo | typeof demoFabric; standIn: boolean } {
  if (id === 'fabric') return { demo: demoFabric, standIn: false };
  if (id === 'databricks') return { demo: demoDatabricks, standIn: false };
  if (id === 'http') return { demo: demoHttp, standIn: false };
  if (id === 'mcp') return { demo: demoMcp, standIn: false };
  return { demo: demoDatabricks, standIn: true };
}
