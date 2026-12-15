import type { DateChoiceProps } from "./date-pickers";
import {
  type ClinicalStatus,
  type DiagnosisEntry,
  END_DATE_QUESTION,
  endDatePresets,
  endDateProblem,
  formatLongDate,
  formatShortDate,
  lastedText,
  onsetDateProblem,
  onsetPresets,
  toISODate,
  today,
} from "./model";

type Choice = Omit<DateChoiceProps, "onPick">;

/** Presets for the end date. Earlier-than-onset presets are hidden. */
export function endDateChoice(
  entry: DiagnosisEntry,
  status: ClinicalStatus,
  remembered?: string
): Choice {
  const max = toISODate(today());
  const options = endDatePresets()
    .filter((preset) => preset.value >= entry.onsetDate)
    .map((preset) => ({
      ...preset,
      detail: lastedText(entry.onsetDate, preset.value),
    }));
  const current =
    entry.clinicalStatus === status ? entry.abatementDate : undefined;
  const previous = current ?? remembered;
  if (
    previous &&
    !endDateProblem(entry.onsetDate, previous) &&
    !options.some((option) => option.value === previous)
  ) {
    options.unshift({
      label: current ? "Current date" : "Last chosen",
      value: previous,
      detail: lastedText(entry.onsetDate, previous),
    });
  }
  // Onset is in the future: no preset is valid, only the calendar can help.
  return {
    title: `${END_DATE_QUESTION[status]}?`,
    description: `Onset ${formatLongDate(entry.onsetDate)}`,
    options,
    value: current,
    initialValue:
      previous && !endDateProblem(entry.onsetDate, previous)
        ? previous
        : options[0]?.value,
    validate: (value) => endDateProblem(entry.onsetDate, value),
    detailFor: (value) => lastedText(entry.onsetDate, value),
    min: entry.onsetDate,
    max,
    rangeHint: `Between ${formatLongDate(entry.onsetDate)} (onset) and today.`,
  };
}

export function onsetChoice(entry: DiagnosisEntry): Choice {
  const options = onsetPresets().map((preset) => ({
    ...preset,
    detail: formatShortDate(preset.value),
  }));
  if (!options.some((option) => option.value === entry.onsetDate)) {
    options.unshift({
      label: "Current date",
      value: entry.onsetDate,
      detail: formatShortDate(entry.onsetDate),
    });
  }
  return {
    title: "Onset date",
    description: entry.code.display,
    options,
    initialValue: entry.onsetDate,
    value: entry.onsetDate,
    validate: onsetDateProblem,
    detailFor: formatShortDate,
    max: toISODate(today()),
    rangeHint: "Up to today.",
  };
}
