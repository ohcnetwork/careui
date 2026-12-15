import {
  differenceInCalendarDays,
  format,
  parseISO,
  startOfDay,
  subDays,
  subMonths,
  subWeeks,
  subYears,
} from "date-fns";

import type { IndicatorTone } from "@/components/ui/indicator";

// ─── Types (aligned with FHIR R4/R5 Condition) ───────────────────────────────

export type ClinicalStatus =
  | "active"
  | "recurrence"
  | "relapse"
  | "inactive"
  | "remission"
  | "resolved";

export type VerificationStatus =
  | "unconfirmed"
  | "provisional"
  | "differential"
  | "confirmed"
  | "refuted"
  | "entered-in-error";

export type Severity = "mild" | "moderate" | "severe";

/** A coded concept, e.g. an ICD-10 code. */
export interface Coding {
  system?: string;
  code: string;
  display: string;
}

export interface DiagnosisEntry {
  id: string;
  /** Condition.code */
  code: Coding;
  /** Carried over from an earlier encounter. Its onset is read-only. */
  existing: boolean;
  /**
   * Already saved as a record, so it can't be removed, only marked entered in
   * error. A diagnosis added from history is `existing` but not yet saved.
   */
  saved?: boolean;
  /** ISO date (yyyy-MM-dd). Condition.onsetDateTime */
  onsetDate: string;
  /** Absent when verificationStatus is entered-in-error. */
  clinicalStatus?: ClinicalStatus;
  /** Condition.abatementDateTime. Required when the status has ended. */
  abatementDate?: string;
  severity?: Severity;
  verificationStatus: VerificationStatus;
  /** Condition.bodySite 0..* */
  bodySites: Coding[];
  /** Condition.note */
  note?: string;
}

export type DiagnosisHistoryEntry = DiagnosisEntry & { encounterLabel: string };

export interface DiagnosisProps {
  value: DiagnosisEntry[];
  onChange: (next: DiagnosisEntry[]) => void;
  /** Mobile primary action. Desktop leaves saving to the host page. */
  onSave?: (entries: DiagnosisEntry[]) => void | Promise<void>;
  /** Mobile header back chevron, e.g. back to the encounter. */
  onBack?: () => void;
  searchDiagnoses: (query: string) => Promise<Coding[]> | Coding[];
  /** Starting favourites. Starring in the search changes the list. */
  favourites?: Coding[];
  /** Called with the new list whenever a diagnosis is starred or unstarred. */
  onFavouritesChange?: (favourites: Coding[]) => void;
  recent?: Coding[];
  /** Past diagnoses for this patient. */
  history?: DiagnosisHistoryEntry[];
  bodySiteOptions: Coding[];
  /** Verification for newly added diagnoses. Defaults to "confirmed". */
  defaultVerification?: VerificationStatus;
  /** Shows the red * and blocks saving while the list is empty. */
  required?: boolean;
  /** Force a layout. "auto" switches at the repo's mobile breakpoint. */
  layout?: "auto" | "desktop" | "mobile";
  className?: string;
}

// ─── Option sets ─────────────────────────────────────────────────────────────

export interface StatusOption {
  value: ClinicalStatus;
  label: string;
  meaning: string;
  ended: boolean;
  /** Tone of the status Indicator, wherever a status is shown. */
  indicatorTone: IndicatorTone;
}

export const STATUS_OPTIONS: StatusOption[] = [
  {
    value: "active",
    label: "Active",
    meaning: "Present and currently being managed",
    ended: false,
    indicatorTone: "primary",
  },
  {
    value: "recurrence",
    label: "Recurrence",
    meaning: "Came back after it had resolved",
    ended: false,
    indicatorTone: "warning",
  },
  {
    value: "relapse",
    label: "Relapse",
    meaning: "Came back after a period of remission",
    ended: false,
    indicatorTone: "destructive",
  },
  {
    value: "inactive",
    label: "Inactive",
    meaning: "Not present now, but may come back",
    ended: true,
    indicatorTone: "neutral",
  },
  {
    value: "remission",
    label: "Remission",
    meaning: "Signs and symptoms gone, may return",
    ended: true,
    indicatorTone: "sky",
  },
  {
    value: "resolved",
    label: "Resolved",
    meaning: "Fully resolved, not expected to return",
    ended: true,
    indicatorTone: "info",
  },
];

