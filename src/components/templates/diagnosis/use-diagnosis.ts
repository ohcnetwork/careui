import * as React from "react";
import { toast } from "sonner";

import {
  type ClinicalStatus,
  type Coding,
  type DiagnosisEntry,
  type DiagnosisHistoryEntry,
  type Severity,
  type VerificationStatus,
  createId,
  daysBetween,
  END_DATE_QUESTION,
  formatDuration,
  formatLongDate,
  isEndedStatus,
  STATUS_BY_VALUE,
  toISODate,
  today,
  VERIFICATION_BY_VALUE,
} from "./model";

/** Values hidden by a later choice, kept in case that choice was a mis-click. */
interface Remembered {
  abatementDate?: string;
  clinicalStatus?: ClinicalStatus;
  severity?: Severity;
}

interface RemovedEntry {
  entry: DiagnosisEntry;
  index: number;
  until: number;
}

const UNDO_MS = 6000;

export interface AddResult {
  id: string;
  duplicate: boolean;
}

export interface DiagnosisController {
  update: (id: string, patch: Partial<DiagnosisEntry>) => void;
  /** Ended statuses need the end date in the same call. */
  setStatus: (id: string, status: ClinicalStatus, endDate?: string) => void;
  setVerification: (id: string, verification: VerificationStatus) => void;
  setSeverity: (id: string, severity: Severity | undefined) => void;
  setOnset: (id: string, onsetDate: string) => void;
  add: (coding: Coding) => AddResult;
  addFromHistory: (entry: DiagnosisHistoryEntry) => AddResult;
  remove: (id: string) => void;
  undoRemove: () => boolean;
  canUndo: () => boolean;
  rememberedEndDate: (id: string) => string | undefined;
  announce: (message: string) => void;
  /** Lets a layout move focus after a remove (old index) or an undo (id). */
  listen: (listeners: FocusListeners) => () => void;
}

export interface FocusListeners {
  onRemove: (index: number) => void;
  onRestore: (id: string) => void;
}

