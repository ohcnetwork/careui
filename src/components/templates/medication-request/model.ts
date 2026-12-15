import * as React from "react";
import { format, isSameDay, isSameMonth } from "date-fns";
import {
  CircleDot,
  Package,
  Pill,
  PillBottle,
  Salad,
  ShieldPlus,
  Syringe,
} from "lucide-react";

import { randomId } from "@/lib/random-id";

// ─── Data ─────────────────────────────────────────────────────────────────────

export interface DoseLine {
  id: string;
  dosage: string;
  schedule: string | null;
  duration: string | null;
  instructions: string[];
  route: string;
  site: string | null;
  method: string | null;
  asNeeded: boolean;
  /** Reason for SOS: one choice, as FHIR's as_needed_for holds one. */
  prnReason: string | null;
}

export interface MedicationRequest {
  id: string;
  medicine: string;
  doses: DoseLine[];
  note: string;
  intent: string;
  authoredOn: string;
  requester: string | null;
}

export interface MedicationOptionsTarget {
  medicationId: string;
  doseId: string;
}

export interface DuplicateMedicationNotice {
  medicationId: string;
  token: string;
  visible: boolean;
}

export interface VaccinationRequest {
  id: string;
  vaccine: string;
  dose: string;
  doseAmount: string;
  route: string;
  site: string;
  plannedDate: string;
  indication: string;
}

export const SCHEDULES = [
  { value: "1-0-1", description: "Twice a day" },
  { value: "1-1-1", description: "Thrice a day" },
  { value: "1-0-0", description: "Morning only" },
  { value: "0-0-1", description: "Night only" },
  { value: "0-1-0", description: "Noon only" },
  { value: "1-1-0", description: "Morning & Noon" },
  { value: "0-1-1", description: "Noon & Night" },
  { value: "1-1-1-1", description: "Four times a day" },
  { value: "SOS", description: "As needed" },
  { value: "STAT", description: "Immediately" },
  { value: "QD", description: "Once a day" },
  { value: "QOD", description: "Alternate days" },
  { value: "Q6H", description: "Every 6 hours" },
  { value: "Q8H", description: "Every 8 hours" },
  { value: "Q12H", description: "Every 12 hours" },
  { value: "BED", description: "0-0-1" },
  { value: "WK", description: "Weekly" },
];

export const SCHEDULE_VALUES = SCHEDULES.map((schedule) => schedule.value);
export const SCHEDULE_DESCRIPTIONS = new Map(
  SCHEDULES.map((schedule) => [schedule.value, schedule.description])
);

export const PRN_SCHEDULE = "SOS";

/** A morning-noon-night pattern: "1-0-1", "1/2-0-1", "1-1-1-1". */
const MAN_FULL = /^\d+(?:\/\d+)?(-\d+(?:\/\d+)?){1,3}$/;
const MAN_PRESETS = SCHEDULES.filter((schedule) =>
  MAN_FULL.test(schedule.value)
);
/** Amounts a pattern's slots take, as completions are generated. */
const COMMON_SLOT_VALUES = ["0", "1/4", "1/3", "1/2", "1", "2"];

/**
 * Morning-noon-night completions for what was typed: "1" → 1-0-0, 1-0-1 …;
 * "1-1" → 1-1-0, 1-1-1 first (the slot typed in full ranks before the
 * fractions it starts), "1/2-" → 1/2-0-0 ….
 */
function manSuggestions(input: string): string[] {
  const typed = input.trim();
  if (!typed) return MAN_PRESETS.map((preset) => preset.value);
  if (!/^[\d/]+(-[\d/]*)*-?$/.test(typed)) return [];
  const endsWithDash = typed.endsWith("-");
  const parts = typed.split("-").filter(Boolean);
  const partialLast = endsWithDash ? "" : (parts.at(-1) ?? "");
  const completed = endsWithDash ? parts : parts.slice(0, -1);
  const prefix = completed.join("-");
  const rank = (slot: string) =>
    slot === partialLast ? 0 : slot.includes("/") ? 2 : 1;
  const slots = [
    ...new Set([...COMMON_SLOT_VALUES, ...completed.filter(Boolean)]),
  ].sort((a, b) => rank(a) - rank(b));
  const startingWith = partialLast
    ? slots.filter((slot) => slot.startsWith(partialLast))
    : slots;
  const out: string[] = [];
  const add = (candidate: string) => {
    if (MAN_FULL.test(candidate) && !out.includes(candidate)) {
      out.push(candidate);
    }
  };
  if (parts.length === 1 && !endsWithDash) {
    const [first] = parts;
    for (const mid of ["0", "1", first]) {
      for (const last of ["0", "1", first]) add(`${first}-${mid}-${last}`);
    }
    add(`${first}-${first}-${first}-${first}`);
  } else if (completed.length === 1) {
    for (const mid of startingWith) {
      for (const last of ["0", "1", completed[0]]) {
        add(`${completed[0]}-${mid}-${last}`);
      }
    }
  } else if (completed.length === 2) {
    for (const last of startingWith) add(`${prefix}-${last}`);
    for (const last of startingWith) {
      for (const fourth of ["0", "1"]) add(`${prefix}-${last}-${fourth}`);
    }
  } else if (completed.length === 3) {
    if (!endsWithDash && !partialLast) add(prefix);
    for (const fourth of startingWith) add(`${prefix}-${fourth}`);
  } else if (completed.length === 4) {
    add(prefix);
  }
  return out;
}

