import { gzipSync } from 'node:zlib';
import budget from '../scripts/perf-budget.json' with { type: 'json' };

const UPSTREAM = 'https://realestate-media.vercel.app/api/backtest/';
const limit = 4_000_000;
const object = value => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0;

function decode(text) {
  return JSON.parse(text, (key, value) => {
    if (key === '__proto__') throw new Error('Unexpected property in apartment feed');
    return value;
  });
}


async function upstreamText(path) {
  const response = await fetch(UPSTREAM + path, {
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(18_000),
  });
  if (!response.ok || Number(response.headers.get('content-length')) > limit) {
    throw new Error('Apartment feed unavailable');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > limit) throw new Error('Apartment feed exceeds size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8').trim();
}

// The upstream service exports JSON assignments. Parse the values without running its response.
export function parseLiveFeed(text) {
  const match = /^window\.LIVEP=(\{[\s\S]*\});\s*window\.LIVEP_AT=("[^"]*"|null);$/.exec(text.trim());
  if (!match) throw new Error('Unexpected apartment price export');
  const prices = decode(match[1]);
  const date = JSON.parse(match[2]);
  if (!object(prices) || (date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
    throw new Error('Invalid apartment price export');
  }
  for (const [key, rows] of Object.entries(prices)) {
    if (!/^\d{5}\|[^|]+\|.+$/.test(key) || !Array.isArray(rows) ||
        rows.some(row => !Array.isArray(row) || row.length < 3 ||
          !Number.isFinite(row[0]) || !Number.isFinite(row[1]) ||
          (row[2] !== null && !Number.isFinite(row[2])))) {
      throw new Error('Invalid apartment price rows');
    }
  }
  return { LIVEP: prices, LIVEP_AT: date };
}

export function parseGeoFeed(text) {
  const match = /^window\.GEOFIX=(\{[\s\S]*\});$/.exec(text.trim());
  if (!match) throw new Error('Unexpected apartment location export');
  const geo = decode(match[1]);
  if (!object(geo) || Object.entries(geo).some(([key, value]) => key === '__fut2' ? !Array.isArray(value) : !object(value))) {
    throw new Error('Invalid apartment location export');
  }
  return geo;
}

export async function loadGeoFeed() {
  return parseGeoFeed(await upstreamText('aptgeo?export=js'));
}

export async function loadLiveFeed(complete = false) {
  return parseLiveFeed(await upstreamText('aptlive?' + (complete ? 'min=0&' : '') + 'priceRule=median90'));
}

export function liveScript({ LIVEP, LIVEP_AT }) {
  return 'window.LIVEP=' + JSON.stringify(LIVEP) + ';window.LIVEP_AT=' + JSON.stringify(LIVEP_AT) + ';';
}

export function geoScript(geo) {
  return 'window.GEOFIX=' + JSON.stringify(geo) + ';';
}

export function enforceRuntimeBudget(name, body) {
  const bytes = gzipSync(body).length;
  if (bytes > budget.runtimeGzipBytes[name]) throw new Error('Apartment feed exceeds transfer budget: ' + name);
  return body;
}
