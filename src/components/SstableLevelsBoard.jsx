export function SstableLevelsBoard({ levels, compactionLog }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-stone-800 bg-[#181412] p-5">
      <div className="border-b border-stone-800 pb-3">
        <h2 className="font-mono text-sm font-bold text-stone-100 uppercase">
          2. Disk SSTable Hierarchy (L0 Overlapping &rarr; L1/L2 Non-Overlapping)
        </h2>
        <p className="text-xs text-stone-400">
          Each immutable SSTable stores sorted key-value blocks, fence pointers, and a 64-bit Bloom filter
        </p>
      </div>

      <div className="space-y-3">
        {[0, 1, 2].map((lvl) => (
          <div key={lvl} className="rounded-lg border border-stone-800 bg-[#0d0b0a] p-3.5">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-extrabold text-stone-200">
                LEVEL {lvl}{' '}
                <span className="font-normal text-stone-400">
                  {lvl === 0
                    ? '(Direct MemTable Flushes — Key Ranges May Overlap)'
                    : lvl === 1
                    ? '(Compacted Sorted Runs — Disjoint Key Ranges)'
                    : '(Cold Base Tier — Tombstones Garbage-Collected)'}
                </span>
              </span>
              <span className="rounded bg-stone-800 px-2 py-0.5 text-[11px] text-emerald-400">
                {levels[lvl].length} SSTables
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {levels[lvl].length === 0 ? (
                <div className="font-mono text-xs text-stone-600">No SSTables at Level {lvl}.</div>
              ) : (
                levels[lvl].map((sst) => (
                  <div
                    key={sst.id}
                    className="rounded-lg border border-stone-800 bg-[#181412] p-3 font-mono text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-orange-400">{sst.id}</span>
                      <span className="text-[11px] text-stone-400">
                        [{sst.minKey} .. {sst.maxKey}]
                      </span>
                    </div>

                    {/* 64-bit Bloom Filter Heatmap Strip */}
                    <div className="mt-2">
                      <div className="mb-1 text-[10px] text-stone-400">64-bit Bloom Filter Signature:</div>
                      <div className="grid grid-cols-32 gap-0.5">
                        {sst.bloomBits.map((bit, bIdx) => (
                          <span
                            key={bIdx}
                            className={`h-1.5 rounded-[1px] ${
                              bit === 1 ? 'bg-emerald-400' : 'bg-stone-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1 border-t border-stone-800 pt-2 text-[11px]">
                      {sst.entries.map((e) => (
                        <div key={e.key} className="flex justify-between">
                          <span className="text-stone-200">{e.key}</span>
                          <span className={e.tombstone ? 'text-rose-400' : 'text-emerald-400'}>
                            {e.value} #{e.seq}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Compaction Audit Log */}
      <div className="rounded-lg border border-stone-800 bg-[#0d0b0a] p-3">
        <div className="font-mono text-[11px] font-bold text-amber-400 uppercase">
          Background Compaction &amp; Flush Journal
        </div>
        <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-stone-300">
          {compactionLog.map((line, i) => (
            <li key={i}>&gt; {line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