/**
 * The frequencies to list for what was typed: morning-noon-night patterns
 * (generated, so "1/2-0-1" can be picked), SOS and STAT, then the timing
 * codes ("Q6H"); a typed pattern that isn't listed is offered as typed. The
 * current value comes last, so what was typed ranks first and Enter takes it.
 */
export function frequencyOptions(query: string, current?: string | null) {
  const typed = query.trim();
  const search = typed.toLowerCase();
  const out: string[] = [];
  const add = (value: string) => {
    if (!out.includes(value)) out.push(value);
  };
  manSuggestions(typed).forEach(add);
  for (const code of ["SOS", "STAT"]) {
    if (!search || code.toLowerCase().startsWith(search)) add(code);
  }
  for (const { value, description } of SCHEDULES) {
    if (MAN_FULL.test(value) || value === "SOS" || value === "STAT") continue;
    if (
      !search ||
      value.toLowerCase().startsWith(search) ||
      description.toLowerCase().includes(search)
    ) {
      add(value);
    }
  }
  if (search) {
    // "twice", "night": a pattern found by what it means.
    for (const { value, description } of MAN_PRESETS) {
      if (description.toLowerCase().includes(search)) add(value);
    }
  }
  if (MAN_FULL.test(typed)) add(typed);
  if (current) add(current);
  return out;
}

export function getPrimaryShortcutModifier(): "Meta" | "Control" {
  if (typeof navigator === "undefined") return "Control";
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform) ? "Meta" : "Control";
}

export const PRN_REASONS = [
  "Chronic nontraumatic intracranial subdural haematoma",
  "Adenosine deaminase 2 deficiency",
  "Malignant melanoma of skin of left wrist",
  "Small bowel enteroscopy normal",
  "Renal scarring due to vesicoureteral reflux",
  "Venous ulcer of toe of left foot",
  "Acquired arteriovenous malformation of vascular structure of gastrointestinal tract",
  "Chronic respiratory failure due to obstructive sleep apnoea",
  "Venous ulcer of left ankle",
  "Pain",
  "Fever",
  "Nausea and vomiting",
  "Breathlessness",
  "Anxiety",
  "Insomnia",
];

export const DEFAULT_FAVORITE_PRN_REASONS = [
  "Pain",
  "Fever",
  "Nausea and vomiting",
];

export const DURATIONS = [
  "3 days",
  "5 days",
  "7 days",
  "10 days",
  "14 days",
  "1 month",
];

// ─── Durations ───────────────────────────────────────────────────────────────

/** Units a plain duration is counted in, days first: "5 days", "2 weeks". */
export const DURATION_UNITS = ["day", "hour", "week", "month", "year"];

/** Units a range of the order is counted in: "Hour 1–6" … "Month 1–3". */
export const RANGE_UNITS = ["hour", "day", "week", "month"] as const;
export type RangeUnit = (typeof RANGE_UNITS)[number];

/**
 * What a duration field holds, read from its label: a plain duration ("5
 * days"), a range of the order's days ("Day 4–6", "Week 1–2"), or fixed
 * dates ("9–11 Dec").
 */
export type DurationBounds =
  | { type: "duration"; amount: number; unit: string }
  | { type: "range"; low: number; high: number; unit: RangeUnit }
  | { type: "period"; start: Date; end: Date };

const UNIT_WORDS: Record<string, string> = {
  h: "hour",
  hr: "hour",
  hrs: "hour",
  hour: "hour",
  hours: "hour",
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
  month: "month",
  months: "month",
  y: "year",
  yr: "year",
  yrs: "year",
  year: "year",
  years: "year",
};

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

/** "Day", "Week": a range's unit as it heads one. */
export function rangeUnitTitle(unit: string) {
  return unit.charAt(0).toUpperCase() + unit.slice(1);
}

