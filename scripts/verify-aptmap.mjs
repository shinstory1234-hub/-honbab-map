import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const historicalComparisons = new Set([
  'test-apt-identity.mjs', 'test-apt-loading.mjs', 'test-apt-map-pins.mjs',
  'test-apt-performance.mjs', 'test-live-flat-preservation.mjs', 'test-redevelopment-release.mjs',
  'test-transport-ui.mjs', 'test-transport.mjs',
]);
const files = readdirSync(new URL('./', import.meta.url))
  .filter(file => /^test-apt|^test-(?:kapt|live|m3|redevelopment|richgo|transport)/.test(file)
    && !historicalComparisons.has(file)).sort();
let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['scripts/' + file], { stdio: 'inherit' });
  if (result.status !== 0) {
    failed++;
    console.error('Failed:', file);
  }
}
console.log('Apartment tests:', files.length - failed, '/', files.length);
process.exitCode = failed ? 1 : 0;