export const STATUS_BY_VALUE = new Map(
  STATUS_OPTIONS.map((option) => [option.value, option])
);

export const SEVERITY_OPTIONS: { value: Severity; label: string }[] = [
  { value: "mild", label: "Mild" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
];

export interface VerificationOption {
  value: VerificationStatus;
  label: string;
  meaning: string;
  destructive?: boolean;
}

export const VERIFICATION_OPTIONS: VerificationOption[] = [
  {
    value: "unconfirmed",
    label: "Unconfirmed",
    meaning: "Not enough evidence yet",
  },
  {
    value: "provisional",
    label: "Provisional",
    meaning: "Tentative, still being assessed",
  },
  {
    value: "differential",
    label: "Differential",
    meaning: "One of several being considered",
  },
  {
    value: "confirmed",
    label: "Confirmed",
    meaning: "Enough evidence to be sure",
  },
  { value: "refuted", label: "Refuted", meaning: "Ruled out by evidence" },
  {
    value: "entered-in-error",
    label: "Entered in error",
    meaning: "Recorded by mistake",
    destructive: true,
  },
];

/**
 * The verifications a diagnosis can take. Only a saved one can be marked
 * entered in error; a new one is removed instead.
 */
export function verificationOptionsFor(entry: DiagnosisEntry) {
  return VERIFICATION_OPTIONS.filter(
    (option) =>
      !option.destructive ||
      entry.saved ||
      entry.verificationStatus === option.value
  );
}

export const VERIFICATION_BY_VALUE = new Map(
  VERIFICATION_OPTIONS.map((option) => [option.value, option])
);

export const END_DATE_QUESTION: Record<ClinicalStatus, string> = {
  active: "",
  recurrence: "",
  relapse: "",
  resolved: "Resolved on",
  remission: "In remission since",
  inactive: "Inactive since",
};

export function isEndedStatus(status?: ClinicalStatus) {
  return !!status && !!STATUS_BY_VALUE.get(status)?.ended;
}

export function isEnteredInError(entry: DiagnosisEntry) {
  return entry.verificationStatus === "entered-in-error";
}

// ─── Dates ───────────────────────────────────────────────────────────────────

export function today() {
  return startOfDay(new Date());
}

export function toISODate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function fromISODate(value: string) {
  return startOfDay(parseISO(value));
}

/** "3 Dec 2026" */
export function formatLongDate(value: string | Date) {
  const date = typeof value === "string" ? fromISODate(value) : value;
  return format(date, "d MMM yyyy");
}

/** "3 Dec", with the year only when it isn't this year. */
export function formatShortDate(value: string | Date) {
  const date = typeof value === "string" ? fromISODate(value) : value;
  return date.getFullYear() === today().getFullYear()
    ? format(date, "d MMM")
    : format(date, "d MMM yyyy");
}

export function daysBetween(from: string, to: string) {
  return differenceInCalendarDays(fromISODate(to), fromISODate(from));
}

/** "same day", "1 day", "5 days", "3 weeks", "4 months", "2 years" */
export function formatDuration(days: number) {
  if (days <= 0) return "same day";
  if (days === 1) return "1 day";
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  if (days < 730) {
    const months = Math.round(days / 30.44);
    return months === 1 ? "1 month" : `${months} months`;
  }
  return `${Math.round(days / 365.25)} years`;
}

/** "Today", "Yesterday", "3 days ago", "2 weeks ago" … */
export function formatRelative(value: string) {
  const days = differenceInCalendarDays(today(), fromISODate(value));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 0) return "In the future";
  return `${formatDuration(days)} ago`;
}

export interface DatePreset {
  label: string;
  value: string;
}

