import * as React from "react";
import { addMonths, isSameMonth, startOfMonth } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { DrawerBody, DrawerFooter } from "@/components/ui/drawer";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import {
  endDateProblem,
  formatLongDate,
  formatShortDate,
  fromISODate,
  lastedText,
  onsetDateProblem,
  toISODate,
  today,
} from "./model";

type Edge = "onset" | "end";
type View = "days" | "months" | "years";

const YEARS_PER_PAGE = 12;
const FIRST_MONTH = new Date(1900, 0, 1);

const segmentClassName =
  "data-pressed:border-primary data-pressed:bg-primary-50 dark:data-pressed:bg-primary-950/40 h-auto min-w-0 flex-1 flex-col items-start gap-0 px-3 py-2 text-left";

export interface DateRangePanelProps {
  onset: string;
  end?: string;
  /** The end field's label, e.g. "Resolved on". Without it only onset is picked. */
  endLabel?: string;
  /** An onset from an earlier encounter: shown, not editable. */
  onsetLocked?: boolean;
  /** Which date a calendar tap sets first. */
  initialEdge: Edge;
  onApply: (range: { onset: string; end?: string }) => void;
}

/**
 * The mobile "Other date" view, after care_fe's date range picker: the two
 * dates on top (tap one to aim the calendar at it), a calendar with month and
 * year jumps, and a sticky summary with Apply. It sits inside a drawer's body.
 */