function plural(amount: number, unit: string) {
  return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

/**
 * Fixed dates as the field shows them: "9–11 Dec" in one month, "28 Nov – 2
 * Dec" across months, with the year only when a date isn't this year.
 */
export function formatPeriod(start: Date, end: Date, today = new Date()) {
  const thisYear = today.getFullYear();
  const withYear =
    start.getFullYear() !== thisYear || end.getFullYear() !== thisYear;
  const last = format(end, withYear ? "d MMM yyyy" : "d MMM");
  if (isSameDay(start, end)) return last;
  if (isSameMonth(start, end)) return `${format(start, "d")}–${last}`;
  return start.getFullYear() === end.getFullYear()
    ? `${format(start, "d MMM")} – ${last}`
    : `${format(start, "d MMM yyyy")} – ${last}`;
}

/** The label a duration field shows and stores for `bounds`. */
export function formatBounds(bounds: DurationBounds, today = new Date()) {
  switch (bounds.type) {
    case "duration":
      return plural(bounds.amount, bounds.unit);
    case "range":
      return `${rangeUnitTitle(bounds.unit)} ${bounds.low}–${bounds.high}`;
    case "period": {
      // With the years where the short label would read back as other dates
      // ("5–10 Jan" of this year, read in December, is next January's).
      const { start, end } = bounds;
      const label = formatPeriod(start, end, today);
      const read = parseTypedPeriod(normalise(label), today);
      if (
        read?.type === "period" &&
        isSameDay(read.start, start) &&
        isSameDay(read.end, end)
      ) {
        return label;
      }
      const day = (date: Date) => format(date, "d MMM yyyy");
      return isSameDay(start, end) ? day(start) : `${day(start)} – ${day(end)}`;
    }
  }
}

/** "1-3", "day 4–6", "1 to 3 weeks": a range of the order, days first. */
function parseTypedRange(text: string): DurationBounds[] {
  const match = text.match(
    /^(?:([a-z]+) ?)?(\d+) ?(?:-|–|—|to) ?(\d+) ?([a-z]+)?$/
  );
  if (!match) return [];
  const [, before, lowText, highText, after] = match;
  if (before && after) return [];
  const word = before ?? after;
  // Its own words only: not "constructor" and the like.
  const unit =
    word && Object.hasOwn(UNIT_WORDS, word) ? UNIT_WORDS[word] : undefined;
  if (word && (!unit || unit === "year")) return [];
  const low = Number(lowText);
  const high = Number(highText);
  if (!Number.isSafeInteger(high) || low < 1 || high < low) return [];
  const units: RangeUnit[] = unit
    ? [unit as RangeUnit]
    : ["day", "hour", "week", "month"];
  return units.map((entry) => ({ type: "range", low, high, unit: entry }));
}

interface TypedDate {
  day: number;
  /** 0 for January; none for a bare day ("9" in "9–11 Dec"). */
  month?: number;
  year?: number;
}

/** "12/12", "12-12-2026", "12 dec", "dec 12, 2026": day first. */
function parseTypedDate(text: string): TypedDate | undefined {
  const year = (y?: string) =>
    y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : undefined;
  const month = (word: string) => {
    if (word.length < 3) return undefined;
    const index = MONTH_NAMES.findIndex((name) => name.startsWith(word));
    return index < 0 ? undefined : index;
  };
  let match = text.match(/^(\d{1,2})(?:[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?)?$/);
  if (match) {
    return {
      day: Number(match[1]),
      month: match[2] ? Number(match[2]) - 1 : undefined,
      year: year(match[3]),
    };
  }
  match = text.match(/^(\d{1,2}) ?([a-z]+),? ?(\d{4}|\d{2})?$/);
  if (match) {
    const m = month(match[2]);
    if (m === undefined) return undefined;
    return { day: Number(match[1]), month: m, year: year(match[3]) };
  }
  match = text.match(/^([a-z]+) ?(\d{1,2}),? ?(\d{4})?$/);
  if (match) {
    const m = month(match[1]);
    if (m === undefined) return undefined;
    return { day: Number(match[2]), month: m, year: year(match[3]) };
  }
  return undefined;
}

/** The date, if the day exists in its month. */
function realDate(year: number, month: number, day: number) {
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : undefined;
}

/**
 * "12/12 - 20/12", "12 dec to 20 dec", "9–11 Dec": fixed dates. Without a
 * year, dates fall in the year that puts the start nearest today; an end
 * before its start runs into the next year.
 */
function parseTypedPeriod(
  text: string,
  today: Date
): DurationBounds | undefined {
  // "to", a dash, or a hyphen with spaces; a bare hyphen only between dates
  // that say their month ("12/12-20/12"), as "1-3" is a range.
  let parts = text.split(/ ?(?:–|—|\bto\b) ?| - /);
  if (parts.length === 1) parts = text.split("-");
  // One date that says its month ("12 dec") is that day alone; a bare "12"
  // stays a duration.
  if (parts.length === 1) parts = [text, text];
  if (parts.length !== 2) return undefined;
  const from = parseTypedDate(parts[0].trim());
  const to = parseTypedDate(parts[1].trim());
  if (!from || !to || to.month === undefined) return undefined;
  const toMonth = to.month;
  const fromMonth = from.month ?? toMonth;

  const startIn = (y: number) => realDate(y, fromMonth, from.day);
  let start: Date | undefined;
  if (from.year !== undefined) {
    start = startIn(from.year);
  } else if (to.year !== undefined) {
    start = startIn(to.year);
    const end = realDate(to.year, toMonth, to.day);
    if (start && end && start > end) start = startIn(to.year - 1);
  } else {
    const y = today.getFullYear();
    start = [y - 1, y, y + 1]
      .map(startIn)
      .filter((date): date is Date => !!date)
      .sort(
        (a, b) =>
          Math.abs(a.getTime() - today.getTime()) -
          Math.abs(b.getTime() - today.getTime())
      )[0];
  }
  if (!start) return undefined;

  let end: Date | undefined;
  if (to.year !== undefined) {
    end = realDate(to.year, toMonth, to.day);
  } else {
    end = realDate(start.getFullYear(), toMonth, to.day);
    if (end && end < start) {
      end = realDate(start.getFullYear() + 1, toMonth, to.day);
    }
  }
  if (!end || end < start) return undefined;
  return { type: "period", start, end };
}

function normalise(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * The ranges or fixed dates a duration field's text names: "4-6" is days (or
 * hours, weeks, months) 4 to 6 of the order, "12/12 - 20/12" those dates.
 * Reads what {@link formatBounds} writes, too. Empty for anything else.
 */
export function parseTypedBounds(
  input: string,
  today = new Date()
): DurationBounds[] {
  const text = normalise(input);
  if (!text) return [];
  const period = parseTypedPeriod(text, today);
  return period ? [period] : parseTypedRange(text);
}

/** A duration field's label read back: "5 days", "Day 4–6", "9–11 Dec". */
export function parseBounds(
  label: string | null | undefined,
  today = new Date()
): DurationBounds | undefined {
  if (!label) return undefined;
  const text = normalise(label);
  const duration = text.match(/^(\d+) ([a-z]+)$/);
  if (duration && Object.hasOwn(UNIT_WORDS, duration[2])) {
    return {
      type: "duration",
      amount: Number(duration[1]),
      unit: UNIT_WORDS[duration[2]],
    };
  }
  return parseTypedBounds(text, today)[0];
}

/**
 * Plain durations for a typed number, days first so Enter takes days; hours
 * only for 72 or less, then the week and month a day count equals ("14" → "2
 * weeks"). With nothing typed, the common courses.
 */
export function durationSuggestions(input: string): string[] {
  const text = normalise(input);
  if (!text) return DURATIONS;
  const match = text.match(/^(\d+) ?([a-z]*)$/);
  if (!match) return [];
  const amount = Number(match[1]);
  const hint = match[2];
  if (!amount) return [];
  const units = DURATION_UNITS.filter(
    (unit) => unit !== "hour" || amount <= 72
  );
  const suggestions = units
    .filter(
      (unit) =>
        !hint ||
        unit.startsWith(hint) ||
        `${unit}s`.startsWith(hint) ||
        Object.entries(UNIT_WORDS).some(
          ([word, name]) => name === unit && word.startsWith(hint)
        )
    )
    .map((unit) => plural(amount, unit));
  if (!hint) {
    if (amount % 7 === 0) suggestions.push(plural(amount / 7, "week"));
    if (amount % 30 === 0) suggestions.push(plural(amount / 30, "month"));
  }
  return [...new Set(suggestions)];
}

/** Which editor a duration field opens on: its own value's, else the dose before's. */
export function durationView(
  value: string | null | undefined,
  previous: string | null | undefined
): "list" | "range" | "dates" {
  const type = (
    parseBounds(value) ?? (!value ? parseBounds(previous) : undefined)
  )?.type;
  return type === "range" ? "range" : type === "period" ? "dates" : "list";
}

/** Where a range starts after the dose before's: "Day 1–3" → 4. */
export function nextRangeStart(previous: string | null | undefined) {
  const bounds = parseBounds(previous);
  return bounds?.type === "range" ? String(bounds.high + 1) : "";
}

/** The unit a range continues in: the dose before's, else days. */
export function nextRangeUnit(previous: string | null | undefined): RangeUnit {
  const bounds = parseBounds(previous);
  return bounds?.type === "range" ? bounds.unit : "day";
}

/** The day fixed dates start after the dose before's: the day after its end. */
export function nextPeriodStart(previous: string | null | undefined) {
  const bounds = parseBounds(previous);
  if (bounds?.type !== "period") return undefined;
  const { end } = bounds;
  return new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
}

/**
 * Why a range being typed can't be set: a start before 1, or an end before
 * the start. Undefined while it's fine or not yet filled in.
 */
export function rangeDraftError(
  low: string,
  high: string,
  unit: RangeUnit
): { field: "low" | "high"; message: string } | undefined {
  if (low !== "" && Number(low) < 1) {
    return { field: "low", message: `From ${unit} must be 1 or more.` };
  }
  if (low !== "" && high !== "" && Number(high) < Number(low)) {
    return {
      field: "high",
      message: `To ${unit} must be ${Number(low)} or more.`,
    };
  }
  return undefined;
}

/** ↑/↓ on a range number: one up or down, never below 1; empty starts at `from`. */
export function stepRangeValue(value: string, delta: number, from = "") {
  if (value === "") return from || "1";
  return String(Math.max(1, Number(value) + delta));
}

export const DOSE_UNITS = [
  "tablets",
  "gram",
  "milligram",
  "microgram",
  "milliliter",
  "drop",
  "international unit",
  "count",
];

/** What a prescriber may type after an amount ("5 ml", "500mg") for each unit. */
const DOSE_UNIT_ALIASES: Record<string, readonly string[]> = {
  tablets: ["tab", "tabs", "tablet", "tablets", "tbl"],
  gram: ["g", "gm", "gms", "gram", "grams"],
  milligram: ["mg", "mgs", "milligram", "milligrams"],
  microgram: ["mcg", "ug", "µg", "microgram", "micrograms"],
  milliliter: ["ml", "mls", "milliliter", "milliliters", "millilitre"],
  drop: ["drop", "drops", "gtt", "gtts"],
  "international unit": ["iu", "unit", "units", "international unit"],
  count: ["count", "no", "nos"],
};

/** How a unit is written beside an amount where room is short. */
const DOSE_UNIT_SHORT: Record<string, string> = {
  gram: "g",
  milligram: "mg",
  microgram: "mcg",
  milliliter: "mL",
  drop: "drops",
  "international unit": "IU",
};

/** "mg", "IU", "tablet"/"tablets": a unit as the dose field shows it. */
export function shortDoseUnit(amount: string, unit: string) {
  return DOSE_UNIT_SHORT[unit] ?? unitForAmount(amount, unit);
}

/** The unit a typed abbreviation or name stands for ("ml" → milliliter). */
export function matchDoseUnit(text: string) {
  const typed = text.trim().toLowerCase();
  if (!typed) return undefined;
  return DOSE_UNITS.find(
    (unit) => unit === typed || DOSE_UNIT_ALIASES[unit]?.includes(typed)
  );
}

/** The units a partly typed unit could be ("m" → milligram, microgram, milliliter). */
export function unitsMatching(text: string) {
  const typed = text.trim().toLowerCase();
  if (!typed) return DOSE_UNITS;
  return DOSE_UNITS.filter((unit) =>
    [unit, ...(DOSE_UNIT_ALIASES[unit] ?? [])].some((name) =>
      name.startsWith(typed)
    )
  );
}

/** An amount ("5", "1/2", "2.5"), then optionally a unit ("ml", "mg"). */
const DOSE_TEXT = /^(\d+\/\d*|\d*\.?\d*)\s*([a-zµ]+(?: [a-zµ]+)*)?$/i;

/** The amount and unit text typed in a dose field, or null when it is neither. */
export function parseDoseText(text: string) {
  const match = text.trim().match(DOSE_TEXT);
  if (!match) return null;
  const [, amount, unitText = ""] = match;
  // A unit only follows an amount.
  if (unitText && !amount) return null;
  return { amount: amount === "." ? "0." : amount, unitText };
}

/** "10-12", "10–": a dose range typed in a single dose field. */
export const TYPED_DOSE_RANGE =
  /^(\d+(?:\.\d*)?|\.\d+|\d+\/\d+)\s*[-–—]\s*(\d*\.?\d*|\d+\/\d*)$/;

/** A range's ends and unit from "10–12 tablets", or null for a single dose. */
export function parseDoseRange(dosage: string) {
  const { amount, unit } = parseDosage(dosage);
  const [min, max] = amount.split("–");
  if (max === undefined) return null;
  return { min, max, unit };
}

/** "10–12 tablets"; "10– mg" while an end is missing. */
export function formatDoseRange(min: string, max: string, unit: string) {
  return formatDosage(`${min.trim()}–${max.trim()}`, unit);
}

/**
 * The dose unit a medicine's name implies ("… oral tablet" → tablets, "…
 * suspension" → milliliter, "… eye drops" → drop), or "" when it doesn't say.
 */
export function inferDoseUnit(medicine: string) {
  const text = medicine.toLowerCase();
  if (/\bdrops?\b/.test(text)) return "drop";
  if (/\btablets?\b/.test(text)) return "tablets";
  if (
    /\b(solution|suspension|syrup|elixir|emulsion|injection|infusion)\b/.test(
      text
    )
  ) {
    return "milliliter";
  }
  return "";
}

export const INSTRUCTIONS = [
  "Before food",
  "After food",
  "With food",
  "At bedtime",
  "Until symptoms improve",
  "Until next appointment",
  "Take on an empty stomach",
  "Use with caution",
  "Then stop",
  "Until finished",
  "Follow directions",
  "Then discontinue",
  "Until gone",
  "To be spread thinly",
  "Avoid alcohol",
  "Only if the tablet is suitable for splitting",
];

export const DEFAULT_FAVORITE_INSTRUCTIONS = [
  "After food",
  "Before food",
  "At bedtime",
];

export const ROUTES = [
  "Oral",
  "Intravenous",
  "Intramuscular",
  "Subcutaneous",
  "Sublingual",
];

export const MEDICATION_SITES = [
  "Left arm",
  "Right arm",
  "Left deltoid",
  "Right deltoid",
  "Left thigh",
  "Right thigh",
];

export const ADMINISTRATION_METHODS = [
  "Swallow",
  "Dissolve under the tongue",
  "IV push over 30 seconds",
  "IV infusion",
  "Injection",
];

export const MEDICATION_INTENTS = [
  "Proposal",
  "Plan",
  "Order",
  "Original Order",
  "Reflex Order",
  "Filler Order",
  "Instance Order",
];

export const MEDICINE_CATALOG = [
  "Amlodipine 5 mg oral tablet",
  "Paracetamol 650 mg oral tablet",
  "Amoxicillin 500 mg + clavulanic acid 125 mg oral tablet",
  "Pantoprazole 40 mg oral tablet",
  "Ondansetron 4 mg oral tablet",
  "Metformin 500 mg oral tablet",
  "Atorvastatin 10 mg oral tablet",
  "Cetirizine 10 mg oral tablet",
  "Prednisolone 10 mg oral tablet",
  "Telmisartan 40 mg oral tablet",
  "Cefixime 200 mg oral tablet",
  "Levothyroxine sodium 50 microgram oral tablet",
];

export type MedicationSource = "Personal" | "Formulary" | "Org" | "Catalog";
export type MedicationProductType =
  | "Medication"
  | "Nutritional Product"
  | "Consumable";
export type MedicationForm =
  | "tablet"
  | "capsule"
  | "sachet"
  | "powder"
  | "medicalDevice"
  | "protectiveEquipment";

export const MEDICATION_FORM_ICONS = {
  tablet: CircleDot,
  capsule: Pill,
  sachet: Package,
  powder: Salad,
  medicalDevice: Syringe,
  protectiveEquipment: ShieldPlus,
} satisfies Record<MedicationForm, typeof CircleDot>;

export const MEDICATION_PRODUCT_TYPE_ICONS = {
  Medication: PillBottle,
  "Nutritional Product": Salad,
  Consumable: Package,
} satisfies Record<MedicationProductType, typeof CircleDot>;

export const MEDICATION_PRODUCT_TYPES: MedicationProductType[] = [
  "Medication",
  "Nutritional Product",
  "Consumable",
];

export interface MedicationCatalogItem {
  medicine: string;
  title: string;
  detail?: string;
  source: MedicationSource;
  productType: MedicationProductType;
  form: MedicationForm;
  category: string;
  starred?: boolean;
  frequent?: boolean;
}

export const MEDICATION_PICKER_ITEMS: MedicationCatalogItem[] = [
  {
    medicine: MEDICINE_CATALOG[0],
    title: MEDICINE_CATALOG[0],
    detail: "Amlodipine 5 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
    starred: true,
  },
  {
    medicine: MEDICINE_CATALOG[1],
    title: MEDICINE_CATALOG[1],
    detail: "Paracetamol 650 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Analgesics",
    starred: true,
  },
  {
    medicine: "Oral rehydration salts sachet",
    title: "Oral rehydration salts sachet",
    source: "Catalog",
    productType: "Nutritional Product",
    form: "sachet",
    category: "Oral rehydration",
    starred: true,
  },
  {
    medicine: "IV cannula 18G",
    title: "IV cannula 18G",
    source: "Catalog",
    productType: "Consumable",
    form: "medicalDevice",
    category: "Medical devices",
    starred: true,
  },
  {
    medicine: "Nitrile gloves (M)",
    title: "Nitrile gloves (M)",
    source: "Org",
    productType: "Consumable",
    form: "protectiveEquipment",
    category: "Protective equipment",
    frequent: true,
  },
  {
    medicine: MEDICINE_CATALOG[2],
    title: MEDICINE_CATALOG[2],
    detail: "Amoxicillin 500 mg + clavulanic acid 125 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Antibiotics",
    frequent: true,
  },
  {
    medicine: "Oral nutritional supplement powder",
    title: "Oral nutritional supplement powder",
    source: "Personal",
    productType: "Nutritional Product",
    form: "powder",
    category: "Nutritional supplements",
    frequent: true,
  },
  {
    medicine: "Surgical mask",
    title: "Surgical mask",
    source: "Formulary",
    productType: "Consumable",
    form: "protectiveEquipment",
    category: "Protective equipment",
    frequent: true,
  },
  {
    medicine: "Paracetamol 500 mg oral tablet",
    title: "Dolo 500",
    detail: "Paracetamol 500 mg tablets",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Analgesics",
    frequent: true,
  },
  {
    medicine: "Gabapentin + nortriptyline oral tablet",
    title: "Gabanyl NT 100",
    detail: "Gabapentin + Nortriptyline tablets",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Neuropathic pain",
  },
  {
    medicine: MEDICINE_CATALOG[3],
    title: MEDICINE_CATALOG[3],
    detail: "Pantoprazole 40 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Gastro",
  },
  {
    medicine: MEDICINE_CATALOG[4],
    title: MEDICINE_CATALOG[4],
    detail: "Ondansetron 4 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Gastro",
  },
  {
    medicine: MEDICINE_CATALOG[5],
    title: MEDICINE_CATALOG[5],
    detail: "Metformin 500 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Diabetes",
  },
  {
    medicine: MEDICINE_CATALOG[6],
    title: MEDICINE_CATALOG[6],
    detail: "Atorvastatin 10 mg",
    source: "Personal",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
  },
  {
    medicine: MEDICINE_CATALOG[7],
    title: MEDICINE_CATALOG[7],
    detail: "Cetirizine 10 mg",
    source: "Catalog",
    productType: "Medication",
    form: "tablet",
    category: "Allergy",
  },
  {
    medicine: MEDICINE_CATALOG[8],
    title: MEDICINE_CATALOG[8],
    detail: "Prednisolone 10 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Corticosteroids",
    frequent: true,
  },
  {
    medicine: MEDICINE_CATALOG[9],
    title: MEDICINE_CATALOG[9],
    detail: "Telmisartan 40 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Cardiovascular",
  },
  {
    medicine: MEDICINE_CATALOG[10],
    title: MEDICINE_CATALOG[10],
    detail: "Cefixime 200 mg",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Antibiotics",
  },
  {
    medicine: MEDICINE_CATALOG[11],
    title: MEDICINE_CATALOG[11],
    detail: "Levothyroxine sodium 50 microgram",
    source: "Formulary",
    productType: "Medication",
    form: "tablet",
    category: "Thyroid",
  },
];

export interface MedicationProductCategory {
  productType: MedicationProductType;
  category: string;
}

export const MEDICATION_PRODUCT_CATEGORIES: MedicationProductCategory[] =
  MEDICATION_PRODUCT_TYPES.flatMap((productType) =>
    Array.from(
      new Set(
        MEDICATION_PICKER_ITEMS.filter(
          (item) => item.productType === productType
        ).map((item) => item.category)
      ),
      (category) => ({ productType, category })
    )
  );

export function productCategoryKey(
  productType: MedicationProductType,
  category: string
) {
  return `${productType}::${category}`;
}

export const PRODUCT_TYPE_FILTER_GROUP = "__product_type_filters__";
export const PRODUCT_CATEGORY_FILTER_GROUP = "__product_category_filters__";
export const FILTER_TYPE_PREFIX = "filter-type::";
export const FILTER_CATEGORY_PREFIX = "filter-category::";

export const PICKER_ITEM_BY_MEDICINE = new Map(
  MEDICATION_PICKER_ITEMS.map((item) => [item.medicine, item])
);

export const MEDICATION_SOURCES = [
  "All",
  "Personal",
  "Formulary",
  "Org",
  "Catalog",
] as const;

export const VACCINES = [
  "Influenza vaccine (inactivated)",
  "COVID-19 vaccine",
  "Tdap vaccine",
  "Hepatitis B vaccine",
  "HPV vaccine (9-valent)",
  "MMR vaccine",
  "Varicella vaccine",
  "Pneumococcal conjugate vaccine",
];

export const VACCINE_DOSES = [
  "Dose 1 of 1",
  "Dose 1 of 2",
  "Dose 1 of 3",
  "Dose 2 of 2",
  "Dose 2 of 3",
  "Dose 3 of 3",
  "Booster",
];
export const VACCINE_ROUTES = [
  "Intramuscular",
  "Subcutaneous",
  "Oral",
  "Intranasal",
];
export const VACCINE_SITES = [
  "Left deltoid",
  "Right deltoid",
  "Left thigh",
  "Right thigh",
  "Oral",
  "Intranasal",
];

export const REQUESTERS = [
  {
    value: "lakshmi-mohan",
    name: "Dr. Lakshmi Mohan",
    initials: "LM",
    avatarColor: "blue" as const,
  },
  {
    value: "arjun-nair",
    name: "Dr. Arjun Nair",
    initials: "AN",
    avatarColor: "teal" as const,
  },
  {
    value: "fatima-begum",
    name: "Dr. Fatima Begum",
    initials: "FB",
    avatarColor: "rose" as const,
  },
];

export const uid = () => `med-${randomId()}`;

const AMOUNT = String.raw`\d+\/\d*|\d+(?:\.\d*)?|\.\d*`;
const DOSAGE_TEXT = new RegExp(
  `^((?:${AMOUNT})(?:\\s*–\\s*(?:${AMOUNT})?)?|–(?:${AMOUNT})?)?\\s*(.*)$`
);

/** "2 tablets" → 2, tablets; "10–12 mg" → 10–12, milligram. */
export function parseDosage(dosage: string) {
  const match = dosage.trim().match(DOSAGE_TEXT);
  const amount = (match?.[1] ?? "").replace(/\s+/g, "");
  const rawUnit = match?.[2]?.toLowerCase() ?? "";
  const unit =
    DOSE_UNITS.find(
      (option) => option.replace(/s$/, "") === rawUnit.replace(/s$/, "")
    ) ??
    matchDoseUnit(rawUnit) ??
    rawUnit;
  return { amount, unit };
}

/** "1/2" → 0.5, "1.5" → 1.5, a range by its larger end; NaN when there's no amount. */
function amountValue(amount: string) {
  const [low, high] = amount.split("–");
  const end = high || low;
  const [top, bottom] = end.trim().split("/");
  return bottom === undefined
    ? Number(top || NaN)
    : Number(top) / Number(bottom);
}

/**
 * Agrees a dose unit with its amount: "1 tablet", "½ tablet", "2 tablets",
 * "1 gram", "2 grams". Only the units in DOSE_UNITS change; abbreviations
 * such as "IU" and the unit "count" read the same either way.
 */
export function unitForAmount(amount: string, unit: string) {
  const singular = unit.replace(/s$/, "");
  const known = DOSE_UNITS.some(
    (option) =>
      option !== "count" &&
      option !== "international unit" &&
      option.replace(/s$/, "") === singular
  );
  const value = amountValue(amount);
  if (!known || Number.isNaN(value)) return unit;
  return value > 0 && value <= 1 ? singular : `${singular}s`;
}

export function formatDosage(amount: string, unit: string) {
  return [amount.trim(), unitForAmount(amount, unit)].filter(Boolean).join(" ");
}

export function createDose(overrides: Partial<DoseLine> = {}): DoseLine {
  return {
    id: uid(),
    dosage: "",
    schedule: null,
    duration: null,
    instructions: [],
    route: "Oral",
    site: null,
    method: null,
    asNeeded: false,
    prnReason: null,
    ...overrides,
  };
}

/**
 * The next dose of a taper or titration. A dose usually changes how often as
 * well as how much, so it keeps only the previous dose's unit, instructions
 * and route; frequency, SOS and its reason, site, method, amount and duration
 * are picked again.
 */
export function nextDose(previous: DoseLine | undefined): DoseLine {
  if (!previous) return createDose();
  return createDose({
    dosage: parseDosage(previous.dosage).unit,
    instructions: previous.instructions,
    route: previous.route,
  });
}

/** A new medicine starts in the unit its name implies, its amount left to enter. */
export function createMedication(
  medicine: string,
  overrides: Partial<Omit<MedicationRequest, "id" | "medicine">> = {}
): MedicationRequest {
  return {
    id: uid(),
    medicine,
    doses: [createDose({ dosage: inferDoseUnit(medicine) })],
    note: "",
    intent: "Order",
    authoredOn: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    requester: null,
    ...overrides,
  };
}

// ─── Authored on ─────────────────────────────────────────────────────────────

/**
 * A prescription is dated the day it is written, today nearly always; an
 * earlier day is an order entered late, a few days back at most. An older
 * one is typed or picked on the calendar.
 */
export function authoredOnPresets(today = new Date()) {
  return ["Today", "Yesterday", "2 days ago", "3 days ago"].map(
    (label, daysBack) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - daysBack
      );
      return {
        label,
        value: format(date, "yyyy-MM-dd"),
        detail: format(
          date,
          date.getFullYear() === today.getFullYear() ? "d MMM" : "d MMM yyyy"
        ),
      };
    }
  );
}

