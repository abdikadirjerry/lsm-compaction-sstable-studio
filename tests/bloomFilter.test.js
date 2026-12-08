import test from 'node:test';
import assert from 'node:assert/strict';
import { bloomMightContain, createBloomBitset } from '../src/engine/bloomFilter.js';

test('Bloom filter guarantees zero false negatives for inserted keys', () => {
  const keys = ['user:1001', 'acct:5520', 'order:9912'];
  const bits = createBloomBitset(keys, 64, 3);

  for (const k of keys) {
    assert.equal(bloomMightContain(bits, k, 3), true);
  }
});

test('Bloom filter rejects clearly absent keys with definite negative', () => {
  const bits = createBloomBitset(['alpha', 'beta'], 128, 3);
  assert.equal(bloomMightContain(bits, 'nonexistent-key-xyz-999', 3), false);
});
