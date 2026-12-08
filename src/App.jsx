import { useState } from 'react';
import { EngineMetricsBar } from './components/EngineMetricsBar.jsx';
import { SstableLevelsBoard } from './components/SstableLevelsBoard.jsx';
import { WriteAndProbeDeck } from './components/WriteAndProbeDeck.jsx';
import {
  createInitialLsmState,
  flushMemtableToL0,
  putOrDeleteKey,
  runLeveledCompaction,
  tracePointLookup,
} from './engine/lsmEngine.js';

export default function App() {
  const [lsmState, setLsmState] = useState(() => createInitialLsmState());
  const [lookupResult, setLookupResult] = useState(() =>
    tracePointLookup(createInitialLsmState(), 'user:1042')
  );

  const handlePut = (key, value) => {
    setLsmState((prev) => putOrDeleteKey(prev, { key, value, tombstone: false }));
  };

  const handleDelete = (key) => {
    setLsmState((prev) => putOrDeleteKey(prev, { key, value: '', tombstone: true }));
  };

  const handleFlush = () => {
    setLsmState((prev) => flushMemtableToL0(prev));
  };

  const handleCompactL0 = () => {
    setLsmState((prev) => runLeveledCompaction(prev, 0));
  };

  const handleCompactL1 = () => {
    setLsmState((prev) => runLeveledCompaction(prev, 1));
  };

  const handleLookup = (key) => {
    setLookupResult(tracePointLookup(lsmState, key));
  };

  const handleReset = () => {
    const fresh = createInitialLsmState();
    setLsmState(fresh);
    setLookupResult(tracePointLookup(fresh, 'user:1042'));
  };

  return (
    <div className="min-h-screen bg-[#0d0b0a] text-stone-100">
      <EngineMetricsBar
        state={lsmState}
        onCompactL0={handleCompactL0}
        onCompactL1={handleCompactL1}
        onReset={handleReset}
      />

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <WriteAndProbeDeck
            memtable={lsmState.memtable}
            capacity={lsmState.memtableCapacity}
            onPut={handlePut}
            onDelete={handleDelete}
            onFlush={handleFlush}
            lookupResult={lookupResult}
            onLookup={handleLookup}
          />
        </div>
        <div className="lg:col-span-7">
          <SstableLevelsBoard
            levels={lsmState.levels}
            compactionLog={lsmState.compactionLog}
          />
        </div>
      </main>
    </div>
  );
}
