// Form draft restoration — reopen a form after an accidental close and pick
// up where you left off.
//
// Values are persisted to localStorage (via the storage module) under a
// namespaced key, debounced while typing, and cleared on successful submit.
// Files/Blobs can't be serialised and are dropped; a `Discard draft` button
// on the banner clears the saved copy without touching the current fields.
import { useCallback, useEffect, useRef, useState } from "react";

import { createDraft } from "@/services/lib/storage";

const PERSIST_DELAY_MS = 400;

// Drop File/Blob values (JSON-serialisation can't round-trip them).
export function serializeDraft(value) {
  if (value instanceof File || value instanceof Blob) return undefined;
  if (Array.isArray(value)) {
    const out = value.map(serializeDraft).filter((v) => v !== undefined);
    return out;
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const serialized = serializeDraft(v);
      if (serialized !== undefined) out[k] = serialized;
    }
    return out;
  }
  return value;
}

/**
 * `key` is a stable per-form name (e.g. "tenderFormValues").
 *
 *   const draft = useFormDraft("tenderFormValues");
 *   const restored = draft.restore();          // saved values or null
 *   draft.persist(values);                     // debounced save while editing
 *   draft.clear();                             // on successful submit
 *   draft.restored / draft.hasDraft            // for the banner
 */
export function useFormDraft(key) {
  const draftRef = useRef(null);
  if (draftRef.current === null) draftRef.current = createDraft(key);
  const draft = draftRef.current;

  const timerRef = useRef(null);
  const [restored, setRestored] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    const saved = draft.load();
    setHasDraft(Boolean(saved && Object.keys(saved).length > 0));
  }, [draft]);

  const restore = useCallback(() => {
    const saved = draft.load();
    if (!saved || Object.keys(saved).length === 0) return null;
    setRestored(true);
    return saved;
  }, [draft]);

  const persist = useCallback(
    (values) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        draft.save(serializeDraft(values));
        setHasDraft(true);
      }, PERSIST_DELAY_MS);
    },
    [draft],
  );

  const clear = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    draft.clear();
    setRestored(false);
    setHasDraft(false);
  }, [draft]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return { restored, hasDraft, restore, persist, clear };
}
