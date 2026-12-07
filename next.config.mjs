import fs from 'node:fs';
import { createHash } from 'node:crypto';

/** @type {import('next').NextConfig} */
const MAIN = 'aptmap-kr.vercel.app'   // 대표 주소(2026.11.3, 사이트 이름 아파트맵). 카카오 지도 키 SDK 도메인에 https://aptmap-kr.vercel.app 등록 필요
// 옛 주소: 카카오 등록이 끝나기 전까지 지도가 끊기지 않게 undervalued-map은 그대로 지도를 보여줌 — Vercel에서 도메인을 떼면 이 줄은 자연히 쓰이지 않음
const SERVE = [MAIN, 'undervalued-map.vercel.app']
const WELCOME_HOST = '(?:aptmap-(?:market|onboard|compare)-preview\\.vercel\\.app|[^.]+-shinstory1234-hubs-projects\\.vercel\\.app|localhost|127\\.0\\.0\\.1)';
const previewHost = { type: 'host', value: WELCOME_HOST };
const STAGING = process.env.APTMAP_STAGING === '1';
const welcomeHost = STAGING ? { type: 'host', value: '(?:aptmap-dev\\.vercel\\.app|[^.]+-shinstory1234-hubs-projects\\.vercel\\.app|localhost|127\\.0\\.0\\.1)' } : process.env.VERCEL_ENV === 'production' ? { type: 'host', value: 'aptmap-kr.vercel.app' } : previewHost;
const welcomeRules = [
  { source: '/', has: [welcomeHost, { type: 'query', key: 'welcome', value: '1' }], destination: '/apt-welcome/index.html' },
  { source: '/', has: [welcomeHost], missing: [
    { type: 'query', key: 'map' }, { type: 'query', key: 'cap' },
    { type: 'query', key: 'q' }, { type: 'query', key: 'vlat' }, { type: 'query', key: 's2' },
  ], destination: '/apt-welcome/index.html' },
  { source: '/', has: [welcomeHost], destination: '/apt-map-fast.html' },
];

function scriptHashes() {
  const sha = value => "'sha256-" + createHash('sha256').update(value).digest('base64') + "'";
  const handlers = [sha("this.media='all'")];
  const scripts = new Set();
  for (const file of ['apt-map.html', 'apt-map-fast.html', 'apt-welcome/index.html']) {
    if (!fs.existsSync('public/' + file)) continue;
    const html = fs.readFileSync('public/' + file, 'utf8');
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) scripts.add(sha(match[1]));
  }
  return [...handlers, ...scripts].join(' ');
}
const KAKAO = '*.kakao.com *.kakaocdn.net *.daumcdn.net';
const brAccept = {type:'header',key:'accept-encoding',value:'(?:.*,\\s*)?br(?:\\s*,.*)?'};
const brHeaders = [{key:'Content-Type',value:'application/javascript; charset=utf-8'},{key:'Content-Encoding',value:'br'},{key:'Vary',value:'Accept-Encoding'},{key:'Cache-Control',value:'public, max-age=31536000, immutable'}];
const nextConfig = {
  // 첫 화면 미리보기 API가 서버에서 지도와 같은 계산 코드를 실행하도록 생성된 자료 파일을 함께 배포
  outputFileTracingIncludes: { '/api/apt-first': ['./public/apt-map-fast.html', './public/apt-assets/**/*', './public/apt-*.js'], '/api/apt-live6': ['./public/apt-*.js'], '/api/apt-school': ['./lib/apt-schoolzone-202609.br.part*'] },
  async rewrites() {
    return {
      beforeFiles: [
        {source:'/apt-assets/:file.js',has:[brAccept],destination:'/apt-br/:file.js'},
        ...welcomeRules,
        ...SERVE.map((h) => ({ source: '/', has: [{ type: 'host', value: h }], destination: '/apt-map-fast.html' })),
        // 고정 입지 데이터: 같은 출처로 프록시(CSP script-src 'self' 유지)
        { source: '/apt-geo.js', destination: '/api/apt-feed/geo' },
        // 현재 시세(매일 크론이 다시 계산, 2026.11.3)
        { source: '/apt-live.js', destination: '/api/apt-feed/live' },
        // 6억 이하 탭 현재 시세(2026.11.14): 6억 탭 단지만 골라 보내는 자체 API(속도: 1.5MB → 탭 단지분만)
        { source: '/apt-live6.js', destination: '/api/apt-live6' },
        // 실제 최근 수집·가격 재계산 기준일: 정기 갱신 지연을 숨기지 않고 이용자에게 표시
        { source: '/apt-freshness.json', destination: 'https://realestate-media.vercel.app/api/backtest/aptfreshness' },
      ],
    }
  },
  async redirects() {
    return [
      // 더 이상 안 쓰는 주소(apt-6eok·honbab-map) → 대표 주소(Vercel에서 도메인을 떼기 전까지 공유 링크 유지)
      ...['apt-6eok.vercel.app', 'honbab-map.vercel.app'].flatMap((h) => [
        { source: '/apt-map.html', has: [{ type: 'host', value: h }], destination: `https://${MAIN}/`, permanent: true },
        { source: '/:path*', has: [{ type: 'host', value: h }], destination: `https://${MAIN}/:path*`, permanent: true },
      ]),
      { source: '/apt-map-v1.html', destination: STAGING ? '/' : `https://${MAIN}/`, permanent: !STAGING },
      // 지도 페이지를 직접 열면 짧은 주소(/?cap=)로
      ...(STAGING ? [...SERVE, 'aptmap-dev.vercel.app'] : SERVE).map((h) => ({ source: '/apt-map.html', has: [{ type: 'host', value: h }], destination: '/?map=1', permanent: false })),
    ]
  },
  async headers() {
    return [
      ...(!welcomeRules.length ? [] : [{
        source: '/', has: [welcomeHost],
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      }]),
      { source: '/apt-assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },{key:'Vary',value:'Accept-Encoding'}] },
      {source:'/apt-assets/:file.js',has:[brAccept],headers:brHeaders},
      {source:'/apt-br/:file.js',headers:brHeaders},
      {
        source: '/(.*)',
        headers: [
          ...(STAGING ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] : []),
          {
            key: 'Content-Security-Policy',
            value: `default-src 'self'; script-src 'self' 'unsafe-hashes' ${scriptHashes()} ${KAKAO}; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' https://cdn.jsdelivr.net data:; connect-src 'self' ${KAKAO} https://api.open-meteo.com; img-src 'self' data: blob: ${KAKAO}; frame-src 'self' *.kakao.com; frame-ancestors 'self'; base-uri 'none'; object-src 'none';`,
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=()' },
        ],
      },
    ]
  },
}
export default nextConfig

