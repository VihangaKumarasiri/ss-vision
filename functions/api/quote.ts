// Cloudflare Pages Function: receives the quotation form and emails it to SS Vision.
// Settings come from environment variables; see README.md.
import { gateText, parseGate } from '../../src/gate';

interface Env {
  RESEND_API_KEY?: string;
  QUOTE_TO?: string;
  QUOTE_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const MAX_PHOTO = 5 * 1024 * 1024;
const WORK: Record<string, string> = { gates: 'Gates', grills: 'Window grills', railings: 'Railings', roofing: 'Roofing', other: 'Other' };

const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** The real file type, read from its first bytes rather than from what the browser claims. */
function photoType(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return 'pdf';
  const at = (i: number) => String.fromCharCode(...b.slice(i, i + 4));
  return at(0) === 'RIFF' && at(8) === 'WEBP' ? 'webp' : null;
}

function base64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { ok: false, error: 'origin' });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_PHOTO + 100_000) return reply(413, { ok: false, error: 'size' });

  let form: FormData;
  try { form = await request.formData(); } catch { return reply(400, { ok: false, error: 'form' }); }
  const text = (name: string, max: number) => {
    const v = form.get(name);
    return typeof v === 'string' ? v.trim().slice(0, max) : '';
  };
  const line = (name: string, max: number) => text(name, max).replace(/\s+/g, ' ');

  // People never see this field. Robots fill it in, and are told it worked.
  if (text('website', 200)) return reply(200, { ok: true });

  const name = line('name', 80), phone = line('phone', 20), town = line('town', 80), work = text('work', 20), message = text('message', 2000), email = line('email', 120);
  const building = text('place', 20) === 'building';
  const company = building ? line('company', 100) : '';
  const digits = phone.replace(/\D/g, '').length;
  const errors: string[] = [];
  if (!name) errors.push('name');
  if (digits < 9 || digits > 15) errors.push('phone');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('email');
  if (!town) errors.push('town');
  if (!Object.hasOwn(WORK, work)) errors.push('work');

  const file = form.get('photo');
  let photo: { filename: string; content: string } | null = null;
  if (file && typeof file !== 'string' && file.size > 0) {
    const bytes = file.size <= MAX_PHOTO ? new Uint8Array(await file.arrayBuffer()) : null;
    const type = bytes && photoType(bytes);
    if (bytes && type) photo = { filename: `${type === 'pdf' ? 'drawing' : 'photo'}.${type}`, content: base64(bytes) };
    else errors.push('photo');
  }
  if (errors.length) return reply(422, { ok: false, error: 'fields', fields: errors });

  if (!env.RESEND_API_KEY || !env.QUOTE_TO || !env.QUOTE_FROM) {
    console.error('Quotation form is not set up: RESEND_API_KEY, QUOTE_TO and QUOTE_FROM are needed.');
    return reply(503, { ok: false, error: 'setup' });
  }

  try {
    if (env.TURNSTILE_SECRET_KEY) {
      const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: text('cf-turnstile-response', 2048), remoteip: request.headers.get('cf-connecting-ip') ?? '' }),
      });
      if (!((await check.json()) as { success?: boolean }).success) return reply(403, { ok: false, error: 'robot' });
    }

    const gate = parseGate(text('gate', 60));
    const body = [
      `For: ${building ? 'Building project' : 'Private home'}`, `Name: ${name}`, company && `Company: ${company}`, `Phone: ${phone}`, email && `Email: ${email}`, `Town: ${town}`, `Work: ${WORK[work]}`,
      gate && `Gate design: ${gateText(gate)}`,
      message && `\n${message}`,
      photo ? `\nA ${photo.filename.endsWith('.pdf') ? 'drawing' : 'photo'} is attached.` : '\nNo photo or drawing was sent.',
    ].filter(Boolean).join('\n');

    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.QUOTE_FROM, to: [env.QUOTE_TO], subject: `${building ? 'Building project' : 'Quotation request'}: ${WORK[work]}, ${town}`, text: body, ...(email && { reply_to: email }), ...(photo && { attachments: [photo] }) }),
    });
    if (!sent.ok) { console.error('Email service answered', sent.status); return reply(502, { ok: false, error: 'email' }); }
    return reply(200, { ok: true });
  } catch (e) {
    console.error('Quotation form failed', e instanceof Error ? e.message : e);
    return reply(502, { ok: false, error: 'email' });
  }
}
