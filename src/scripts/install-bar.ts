// The install bar (src/components/site/InstallBar.astro). It shows the
// command for the visitor's computer once they have scrolled past the first
// two screens, and hides while any install command is already on screen
// (the closing install section, the footer, any install code block), unless
// focus is inside it. While it shows, the page gets room underneath, and a
// control that takes focus behind it is scrolled clear. Closed, it stays
// closed on this device. A screen reader hears about it once a session,
// politely, never on every scroll. The Download page and the docs don't load
// it (src/layouts/Base.astro).
// It also turns on the Copy buttons for the whole page (copy.ts).
import { copyButtons } from './copy';
import { motionOff } from './prefs';

const CLOSED = 'cm-install-bar';
const SAID = 'cm-install-bar-said';
type OS = 'mac' | 'windows' | 'linux' | 'other';

interface UAData { platform?: string; mobile?: boolean }

/** The visitor's computer, from the browser. Phones, tablets and anything unsure are "other". */
export function detectOS(nav: Navigator = navigator): OS {
  const ua = nav.userAgent || '';
  const data = (nav as Navigator & { userAgentData?: UAData }).userAgentData;
  const platform = (data?.platform || nav.platform || '').toLowerCase();
  if (data?.mobile || /android|iphone|ipad|ipod|mobile|silk|kindle/i.test(ua)) return 'other';
  if (/cros/i.test(ua) || platform === 'chrome os') return 'other';
  // iPads ask for the desktop site and say Macintosh; they have a touch screen.
  if (platform.startsWith('mac') || /macintosh|mac os x/i.test(ua)) return nav.maxTouchPoints > 1 ? 'other' : 'mac';
  if (platform.startsWith('win') || /windows/i.test(ua)) return 'windows';
  if (platform.startsWith('linux') || /linux|x11/i.test(ua)) return 'linux';
  return 'other';
}

function store(area: 'local' | 'session', key: string, value?: string): string | null {
  try {
    const s = area === 'local' ? localStorage : sessionStorage;
    if (value !== undefined) s.setItem(key, value);
    return s.getItem(key);
  } catch {
    return null; // storage blocked: the setting lasts for this page
  }
}
const session = (key: string, value?: string) => store('session', key, value);

/** Install commands already on the page: while one is on screen the bar stays away. */
export const COMMANDS = 'main .cmd, main pre, #install, .foot';

export function installBar(): void {
  copyButtons();
  const bar = document.querySelector<HTMLElement>('[data-ib]');
  const say = document.querySelector<HTMLElement>('[data-ib-say]');
  if (!bar || store('local', CLOSED) === 'closed') return;

  const os = detectOS();
  const variant = bar.querySelector<HTMLElement>(`[data-os="${os}"]`) ?? bar.querySelector<HTMLElement>('[data-os="other"]');
  if (!variant) return;
  variant.hidden = false;

  const root = document.documentElement;
  // Elements with an install command that are on screen now.
  const onScreen = new Set<Element>();
  const cmds = [...document.querySelectorAll(COMMANDS)].filter((el) => !el.closest('[data-ib]')).filter((el) => el.tagName !== 'PRE' || /\binstall\b/i.test(el.textContent ?? ''));
  const past = () => scrollY > innerHeight * 2 && onScreen.size === 0;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => {
      for (const e of list) e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target);
      check();
    });
    cmds.forEach((el) => io.observe(el));
  }

  let shown = false;
  let closed = false;
  const room = () => {
    const h = shown ? `${bar.offsetHeight + 32}px` : '';
    document.body.style.paddingBottom = h;
    root.style.scrollPaddingBottom = h;
  };
  const set = (on: boolean) => {
    if (on === shown || closed) return;
    if (!on && bar.contains(document.activeElement)) return; // never hide what has focus
    shown = on;
    bar.hidden = !on;
    bar.classList.toggle('ib-anim', on && !motionOff());
    room();
    const f = document.activeElement;
    if (on && f instanceof HTMLElement && f !== document.body) {
      const r = f.getBoundingClientRect();
      const top = bar.getBoundingClientRect().top - 8;
      if (r.bottom > top) scrollBy({ top: r.bottom - top, behavior: 'instant' as ScrollBehavior });
    }
    if (on && say && session(SAID) !== 'yes') {
      session(SAID, 'yes');
      const what = os === 'other' ? 'A link to install Countermark' : 'The install command for your computer';
      setTimeout(() => { say.textContent = `${what} is now at the bottom of the page.`; }, 100);
    }
  };

  let queued = false;
  function check() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; set(past()); });
  }
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(room).observe(bar);
  set(past());

  // Leaving the bar while the hero is back in view hides it then.
  bar.addEventListener('focusout', () => setTimeout(check, 0));

  let before: HTMLElement | null = null;
  document.addEventListener('focusin', (e) => {
    if (!(e.target instanceof HTMLElement) || bar.contains(e.target)) return;
    before = e.target;
    // Never cover a focused control: scroll it clear of the bar.
    if (!shown) return;
    const r = e.target.getBoundingClientRect();
    const top = bar.getBoundingClientRect().top - 8;
    if (r.bottom > top) scrollBy({ top: r.bottom - top, behavior: 'instant' as ScrollBehavior });
  });

  const close = () => {
    const hadFocus = bar.contains(document.activeElement);
    closed = true;
    shown = false;
    bar.hidden = true;
    room();
    store('local', CLOSED, 'closed');
    removeEventListener('scroll', check);
    removeEventListener('resize', check);
    if (say) say.textContent = 'Install bar closed.';
    // Focus goes back to where it was before the bar, or to the content.
    if (hadFocus) ((before?.isConnected ? before : null) ?? document.getElementById('main'))?.focus({ preventScroll: true });
  };
  bar.querySelector('[data-ib-close]')?.addEventListener('click', close);
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  bar.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-copy]');
    if (!b || !say) return;
    // copy.ts changes the button's label once the clipboard answers.
    setTimeout(() => {
      const copied = /Copied/.test(b.textContent ?? '');
      say.textContent = copied ? 'Install command copied.' : "Couldn't copy. Select the command and copy it.";
    }, 150);
  });
}