/**
 * The authored on for a picked day ("yyyy-MM-dd"): the order's own,
 * unchanged, on the same day; else that day at the order's time, never later
 * than now.
 */
export function authoredOnForDay(day: string, previous: string) {
  if (previous.startsWith(day)) return previous;
  const time = previous.slice(10) || format(new Date(), "'T'HH:mm");
  const next = new Date(`${day}${time}`);
  const now = new Date();
  return format(next > now ? now : next, "yyyy-MM-dd'T'HH:mm");
}

/** "4 Dec 2026": the authored on as the form shows it. */
export function formatAuthoredOn(value: string) {
  return format(new Date(value), "d MMM yyyy");
}

export const INITIAL_NOTE =
  "Medication initiated after discussing benefits and risks with the patient.";

export function createInitialData(): MedicationRequest[] {
  return [
    createMedication(MEDICINE_CATALOG[1], {
      note: INITIAL_NOTE,
      doses: [createDose({ dosage: "1 tablet" })],
    }),
    createMedication(MEDICINE_CATALOG[2], {
      doses: [
        createDose({
          dosage: "1 tablet",
          instructions: ["After food", "Follow directions"],
        }),
      ],
    }),
    createMedication(MEDICINE_CATALOG[3], {
      note: INITIAL_NOTE,
      doses: [createDose({ dosage: "1 tablet" })],
    }),
    createMedication(MEDICINE_CATALOG[8], {
      note: "Take in the morning with food as directed. Follow the tapering schedule, reducing the dose on the specified dates. Do not change or stop the medication.",
      doses: [
        createDose({
          dosage: "3 tablets",
          schedule: "1-0-0",
          duration: "Day 1–3",
        }),
        createDose({
          dosage: "2 tablets",
          schedule: "1-0-0",
          duration: "Day 4–6",
        }),
        createDose({
          dosage: "1 tablet",
          schedule: "1-0-0",
          duration: "Day 7–9",
        }),
        createDose({
          dosage: "1/2 tablet",
          schedule: "1-0-0",
          duration: "Day 10–12",
          instructions: ["Only if the tablet is suitable for splitting"],
        }),
      ],
    }),
  ];
}