export function DateRangePanel({
  onset: initialOnset,
  end: initialEnd,
  endLabel,
  onsetLocked = false,
  initialEdge,
  onApply,
}: DateRangePanelProps) {
  const id = React.useId();
  const ranged = !!endLabel;
  const [onset, setOnset] = React.useState(initialOnset);
  const [end, setEnd] = React.useState(ranged ? initialEnd : undefined);
  const [edge, setEdge] = React.useState<Edge>(
    onsetLocked && ranged ? "end" : initialEdge
  );
  const todayDate = today();
  const lastMonth = startOfMonth(todayDate);
  const clampMonth = (date: Date) => {
    const month = startOfMonth(date);
    if (month < FIRST_MONTH) return FIRST_MONTH;
    return month > lastMonth ? lastMonth : month;
  };
  // An end date not picked yet is most likely recent: show this month.
  const monthFor = (which: Edge) =>
    which === "end" ? (end ? fromISODate(end) : todayDate) : fromISODate(onset);
  const [month, setMonth] = React.useState(() => clampMonth(monthFor(edge)));
  const [view, setView] = React.useState<View>("days");
  const [year, setYear] = React.useState(month.getFullYear());
  const firstYear = year - (YEARS_PER_PAGE / 2 - 1);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const captionRef = React.useRef<HTMLButtonElement>(null);
  const applyRef = React.useRef<HTMLButtonElement>(null);

  // Year and month grids put focus on the shown year or month.
  React.useLayoutEffect(() => {
    gridRef.current
      ?.querySelector<HTMLButtonElement>(
        'button[aria-pressed="true"]:enabled, button:enabled'
      )
      ?.focus({ preventScroll: true });
  }, [view]);

  const showDate = (date: Date) => {
    setMonth(clampMonth(date));
    setView("days");
  };

  const aimAt = (next: Edge) => {
    setEdge(next);
    showDate(monthFor(next));
  };

  const pickDay = (day: Date) => {
    const value = toISODate(day);
    if (edge === "onset") {
      setOnset(value);
      if (!ranged) return;
      // An onset after the end clears the end, so it's picked again.
      if (end && end < value) setEnd(undefined);
      setEdge("end");
      return;
    }
    setEnd(value);
    applyRef.current?.focus({ preventScroll: true });
  };

  const onsetProblem = onsetLocked ? null : onsetDateProblem(onset);
  const endProblem = ranged && end ? endDateProblem(onset, end) : null;
  const canApply = !onsetProblem && (!ranged || (!!end && !endProblem));

  const disabled = [
    { before: edge === "end" ? fromISODate(onset) : FIRST_MONTH },
    { after: todayDate },
  ];

  const step = (direction: -1 | 1) => {
    if (view === "days") {
      const next = addMonths(month, direction);
      return {
        label: direction < 0 ? "Previous month" : "Next month",
        disabled: next < FIRST_MONTH || next > lastMonth,
        go: () => setMonth(next),
      };
    }
    if (view === "years") {
      const start = firstYear + direction * YEARS_PER_PAGE;
      return {
        label: `${direction < 0 ? "Earlier" : "Later"} years: ${start}–${start + YEARS_PER_PAGE - 1}`,
        disabled:
          direction < 0
            ? firstYear <= FIRST_MONTH.getFullYear()
            : firstYear + YEARS_PER_PAGE > todayDate.getFullYear(),
        go: () => setYear(year + direction * YEARS_PER_PAGE),
      };
    }
    return {
      label: direction < 0 ? "Previous year" : "Next year",
      disabled:
        direction < 0
          ? year <= FIRST_MONTH.getFullYear()
          : year >= todayDate.getFullYear(),
      go: () => setYear(year + direction),
    };
  };

  const summary = ranged
    ? end
      ? onset.slice(0, 4) === end.slice(0, 4)
        ? `${formatShortDate(onset)} – ${formatShortDate(end)}`
        : `${formatLongDate(onset)} – ${formatLongDate(end)}`
      : formatLongDate(onset)
    : formatLongDate(onset);
  const summaryDetail = ranged
    ? end
      ? (endProblem ?? lastedText(onset, end))
      : "Now pick the end date"
    : onsetProblem;

  const field = (which: Edge) => {
    const value = which === "end" ? end : onset;
    const problem = which === "end" ? endProblem : onsetProblem;
    const locked = which === "onset" && onsetLocked;
    return (
      <ToggleGroupItem
        value={which}
        disabled={locked}
        aria-describedby={problem ? `${id}-${which}-problem` : undefined}
        className={cn(segmentClassName, problem && "border-destructive")}
      >
        <span className="text-muted-foreground flex items-center gap-1 text-xs">
          {which === "end" ? endLabel : "Onset"}
          {locked && <Lock aria-label="locked" className="size-3" />}
        </span>
        <span
          className={cn(
            "text-base font-medium",
            !value && "text-placeholder-foreground"
          )}
        >
          {value ? formatLongDate(value) : "Pick a date"}
        </span>
      </ToggleGroupItem>
    );
  };

  return (
    <>
      <DrawerBody className="flex flex-col gap-2 pt-0">
        <ToggleGroup
          aria-label="Date the calendar sets"
          variant="outline"
          spacing={1}
          className="w-full"
          value={[edge]}
          onValueChange={(next) => next[0] && aimAt(next[0] as Edge)}
        >
          {field("onset")}
          {ranged && field("end")}
        </ToggleGroup>
        {[
          ["onset", onsetProblem],
          ["end", endProblem],
        ].map(
          ([which, problem]) =>
            problem && (
              <p
                key={which}
                id={`${id}-${which}-problem`}
                className="text-destructive text-sm"
              >
                {problem}
              </p>
            )
        )}

        <div className="flex items-center">
          <Button
            ref={captionRef}
            type="button"
            variant="ghost"
            className="min-w-0 shrink px-2 text-base no-underline"
            aria-expanded={view !== "days"}
            aria-controls={`${id}-calendar`}
            onClick={() => {
              if (view === "days") setYear(month.getFullYear());
              setView(view === "days" ? "years" : "days");
            }}
          >
            {view === "days"
              ? new Intl.DateTimeFormat(undefined, {
                  month: "long",
                  year: "numeric",
                }).format(month)
              : view === "years"
                ? `${firstYear}–${firstYear + YEARS_PER_PAGE - 1}`
                : String(year)}
            <ChevronDown aria-hidden="true" data-icon="inline-end" />
          </Button>
          <div className="ms-auto flex shrink-0 items-center">
            {!isSameMonth(month, todayDate) && (
              <Button
                type="button"
                variant="ghost"
                className="px-3"
                onClick={() => {
                  showDate(todayDate);
                  captionRef.current?.focus({ preventScroll: true });
                }}
              >
                Today
              </Button>
            )}
            {([-1, 1] as const).map((direction) => {
              const move = step(direction);
              return (
                <Button
                  key={direction}
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={move.label}
                  disabled={move.disabled}
                  onClick={move.go}
                >
                  {direction < 0 ? (
                    <ChevronLeft aria-hidden="true" />
                  ) : (
                    <ChevronRight aria-hidden="true" />
                  )}
                </Button>
              );
            })}
          </div>
        </div>

        <div id={`${id}-calendar`}>
          {view === "years" ? (
            <div ref={gridRef} className="grid grid-cols-3 gap-2 pb-2">
              {Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
                const option = firstYear + index;
                const shown = option === month.getFullYear();
                return (
                  <Button
                    key={option}
                    type="button"
                    variant={shown ? "default" : "ghost"}
                    aria-pressed={shown}
                    className="no-underline"
                    disabled={
                      option < FIRST_MONTH.getFullYear() ||
                      option > todayDate.getFullYear()
                    }
                    onClick={() => {
                      setYear(option);
                      setView("months");
                    }}
                  >
                    {option}
                  </Button>
                );
              })}
            </div>
          ) : view === "months" ? (
            <div ref={gridRef} className="grid grid-cols-3 gap-2 pb-2">
              {Array.from({ length: 12 }, (_, index) => {
                const date = new Date(year, index, 1);
                const shown = isSameMonth(date, month);
                return (
                  <Button
                    key={index}
                    type="button"
                    variant={shown ? "default" : "ghost"}
                    aria-pressed={shown}
                    className="no-underline"
                    disabled={date < FIRST_MONTH || date > lastMonth}
                    onClick={() => {
                      showDate(date);
                      captionRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    {new Intl.DateTimeFormat(undefined, {
                      month: "short",
                    }).format(date)}
                  </Button>
                );
              })}
            </div>
          ) : (
            // Taps go through pickDay, so the draft stays the only state.
            <Calendar
              {...(ranged
                ? {
                    mode: "range" as const,
                    selected: {
                      from: fromISODate(onset),
                      to: end ? fromISODate(end) : undefined,
                    },
                    onSelect: (_: unknown, day: Date) => pickDay(day),
                  }
                : {
                    mode: "single" as const,
                    selected: fromISODate(onset),
                    onSelect: (_: unknown, day: Date) => pickDay(day),
                  })}
              month={month}
              onMonthChange={setMonth}
              disabled={disabled}
              startMonth={FIRST_MONTH}
              endMonth={lastMonth}
              fixedWeeks
              hideNavigation
              classNames={{ month_caption: "hidden", root: "w-full" }}
              className="bg-transparent p-0"
            />
          )}
        </div>
      </DrawerBody>
      <DrawerFooter className="flex-row items-center gap-2 border-t">
        <div aria-live="polite" className="min-w-0 flex-1 px-1">
          <p className="truncate text-base font-medium">{summary}</p>
          {summaryDetail && (
            <p
              className={cn(
                "truncate text-sm",
                endProblem || onsetProblem
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {summaryDetail}
            </p>
          )}
        </div>
        <Button
          ref={applyRef}
          type="button"
          size="lg"
          disabled={!canApply}
          onClick={() => onApply({ onset, end: ranged ? end : undefined })}
        >
          Apply
        </Button>
      </DrawerFooter>
    </>
  );
}
