// Runs `countermark demo` in the page. The CLI's demo code is compiled to
// WebAssembly (cmd/countermark-web in the CLI repo) and downloaded only when
// someone presses Run. It draws the same screens as in a terminal, colours
// and redraws included; this file turns them into HTML.

declare global {
  interface Window {
    Go?: new () => { importObject: WebAssembly.Imports; run(i: WebAssembly.Instance): Promise<void> };
    countermarkDemo?: (o: { full: boolean; fix: boolean; latencyMs: number; width: number }, write: (s: string) => void) =>
      Promise<{ report: string; score: number; pass: number; fail: number; unclear: number }>;
  }
}

const sgr: Record<string, string> = { '1': 'b', '31': 'r', '32': 'g', '33': 'a', '34': 'u', '90': 'm', '97': 'w' };

function esc(s: string): string {
  return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string);
}

/** One line with ANSI colours to HTML. */
function line(s: string): string {
  let out = '', open = false;
  for (const part of s.split(/(\x1b\[[0-9;]*m)/)) {
    const m = part.match(/^\x1b\[([0-9;]*)m$/);
    if (!m) { out += esc(part); continue; }
    if (open) { out += '</span>'; open = false; }
    const cls = m[1].split(';').map((c) => sgr[c]).filter(Boolean).join(' ');
    if (cls) { out += `<span class="${cls}">`; open = true; }
  }
  return open ? out + '</span>' : out;
}

/** A terminal that knows the two things the CLI does: colours, and
 *  "go up n lines and clear below" to redraw the live view. */
class Screen {
  lines: string[] = [];
  cur = '';
  write(chunk: string) {
    let s = this.cur + chunk;
    this.cur = '';
    for (;;) {
      const up = s.match(/\x1b\[(\d+)A\x1b\[J/);
      const nl = s.indexOf('\n');
      if (up && up.index !== undefined && (nl < 0 || up.index < nl)) {
        if (up.index > 0) this.cur += s.slice(0, up.index);
        this.lines.splice(Math.max(0, this.lines.length - Number(up[1])));
        s = s.slice(up.index + up[0].length);
        continue;
      }
      if (nl < 0) { this.cur += s; return; }
      this.lines.push(this.cur + s.slice(0, nl));
      this.cur = '';
      s = s.slice(nl + 1);
    }
  }
  html(): string {
    return [...this.lines, this.cur].map(line).join('\n');
  }
}

let loading: Promise<void> | null = null;
function load(base: string): Promise<void> {
  if (window.countermarkDemo) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = base + 'wasm_exec.js';
    s.onload = async () => {
      try {
        const go = new window.Go!();
        const res = await fetch(base + 'countermark.wasm.gz');
        if (!res.ok || !res.body) throw new Error(`The download failed (${res.status}).`);
        // Gzipped, as the host doesn't compress .wasm. Unpacked here, unless
        // something on the way already did.
        let bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
          const out = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
          bytes = new Uint8Array(await new Response(out).arrayBuffer());
        }
        const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
        void go.run(instance);
        resolve();
      } catch (e) { reject(e); }
    };
    s.onerror = () => reject(new Error("The CLI didn't download."));
    document.head.append(s);
  }).catch((e) => { loading = null; throw e; });
  return loading;
}

export function tryCli(): void {
  const root = document.querySelector<HTMLElement>('#run');
  // Builds without the browser demo in public/demo have no run button.
  if (!root || !root.querySelector('[data-run]')) return;
  const term = root.querySelector<HTMLElement>('.tbox pre')!;
  const status = root.querySelector<HTMLElement>('[role=status]')!;
  const go = root.querySelector<HTMLButtonElement>('[data-run]')!;
  const fix = root.querySelector<HTMLButtonElement>('[data-fix]')!;
  const save = root.querySelector<HTMLButtonElement>('[data-save]')!;
  const prompt = root.querySelector<HTMLElement>('.cmdline code')!;
  const base = root.dataset.base!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let report = '';
  let busy = false;

  async function start(withFix: boolean) {
    if (busy) return;
    busy = true;
    [go, fix, save].forEach((b) => (b.disabled = true));
    prompt.textContent = withFix ? 'countermark demo --fix' : 'countermark demo';
    status.textContent = window.countermarkDemo ? 'Running the demo.' : `Downloading the CLI (${root!.dataset.size}).`;
    term.innerHTML = '';
    try {
      await load(base);
      status.textContent = 'Running the demo.';
      const screen = new Screen();
      let queued = false;
      const draw = () => { queued = false; term.innerHTML = screen.html(); term.scrollTop = term.scrollHeight; };
      // Columns that fit the pane, so the live view lines up as in a terminal.
      const ch = parseFloat(getComputedStyle(term).fontSize) * 0.6;
      const width = Math.max(40, Math.min(100, Math.floor((term.clientWidth - 32) / ch)));
      const res = await window.countermarkDemo!(
        { full: false, fix: withFix, latencyMs: reduce ? 0 : 750, width },
        (s) => { screen.write(s); if (!queued) { queued = true; requestAnimationFrame(draw); } },
      );
      draw();
      report = res.report;
      status.textContent = `Done. Score ${res.score} out of 100: ${res.pass} pass, ${res.fail} fail, ${res.unclear} unclear. The report is ready to save.`;
      save.disabled = false;
    } catch (e) {
      status.textContent = `${(e as Error).message} Reload the page to try again, or open the example report instead.`;
    } finally {
      busy = false;
      go.disabled = false;
      fix.disabled = false;
    }
  }

  go.addEventListener('click', () => void start(false));
  fix.addEventListener('click', () => void start(true));
  save.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([report], { type: 'text/html' }));
    a.download = 'countermark-demo-report.html';
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  });
}
