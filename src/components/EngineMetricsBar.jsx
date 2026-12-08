export function EngineMetricsBar({ state, onCompactL0, onCompactL1, onReset }) {
  const totalSstables =
    state.levels[0].length + state.levels[1].length + state.levels[2].length;
  const writeAmp = (
    (state.totalUserBytesWritten + state.totalCompactionBytesWritten) /
    Math.max(1, state.totalUserBytesWritten)
  ).toFixed(2);

  return (
    <header className="border-b border-stone-800 bg-[#14100e] px-6 py-4">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-500 shadow-[0_0_10px_#f97316]" />
            <h1 className="font-mono text-base font-extrabold tracking-wider text-stone-100 uppercase">
              MagmaKV // LSM-Tree Compaction &amp; SSTable Inspector
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-stone-400">
            Interactive MemTable flush, leveled SSTable merge compaction, tombstone GC &amp; Bloom-filter read tracer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCompactL0}
            disabled={state.levels[0].length === 0}
            className="rounded-lg bg-orange-500 px-3.5 py-2 font-mono text-xs font-extrabold text-stone-950 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Compact L0 &rarr; L1 ({state.levels[0].length})
          </button>
          <button
            type="button"
            onClick={onCompactL1}
            disabled={state.levels[1].length === 0}
            className="rounded-lg bg-emerald-500 px-3.5 py-2 font-mono text-xs font-extrabold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Compact L1 &rarr; L2 ({state.levels[1].length})
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-stone-700 px-3 py-2 font-mono text-xs font-semibold text-stone-300 hover:border-stone-500"
          >
            Reset Engine
          </button>
        </div>
      </div>

      <div className="mx-auto mt-4 grid max-w-7xl grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-800 bg-[#181412] p-3">
          <div className="font-mono text-[11px] text-stone-400 uppercase">Active MemTable</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-orange-400">
            {state.memtable.length} / {state.memtableCapacity} keys
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-[#181412] p-3">
          <div className="font-mono text-[11px] text-stone-400 uppercase">Immutable SSTables</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-emerald-400">
            {totalSstables} files (L0-L2)
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-[#181412] p-3">
          <div className="font-mono text-[11px] text-stone-400 uppercase">Write Amplification</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-amber-400">
            {writeAmp}x
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-[#181412] p-3">
          <div className="font-mono text-[11px] text-stone-400 uppercase">Latest WAL Seq</div>
          <div className="mt-1 font-mono text-lg font-extrabold text-sky-400">
            #{state.seq}
          </div>
        </div>
      </div>
    </header>
  );
}
