import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLsmState,
  putOrDeleteKey,
  runLeveledCompaction,
  tracePointLookup,
} from '../src/engine/lsmEngine.js';

test('MemTable auto-flushes to L0 when capacity is reached', () => {
  let state = createInitialLsmState();
  state = putOrDeleteKey(state, { key: 'k:1', value: 'v1' });
  state = putOrDeleteKey(state, { key: 'k:2', value: 'v2' });
  assert.equal(state.memtable.length, 0);
  assert.equal(state.levels[0].length, 2);
});

test('Tombstone masks older SSTable values on point lookup and is purged in L2 compaction', () => {
  let state = createInitialLsmState();
  state = putOrDeleteKey(state, { key: 'user:1042', value: '', tombstone: true });

  const probe = tracePointLookup(state, 'user:1042');
  assert.equal(probe.found, false);

  state = runLeveledCompaction(state, 0);
  state = runLeveledCompaction(state, 1);
  const allL2Keys = state.levels[2].flatMap((t) => t.entries.map((e) => e.key));
  assert.equal(allL2Keys.includes('user:1042'), false);
});