export function endDatePresets(): DatePreset[] {
  const t = today();
  return [
    { label: "Today", value: toISODate(t) },
    { label: "Yesterday", value: toISODate(subDays(t, 1)) },
    { label: "3 days ago", value: toISODate(subDays(t, 3)) },
    { label: "1 week ago", value: toISODate(subWeeks(t, 1)) },
    { label: "2 weeks ago", value: toISODate(subWeeks(t, 2)) },
    { label: "1 month ago", value: toISODate(subMonths(t, 1)) },
    { label: "3 months ago", value: toISODate(subMonths(t, 3)) },
  ];
}

export function onsetPresets(): DatePreset[] {
  const t = today();
  return [
    { label: "Today", value: toISODate(t) },
    { label: "Yesterday", value: toISODate(subDays(t, 1)) },
    { label: "3 days ago", value: toISODate(subDays(t, 3)) },
    { label: "1 week ago", value: toISODate(subWeeks(t, 1)) },
    { label: "1 month ago", value: toISODate(subMonths(t, 1)) },
    { label: "6 months ago", value: toISODate(subMonths(t, 6)) },
    { label: "1 year ago", value: toISODate(subYears(t, 1)) },
  ];
}

// ─── Typed dates ─────────────────────────────────────────────────────────────

/** Why a typed text isn't a date (yet). */
export type TypedDateError =
  /** Nothing typed. */
  | "empty"
  /** The start of something that could still become a date ("14/11/", "3 we"). */
  | "incomplete"
  | "unrecognised"
  /** The right shape, but no such day (31/02/2026). */
  | "nonexistent";

export type TypedDateResult = { value: string } | { error: TypedDateError };

const MONTH_NAMES = [
  ["jan", "january"],
  ["feb", "february"],
  ["mar", "march"],
  ["apr", "april"],
  ["may"],
  ["jun", "june"],
  ["jul", "july"],
  ["aug", "august"],
  ["sep", "sept", "september"],
  ["oct", "october"],
  ["nov", "november"],
  ["dec", "december"],
];

const DURATION_UNITS: Record<string, "day" | "week" | "month" | "year"> = {
  d: "day",
  day: "day",
  days: "day",
  w: "week",
  wk: "week",
  wks: "week",
  week: "week",
  weeks: "week",
  m: "month",
  mo: "month",
  mos: "month",
  mon: "month",
  mons: "month",
  month: "month",
  months: "month",
  y: "year",
  yr: "year",
  yrs: "year",
  year: "year",
  years: "year",
};

const unitOf = (word: string) =>
  Object.hasOwn(DURATION_UNITS, word) ? DURATION_UNITS[word] : undefined;
const monthOf = (word: string) => {
  const index = MONTH_NAMES.findIndex((names) => names.includes(word));
  return index < 0 ? undefined : index + 1;
};
const startsAWord = (part: string, words: string[]) =>
  words.some((word) => word.startsWith(part));

/** A two-digit year: the latest year ending in it that isn't in the future. */
function fullYear(text: string, reference: Date) {
  if (text.length === 4) return Number(text);
  const current = reference.getFullYear();
  const year = Math.trunc(current / 100) * 100 + Number(text);
  return year > current ? year - 100 : year;
}

/** The ISO day, or undefined when day, month and year make no such day. */
function calendarDay(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);
  date.setFullYear(year);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? toISODate(date)
    : undefined;
}

