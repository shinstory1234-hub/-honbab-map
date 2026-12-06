// 6억 이하 탭 현재 시세 — 계산은 lib/live6.mjs.
// 속도(2026.11.15): 결과를 Vercel 데이터 캐시(전 지역·배포 간 공유)에 10분 보관 + 만료 뒤엔 이전 값을 즉시 주고 뒤에서 갱신.
// 예전엔 배포 직후·지역 CDN 캐시가 비면 매번 상위 1.5MB를 받아 다시 계산했음. 함수는 서울(icn1)에서 실행.
import { enforceRuntimeBudget } from '../../../lib/apt-feed.mjs';
import { unstable_cache } from 'next/cache';
import { buildLive6, live6Version } from '../../../lib/live6.mjs';

export const maxDuration = 60;
export const preferredRegion = 'icn1';

const cachedLive6 = unstable_cache(async () => enforceRuntimeBudget('apt-live6.js', await buildLive6()), ['apt-live6-v4', live6Version()], { revalidate: 600 });   // 키에 단지 목록 파일 버전

export async function GET() {
  const js = (body, cache, status = 200) => new Response(body, { status, headers: {
    'content-type': 'application/javascript; charset=utf-8', 'cache-control': cache,
  } });
  try {
    return js(await cachedLive6(), 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
  } catch (e) {
    console.error('apt-live6 failed', e);
    // 실패하면 고정 시세로 그대로 뜬다(apt-curlive.js가 LIVEP 없으면 아무것도 안 함)
    return js('', 'no-store', 503);
  }
}
