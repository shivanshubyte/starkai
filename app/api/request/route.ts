import { check, INBOX, letter, subject } from '../../pricing/request.ts';

const no = (status: number) => Response.json({ sent: false }, { status });
const recent = new Map<string, number[]>(); // a light brake on repeats; each server copy keeps its own, in memory only

// Emails a plan request to StarkAI's own inbox through Resend. It needs RESEND_API_KEY in the hosting settings; without it
// the form offers a ready-written email instead. The address is fixed here, so this can't be used to email anyone else.
export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return no(503);

  const from = req.headers.get('origin') ?? '';
  if (!URL.canParse(from) || new URL(from).host !== req.headers.get('host')) return no(403);
  const raw = await req.text();
  if (raw.length > 4000) return no(413);
  let body: { plan?: string; answers?: unknown; website?: string; id?: unknown } | null = null;
  try { body = JSON.parse(raw); } catch { return no(400); }
  const answers = check(body?.plan, body?.answers);
  if (!body || !answers || typeof body.id !== 'string' || !/^[\w-]{10,64}$/.test(body.id)) return no(400);
  if (body.website) return Response.json({ sent: true }); // people never see this field, so only a bot fills it in

  const who = req.headers.get('x-forwarded-for')?.split(',')[0] ?? '', now = Date.now();
  const times = (recent.get(who) ?? []).filter(t => now - t < 600_000);
  if (times.length >= 5) return no(429);
  if (recent.size > 1000) recent.clear();
  recent.set(who, [...times, now]);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': body.id }, // a second click never sends twice
    body: JSON.stringify({ from: 'StarkAI requests <onboarding@resend.dev>', to: [INBOX], reply_to: answers.email, subject: subject(body.plan!, answers), text: `${letter(body.plan!, answers)}\n\nReply to this email to answer them.` }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) console.error('A request email was not accepted. Status:', res?.status ?? 'no answer'); // the answers are never written to the log
  return res?.ok ? Response.json({ sent: true }) : no(502);
}
