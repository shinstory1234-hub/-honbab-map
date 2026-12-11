import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {run} from './transport-runtime.mjs';
import {buildAptAssets} from './build-apt-assets.mjs';

const [before, after] = process.argv.slice(2);
assert.ok(before && after, 'Usage: node scripts/test-apt-loading.mjs <before> <after>');
const built = buildAptAssets(after);
assert.equal(buildAptAssets(after).html, built.html, 'build must be deterministic and repeatable');
const snapshot = c => vm.runInContext('JSON.stringify(ORDER.map(d=>({key:d.cxKey,py:d.py,p:d.p,rank:d.rank,score:d.score,s4:d.s4,band:d.band,fw:d.fw,kfw:d.kfw,kfwRb:d.kfwRb,locParts:d.locParts,fair:d.fair,up:d.up,m:d.m})))', c);
// Rows serialize to ~47 MB per cap: assert.deepEqual on them OOMs a 6 GB VM.
// String equality of the canonical JSON is the same exactness check.
const take = (root, cap, compiled) => {
  const r = run(root, cap, compiled);
  assert.deepEqual(r.missing, [], `${cap}${compiled ? ' compiled' : ' raw'}: missing files`);
  const out = {rows: JSON.stringify(r.rows), snap: snapshot(r.c), n: r.rows.length, ctx: r.c};
  return out;
};
const drop = o => { if (o) o.ctx = null; if (global.gc) global.gc(); };
const results = [];
for (const cap of [6, 10, 15, 20, 25, 30, 35]) {
  // Correct comparison is like-for-like: raw vs raw and compiled vs compiled.
  // Raw-vs-compiled legitimately differs for over-6억 caps: apt-picks10.js
  // document.write-loads apt-invest*/apt-research-over6-top100.js in raw runs,
  // while the build defers those files to the lazy detail asset, so the
  // compiled first paint never sees them. That is a build-design difference,
  // not a ranking regression, so it is logged, not asserted.
  const rawBefore = take(before, cap, false);
  const rawAfter = take(after, cap, false);
  assert.equal(rawAfter.rows, rawBefore.rows, `${cap}: raw ranking changed`);
  assert.equal(rawAfter.snap, rawBefore.snap, `${cap}: raw detail calculations changed`);
  drop(rawBefore);
  const compBefore = take(before, cap, true);
  const compAfter = take(after, cap, true);
  assert.equal(compAfter.rows, compBefore.rows, `${cap}: compiled ranking changed`);
  assert.equal(compAfter.snap, compBefore.snap, `${cap}: compiled detail calculations changed`);
  drop(compBefore);
  console.log(`${cap}: raw ${rawAfter.n} rows, compiled ${compAfter.n} rows (raw-vs-compiled delta is the deferred detail files, see above)`);
  drop(rawAfter);
  const sync = snapshot(compAfter.ctx);
  let slices = 0, maxSliceMs = 0;
  compAfter.ctx.setTimeout = callback => setTimeout(() => {
    const start = performance.now(); slices++; callback();
    maxSliceMs = Math.max(maxSliceMs, performance.now() - start);
  }, 0);
  await vm.runInContext('recomputeAsync()', compAfter.ctx);
  assert.equal(snapshot(compAfter.ctx), sync, `${cap}: asynchronous scoring changed results`);
  assert.ok(slices > 1, 'initial scoring must yield to the browser');
  drop(compAfter);
  const urls = built.manifest[cap];
  assert.ok(urls.includes('apt-geo.js'));
  assert.equal(urls.includes('apt-live.js'), cap > 6, 'live prices must not be bundled');
  assert.equal(urls.includes('apt-live6.js'), cap === 6, '6억 탭 현재 시세는 번들에 굳히지 않음');
  results.push({cap, rows: compAfter.n, rawRows: rawAfter.n, requests: urls.length, exactMatch: true, slices, maxSliceMs: Math.round(maxSliceMs)});
  console.log(JSON.stringify(results.at(-1)));
}
// Only 4 URLs are shared between the 10억 and 15억 tabs: apt-live.js,
// apt-geo.js, the isolated apt-s4q20.js chunk and the main app asset.
// The 3 big chunks are cap-specific by design since the Richgo corrections
// (applyRichgo10/15AtBuild) bake different per-cap data into them.
const shared = built.manifest[10].filter(url => built.manifest[15].includes(url));
assert.equal(shared.length, 4, 'high-price tabs should share 4 URLs');
fs.mkdirSync(after + '/docs', {recursive: true});
fs.writeFileSync(after + '/docs/apt-loading-results-2026-11-10.json', JSON.stringify(results, null, 2) + '\n');
console.log('PASS: bundled and sliced calculation exactly preserves every price band');
