import { bloomMightContain } from './bloomFilter.js';
import { buildSstable, keyRangesOverlap } from './sstable.js';

export function createInitialLsmState() {
  return {
    seq: 6,
    memtableCapacity: 4,
    nextTableId: 103,
    totalUserBytesWritten: 24,
    totalCompactionBytesWritten: 16,
    memtable: [
      { key: 'user:1042', value: 'plan=pro', seq: 5, tombstone: false },
      { key: 'acct:8810', value: 'bal=940.00', seq: 6, tombstone: false },
    ],
    levels: {
      0: [
        buildSstable({
          id: 'SST-0102',
          level: 0,
          entries: [
            { key: 'acct:8810', value: 'bal=720.00', seq: 3, tombstone: false },
            { key: 'sess:991a', value: 'active', seq: 4, tombstone: false },
          ],
        }),
      ],
      1: [
        buildSstable({
          id: 'SST-0101',
          level: 1,
          entries: [
            { key: 'acct:4401', value: 'bal=120.50', seq: 1, tombstone: false },
            { key: 'user:1042', value: 'plan=starter', seq: 2, tombstone: false },
          ],
        }),
      ],
      2: [],
    },
    compactionLog: [
      'Bootstrapped LSM storage engine with L0 SST-0102 and L1 SST-0101.',
    ],
  };
}

export function putOrDeleteKey(state, { key, value, tombstone = false }) {
  const cleanKey = key.trim();
  if (!cleanKey) return state;

  const nextSeq = state.seq + 1;
  const filteredMem = state.memtable.filter((item) => item.key !== cleanKey);
  const updatedMem = [
    ...filteredMem,
    { key: cleanKey, value: tombstone ? '<TOMBSTONE>' : value, seq: nextSeq, tombstone },
  ].sort((a, b) => a.key.localeCompare(b.key));

  let nextState = {
    ...state,
    seq: nextSeq,
    totalUserBytesWritten: state.totalUserBytesWritten + 4,
    memtable: updatedMem,
  };

  if (updatedMem.length >= state.memtableCapacity) {
    nextState = flushMemtableToL0(nextState);
  }
  return nextState;
}

export function flushMemtableToL0(state) {
  if (state.memtable.length === 0) return state;

  const tableId = `SST-0${state.nextTableId}`;
  const newTable = buildSstable({
    id: tableId,
    level: 0,
    entries: state.memtable,
  });

  return {
    ...state,
    nextTableId: state.nextTableId + 1,
    totalCompactionBytesWritten: state.totalCompactionBytesWritten + newTable.sizeKb,
    memtable: [],
    levels: {
      ...state.levels,
      0: [newTable, ...state.levels[0]],
    },
    compactionLog: [
      `Flushed MemTable (${newTable.entries.length} keys) -> L0 ${tableId} [${newTable.minKey} .. ${newTable.maxKey}]`,
      ...state.compactionLog,
    ].slice(0, 12),
  };
}

export function runLeveledCompaction(state, sourceLevel = 0) {
  const targetLevel = sourceLevel + 1;
  if (!state.levels[targetLevel] || state.levels[sourceLevel].length === 0) {
    return state;
  }

  const pickedSource = state.levels[sourceLevel][state.levels[sourceLevel].length - 1];
  const overlappingTargets = state.levels[targetLevel].filter((t) =>
    keyRangesOverlap(pickedSource, t)
  );
  const untouchedTargets = state.levels[targetLevel].filter(
    (t) => !keyRangesOverlap(pickedSource, t)
  );

  const mergedEntries = [
    ...overlappingTargets.flatMap((t) => t.entries),
    ...pickedSource.entries,
  ];

  // Drop tombstones if compacting into bottom-most level (L2)
  const finalEntries =
    targetLevel === 2
      ? mergedEntries.filter((e) => !e.tombstone)
      : mergedEntries;

  const newTableId = `SST-0${state.nextTableId}`;
  const compactedTable = buildSstable({
    id: newTableId,
    level: targetLevel,
    entries: finalEntries,
  });

  const remainingSource = state.levels[sourceLevel].filter(
    (t) => t.id !== pickedSource.id
  );

  return {
    ...state,
    nextTableId: state.nextTableId + 1,
    totalCompactionBytesWritten:
      state.totalCompactionBytesWritten + compactedTable.sizeKb,
    levels: {
      ...state.levels,
      [sourceLevel]: remainingSource,
      [targetLevel]: [...untouchedTargets, compactedTable].sort((a, b) =>
        a.minKey.localeCompare(b.minKey)
      ),
    },
    compactionLog: [
      `Compacted L${sourceLevel} ${pickedSource.id} + ${overlappingTargets.length} overlapping L${targetLevel} SSTables -> L${targetLevel} ${newTableId}`,
      ...state.compactionLog,
    ].slice(0, 12),
  };
}

export function tracePointLookup(state, searchKey) {
  const key = searchKey.trim();
  const steps = [];
  let sstableDiskReads = 0;
  let bloomSkips = 0;

  // 1. Check active MemTable
  const memHit = state.memtable.find((e) => e.key === key);
  if (memHit) {
    steps.push({
      stage: 'Active MemTable (RAM)',
      outcome: memHit.tombstone ? 'TOMBSTONE_HIT' : 'FOUND',
      detail: `Found seq #${memHit.seq} in memory (${memHit.value}) — 0 disk I/O`,
    });
    return {
      key,
      found: !memHit.tombstone,
      value: memHit.tombstone ? null : memHit.value,
      sstableDiskReads,
      bloomSkips,
      steps,
    };
  }
  steps.push({
    stage: 'Active MemTable (RAM)',
    outcome: 'MISS',
    detail: 'Key not present in active skip-list MemTable',
  });

  // 2. Probe L0 -> L1 -> L2 SSTables
  for (const level of [0, 1, 2]) {
    for (const sst of state.levels[level]) {
      if (key < sst.minKey || key > sst.maxKey) {
        steps.push({
          stage: `L${level} ${sst.id}`,
          outcome: 'RANGE_SKIP',
          detail: `Skipped via fence pointers (${key} outside [${sst.minKey} .. ${sst.maxKey}])`,
        });
        continue;
      }

      if (!bloomMightContain(sst.bloomBits, key, 3)) {
        bloomSkips++;
        steps.push({
          stage: `L${level} ${sst.id}`,
          outcome: 'BLOOM_SKIP',
          detail: 'Bloom filter returned definite negative — avoided SSTable block read!',
        });
        continue;
      }

      sstableDiskReads++;
      const entry = sst.entries.find((e) => e.key === key);
      if (entry) {
        steps.push({
          stage: `L${level} ${sst.id}`,
          outcome: entry.tombstone ? 'TOMBSTONE_HIT' : 'FOUND',
          detail: `Bloom positive -> disk block read -> ${entry.tombstone ? 'Tombstone deleted key' : `Hit ${entry.value} (seq #${entry.seq})`}`,
        });
        return {
          key,
          found: !entry.tombstone,
          value: entry.tombstone ? null : entry.value,
          sstableDiskReads,
          bloomSkips,
          steps,
        };
      }

      steps.push({
        stage: `L${level} ${sst.id}`,
        outcome: 'BLOOM_FALSE_POSITIVE',
        detail: 'Bloom filter matched bits, but key absent after binary block search (1 disk read)',
      });
    }
  }

  return {
    key,
    found: false,
    value: null,
    sstableDiskReads,
    bloomSkips,
    steps,
  };
}