export function useDiagnosisController({
  value,
  onChange,
  defaultVerification = "confirmed",
}: {
  value: DiagnosisEntry[];
  onChange: (next: DiagnosisEntry[]) => void;
  defaultVerification?: VerificationStatus;
}) {
  const valueRef = React.useRef(value);
  const onChangeRef = React.useRef(onChange);
  const defaultVerificationRef = React.useRef(defaultVerification);
  React.useLayoutEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
    defaultVerificationRef.current = defaultVerification;
  });

  const memoryRef = React.useRef(new Map<string, Remembered>());
  const removedRef = React.useRef<RemovedEntry | null>(null);
  const listenersRef = React.useRef<FocusListeners | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const controller = React.useMemo<DiagnosisController>(() => {
    // Keep the ref current so two edits in one tick both land.
    const commit = (next: DiagnosisEntry[]) => {
      valueRef.current = next;
      onChangeRef.current(next);
    };
    const get = (id: string) => valueRef.current.find((e) => e.id === id);
    const replace = (
      id: string,
      update: (entry: DiagnosisEntry) => DiagnosisEntry
    ) => commit(valueRef.current.map((e) => (e.id === id ? update(e) : e)));
    const remember = (id: string, patch: Remembered) =>
      memoryRef.current.set(id, { ...memoryRef.current.get(id), ...patch });

    const announce = (message: string) => {
      setAnnouncement("");
      requestAnimationFrame(() => setAnnouncement(message));
    };

    const add = (entry: DiagnosisEntry): AddResult => {
      const existing = valueRef.current.find(
        (e) => e.code.code === entry.code.code
      );
      if (existing) {
        announce(`${existing.code.display} is already in the list.`);
        return { id: existing.id, duplicate: true };
      }
      commit([...valueRef.current, entry]);
      announce(`Added ${entry.code.display}.`);
      return { id: entry.id, duplicate: false };
    };

    const undoRemove = () => {
      const removed = removedRef.current;
      if (!removed || removed.until < Date.now()) return false;
      removedRef.current = null;
      const next = [...valueRef.current];
      next.splice(Math.min(removed.index, next.length), 0, removed.entry);
      commit(next);
      toast.dismiss(`diagnosis-removed-${removed.entry.id}`);
      announce(`Restored ${removed.entry.code.display}.`);
      listenersRef.current?.onRestore(removed.entry.id);
      return true;
    };

    return {
      announce,
      listen: (listeners) => {
        listenersRef.current = listeners;
        return () => {
          if (listenersRef.current === listeners) listenersRef.current = null;
        };
      },
      update: (id, patch) => replace(id, (e) => ({ ...e, ...patch })),
      setOnset: (id, onsetDate) => replace(id, (e) => ({ ...e, onsetDate })),
      setSeverity: (id, severity) => {
        replace(id, (e) => ({ ...e, severity }));
        announce(severity ? `Severity ${severity}` : "Severity cleared");
      },
      setStatus: (id, status, endDate) => {
        const entry = get(id);
        if (!entry) return;
        const label = STATUS_BY_VALUE.get(status)?.label ?? status;
        if (isEndedStatus(status)) {
          const abatementDate = endDate ?? entry.abatementDate;
          if (!abatementDate) return;
          memoryRef.current.delete(id);
          replace(id, (e) => ({ ...e, clinicalStatus: status, abatementDate }));
          const days = daysBetween(entry.onsetDate, abatementDate);
          announce(
            `Status ${label}, ${END_DATE_QUESTION[status].toLowerCase()} ${formatLongDate(abatementDate)}${
              days >= 0 ? `, lasted ${formatDuration(days)}` : ""
            }`
          );
          return;
        }
        if (entry.abatementDate) {
          remember(id, { abatementDate: entry.abatementDate });
        }
        replace(id, (e) => {
          const next = { ...e, clinicalStatus: status };
          delete next.abatementDate;
          return next;
        });
        announce(`Status ${label}`);
      },
      setVerification: (id, verification) => {
        const entry = get(id);
        if (!entry) return;
        const label = VERIFICATION_BY_VALUE.get(verification)?.label;
        if (verification === "entered-in-error") {
          // FHIR forbids clinicalStatus on a record entered in error.
          remember(id, {
            clinicalStatus: entry.clinicalStatus,
            severity: entry.severity,
          });
          replace(id, (e) => {
            const next = { ...e, verificationStatus: verification };
            delete next.clinicalStatus;
            delete next.severity;
            return next;
          });
          announce(`${entry.code.display} marked as entered in error.`);
          return;
        }
        if (entry.verificationStatus === "entered-in-error") {
          const memory = memoryRef.current.get(id);
          let clinicalStatus = memory?.clinicalStatus ?? "active";
          // An ended status can't come back without its end date.
          if (isEndedStatus(clinicalStatus) && !entry.abatementDate) {
            clinicalStatus = "active";
          }
          replace(id, (e) => ({
            ...e,
            verificationStatus: verification,
            clinicalStatus,
            severity: memory?.severity,
          }));
        } else {
          replace(id, (e) => ({ ...e, verificationStatus: verification }));
        }
        announce(`Verification ${label}`);
      },
      add: (coding) =>
        add({
          id: createId(),
          code: coding,
          existing: false,
          onsetDate: toISODate(today()),
          clinicalStatus: "active",
          verificationStatus: defaultVerificationRef.current,
          bodySites: [],
        }),
      addFromHistory: (history) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { encounterLabel, ...rest } = history;
        return add({
          ...rest,
          id: createId(),
          existing: true,
          // Added from history: a new record here, so it can be removed.
          saved: false,
          bodySites: [...history.bodySites],
          note: undefined,
        });
      },
      remove: (id) => {
        const index = valueRef.current.findIndex((e) => e.id === id);
        if (index < 0) return;
        const entry = valueRef.current[index];
        removedRef.current = { entry, index, until: Date.now() + UNDO_MS };
        commit(valueRef.current.filter((e) => e.id !== id));
        listenersRef.current?.onRemove(index);
        toast(`Removed ${entry.code.display}`, {
          id: `diagnosis-removed-${entry.id}`,
          duration: UNDO_MS,
          action: { label: "Undo", onClick: () => undoRemove() },
        });
        announce(`Removed ${entry.code.display}. Undo is available.`);
      },
      undoRemove,
      canUndo: () =>
        !!removedRef.current && removedRef.current.until >= Date.now(),
      rememberedEndDate: (id) => memoryRef.current.get(id)?.abatementDate,
    };
  }, []);

  return { controller, announcement };
}

