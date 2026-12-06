export function schoolKeyHash(key) {
  let hash = 2166136261;
  for (const byte of Buffer.from(key, 'utf8')) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash;
}
