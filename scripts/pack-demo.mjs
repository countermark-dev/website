// Gzips the browser demo before the build. Static Web Apps doesn't compress
// .wasm files, so it would send all 16 MB; the page unpacks the .gz itself
// with DecompressionStream. Without a demo in public/demo, does nothing.
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const raw = 'public/demo/countermark.wasm';
if (existsSync(raw)) {
  const gz = gzipSync(readFileSync(raw), { level: 9 });
  writeFileSync(raw + '.gz', gz);
  rmSync(raw);
  console.log(`packed the browser demo: ${(gz.length / 1e6).toFixed(1)} MB`);
}
