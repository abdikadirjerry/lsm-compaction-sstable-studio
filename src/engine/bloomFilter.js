function fnv1aHash(str, seed = 2166136261) {
  let hash = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

export function createBloomBitset(keys, bitCount = 64, hashCount = 3) {
  const bits = new Array(bitCount).fill(0);
  for (const key of keys) {
    const h1 = fnv1aHash(key, 2166136261);
    const h2 = fnv1aHash(key, 374761393);
    for (let k = 0; k < hashCount; k++) {
      const idx = (h1 + k * h2) % bitCount;
      bits[idx] = 1;
    }
  }
  return bits;
}

export function bloomMightContain(bits, key, hashCount = 3) {
  const bitCount = bits.length;
  const h1 = fnv1aHash(key, 2166136261);
  const h2 = fnv1aHash(key, 374761393);
  for (let k = 0; k < hashCount; k++) {
    const idx = (h1 + k * h2) % bitCount;
    if (bits[idx] === 0) {
      return false;
    }
  }
  return true;
}
