import { useState } from 'react';

export function WriteAndProbeDeck({
  memtable,
  capacity,
  onPut,
  onDelete,
  onFlush,
  lookupResult,
  onLookup,
}) {
  const [writeKey, setWriteKey] = useState('user:2099');
  const [writeVal, setWriteVal] = useState('tier=enterprise');
  const [probeKey, setProbeKey] = useState('user:1042');

  const handleWriteSubmit = (e) => {
    e.preventDefault();
    onPut(writeKey, writeVal);
  };

  const handleProbeSubmit = (e) => {
    e.preventDefault();
    onLookup(probeKey);
  };

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-stone-800 bg-[#181412] p-5">
      <div className="border-b border-stone-800 pb-3">
        <h2 className="font-mono text-sm font-bold text-stone-100 uppercase">
          1. WAL + MemTable Mutations &amp; Read Probe
        </h2>
        <p className="text-xs text-stone-400">
          Writes buffer in sorted RAM until {capacity} keys trigger an L0 SSTable flush
        </p>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onPut('user:1042', 'plan=enterprise')}
          className="rounded border border-stone-700 bg-[#0d0b0a] px-2.5 py-1 font-mono text-[11px] text-orange-300 hover:border-orange-400"
        >
          Overwrite user:1042
        </button>
        <button
          type="button"
          onClick={() => onDelete('user:1042')}
          className="rounded border border-stone-700 bg-[#0d0b0a] px-2.5 py-1 font-mono text-[11px] text-rose-300 hover:border-rose-400"
        >
          Tombstone user:1042
        </button>
        <button
          type="button"
          onClick={() => {
            setProbeKey('missing:9999');
            onLookup('missing:9999');
          }}
          className="rounded border border-stone-700 bg-[#0d0b0a] px-2.5 py-1 font-mono text-[11px] text-emerald-300 hover:border-emerald-400"
        >
          Probe Missing Key
        </button>
      </div>

      {/* Write / Tombstone Form */}
      <form onSubmit={handleWriteSubmit} className="space-y-2.5 rounded-lg border border-stone-800 bg-[#0d0b0a] p-3.5">
        <div className="font-mono text-[11px] font-bold text-orange-400 uppercase">
          Write Key-Value or Emit Tombstone
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={writeKey}
            onChange={(e) => setWriteKey(e.target.value)}
            placeholder="Key (e.g. user:2099)"
            className="rounded border border-stone-800 bg-[#181412] px-2.5 py-1.5 font-mono text-xs text-stone-100"
          />
          <input
            type="text"
            value={writeVal}
            onChange={(e) => setWriteVal(e.target.value)}
            placeholder="Value"
            className="rounded border border-stone-800 bg-[#181412] px-2.5 py-1.5 font-mono text-xs text-stone-100"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-orange-500 py-1.5 font-mono text-xs font-extrabold text-stone-950 hover:bg-orange-400"
          >
            PUT (Append WAL)
          </button>
          <button
            type="button"
            onClick={() => onDelete(writeKey)}
            className="rounded-lg border border-rose-500/60 bg-rose-500/15 px-3 py-1.5 font-mono text-xs font-bold text-rose-300 hover:bg-rose-500/25"
          >
            DELETE (Tombstone)
          </button>
        </div>
      </form>

      {/* Active MemTable Contents */}
      <div className="rounded-lg border border-stone-800 bg-[#0d0b0a] p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold text-stone-300 uppercase">
            Sorted Skip-List MemTable ({memtable.length}/{capacity})
          </span>
          <button
            type="button"
            onClick={onFlush}
            disabled={memtable.length === 0}
            className="font-mono text-[11px] font-bold text-orange-400 hover:underline disabled:opacity-40"
          >
            Force Flush &rarr; L0
          </button>
        </div>
        <div className="mt-2 space-y-1 font-mono text-xs">
          {memtable.length === 0 ? (
            <div className="text-stone-500">MemTable empty — ready for incoming writes.</div>
          ) : (
            memtable.map((entry) => (
              <div
                key={entry.key}
                className="flex items-center justify-between rounded bg-[#181412] px-2.5 py-1"
              >
                <span className="font-semibold text-stone-100">{entry.key}</span>
                <span className={entry.tombstone ? 'text-rose-400' : 'text-emerald-400'}>
                  {entry.value} (seq #{entry.seq})
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Point Lookup Probe */}
      <form onSubmit={handleProbeSubmit} className="space-y-2 rounded-lg border border-stone-800 bg-[#0d0b0a] p-3.5">
        <div className="font-mono text-[11px] font-bold text-sky-400 uppercase">
          Point-Lookup I/O &amp; Bloom Filter Tracer
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={probeKey}
            onChange={(e) => setProbeKey(e.target.value)}
            placeholder="Lookup key..."
            className="flex-1 rounded border border-stone-800 bg-[#181412] px-2.5 py-1.5 font-mono text-xs text-stone-100"
          />
          <button
            type="submit"
            className="rounded-lg bg-sky-400 px-3.5 py-1.5 font-mono text-xs font-extrabold text-stone-950 hover:bg-sky-300"
          >
            GET Key
          </button>
        </div>

        {lookupResult && (
          <div className="mt-2 space-y-1.5 border-t border-stone-800 pt-2 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-300">
                Result:{' '}
                <strong className={lookupResult.found ? 'text-emerald-400' : 'text-rose-400'}>
                  {lookupResult.found ? lookupResult.value : 'NOT_FOUND'}
                </strong>
              </span>
              <span className="text-[11px] text-stone-400">
                Disk Reads: <strong className="text-orange-400">{lookupResult.sstableDiskReads}</strong> | Bloom Skips:{' '}
                <strong className="text-emerald-400">{lookupResult.bloomSkips}</strong>
              </span>
            </div>
            <div className="space-y-1">
              {lookupResult.steps.map((s, idx) => (
                <div key={idx} className="rounded bg-[#181412] px-2 py-1 text-[11px] text-stone-300">
                  <strong className="text-sky-400">[{s.stage}]</strong> {s.detail}
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
