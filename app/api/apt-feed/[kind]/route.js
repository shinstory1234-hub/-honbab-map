import { unstable_cache } from 'next/cache';
import { enforceRuntimeBudget, geoScript, liveScript, loadGeoFeed, loadLiveFeed } from '../../../../lib/apt-feed.mjs';

export const maxDuration = 25;

const feeds = {
  geo: unstable_cache(async () => enforceRuntimeBudget('apt-geo.js', geoScript(await loadGeoFeed())), ['apt-feed-geo-v1'], { revalidate: 300 }),
  live: unstable_cache(async () => enforceRuntimeBudget('apt-live.js', liveScript(await loadLiveFeed())), ['apt-feed-live-v1'], { revalidate: 300 }),
};

export async function GET(_request, { params }) {
  const { kind } = await params;
  if (!Object.hasOwn(feeds, kind)) return new Response(null, { status: 404 });
  try {
    return new Response(await feeds[kind](), { headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    } });
  } catch (error) {
    console.error('Apartment feed unavailable', kind, error.message);
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
