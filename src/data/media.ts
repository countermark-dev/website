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

export const demoDatabricks = {
  // 1920x1080, the 1:26 Databricks Genie demo, captions only. Shown on /docs/databricks.
  src: `${base}/demo-databricks.mp4`,
  poster: '/media/demo-databricks-poster.webp',
  captions: '/media/demo-databricks.vtt',
  length: '1:26',
};