// ─── Favourites ──────────────────────────────────────────────────────────────

/** Starred and recently picked options shared by every cell of one picker type. */
export interface FavoritePicks {
  favorites: string[];
  toggleFavorite: (item: string) => void;
  recents: string[];
  recordRecents: (items: string[]) => void;
}

export function useFavoritePicks(
  initialFavorites: string[],
  initialRecents: string[] = []
): FavoritePicks {
  const [favorites, setFavorites] = React.useState(initialFavorites);
  const [recents, setRecents] = React.useState(initialRecents);
  return React.useMemo(
    () => ({
      favorites,
      toggleFavorite: (item) =>
        setFavorites((current) =>
          current.includes(item)
            ? current.filter((entry) => entry !== item)
            : [...current, item]
        ),
      recents,
      recordRecents: (items) => {
        if (!items.length) return;
        setRecents((current) => [
          ...items,
          ...current.filter((entry) => !items.includes(entry)),
        ]);
      },
    }),
    [favorites, recents]
  );
}

/** Medicines starred in the picker, shared by the desktop and mobile layouts. */
export interface StarredMedicines {
  starred: Set<string>;
  toggle: (medicine: string) => void;
}

export function useStarredMedicines(): StarredMedicines {
  const [starred, setStarred] = React.useState(
    () =>
      new Set(
        MEDICATION_PICKER_ITEMS.filter((item) => item.starred).map(
          (item) => item.medicine
        )
      )
  );
  return React.useMemo(
    () => ({
      starred,
      toggle: (medicine) =>
        setStarred((current) => {
          const next = new Set(current);
          if (next.has(medicine)) next.delete(medicine);
          else next.add(medicine);
          return next;
        }),
    }),
    [starred]
  );
}

/** Everything both layouts edit. The template owns it so they stay in step. */
export interface MedicationRequestState {
  medications: MedicationRequest[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationRequest[]>>;
  requester: string;
  setRequester: (requester: string) => void;
  requestNote: string;
  setRequestNote: (note: string) => void;
  instructionPicks: FavoritePicks;
  prnReasonPicks: FavoritePicks;
  starredMedicines: StarredMedicines;
}

export function useMedicationRequestState(): MedicationRequestState {
  const [medications, setMedications] = React.useState(createInitialData);
  const [requester, setRequester] = React.useState(REQUESTERS[0].value);
  const [requestNote, setRequestNote] = React.useState("");
  const instructionPicks = useFavoritePicks(DEFAULT_FAVORITE_INSTRUCTIONS, [
    "Until symptoms improve",
    "Then stop",
  ]);
  const prnReasonPicks = useFavoritePicks(DEFAULT_FAVORITE_PRN_REASONS);
  const starredMedicines = useStarredMedicines();
  return {
    medications,
    setMedications,
    requester,
    setRequester,
    requestNote,
    setRequestNote,
    instructionPicks,
    prnReasonPicks,
    starredMedicines,
  };
}
