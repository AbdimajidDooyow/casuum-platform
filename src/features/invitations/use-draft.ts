import { useEffect, useState, useRef } from "react";
import { settings, type Snapshot } from "./document";
import { findTemplate } from "./catalog";
import { saveInvitation } from "./save";
type Status = "draft" | "published" | "failed" | "conflict" | "saving" | null;

export function useDraft(
  initial: Snapshot,
  id: string,
  user: string,
  revision: number,
  editable: boolean,
  paused: string[],
) {
  const [current, set] = useState(initial);
  const [past, back] = useState<Snapshot[]>([]),
    [future, forward] = useState<Snapshot[]>([]);
  const [pending, busy] = useState(false),
    [status, report] = useState<Status>(null);
  const [recovery, offer] = useState<Snapshot | null>(null);
  const saved = useRef(JSON.stringify(initial)),
    expected = useRef(revision);
  const queue = useRef(Promise.resolve()),
    sequence = useRef(0);
  const key = "casuum.studio.2." + user + "." + id;
  const signature = JSON.stringify(current);
  const manual = useRef(0);
  useEffect(() => {
    if (!editable) return;
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      const entry = JSON.parse(raw),
        design = settings.safeParse(entry.design);
      if (design.success && findTemplate(entry.key) && raw !== saved.current) {
        const snapshot = { key: entry.key, design: design.data };
        queueMicrotask(() => offer(snapshot));
      }
    } catch {
      /* Storage may be blocked. Cloud saves still work. */
    }
  }, [key, editable]);
  function clear() {
    try {
      sessionStorage.removeItem(key);
    } catch {}
    offer(null);
  }
  function commit(next: Snapshot) {
    if (!editable || pending) return;
    sequence.current++;
    back((p) => [...p.slice(-59), current]);
    forward([]);
    set(next);
    report(null);
  }
  function step(redo = false) {
    const stack = redo ? future : past;
    if (!stack.length || pending) return;
    sequence.current++;
    (redo ? back : forward)((s) => [...s, current]);
    (redo ? forward : back)((s) => s.slice(0, -1));
    set(stack[stack.length - 1]);
    report(null);
  }
  const disabled = !editable || paused.includes(current.key);
  function persist(snapshot: Snapshot, stamp: number, publish: boolean) {
    const value = JSON.stringify(snapshot);
    queue.current = queue.current.then(async () => {
      if (stamp !== sequence.current) return;
      report("saving");
      try {
        const result = await saveInvitation(
          id,
          snapshot.key,
          snapshot.design,
          publish,
          expected.current,
        );
        if (result !== null && result > 0) {
          expected.current = result;
          saved.current = value;
          if (stamp === sequence.current) {
            clear();
            report(publish ? "published" : "draft");
          }
        } else if (stamp === sequence.current) report(result === -1 ? "conflict" : "failed");
      } catch {
        if (stamp === sequence.current) report("failed");
      }
    });
    return queue.current;
  }
  useEffect(() => {
    if (!editable || recovery || pending) return;
    const stamp = sequence.current;
    if (!stamp || manual.current === stamp) return;
    try {
      sessionStorage.setItem(key, signature);
    } catch {}
    if (disabled) return;
    const timer = setTimeout(() => {
      // Wait for an older save even when undo returns to the last acknowledged version.
      void queue.current.then(() => {
        if (sequence.current !== stamp) return;
        if (signature === saved.current) {
          clear();
          report("draft");
          return;
        }
        void persist(current, stamp, false);
      });
    }, 850);
    return () => clearTimeout(timer);
    // persist uses only the event id, stable setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, key, current, editable, disabled, pending, recovery]);
  async function save(publish: boolean) {
    if (disabled || pending) return;
    busy(true);
    manual.current = ++sequence.current;
    await persist(current, manual.current, publish);
    busy(false);
  }
  return {
    current,
    commit,
    step,
    canUndo: !!past.length,
    canRedo: !!future.length,
    pending,
    busy,
    status,
    report,
    recovery,
    clear,
    save,
    disabled,
  };
}
