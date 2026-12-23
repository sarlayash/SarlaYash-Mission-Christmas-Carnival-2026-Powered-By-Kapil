import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, HelpCircle, RotateCcw, X } from 'lucide-react';
import { DsaChallengeConfig } from '../types/game';
import { audioEngine } from '../game/audio';

interface DsaActivityModalProps {
  levelId: number;
  dsa: DsaChallengeConfig;
  onSolved: (bonusScore: number) => void;
  onClose: () => void;
}

const isSortedAsc = (arr: number[]) => arr.every((v, i) => i === 0 || arr[i - 1] <= v);

export const DsaActivityModal: React.FC<DsaActivityModalProps> = ({
  levelId,
  dsa,
  onSolved,
  onClose,
}) => {
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'idle' | 'ok' | 'err'; text: string }>({
    kind: 'idle',
    text: '',
  });
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);

  // Stateful mechanics per DSA type
  const [scannedIndices, setScannedIndices] = useState<number[]>([]);
  const [binLow, setBinLow] = useState(0);
  const [binHigh, setBinHigh] = useState(dsa.values.length - 1);
  const [stack, setStack] = useState<string[]>([]);
  const [stackPhase, setStackPhase] = useState<'push' | 'pop'>('push');
  const [queueServed, setQueueServed] = useState<string[]>([]);
  const [linkedOrder, setLinkedOrder] = useState<number[]>([]);
  const [sortArr, setSortArr] = useState<number[]>([...dsa.values]);
  const [selProgress, setSelProgress] = useState(0);
  const [insProgress, setInsProgress] = useState(1);
  const [hashBuckets, setHashBuckets] = useState<(number | null)[]>([null, null, null, null, null]);
  const [hashCursor, setHashCursor] = useState(0);
  const [ptrLeft, setPtrLeft] = useState(0);
  const [ptrRight, setPtrRight] = useState(dsa.values.length - 1);
  const [winStart, setWinStart] = useState(0);
  const [treeVisited, setTreeVisited] = useState<number[]>([]);
  const [bfsPath, setBfsPath] = useState<string[]>(['0,0']);
  const [heapRemaining, setHeapRemaining] = useState<number[]>([...dsa.values]);
  const [heapLoaded, setHeapLoaded] = useState<number[]>([]);
  const solveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (solveTimerRef.current !== null) {
        window.clearTimeout(solveTimerRef.current);
      }
    };
  }, []);

  const complete = (msg: string) => {
    if (solveTimerRef.current !== null) {
      window.clearTimeout(solveTimerRef.current);
    }
    setSolved(true);
    setFeedback({ kind: 'ok', text: msg });
    audioEngine.playSuccess();
    const bonus = Math.max(150, 450 - attempts * 35);
    solveTimerRef.current = window.setTimeout(() => {
      solveTimerRef.current = null;
      onSolved(bonus);
    }, 650);
  };

  const nudge = (msg: string) => {
    setAttempts((a) => a + 1);
    setFeedback({ kind: 'err', text: msg });
    audioEngine.playError();
  };

  const resetAll = () => {
    if (solveTimerRef.current !== null) {
      window.clearTimeout(solveTimerRef.current);
      solveTimerRef.current = null;
    }
    setFeedback({ kind: 'idle', text: '' });
    setAttempts(0);
    setSolved(false);
    setScannedIndices([]);
    setBinLow(0);
    setBinHigh(dsa.values.length - 1);
    setStack([]);
    setStackPhase('push');
    setQueueServed([]);
    setLinkedOrder([]);
    setSortArr([...dsa.values]);
    setSelProgress(0);
    setInsProgress(1);
    setHashBuckets([null, null, null, null, null]);
    setHashCursor(0);
    setPtrLeft(0);
    setPtrRight(dsa.values.length - 1);
    setWinStart(0);
    setTreeVisited([]);
    setBfsPath(['0,0']);
    setHeapRemaining([...dsa.values]);
    setHeapLoaded([]);
  };

  // BFS Grid (4 rows x 5 cols) with snowdrifts blocking shortcuts
  const bfsWalls = useMemo(() => new Set(['1,1', '1,2', '2,3', '0,3']), []);
  const bfsGoal = '3,4';

  const bestWindowSum = useMemo(() => {
    const k = dsa.target ?? 3;
    let maxS = -Infinity;
    for (let i = 0; i <= dsa.values.length - k; i++) {
      const s = dsa.values.slice(i, i + k).reduce((a, b) => a + b, 0);
      if (s > maxS) maxS = s;
    }
    return maxS;
  }, [dsa.values, dsa.target]);

  const renderChallengeBody = () => {
    switch (dsa.type) {
      case 'array_index':
        return (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {dsa.values.map((val, idx) => (
              <button
                key={idx}
                type="button"
                disabled={solved}
                onClick={() => {
                  if (idx === dsa.target) {
                    complete(`Exact hit! arr[${idx}] holds ${dsa.labels?.[idx]} (#${val}).`);
                  } else {
                    nudge(`That is arr[${idx}]. Remember zero-based indexing starts at 0.`);
                  }
                }}
                className="flex flex-col items-center rounded-lg border border-white/15 bg-[#091B18] p-3 text-center transition-colors hover:border-[#E6BF6A] hover:bg-[#133A34]"
              >
                <span className="font-mono-num text-[11px] text-[#E6BF6A]">arr[{idx}]</span>
                <span className="mt-2 font-display text-lg font-semibold text-[#FAF6EE]">{val}</span>
                <span className="mt-0.5 text-xs text-[#F4F7FA]/65">{dsa.labels?.[idx]}</span>
              </button>
            ))}
          </div>
        );

      case 'linear_search':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {dsa.values.map((val, idx) => {
                const checked = scannedIndices.includes(idx);
                const isTarget = checked && val === dsa.target;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={solved || checked}
                    onClick={() => {
                      const expected = scannedIndices.length;
                      if (idx !== expected) {
                        nudge(`Scan sequentially! Check stocking #${expected} next.`);
                        return;
                      }
                      const next = [...scannedIndices, idx];
                      setScannedIndices(next);
                      audioEngine.playCollect(false);
                      if (val === dsa.target) {
                        complete(`Found bell #${val} at index ${idx} in ${next.length} steps!`);
                      } else {
                        setFeedback({ kind: 'idle', text: `Checked index ${idx}: bell #${val} (keep scanning).` });
                      }
                    }}
                    className={`flex flex-col items-center rounded-lg border p-3 transition-colors ${
                      isTarget
                        ? 'border-[#3B9E78] bg-[#144E3A]'
                        : checked
                          ? 'border-white/10 bg-white/5 opacity-60'
                          : idx === scannedIndices.length
                            ? 'border-[#E6BF6A] bg-[#123330]'
                            : 'border-white/15 bg-[#091B18]'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] text-[#F4F7FA]/60">idx {idx}</span>
                    <span className="mt-2 font-mono-num text-xl font-semibold text-[#FAF6EE]">
                      {checked ? `#${val}` : '?'}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#F4F7FA]/65">
              Target bell: <span className="font-mono-num text-[#E6BF6A]">#{dsa.target}</span> · Steps scanned:{' '}
              <span className="font-mono-num">{scannedIndices.length}</span>
            </p>
          </div>
        );

      case 'binary_search': {
        const mid = Math.floor((binLow + binHigh) / 2);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9 sm:gap-2">
              {dsa.values.map((val, idx) => {
                const inRange = idx >= binLow && idx <= binHigh;
                const isMid = idx === mid;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={solved || !inRange}
                    onClick={() => {
                      if (idx !== mid) {
                        nudge(`Pick the midpoint index ${mid} (${dsa.values[mid]}°) to split the search in half.`);
                        return;
                      }
                      if (val === dsa.target) {
                        complete(`Spot on! Binary search locked ${val}° at midpoint index ${mid}.`);
                      } else if (val < (dsa.target ?? 0)) {
                        setBinLow(mid + 1);
                        audioEngine.playGreet();
                        setFeedback({ kind: 'idle', text: `${val}° is too cool — discarded left half!` });
                      } else {
                        setBinHigh(mid - 1);
                        audioEngine.playGreet();
                        setFeedback({ kind: 'idle', text: `${val}° is too hot — discarded right half!` });
                      }
                    }}
                    className={`rounded-lg border px-1 py-2.5 text-center transition-colors sm:px-2 sm:py-3 ${
                      !inRange
                        ? 'border-white/5 bg-white/5 opacity-30'
                        : isMid
                          ? 'border-[#E6BF6A] bg-[#16473C] text-[#FAF6EE]'
                          : 'border-white/15 bg-[#091B18] text-[#FAF6EE]'
                    }`}
                  >
                    <div className="font-mono-num text-[10px] text-[#E6BF6A]/80">[{idx}]</div>
                    <div className="mt-1 font-mono-num text-base font-semibold">{val}°</div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#F4F7FA]/70">
              Active range: <span className="font-mono-num">[{binLow}, {binHigh}]</span> · Recommended midpoint:{' '}
              <span className="font-mono-num text-[#E6BF6A]">index {mid}</span>
            </p>
          </div>
        );
      }

      case 'stack_lifo': {
        const items = dsa.labels ?? ['Star', 'Bell', 'Wreath'];
        return (
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 space-y-3">
              <p className="text-xs font-medium text-[#E6BF6A]">
                {stackPhase === 'push' ? 'Step 1 · Push all 3 cookies onto the stack:' : 'Step 2 · Pop the top (last-in) cookie!'}
              </p>
              <div className="flex flex-wrap gap-2">
                {items.map((item) => {
                  const pushed = stack.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={solved || stackPhase !== 'push' || pushed}
                      onClick={() => {
                        const next = [...stack, item];
                        setStack(next);
                        audioEngine.playCollect(false);
                        if (next.length === items.length) {
                          setStackPhase('pop');
                          setFeedback({ kind: 'idle', text: 'Stack full! Now tap Pop Top to serve the most recent cookie.' });
                        }
                      }}
                      className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                        pushed
                          ? 'border-white/10 bg-white/5 text-white/35'
                          : 'border-[#D4A853]/50 bg-[#0F3D2E] text-[#FAF6EE] hover:bg-[#16513E]'
                      }`}
                    >
                      Push {item}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={solved || stackPhase !== 'pop'}
                  onClick={() => {
                    const top = stack[stack.length - 1];
                    setStack(stack.slice(0, -1));
                    complete(`Served "${top}" first using LIFO (Last-In, First-Out)!`);
                  }}
                  className="rounded-md bg-[#B91C1C] px-4 py-2 text-sm font-medium text-[#FAF6EE] transition-colors hover:bg-[#991B1B] disabled:opacity-35"
                >
                  Pop Top Cookie
                </button>
              </div>
            </div>

            <div className="flex w-44 flex-col-reverse gap-2 rounded-lg border border-dashed border-white/20 bg-[#071614] p-3 min-h-[150px]">
              {stack.length === 0 ? (
                <div className="m-auto text-xs text-[#F4F7FA]/45">Empty stack</div>
              ) : (
                stack.map((item, idx) => (
                  <div
                    key={item}
                    className={`rounded-md border px-3 py-2 text-center text-sm font-medium ${
                      idx === stack.length - 1
                        ? 'border-[#E6BF6A] bg-[#164A3D] text-[#FAF6EE]'
                        : 'border-white/15 bg-[#0E2825] text-[#F4F7FA]/80'
                    }`}
                  >
                    {item} {idx === stack.length - 1 ? '← top' : ''}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      }

      case 'queue_fifo': {
        const line = dsa.labels ?? ['Aarav', 'Mira', 'Leo', 'Diya'];
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {line.map((name, idx) => {
                const served = queueServed.includes(name);
                const isFront = idx === queueServed.length;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={solved || served}
                    onClick={() => {
                      if (!isFront) {
                        nudge(`FIFO fairness! ${line[queueServed.length]} is at the front of the queue.`);
                        return;
                      }
                      const next = [...queueServed, name];
                      setQueueServed(next);
                      audioEngine.playCollect(false);
                      if (next.length === line.length) {
                        complete('Every child boarded in exact First-In, First-Out order!');
                      }
                    }}
                    className={`rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                      served
                        ? 'border-[#3B9E78]/40 bg-[#113C2F]/60 text-white/45 line-through'
                        : isFront
                          ? 'border-[#E6BF6A] bg-[#154539] text-[#FAF6EE]'
                          : 'border-white/15 bg-[#091B18] text-[#FAF6EE]'
                    }`}
                  >
                    <div>{name}</div>
                    <div className="mt-0.5 text-[10px] text-[#E6BF6A]">
                      {served ? 'Boarded' : isFront ? 'Front (next)' : `Pos #${idx + 1}`}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#F4F7FA]/65">
              Dequeue order so far: {queueServed.length ? queueServed.join(' → ') : 'waiting to start'}
            </p>
          </div>
        );
      }

      case 'linked_list': {
        const nodes = [...dsa.values].sort((a, b) => a - b);
        const scrambled = [30, 10, 40, 20];
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#071614] p-3">
              <span className="font-mono-num text-xs text-[#E6BF6A]">HEAD →</span>
              {linkedOrder.length === 0 ? (
                <span className="text-xs text-[#F4F7FA]/50">Tap nodes below to link ascending next pointers</span>
              ) : (
                linkedOrder.map((n) => (
                  <span key={n} className="font-mono-num text-sm font-semibold text-[#FAF6EE]">
                    [{n}] →
                  </span>
                ))
              )}
              <span className="font-mono-num text-xs text-[#F4F7FA]/45">NULL</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {scrambled.map((val) => {
                const used = linkedOrder.includes(val);
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={solved || used}
                    onClick={() => {
                      const expected = nodes[linkedOrder.length];
                      if (val !== expected) {
                        nudge(`Next pointer should connect to node [${expected}].`);
                        return;
                      }
                      const next = [...linkedOrder, val];
                      setLinkedOrder(next);
                      audioEngine.playCollect(false);
                      if (next.length === nodes.length) {
                        complete('Fairy-light Linked List repaired! HEAD → 10 → 20 → 30 → 40 → NULL');
                      }
                    }}
                    className={`rounded-lg border py-3 font-mono-num text-lg font-semibold transition-colors ${
                      used
                        ? 'border-white/10 bg-white/5 text-white/30'
                        : 'border-[#D4A853]/50 bg-[#091B18] text-[#FAF6EE] hover:bg-[#133A34]'
                    }`}
                  >
                    Node {val}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'bubble_sort':
        return (
          <div className="space-y-4">
            <div className="flex items-end justify-center gap-2 pt-4 sm:gap-4">
              {sortArr.map((val, idx) => (
                <div
                  key={idx}
                  className="flex w-12 items-end justify-center rounded-t-md border border-[#E6BF6A]/40 bg-[#B91C1C] pb-2 font-mono-num text-sm font-semibold text-[#FAF6EE] transition-all sm:w-14"
                  style={{ height: `${val * 2.4 + 28}px` }}
                >
                  {val}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              {sortArr.slice(0, -1).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={solved}
                  onClick={() => {
                    const next = [...sortArr];
                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                    setSortArr(next);
                    audioEngine.playGreet();
                    if (isSortedAsc(next)) {
                      complete('Candy cane rack sorted ascending with Bubble Sort!');
                    }
                  }}
                  className="w-12 rounded border border-[#E6BF6A]/40 bg-[#091B18] px-1 py-1 text-[11px] font-medium text-[#E6BF6A] transition-colors hover:bg-[#16473C] sm:w-14"
                >
                  ⇄ {idx + 1}
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-[#F4F7FA]/65">
              Tap a swap button below any pair to trade adjacent candy canes until shortest → tallest.
            </p>
          </div>
        );

      case 'selection_sort':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-3">
              {sortArr.map((val, idx) => {
                const locked = idx < selProgress;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={solved || locked}
                    onClick={() => {
                      const unsorted = sortArr.slice(selProgress);
                      const minVal = Math.min(...unsorted);
                      if (val !== minVal) {
                        nudge(`Pick the smallest remaining ornament (${minVal}) for slot ${selProgress}.`);
                        return;
                      }
                      const next = [...sortArr];
                      [next[selProgress], next[idx]] = [next[idx], next[selProgress]];
                      setSortArr(next);
                      const nextPos = selProgress + 1;
                      setSelProgress(nextPos);
                      audioEngine.playCollect(false);
                      if (nextPos >= sortArr.length - 1 || isSortedAsc(next)) {
                        complete('Ornaments sorted by weight using Selection Sort!');
                      } else {
                        setFeedback({ kind: 'idle', text: `Placed ${val} at slot ${selProgress}. Find the next minimum.` });
                      }
                    }}
                    className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border font-mono-num text-lg font-semibold transition-colors ${
                      locked
                        ? 'border-[#3B9E78] bg-[#134436] text-[#E6BF6A]'
                        : 'border-[#E6BF6A]/50 bg-[#091B18] text-[#FAF6EE] hover:bg-[#133A34]'
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
            <p className="text-center text-xs text-[#F4F7FA]/65">Sorted prefix: {selProgress} slot(s) locked on the left.</p>
          </div>
        );

      case 'insertion_sort': {
        const currentVal = sortArr[insProgress];
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-3">
              {sortArr.map((val, idx) => (
                <div
                  key={idx}
                  className={`flex h-16 w-14 flex-col items-center justify-center rounded-lg border font-mono-num text-lg font-semibold ${
                    idx === insProgress
                      ? 'border-[#E6BF6A] bg-[#B91C1C] text-[#FAF6EE]'
                      : idx < insProgress
                        ? 'border-[#3B9E78]/60 bg-[#134436] text-[#FAF6EE]'
                        : 'border-white/15 bg-[#091B18] text-[#F4F7FA]/60'
                  }`}
                >
                  {val}
                </div>
              ))}
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                disabled={solved || insProgress === 0 || sortArr[insProgress - 1] <= currentVal}
                onClick={() => {
                  const next = [...sortArr];
                  [next[insProgress - 1], next[insProgress]] = [next[insProgress], next[insProgress - 1]];
                  setSortArr(next);
                  setInsProgress(insProgress - 1);
                  audioEngine.playGreet();
                }}
                className="rounded-md bg-[#0F3D2E] px-4 py-2 text-sm font-medium text-[#FAF6EE] hover:bg-[#16513E] disabled:opacity-35"
              >
                Shift Left
              </button>
              <button
                type="button"
                disabled={solved || (insProgress > 0 && sortArr[insProgress - 1] > currentVal)}
                onClick={() => {
                  if (isSortedAsc(sortArr)) {
                    complete('All family stockings organized via Insertion Sort!');
                    return;
                  }
                  const nextUnsorted = sortArr.findIndex((v, i) => i > 0 && v < sortArr[i - 1]);
                  if (nextUnsorted === -1) {
                    complete('All family stockings organized via Insertion Sort!');
                  } else {
                    setInsProgress(nextUnsorted);
                    audioEngine.playCollect(false);
                    setFeedback({ kind: 'idle', text: `Inserted neatly! Next card: ${sortArr[nextUnsorted]}.` });
                  }
                }}
                className="rounded-md bg-[#D4A853] px-4 py-2 text-sm font-semibold text-[#091B18] hover:bg-[#E6BF6A] disabled:opacity-35"
              >
                Lock Position
              </button>
            </div>
            <p className="text-center text-xs text-[#F4F7FA]/65">
              Active stocking <span className="font-mono-num text-[#E6BF6A]">{currentVal}</span>:{' '}
              {insProgress > 0 && sortArr[insProgress - 1] > currentVal
                ? `shift left past ${sortArr[insProgress - 1]}.`
                : 'already in order — tap Lock Position!'}
            </p>
          </div>
        );
      }

      case 'hash_table': {
        const currentKey = dsa.values[hashCursor];
        const home = currentKey !== undefined ? currentKey % 5 : 0;
        let expectedSlot = home;
        while (hashBuckets[expectedSlot] !== null) {
          expectedSlot = (expectedSlot + 1) % 5;
        }
        return (
          <div className="space-y-4">
            <p className="text-sm text-[#FAF6EE]">
              {currentKey !== undefined ? (
                <>
                  Insert toy key <span className="font-mono-num text-[#E6BF6A]">{currentKey}</span> →{' '}
                  <span className="font-mono-num">
                    {currentKey} % 5 = {home}
                  </span>
                </>
              ) : (
                'All keys placed!'
              )}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {hashBuckets.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={solved || val !== null}
                  onClick={() => {
                    if (idx !== expectedSlot) {
                      nudge(`Compute ${currentKey} % 5 = ${home}. If occupied, probe to slot ${expectedSlot}.`);
                      return;
                    }
                    const next = [...hashBuckets];
                    next[idx] = currentKey;
                    setHashBuckets(next);
                    audioEngine.playCollect(false);
                    if (hashCursor + 1 >= dsa.values.length) {
                      complete('Toy locker hash table populated with linear probing!');
                    } else {
                      setHashCursor(hashCursor + 1);
                      setFeedback({ kind: 'idle', text: `Stored ${currentKey} in bucket [${idx}].` });
                    }
                  }}
                  className={`flex flex-col items-center rounded-lg border py-3 transition-colors ${
                    val !== null
                      ? 'border-[#3B9E78] bg-[#134436] text-[#FAF6EE]'
                      : 'border-white/15 bg-[#091B18] text-[#F4F7FA]/75 hover:border-[#E6BF6A]'
                  }`}
                >
                  <span className="font-mono-num text-[11px] text-[#E6BF6A]">[{idx}]</span>
                  <span className="mt-1 font-mono-num text-lg font-semibold">{val ?? '—'}</span>
                </button>
              ))}
            </div>
          </div>
        );
      }

      case 'two_pointers': {
        const sum = dsa.values[ptrLeft] + dsa.values[ptrRight];
        const target = dsa.target ?? 50;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {dsa.values.map((val, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border p-3 text-center font-mono-num ${
                    idx === ptrLeft || idx === ptrRight
                      ? 'border-[#E6BF6A] bg-[#164A3D] text-[#FAF6EE]'
                      : 'border-white/10 bg-[#091B18] text-[#F4F7FA]/65'
                  }`}
                >
                  <div className="text-[10px] text-[#E6BF6A]">
                    {idx === ptrLeft ? 'L' : idx === ptrRight ? 'R' : `[${idx}]`}
                  </div>
                  <div className="mt-1 text-lg font-semibold">{val}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-num text-sm text-[#FAF6EE]">
                {dsa.values[ptrLeft]} + {dsa.values[ptrRight]} = <strong className="text-[#E6BF6A]">{sum}</strong>{' '}
                (target {target})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={solved || ptrLeft + 1 >= ptrRight}
                  onClick={() => {
                    setPtrLeft(ptrLeft + 1);
                    audioEngine.playGreet();
                  }}
                  className="rounded-md border border-white/20 bg-[#091B18] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
                >
                  L →
                </button>
                <button
                  type="button"
                  disabled={solved || ptrRight - 1 <= ptrLeft}
                  onClick={() => {
                    setPtrRight(ptrRight - 1);
                    audioEngine.playGreet();
                  }}
                  className="rounded-md border border-white/20 bg-[#091B18] px-3 py-1.5 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
                >
                  ← R
                </button>
                <button
                  type="button"
                  disabled={solved}
                  onClick={() => {
                    if (sum === target) {
                      complete(`Balanced saddle load! ${dsa.values[ptrLeft]} + ${dsa.values[ptrRight]} = ${target}.`);
                    } else if (sum < target) {
                      nudge(`Sum ${sum} is below ${target} — advance Left pointer right.`);
                    } else {
                      nudge(`Sum ${sum} is above ${target} — move Right pointer left.`);
                    }
                  }}
                  className="rounded-md bg-[#D4A853] px-4 py-1.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                >
                  Lock Pair
                </button>
              </div>
            </div>
            {ptrLeft + 1 >= ptrRight && sum !== target && (
              <p className="text-xs text-[#E6BF6A]">
                Pointers met without hitting {target} — tap Reset below to try again!
              </p>
            )}
          </div>
        );
      }

      case 'sliding_window': {
        const k = dsa.target ?? 3;
        const winSum = dsa.values.slice(winStart, winStart + k).reduce((a, b) => a + b, 0);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {dsa.values.map((val, idx) => {
                const inside = idx >= winStart && idx < winStart + k;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border py-2.5 text-center font-mono-num text-xs font-semibold transition-colors sm:py-3 sm:text-base ${
                      inside
                        ? 'border-[#E6BF6A] bg-[#164A3D] text-[#FAF6EE]'
                        : 'border-white/10 bg-[#091B18] text-[#F4F7FA]/55'
                    }`}
                  >
                    {val}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-num text-sm text-[#FAF6EE]">
                Window sum: <strong className="text-[#E6BF6A]">{winSum}</strong>
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={solved || winStart === 0}
                  onClick={() => setWinStart(winStart - 1)}
                  className="rounded-md border border-white/20 bg-[#091B18] px-3 py-1.5 text-xs text-[#FAF6EE] disabled:opacity-35"
                >
                  Slide Left
                </button>
                <button
                  type="button"
                  disabled={solved || winStart >= dsa.values.length - k}
                  onClick={() => setWinStart(winStart + 1)}
                  className="rounded-md border border-white/20 bg-[#091B18] px-3 py-1.5 text-xs text-[#FAF6EE] disabled:opacity-35"
                >
                  Slide Right
                </button>
                <button
                  type="button"
                  disabled={solved}
                  onClick={() => {
                    if (winSum === bestWindowSum) {
                      complete(`Peak carnival cheer streak found: sum = ${winSum}!`);
                    } else {
                      nudge(`Sum ${winSum} is not the maximum yet — slide across all 3-booth windows.`);
                    }
                  }}
                  className="rounded-md bg-[#D4A853] px-4 py-1.5 text-xs font-semibold text-[#091B18] hover:bg-[#E6BF6A]"
                >
                  Lock Best
                </button>
              </div>
            </div>
          </div>
        );
      }

      case 'binary_tree': {
        const expected = [1, 2, 4, 5, 3, 6, 7];
        const rows = [[1], [2, 3], [4, 5, 6, 7]];
        return (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3">
              {rows.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center justify-center gap-6 sm:gap-10">
                  {row.map((node) => {
                    const lit = treeVisited.includes(node);
                    return (
                      <button
                        key={node}
                        type="button"
                        disabled={solved || lit}
                        onClick={() => {
                          const target = expected[treeVisited.length];
                          if (node !== target) {
                            nudge(`Pre-order visits Root → Left → Right. Tap node ${target} next.`);
                            return;
                          }
                          const next = [...treeVisited, node];
                          setTreeVisited(next);
                          audioEngine.playCollect(true);
                          if (next.length === expected.length) {
                            complete('Starlight tree illuminated in exact Pre-Order: 1-2-4-5-3-6-7!');
                          }
                        }}
                        className={`flex h-12 w-12 items-center justify-center rounded-full border font-mono-num text-base font-semibold transition-colors ${
                          lit
                            ? 'border-[#F6D483] bg-[#D4A853] text-[#091B18]'
                            : 'border-white/25 bg-[#0F3D2E] text-[#FAF6EE] hover:border-[#E6BF6A]'
                        }`}
                      >
                        {node}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="text-center font-mono-num text-xs text-[#F4F7FA]/70">
              Order: {treeVisited.length ? treeVisited.join(' → ') : 'start at root (1)'}
            </p>
          </div>
        );
      }

      case 'bfs_path': {
        const last = bfsPath[bfsPath.length - 1];
        const [lr, lc] = last.split(',').map(Number);
        return (
          <div className="space-y-4">
            <div className="mx-auto grid max-w-md grid-cols-5 gap-2">
              {Array.from({ length: 4 }).map((_, r) =>
                Array.from({ length: 5 }).map((__, c) => {
                  const key = `${r},${c}`;
                  const isWall = bfsWalls.has(key);
                  const isStart = key === '0,0';
                  const isGoal = key === bfsGoal;
                  const onPath = bfsPath.includes(key);
                  const isAdj = Math.abs(r - lr) + Math.abs(c - lc) === 1;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={solved || isWall || onPath}
                      onClick={() => {
                        if (!isAdj) {
                          nudge('Move one orthogonal step (up, down, left, or right) from your current tile.');
                          return;
                        }
                        const next = [...bfsPath, key];
                        setBfsPath(next);
                        audioEngine.playGreet();
                        if (key === bfsGoal) {
                          if (next.length - 1 <= 7) {
                            complete(`Shortest BFS path reached Santa’s Cottage in ${next.length - 1} steps!`);
                          } else {
                            nudge(`Reached Santa in ${next.length - 1} hops — shortest is 7! Undo or Reset for a shorter route.`);
                          }
                        } else {
                          const hasMove = [
                            [r - 1, c],
                            [r + 1, c],
                            [r, c - 1],
                            [r, c + 1],
                          ].some(
                            ([nr, nc]) =>
                              nr >= 0 &&
                              nr < 4 &&
                              nc >= 0 &&
                              nc < 5 &&
                              !bfsWalls.has(`${nr},${nc}`) &&
                              !next.includes(`${nr},${nc}`)
                          );
                          if (!hasMove) {
                            nudge('No open tiles left from here — tap Reset to trace a shorter BFS route.');
                          }
                        }
                      }}
                      className={`flex h-12 items-center justify-center rounded-md border font-mono-num text-xs font-semibold transition-colors ${
                        isWall
                          ? 'cursor-not-allowed border-white/5 bg-[#334155]/60 text-white/35'
                          : isGoal
                            ? 'border-[#E6BF6A] bg-[#B91C1C] text-[#FAF6EE]'
                            : onPath
                              ? 'border-[#3B9E78] bg-[#16513E] text-[#FAF6EE]'
                              : isAdj
                                ? 'border-[#E6BF6A]/50 bg-[#0D2E29] text-[#E6BF6A] hover:bg-[#14473C]'
                                : 'border-white/10 bg-[#091B18] text-white/40'
                      }`}
                    >
                      {isStart ? 'S' : isGoal ? 'G' : isWall ? '✕' : onPath ? '•' : ''}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <p className="text-center text-xs text-[#F4F7FA]/65">
                Hops taken: <span className="font-mono-num text-[#E6BF6A]">{bfsPath.length - 1}</span> (shortest = 7)
              </p>
              <button
                type="button"
                disabled={solved || bfsPath.length <= 1}
                onClick={() => {
                  setBfsPath((prev) => prev.slice(0, -1));
                  setFeedback({ kind: 'idle', text: '' });
                }}
                className="rounded-md border border-white/20 bg-[#091B18] px-2.5 py-1 text-[11px] font-medium text-[#FAF6EE] hover:bg-[#133A34] disabled:opacity-35"
              >
                Undo Step
              </button>
            </div>
          </div>
        );
      }

      case 'priority_heap':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-3">
              {heapRemaining.map((val) => {
                const origIdx = dsa.values.indexOf(val);
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={solved}
                    onClick={() => {
                      const maxVal = Math.max(...heapRemaining);
                      if (val !== maxVal) {
                        nudge(`Extract max urgency first! Highest remaining priority is ${maxVal}.`);
                        return;
                      }
                      const nextRem = heapRemaining.filter((x) => x !== val);
                      const nextLoaded = [...heapLoaded, val];
                      setHeapRemaining(nextRem);
                      setHeapLoaded(nextLoaded);
                      audioEngine.playCollect(true);
                      if (nextRem.length === 0) {
                        complete('Grand Sleigh loaded in Max-Priority order! Ready for takeoff!');
                      } else {
                        setFeedback({ kind: 'idle', text: `Loaded priority ${val} (${dsa.labels?.[origIdx]}).` });
                      }
                    }}
                    className="flex flex-col items-center rounded-lg border border-[#E6BF6A]/50 bg-[#091B18] px-4 py-3 text-center transition-colors hover:bg-[#164A3D]"
                  >
                    <span className="font-mono-num text-xl font-bold text-[#E6BF6A]">{val}</span>
                    <span className="mt-1 text-xs text-[#F4F7FA]/75">{dsa.labels?.[origIdx]}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-center font-mono-num text-xs text-[#F4F7FA]/65">
              Sleigh manifest: {heapLoaded.length ? heapLoaded.join(' → ') : 'empty'}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040E0C]/85 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#D4A853]/35 bg-[#0B2220] text-[#FAF6EE]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-xs text-[#E6BF6A]">
              <span className="font-mono-num">Level {String(levelId).padStart(2, '0')}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{dsa.topicLabel}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono-num">{dsa.complexity}</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#FAF6EE]">{dsa.stationName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close station"
            className="rounded-md p-1.5 text-[#F4F7FA]/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Activity Body */}
        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-[#F4F7FA]/90">{dsa.prompt}</p>

          <div className="rounded-lg border border-white/10 bg-[#071614]/65 p-5">{renderChallengeBody()}</div>

          {showHint && (
            <div className="rounded-md border border-[#E6BF6A]/35 bg-[#123330] px-4 py-2.5 text-xs text-[#FAF6EE]">
              <strong>Hint:</strong> {dsa.hint}
            </div>
          )}

          {feedback.text && (
            <div
              className={`flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-medium ${
                feedback.kind === 'ok'
                  ? 'border-[#3B9E78] bg-[#134436] text-[#FAF6EE]'
                  : feedback.kind === 'err'
                    ? 'border-[#DC2626]/70 bg-[#5A1818]/70 text-[#FAF6EE]'
                    : 'border-white/15 bg-[#091B18] text-[#F4F7FA]/85'
              }`}
            >
              {feedback.kind === 'ok' && <Check className="h-4 w-4 text-[#E6BF6A]" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#091B18] px-3 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#E6BF6A]" />
                {showHint ? 'Hide hint' : 'Show hint'}
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#091B18] px-3 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#133A34]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#F4F7FA]/75 hover:bg-white/10 hover:text-white"
            >
              Return to village
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
