import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { geoScript, liveScript, parseGeoFeed, parseLiveFeed } from '../lib/apt-feed.mjs';
import { schoolKeyHash } from '../lib/apt-school-key.mjs';

const keys = JSON.parse(readFileSync(new URL('../lib/apt-school-keys.json', import.meta.url)));
assert.ok(Object.keys(keys).length >= 5300);
for (const [hash, key] of Object.entries(keys)) assert.equal(String(schoolKeyHash(key)), hash);

const feed = { LIVEP: { '41173|비산동|테스트': [[24, 55000, 12, 4, '2026-12-01']] }, LIVEP_AT: '2026-12-02' };
assert.deepEqual(parseLiveFeed(liveScript(feed)), feed);
assert.throws(() => parseLiveFeed(liveScript(feed) + 'window.other=1;'));
const geo = { '테스트|비산동': { lat: 37.4, lng: 126.9 }, __fut2: [[37.4, 126.9]] };
assert.deepEqual(parseGeoFeed(geoScript(geo)), geo);
assert.throws(() => parseGeoFeed('window.GEOFIX={};'));
for (const [name, parse] of [['apt-live', parseLiveFeed], ['apt-geo', parseGeoFeed]]) {
  const body = gunzipSync(readFileSync(new URL('../docs/transport-inputs/' + name + '.js.gz', import.meta.url)));
  assert.doesNotThrow(() => parse(body.toString()));
}
console.log('PASS: structured apartment feeds and exact school keys');
