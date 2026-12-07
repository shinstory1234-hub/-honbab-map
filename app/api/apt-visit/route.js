import { createHmac } from 'node:crypto';
import { clientAddress, limitRequest } from '../../../lib/apt-request.mjs';

export const maxDuration = 10;
const SB = 'https://qyojvynvdbpkheizrgln.supabase.co/rest/v1/rpc/aptmap_visit_server';
const KEY = 'sb_publishable_cn49xNe-8Qh8wPc-PpORsQ_qQjxO2R-';

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export async function POST(request) {
  // Staging never writes to the production analytics database.
  if (process.env.APTMAP_STAGING === '1') return json({ t: 0, a: 0 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({}, 403);
  const limited = limitRequest(request, 'visit', 24);
  if (limited) return limited;
  const token = process.env.APTMAP_VISIT_RPC_TOKEN;
  if (!token) return json({}, 503);
  const address = clientAddress(request);
  const identity = address ? createHmac('sha256', token)
    .update(address + '\n' + (request.headers.get('user-agent') || '').slice(0, 220))
    .digest('hex').slice(0, 40) : null;
  try {
    const response = await fetch(SB, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(4_000),
      headers: { apikey: KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ p_vid: identity, p_token: token }),
    });
    if (!response.ok) return json({}, 502);
    const totals = await response.json();
    // Preserve the historical 510 visits not tracked before the counter was installed.
    // The offset affects display only; database events and daily totals remain unchanged.
    return Number.isFinite(totals?.a) && Number.isFinite(totals?.t) ? json({ ...totals, a: totals.a + 510 }) : json({}, 502);
  } catch {
    return json({}, 502);
  }
}