/** A complete text read as a day, "nonexistent", or undefined when unread. */
function readDate(text: string, reference: Date): string | null | undefined {
  if (text === "t" || text === "today") return toISODate(reference);
  if (text === "y" || text === "yesterday") {
    return toISODate(subDays(reference, 1));
  }
  const day = (y: number, m: number, d: number) => calendarDay(y, m, d) ?? null;

  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return day(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  // Day first: 14/11/2026, 14-11-26, 14.11
  const numeric = text.match(/^(\d{1,2})([/.-])(\d{1,2})(?:\2(\d{4}|\d{2}))?$/);
  if (numeric) {
    const year = numeric[4]
      ? fullYear(numeric[4], reference)
      : reference.getFullYear();
    return day(year, Number(numeric[3]), Number(numeric[1]));
  }
  // 14112026
  const compact = text.match(/^(\d{2})(\d{2})(\d{4}|\d{2})$/);
  if (compact) {
    return day(
      fullYear(compact[3], reference),
      Number(compact[2]),
      Number(compact[1])
    );
  }
  // 12 Mar 2025, 12th march, 3 Dec
  const named = text.match(
    /^(\d{1,2})(?:st|nd|rd|th)?\s*([a-z]+)\.?(?:,?\s+(\d{4}|\d{2}))?$/
  );
  const month = named && monthOf(named[2]);
  if (named && month) {
    const year = named[3]
      ? fullYear(named[3], reference)
      : reference.getFullYear();
    return day(year, month, Number(named[1]));
  }
  // How long ago: 3d, 2 weeks ago, 6m, 1 yr
  const duration = text.match(/^(\d{1,4})\s*([a-z]+)(?:\s+ago)?$/);
  const unit = duration && unitOf(duration[2]);
  if (duration && unit) {
    const amount = Number(duration[1]);
    const back = {
      day: subDays,
      week: subWeeks,
      month: subMonths,
      year: subYears,
    };
    return toISODate(back[unit](reference, amount));
  }
  return undefined;
}

/** Whether a text could still become a date as more is typed. */
function couldBecomeDate(text: string) {
  if (/^\d{1,8}$/.test(text)) return true;
  if (/^\d{1,2}(?:([/.-])(?:\d{1,2}(?:\1\d{0,3})?)?)?$/.test(text)) return true;
  if (/^\d{4}-(?:\d{1,2}(?:-\d?)?)?$/.test(text)) return true;
  if ("today".startsWith(text) || "yesterday".startsWith(text)) return true;
  if (/^\d{1,2}[snrt]$/.test(text)) return true;
  const words = text.match(
    /^\d{1,4}(?:st|nd|rd|th)?\s*([a-z]*)(?:\s+([a-z]*))?$/
  );
  if (words) {
    const [, word, ago] = words;
    const months = MONTH_NAMES.flat();
    if (ago === undefined) {
      return startsAWord(word, [...Object.keys(DURATION_UNITS), ...months]);
    }
    return !!unitOf(word) && "ago".startsWith(ago);
  }
  const named = text.match(
    /^\d{1,2}(?:st|nd|rd|th)?\s*([a-z]+)\.?,?\s+\d{1,3}$/
  );
  return !!named && !!monthOf(named[1]);
}

/**
 * Reads what a person types into a date field: day-first dates (14/11/2026,
 * 14-11-26, 14/11, 14112026), month names (12 Mar 2025, 3rd December), ISO
 * (2026-12-03), how long ago (3d, 2 weeks ago, 6m, 1 yr) and today /
 * yesterday. A two-digit year is the latest one that isn't in the future.
 */
export function parseDateInput(input: string): TypedDateResult {
  const text = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!text) return { error: "empty" };
  const read = readDate(text, today());
  if (read) return { value: read };
  if (read === null) return { error: "nonexistent" };
  return { error: couldBecomeDate(text) ? "incomplete" : "unrecognised" };
}

/** The ISO day a text reads as, or null. */
export function parseTypedDate(input: string): string | null {
  const result = parseDateInput(input);
  return "value" in result ? result.value : null;
}

/** Why an end date can't be used, or null when it can. */
export function endDateProblem(onsetDate: string, endDate: string) {
  if (endDate > toISODate(today())) return "Can’t be in the future";
  if (endDate < onsetDate) {
    return `Before onset (${formatLongDate(onsetDate)})`;
  }
  return null;
}

export function onsetDateProblem(onsetDate: string) {
  return onsetDate > toISODate(today()) ? "Can’t be in the future" : null;
}

