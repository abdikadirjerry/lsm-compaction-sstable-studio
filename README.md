# MagmaKV — LSM-Tree Compaction, SSTable & Bloom-Filter Studio (`js-lsm-compaction-sstable-studio`)

An interactive **Log-Structured Merge-Tree (LSM-Tree) Storage Engine Visualizer** built with React, JavaScript (ES2023+), and Tailwind CSS v4.

## Core Storage Engine Modules
- `src/engine/bloomFilter.js` — Deterministic 64-bit FNV-1a double-hash Bloom filter bitset for SSTable block skipping.
- `src/engine/sstable.js` — Immutable sorted SSTable builder with min/max key fence pointers and tombstone counters.
- `src/engine/lsmEngine.js` — Active MemTable mutations, threshold L0 flush, leveled L0->L1->L2 merge compaction with bottom-level tombstone GC, and point-lookup I/O tracing.

## Local Development & Verification
```bash
npm install
npm run verify
npm run dev
```
