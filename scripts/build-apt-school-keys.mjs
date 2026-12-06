import fs from 'node:fs';
import path from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { previewHTML } from '../lib/apt-preview.mjs';
import { schoolKeyHash } from '../lib/apt-school-key.mjs';

const lib = new URL('../lib/', import.meta.url);
const packed = Array.from({ length: 7 }, (_, i) => fs.readFileSync(new URL('apt-schoolzone-202609.br.part' + i, lib)));
const index = JSON.parse(brotliDecompressSync(Buffer.concat(packed)));
const official = new Set(index.m.map(([hash]) => hash));
const unique = new Map();
for (const cap of [6, 10, 15, 20, 25, 30, 35]) {
  const keys = previewHTML(path.resolve('public'), cap, { schoolKeys: true });
  for (const key of keys) {
    const hash = schoolKeyHash(key);
    if (!official.has(hash)) continue;
    if (unique.has(hash) && unique.get(hash) !== key) unique.set(hash, null);
    else unique.set(hash, key);
  }
}
const exact = Object.fromEntries([...unique].filter(([, key]) => key !== null).sort(([a], [b]) => a - b));
fs.writeFileSync(new URL('apt-school-keys.json', lib), JSON.stringify(exact) + '\n');
console.log('School registry coverage:', Object.keys(exact).length, '/', index.m.length);
