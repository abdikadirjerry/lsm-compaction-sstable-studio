import { createBloomBitset } from './bloomFilter.js';

export function buildSstable({ id, level, entries }) {
  // Sort entries lexicographically by key; latest sequence wins on duplicate keys
  const deduped = new Map();
  for (const item of entries) {
    const prev = deduped.get(item.key);
    if (!prev || item.seq >= prev.seq) {
      deduped.set(item.key, item);
    }
  }

  const sortedEntries = Array.from(deduped.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  const keys = sortedEntries.map((e) => e.key);
  const minKey = keys[0] ?? '';
  const maxKey = keys[keys.length - 1] ?? '';
  const tombstoneCount = sortedEntries.filter((e) => e.tombstone).length;
  const bloomBits = createBloomBitset(keys, 64, 3);

  return {
    id,
    level,
    minKey,
    maxKey,
    entries: sortedEntries,
    tombstoneCount,
    bloomBits,
    sizeKb: Math.max(4, sortedEntries.length * 4),
  };
}

export function keyRangesOverlap(tableA, tableB) {
  if (!tableA.minKey || !tableB.minKey) return false;
  return !(tableA.maxKey < tableB.minKey || tableB.maxKey < tableA.minKey);
}
