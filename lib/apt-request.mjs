const buckets = new Map();
const minute = 60_000;

export function clientAddress(request) {
  return request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()
    || request.headers.get('x-real-ip') || '';
}

export function limitRequest(request, scope, limit) {
  const address = clientAddress(request);
  if (!address) return null;
  const now = Date.now();
  const key = scope + ':' + address;
  let bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    if (buckets.size >= 4_096) {
      for (const [id, current] of buckets) if (current.until <= now) buckets.delete(id);
      if (buckets.size >= 4_096) buckets.delete(buckets.keys().next().value);
    }
    bucket = { until: now + minute, count: 0 };
    buckets.set(key, bucket);
  }
  if (++bucket.count <= limit) return null;
  return Response.json({ error: '잠시 후 다시 시도해 주세요.' }, {
    status: 429, headers: { 'Retry-After': String(Math.ceil((bucket.until - now) / 1_000)), 'Cache-Control': 'no-store' },
  });
}