/** The end-date summary shown under the status: "on 3 Dec · 5 days". */
/** "Same day", "Lasted 5 days"; undefined when the end is before onset. */
export function lastedText(onsetDate: string, endDate: string) {
  const days = daysBetween(onsetDate, endDate);
  if (days < 0) return undefined;
  return days === 0 ? "Same day" : `Lasted ${formatDuration(days)}`;
}

export function endDateSummary(entry: DiagnosisEntry) {
  if (!isEndedStatus(entry.clinicalStatus) || !entry.abatementDate) return null;
  const prefix = entry.clinicalStatus === "resolved" ? "on" : "since";
  const days = daysBetween(entry.onsetDate, entry.abatementDate);
  return {
    prefix,
    date: formatShortDate(entry.abatementDate),
    duration: days < 0 ? null : formatDuration(days),
  };
}

// ─── Validation ──────────────────────────────────────────────────────────────

/** Problems that block saving, keyed by entry id. */
export function findIssues(entries: DiagnosisEntry[]) {
  const issues = new Map<string, string>();
  for (const entry of entries) {
    if (isEnteredInError(entry) || !isEndedStatus(entry.clinicalStatus)) {
      continue;
    }
    if (!entry.abatementDate) {
      issues.set(entry.id, "Add an end date");
    } else if (entry.abatementDate < entry.onsetDate) {
      issues.set(
        entry.id,
        `End date is before onset (${formatLongDate(entry.onsetDate)})`
      );
    }
  }
  return issues;
}

// ─── Search helpers ──────────────────────────────────────────────────────────

/** True when every word of the query appears, in any order: "left leg" finds "Structure of left lower leg". */
export function matchesWords(text: string, query: string) {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/**
 * A body site name for tight spaces: drops a leading "Structure of", which
 * many coded terms share, so "Structure of left lower leg" reads "Left lower leg".
 * Lists and screen-reader labels keep the full term.
 */
export function shortSiteLabel(display: string) {
  const short = display.replace(/^structure of (the )?/i, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

export function matchesQuery(coding: Coding, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    coding.display.toLowerCase().includes(q) ||
    coding.code.toLowerCase().startsWith(q)
  );
}

/** Splits text around the first case-insensitive match of the query. */
export function splitMatch(text: string, query: string, prefixOnly = false) {
  const q = query.trim().toLowerCase();
  const index = q ? text.toLowerCase().indexOf(q) : -1;
  if (index < 0 || (prefixOnly && index !== 0)) return null;
  return {
    before: text.slice(0, index),
    match: text.slice(index, index + q.length),
    after: text.slice(index + q.length),
  };
}

export function statusLabel(entry: DiagnosisEntry) {
  if (isEnteredInError(entry)) return "Entered in error";
  return entry.clinicalStatus
    ? (STATUS_BY_VALUE.get(entry.clinicalStatus)?.label ?? "")
    : "No status";
}

/** Accessible description of a diagnosis, used for row names. */
export function describeEntry(entry: DiagnosisEntry) {
  const parts = [entry.code.display, `status ${statusLabel(entry)}`];
  const end = endDateSummary(entry);
  if (end && !isEnteredInError(entry)) parts.push(`${end.prefix} ${end.date}`);
  if (entry.severity) parts.push(`${entry.severity} severity`);
  parts.push(VERIFICATION_BY_VALUE.get(entry.verificationStatus)?.label ?? "");
  if (entry.note?.trim()) parts.push("has a note");
  return parts.filter(Boolean).join(", ");
}

/** "Active · since 14 Mar 2024", "Resolved · 20 Aug 2025, on 29 Aug 2025" */
export function historyStatusText(entry: DiagnosisEntry) {
  const status = entry.clinicalStatus
    ? STATUS_BY_VALUE.get(entry.clinicalStatus)?.label
    : "No status";
  const end = endDateSummary(entry);
  return end
    ? `${status} ${end.prefix} ${end.date}`
    : `${status} · since ${formatShortDate(entry.onsetDate)}`;
}

let idCounter = 0;
export function createId() {
  idCounter += 1;
  return `dx-${Date.now().toString(36)}-${idCounter}`;
}
