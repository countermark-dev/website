// The partner application on /partners. Checks each field the way the
// service does (console-api api/src/handlers/partners.ts, applySchema), then
// POSTs JSON to the service. The service answers errors as
// { error: { code, message } }; a 400 names only its first problem, as
// "field: message".

export type Fields = { company: string; mpnId: string; tenantId: string; contactName: string; contactEmail: string; website: string };
export type Problems = Partial<Record<keyof Fields, string>>;

const GUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const ORDER: (keyof Fields)[] = ['company', 'mpnId', 'tenantId', 'contactName', 'contactEmail'];

function plain(v: string, what: string): string | undefined {
  if (!v) return `Enter ${what}.`;
  if (v.length > 200) return 'Keep it to 200 characters.';
  if (/[<>]/.test(v)) return 'Remove < and > from this text.';
  return undefined;
}

/** The same rules as the service, with messages for people. */
export function check(f: Fields): Problems {
  const p: Problems = {};
  const company = plain(f.company, "your company's name");
  if (company) p.company = company;
  if (!/^\d{6,10}$/.test(f.mpnId)) p.mpnId = 'A Microsoft Partner ID is 6 to 10 digits.';
  if (!GUID.test(f.tenantId)) p.tenantId = 'A tenant ID is 32 letters and digits in five groups, separated by dashes.';
  const name = plain(f.contactName, 'a name');
  if (name) p.contactName = name;
  if (!f.contactEmail || f.contactEmail.length > 320 || !EMAIL.test(f.contactEmail)) p.contactEmail = 'Enter an email address.';
  return p;
}

/** A 400 from the service: "mpnId: A Microsoft Partner ID is 6 to 10 digits". */
export function fieldOf(message: string): { field?: keyof Fields; text: string } {
  const m = message.match(/^([A-Za-z]+): (.+)$/);
  if (m && (ORDER as string[]).includes(m[1]!)) return { field: m[1] as keyof Fields, text: m[2]! };
  return { text: message };
}

export function partnerForm(form: HTMLFormElement): void {
  const url = form.dataset.api ?? '';
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const status = document.getElementById('apply-status')!;
  const alertBox = document.getElementById('apply-error')!;
  const input = (k: keyof Fields) => form.elements.namedItem(k) as HTMLInputElement;
  let busy = false;

  const setError = (k: keyof Fields, text?: string) => {
    const el = input(k);
    const err = document.getElementById(`${k}-err`)!;
    err.textContent = text ?? '';
    err.hidden = !text;
    if (text) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  };
  const clear = () => {
    for (const k of ORDER) setError(k);
    alertBox.hidden = true;
    alertBox.textContent = '';
    status.textContent = '';
  };
  const showProblems = (p: Problems) => {
    for (const k of ORDER) setError(k, p[k]);
    const first = ORDER.find((k) => p[k]);
    if (first) input(first).focus();
  };
  const fail = (html: string) => {
    alertBox.innerHTML = html;
    alertBox.hidden = false;
    alertBox.focus();
  };
  const setBusy = (on: boolean) => {
    busy = on;
    button.setAttribute('aria-disabled', String(on));
    form.setAttribute('aria-busy', String(on));
    if (on) status.textContent = 'Sending your application…';
  };
  const down = 'We couldn\'t reach Countermark\'s service, so your application wasn\'t sent. Nothing you typed is lost: try again in a few minutes, or <a href="/support">contact support</a>.';

  for (const k of ORDER) input(k).addEventListener('input', () => { if (input(k).getAttribute('aria-invalid')) setError(k, check(values())[k]); });

  const values = (): Fields => ({
    company: input('company').value.trim(),
    mpnId: input('mpnId').value.trim(),
    tenantId: input('tenantId').value.trim(),
    contactName: input('contactName').value.trim(),
    contactEmail: input('contactEmail').value.trim(),
    website: (form.elements.namedItem('website') as HTMLInputElement).value,
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    clear();
    const f = values();
    const problems = check(f);
    if (Object.keys(problems).length) { showProblems(problems); return; }
    setBusy(true);
    let res: Response;
    let data: { message?: string; error?: { code?: string; message?: string; retryAfter?: number } } = {};
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f), credentials: 'omit' });
      data = await res.json().catch(() => ({}));
    } catch {
      setBusy(false);
      status.textContent = '';
      fail(down);
      return;
    }
    setBusy(false);
    status.textContent = '';
    const message = data.error?.message;
    if (res.status === 201) {
      form.reset();
      form.hidden = true;
      status.textContent = data.message ?? "Thanks. We'll email you when your application is decided, usually within two business days.";
      status.focus();
    } else if (res.status === 409) {
      status.textContent = message ?? "There's already an application for this tenant. We'll email the contact on it when it's decided.";
      status.focus();
    } else if (res.status === 400 && message) {
      const { field, text } = fieldOf(message);
      if (field) showProblems({ [field]: text });
      else fail(escape(text));
    } else if (res.status === 429) {
      const wait = data.error?.retryAfter;
      fail(escape(message ?? `Too many applications from your network just now. Try again in ${wait ?? 60} seconds.`));
    } else {
      fail(down);
    }
  });
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