/** Runs the host's search, which may be sync or async, ignoring stale replies. */
// ─── Favourites ──────────────────────────────────────────────────────────────

export interface Favourites {
  list: Coding[];
  has: (code: string) => boolean;
  /** Stars or unstars, announces it, and returns the new state. */
  toggle: (coding: Coding) => boolean;
  /** Screen-reader text for the last change. */
  announcement: string;
}

/** Starred diagnoses, shared by the desktop and mobile searches. */
export function useFavourites(
  initial: Coding[] = [],
  onChange?: (favourites: Coding[]) => void
): Favourites {
  const [list, setList] = React.useState(initial);
  const [announcement, setAnnouncement] = React.useState("");
  const codes = React.useMemo(() => new Set(list.map((c) => c.code)), [list]);
  const toggle = (coding: Coding) => {
    const starred = !codes.has(coding.code);
    const next = starred
      ? [...list, coding]
      : list.filter((c) => c.code !== coding.code);
    setList(next);
    onChange?.(next);
    setAnnouncement(
      `${starred ? "Added" : "Removed"} ${coding.display} ${starred ? "to" : "from"} favourites.`
    );
    return starred;
  };
  return { list, has: (code) => codes.has(code), toggle, announcement };
}

export function useDiagnosisSearch(
  query: string,
  searchDiagnoses: (query: string) => Promise<Coding[]> | Coding[]
) {
  const [state, setState] = React.useState<{
    query: string;
    results: Coding[];
  }>({ query: "", results: [] });
  const trimmed = query.trim();

  React.useEffect(() => {
    if (!trimmed) return;
    let cancelled = false;
    Promise.resolve(searchDiagnoses(trimmed)).then(
      (results) => {
        if (!cancelled) setState({ query: trimmed, results });
      },
      () => {
        if (!cancelled) setState({ query: trimmed, results: [] });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [trimmed, searchDiagnoses]);

  return {
    results: trimmed && state.query === trimmed ? state.results : [],
    loading: !!trimmed && state.query !== trimmed,
  };
}

/** True when the event target is somewhere people type. */
export function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      !!target.closest(
        "input:not([type='checkbox']):not([type='radio']), textarea, select"
      ))
  );
}

export function primaryModifierLabel() {
  return typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/.test(navigator.platform)
    ? "⌘"
    : "Ctrl";
}

/**
 * While `active`, a list keeps its tallest height: a list that shrank with
 * fewer results would let its popup flip above, below or beside its field as
 * you type. A smaller window starts the hold again from what fits.
 */
export function useHoldTallest(
  ref: React.RefObject<HTMLElement | null>,
  active: boolean
) {
  React.useLayoutEffect(() => {
    const list = ref.current;
    if (!list || !active) return;
    let tallest = 0;
    const hold = () => {
      const height = list.offsetHeight;
      if (height <= tallest) return;
      tallest = height;
      list.style.minHeight = `${height}px`;
    };
    hold();
    // The list grows inside the popup without a render here.
    const observer = new ResizeObserver(hold);
    observer.observe(list);
    const release = () => {
      tallest = 0;
      list.style.minHeight = "";
      hold();
    };
    window.addEventListener("resize", release);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", release);
      list.style.minHeight = "";
    };
  }, [ref, active]);
}

/**
 * Whether someone is typing in a field outside `bar` on a touch screen: the
 * on-screen keyboard is up, and a bar stuck to the bottom would cover the
 * field (a note at the end of the list). A field in a dialog or popup is
 * above the page, which stays as it is.
 */
export function useTypingElsewhere(bar: React.RefObject<HTMLElement | null>) {
  const [typing, setTyping] = React.useState(false);
  React.useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)");
    const update = () => {
      const field = document.activeElement;
      setTyping(
        touch.matches &&
          field instanceof HTMLElement &&
          (field.isContentEditable ||
            field instanceof HTMLTextAreaElement ||
            (field instanceof HTMLInputElement &&
              !/^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/.test(
                field.type
              ))) &&
          !bar.current?.contains(field) &&
          !field.closest(
            '[role="dialog"], [data-slot="popover-content"], [data-slot="combobox-content"]'
          )
      );
    };
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, [bar]);
  return typing;
}
