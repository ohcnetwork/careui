import * as React from "react";
import { addMonths, isSameMonth, startOfMonth } from "date-fns";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  FILTER_DRAWER_ITEM_SELECTOR,
  FilterHeader,
  FilterMenuItem,
  FilterSurfaceContext,
} from "@/components/ui/filters";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Kbd } from "@/components/ui/kbd";
import {
  drawerListGroup,
  popoverListLabel,
} from "@/components/ui/popover-list-styles";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import {
  type DatePreset,
  type TypedDateError,
  formatLongDate,
  formatRelative,
  formatShortDate,
  fromISODate,
  parseDateInput,
  toISODate,
  today,
} from "./model";

export interface DateOption extends DatePreset {
  /** Right-hand detail, e.g. "Lasted 5 days" or "3 Dec". */
  detail?: string;
}

export interface DateChoiceProps {
  title: string;
  description?: string;
  options: DateOption[];
  /** The date the picker starts from: checked, and where the calendar opens. */
  initialValue?: string;
  /**
   * The date the field holds now, checked in the list. Defaults to
   * `initialValue`; pass it when `initialValue` is only a suggestion.
   */
  value?: string;
  /** Why a date can't be used, or null. */
  validate: (value: string) => string | null;
  detailFor: (value: string) => string | undefined;
  /** Bounds for the calendar and typed dates. */
  min?: string;
  max: string;
  /** Shown under the calendar while nothing is picked, e.g. "Up to today." */
  rangeHint: string;
  onPick: (value: string) => void;
  /** Hide the title when the surrounding UI already names the date. */
  hideHeader?: boolean;
}

// ─── Calendar with month and year jumps ──────────────────────────────────────

type CalendarView = "days" | "months" | "years";
const YEARS_PER_PAGE = 12;
const EARLIEST = new Date(1900, 0, 1);

/**
 * One month of days under a caption that jumps to a month or a year, with
 * Today and previous and next: the calendar of care_fe's date pickers.
 */
function JumpCalendar({
  month,
  onMonthChange,
  min = EARLIEST,
  max,
  selected,
  preview,
  onPick,
}: {
  month: Date;
  onMonthChange: (month: Date) => void;
  min?: Date;
  max: Date;
  selected?: Date;
  /** A typed date shown on the calendar before it's picked. */
  preview?: Date;
  onPick: (day: Date) => void;
}) {
  const id = React.useId();
  const [view, setView] = React.useState<CalendarView>("days");
  const [year, setYear] = React.useState(month.getFullYear());
  const firstYear = year - (YEARS_PER_PAGE / 2 - 1);
  const firstMonth = startOfMonth(min);
  const lastMonth = startOfMonth(max);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const captionRef = React.useRef<HTMLButtonElement>(null);
  const todayDate = today();

  // Year and month grids put focus on the shown year or month.
  React.useLayoutEffect(() => {
    if (view === "days") return;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(
        'button[aria-pressed="true"]:enabled, button:enabled'
      )
      ?.focus({ preventScroll: true });
  }, [view]);

  const clamp = (date: Date) => {
    const start = startOfMonth(date);
    if (start < firstMonth) return firstMonth;
    return start > lastMonth ? lastMonth : start;
  };
  const showMonth = (date: Date) => {
    onMonthChange(clamp(date));
    setView("days");
  };

  const step = (direction: -1 | 1) => {
    if (view === "days") {
      const next = addMonths(month, direction);
      return {
        label: direction < 0 ? "Previous month" : "Next month",
        disabled: next < firstMonth || next > lastMonth,
        go: () => onMonthChange(next),
      };
    }
    if (view === "years") {
      const start = firstYear + direction * YEARS_PER_PAGE;
      return {
        label: `${direction < 0 ? "Earlier" : "Later"} years: ${start}–${start + YEARS_PER_PAGE - 1}`,
        disabled:
          direction < 0
            ? firstYear <= min.getFullYear()
            : firstYear + YEARS_PER_PAGE > max.getFullYear(),
        go: () => setYear(year + direction * YEARS_PER_PAGE),
      };
    }
    return {
      label: direction < 0 ? "Previous year" : "Next year",
      disabled:
        direction < 0 ? year <= min.getFullYear() : year >= max.getFullYear(),
      go: () => setYear(year + direction),
    };
  };

  const todayShown =
    isSameMonth(month, todayDate) ||
    todayDate < firstMonth ||
    startOfMonth(todayDate) > lastMonth;

  return (
    <div className="flex flex-col">
      <div className="flex items-center px-2 pt-1">
        <Button
          ref={captionRef}
          type="button"
          variant="ghost"
          size="sm"
          className="min-w-0 shrink px-2 no-underline"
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
          {!todayShown && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                showMonth(todayDate);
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
                size="icon-sm"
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
      <div id={`${id}-calendar`} className="px-3 pb-2">
        {view === "days" ? (
          <Calendar
            mode="single"
            selected={selected}
            // The clicked day, even when it is already selected.
            onSelect={(_: unknown, day: Date) => onPick(day)}
            month={month}
            onMonthChange={onMonthChange}
            disabled={[{ before: min }, { after: max }]}
            startMonth={firstMonth}
            endMonth={lastMonth}
            fixedWeeks
            hideNavigation
            modifiers={{
              preview: (day) =>
                !!preview && toISODate(day) === toISODate(preview),
            }}
            modifiersClassNames={{ preview: "bg-primary/10 rounded-md" }}
            classNames={{ month_caption: "hidden", root: "w-full" }}
            className="bg-transparent p-0"
          />
        ) : (
          <div ref={gridRef} className="grid grid-cols-3 gap-2 py-2">
            {view === "years"
              ? Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
                  const option = firstYear + index;
                  const shown = option === month.getFullYear();
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant={shown ? "default" : "ghost"}
                      size="sm"
                      aria-pressed={shown}
                      disabled={
                        option < min.getFullYear() || option > max.getFullYear()
                      }
                      onClick={() => {
                        setYear(option);
                        setView("months");
                      }}
                    >
                      {option}
                    </Button>
                  );
                })
              : Array.from({ length: 12 }, (_, index) => {
                  const date = new Date(year, index, 1);
                  const shown = isSameMonth(date, month);
                  return (
                    <Button
                      key={index}
                      type="button"
                      variant={shown ? "default" : "ghost"}
                      size="sm"
                      aria-pressed={shown}
                      disabled={date < firstMonth || date > lastMonth}
                      onClick={() => {
                        showMonth(date);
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
        )}
      </div>
    </div>
  );
}

/** The date a picker holds now: `value` when given, else `initialValue`. */
function currentValue(props: Pick<DateChoiceProps, "value" | "initialValue">) {
  return "value" in props ? props.value : props.initialValue;
}

// ─── Desktop: one date, in a Popover ─────────────────────────────────────────

const TYPED_ERROR_TEXT: Partial<Record<TypedDateError, string>> = {
  nonexistent: "That date doesn’t exist",
  unrecognised: "Try 14/11/2026, 12 Mar 2025 or 3w",
};

/**
 * One date, laid out like care_fe's single-date picker: a typed date or how
 * long ago ("14/11/2026", "12 Mar 2025", "3w") that Enter picks, then the
 * quick picks, then "Custom date", which opens a calendar in the same popup.
 * A quick pick or a calendar day picks the date.
 */
export function DatePresetCommand(props: DateChoiceProps) {
  const {
    title,
    description,
    options,
    initialValue,
    validate,
    detailFor,
    min,
    max,
    rangeHint,
    onPick,
    hideHeader = false,
  } = props;
  const value = currentValue(props);
  const id = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const customRef = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState<"options" | "calendar">("options");
  const [text, setText] = React.useState("");

  const minDate = min ? fromISODate(min) : EARLIEST;
  const maxDate = fromISODate(max);
  /** Why a date can't be picked here, or null. */
  const problemOf = (date: string) =>
    validate(date) ??
    (min && date < min
      ? `Must be on or after ${formatLongDate(min)}`
      : date > max
        ? `Must be on or before ${formatLongDate(max)}`
        : null);

  const result = parseDateInput(text);
  const typed = "value" in result ? result.value : undefined;
  const error = typed
    ? problemOf(typed)
    : "error" in result
      ? (TYPED_ERROR_TEXT[result.error] ?? null)
      : null;
  const preview = typed && !error ? typed : undefined;

  const [month, setMonth] = React.useState(() =>
    startOfMonth(fromISODate(initialValue ?? value ?? max))
  );

  // Opening the calendar focuses its selected (or current) day; going back
  // focuses Custom date.
  const viewChanged = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!viewChanged.current) return;
    viewChanged.current = false;
    if (view === "options") {
      customRef.current?.focus({ preventScroll: true });
      return;
    }
    rootRef.current
      ?.querySelector<HTMLButtonElement>(
        '[data-day] button[tabindex="0"], [data-selected] button'
      )
      ?.focus({ preventScroll: true });
  }, [view]);
  const showView = (next: "options" | "calendar") => {
    viewChanged.current = true;
    if (next === "calendar" && preview) {
      setMonth(startOfMonth(fromISODate(preview)));
    }
    setView(next);
  };

  const customSelected =
    !!value && !options.some((option) => option.value === value);
  const summary = value
    ? `Selected ${formatLongDate(value)} · ${formatRelative(value).toLowerCase()}`
    : rangeHint;

  // The rows step with the arrow keys; ArrowDown from the input enters them
  // and ArrowUp from the first leaves.
  const moveThroughRows = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const fromInput = event.target === inputRef.current;
    if (fromInput && event.key !== "ArrowDown") return;
    const rows = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>(
        FILTER_DRAWER_ITEM_SELECTOR
      ) ?? []
    );
    const index = rows.indexOf(event.target as HTMLElement);
    if (!fromInput && index < 0) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index === 0) {
      inputRef.current?.focus();
      return;
    }
    const next =
      fromInput || event.key === "Home"
        ? 0
        : event.key === "End"
          ? rows.length - 1
          : Math.min(
              rows.length - 1,
              Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1))
            );
    rows[next]?.focus();
  };

  const hintId = `${id}-hint`;
  const rowClassName = "w-full justify-start px-3 font-medium";
  const dateClassName =
    "text-muted-foreground ms-auto text-xs font-normal tabular-nums";

  return (
    <div
      ref={rootRef}
      data-slot="date-preset-picker"
      className="flex max-w-full flex-col"
      onKeyDown={(event) => {
        if (view === "options") moveThroughRows(event);
      }}
    >
      {view === "calendar" ? (
        <>
          <FilterHeader
            label="Custom date"
            onBack={() => showView("options")}
          />
          <JumpCalendar
            month={month}
            onMonthChange={setMonth}
            min={minDate}
            max={maxDate}
            selected={value ? fromISODate(value) : undefined}
            preview={preview ? fromISODate(preview) : undefined}
            onPick={(day) => {
              const date = toISODate(day);
              if (!problemOf(date)) onPick(date);
            }}
          />
          <div
            aria-live="polite"
            className="text-muted-foreground border-t p-3 text-xs"
          >
            {summary}
          </div>
        </>
      ) : (
        <>
          {!hideHeader && (
            <div className="px-3 pt-3">
              <p className="text-sm font-medium">{title}</p>
              {description && (
                <p className="text-muted-foreground text-xs">{description}</p>
              )}
            </div>
          )}
          <Field data-invalid={!!error} className="gap-1.5 px-3 pt-3">
            <FieldLabel htmlFor={`${id}-input`}>
              Type a date or how long ago
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                ref={inputRef}
                id={`${id}-input`}
                autoFocus
                autoComplete="off"
                placeholder="14/11/2026 or 3 weeks ago"
                aria-invalid={!!error}
                aria-describedby={hintId}
                aria-keyshortcuts="ArrowDown"
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (preview) onPick(preview);
                }}
              />
            </InputGroup>
            {/* One live region, so a hint replacing an error (or the other
                way round) is announced, without an alert per keystroke. */}
            <div id={hintId} aria-live="polite" className="min-h-6">
              {error ? (
                <FieldError>{error}</FieldError>
              ) : (
                <FieldDescription className="flex items-center gap-2">
                  {preview ? (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        {formatLongDate(preview)} ·{" "}
                        {formatRelative(preview).toLowerCase()}
                      </span>
                      <Kbd aria-hidden="true">Enter</Kbd>
                      <span className="sr-only">Press Enter to pick it</span>
                    </>
                  ) : (
                    "Also 14/11, 12 Mar 2025, 2w or yesterday"
                  )}
                </FieldDescription>
              )}
            </div>
          </Field>
          <FilterSurfaceContext.Provider value="popup">
            <div
              role="menu"
              aria-label={`${title}: quick picks`}
              className="flex flex-col gap-1 p-2"
            >
              {options.map((option) => {
                const active = option.value === value;
                const date = formatShortDate(option.value);
                const fullDetail = option.detail ?? detailFor(option.value);
                // A detail that's only the date again would repeat it.
                const detail = fullDetail !== date ? fullDetail : undefined;
                return (
                  <FilterMenuItem
                    key={`${option.label}-${option.value}`}
                    disabled={!!problemOf(option.value)}
                    aria-current={active ? "date" : undefined}
                    className={rowClassName}
                    onSelect={() => onPick(option.value)}
                  >
                    {option.label}
                    {detail && (
                      <span className="text-muted-foreground text-xs font-normal">
                        {detail}
                      </span>
                    )}
                    <span className={dateClassName}>{date}</span>
                    <Check
                      aria-hidden="true"
                      className={cn("text-primary", !active && "invisible")}
                    />
                  </FilterMenuItem>
                );
              })}
              <FilterMenuItem
                ref={customRef}
                aria-current={customSelected ? "date" : undefined}
                className={rowClassName}
                onSelect={() => showView("calendar")}
              >
                <CalendarDays
                  aria-hidden="true"
                  className="text-muted-foreground"
                />
                Custom date
                {customSelected && value && (
                  <>
                    <span className={dateClassName}>
                      {formatShortDate(value)}
                    </span>
                    <Check aria-hidden="true" className="text-primary" />
                  </>
                )}
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "text-muted-foreground",
                    !customSelected && "ms-auto"
                  )}
                />
              </FilterMenuItem>
            </div>
          </FilterSurfaceContext.Provider>
        </>
      )}
    </div>
  );
}

// ─── Mobile: radio rows inside a Drawer ──────────────────────────────────────

export interface OptionRow {
  value: string;
  label: React.ReactNode;
  /** Plain-text label, for accessible names when label is rich. */
  text?: string;
  meaning?: string;
  right?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
  heading?: string;
}

/**
 * A heading above rows in a drawer list. Same type as an input's label
 * (CareUI FieldLabel: text-sm, medium, snug), 4px above the first row.
 */
export const LIST_HEADING_CLASS =
  "text-foreground pt-3 pb-1 text-sm leading-snug font-medium";

/** The same heading style for CommandGroup headings in mobile search lists. */
export const COMMAND_HEADING_CLASS =
  "**:[[cmdk-group-heading]]:text-foreground **:[[cmdk-group-heading]]:text-sm **:[[cmdk-group-heading]]:leading-snug";

/** Splits rows into groups at each heading or separator. */
function groupRows(options: OptionRow[]) {
  const groups: { heading?: string; rows: OptionRow[] }[] = [];
  for (const option of options) {
    if (!groups.length || option.heading || option.separatorBefore) {
      groups.push({ heading: option.heading, rows: [] });
    }
    groups[groups.length - 1].rows.push(option);
  }
  return groups;
}

/** Big-target radio rows. Tapping a row picks it; arrow keys move between rows. */
export function OptionList({
  label,
  showLabel = false,
  grouped = false,
  options,
  value,
  onSelect,
}: {
  label: string;
  /** Show the label above the rows, styled like an input's label. */
  showLabel?: boolean;
  /**
   * Drawer list groups, as care_fe's pickers: a row with a `heading` or
   * `separatorBefore` starts a group, set apart by a border across the
   * drawer, its heading in the popover-list label style. Rows sit flush.
   * Put the list in a body with `drawerList` padding.
   */
  grouped?: boolean;
  options: OptionRow[];
  value?: string;
  onSelect: (value: string) => void;
}) {
  const legendId = React.useId();
  const enabled = options.filter((option) => !option.disabled);
  const tabStop =
    enabled.find((option) => option.value === value)?.value ??
    enabled[0]?.value;

  const renderRow = (option: OptionRow) => {
    const checked = option.value === value;
    return (
      // Only the picked row is bordered, in CareUI's checked colours
      // (FieldLabel's Choice Card). The others keep a transparent border, so
      // picking doesn't shift anything.
      <Item
        key={option.value}
        asChild
        size="sm"
        className={cn(
          "min-h-12 flex-nowrap text-left text-base",
          // In a grouped drawer list the text starts 16px in, as the title.
          grouped && "px-2",
          checked &&
            "border-primary-600 bg-primary-50 text-primary-950 dark:border-primary-500/50 dark:bg-primary-950/70 dark:text-primary-300",
          !option.disabled && "active:bg-muted",
          option.disabled && "opacity-50"
        )}
      >
        <button
          type="button"
          role="radio"
          aria-checked={checked}
          disabled={option.disabled}
          tabIndex={option.value === tabStop ? 0 : -1}
          onClick={() => onSelect(option.value)}
        >
          {/* Value and meaning share a line ("1-0-1  Twice a day"); a long
              meaning wraps below. */}
          <ItemContent className="min-w-0 flex-row flex-wrap items-baseline gap-x-2 gap-y-0">
            <ItemTitle
              className={cn(
                "text-base font-medium",
                option.destructive && "text-destructive"
              )}
            >
              {option.label}
            </ItemTitle>
            {option.meaning && (
              <ItemDescription
                className={cn(
                  "text-sm",
                  option.destructive && "text-destructive"
                )}
              >
                {option.meaning}
              </ItemDescription>
            )}
          </ItemContent>
          {option.right && (
            <span className="text-muted-foreground text-sm whitespace-nowrap tabular-nums">
              {option.right}
            </span>
          )}
          <Check
            aria-hidden="true"
            className={cn(
              "text-primary size-5 shrink-0",
              !checked && "invisible"
            )}
          />
        </button>
      </Item>
    );
  };

  const list = (
    <div
      role="radiogroup"
      aria-label={showLabel ? undefined : label}
      aria-labelledby={showLabel ? legendId : undefined}
      data-slot={showLabel ? "radio-group" : undefined}
      className={cn("flex flex-col", !grouped && "gap-0.5")}
      onKeyDown={(event) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          return;
        }
        const radios = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            '[role="radio"]:not(:disabled)'
          )
        );
        const index = radios.indexOf(event.target as HTMLButtonElement);
        if (index < 0) return;
        event.preventDefault();
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? radios.length - 1
              : (index + (event.key === "ArrowDown" ? 1 : -1) + radios.length) %
                radios.length;
        radios[next]?.focus();
      }}
    >
      {grouped
        ? groupRows(options).map((group, index) => (
            <div
              key={index}
              role="group"
              aria-labelledby={
                group.heading ? `${legendId}-${index}` : undefined
              }
              className={drawerListGroup}
            >
              {group.heading && (
                <p id={`${legendId}-${index}`} className={popoverListLabel}>
                  {group.heading}
                </p>
              )}
              {group.rows.map((option) => renderRow(option))}
            </div>
          ))
        : options.map((option) => (
            <React.Fragment key={option.value}>
              {option.separatorBefore && <Separator className="my-1.5" />}
              {option.heading && (
                <p className={LIST_HEADING_CLASS}>{option.heading}</p>
              )}
              {renderRow(option)}
            </React.Fragment>
          ))}
    </div>
  );
  if (!showLabel) return list;
  // CareUI's labelled radio group: FieldSet + FieldLegend variant="label".
  return (
    <FieldSet className="gap-0">
      {/* Same leading and gap as FieldLabel above an input. */}
      <FieldLegend id={legendId} variant="label" className="mb-1 leading-snug">
        {label}
      </FieldLegend>
      {list}
    </FieldSet>
  );
}

/** Presets with details, plus "Other date" that reveals a calendar. */
export function DatePresetList(
  props: DateChoiceProps & {
    /** Opens the full date picker in place of these presets. */
    onOther: () => void;
  }
) {
  const { title, options, onPick, onOther } = props;
  return (
    <div className="flex flex-col gap-2">
      <OptionList
        label={title}
        value={currentValue(props)}
        options={options.map((option) => {
          const date = formatShortDate(option.value);
          return {
            value: option.value,
            label: option.label,
            // The date sits on the right; a detail that's only the date again
            // (onset presets) would repeat it.
            meaning: option.detail === date ? undefined : option.detail,
            right: date,
          };
        })}
        onSelect={onPick}
      />
      <Separator />
      <Button
        type="button"
        variant="ghost"
        className="h-12 justify-start gap-3 px-3 text-base no-underline"
        onClick={onOther}
      >
        <CalendarDays aria-hidden="true" className="size-5" />
        Other date
        <ChevronRight
          aria-hidden="true"
          className="text-muted-foreground ms-auto size-5"
        />
      </Button>
    </div>
  );
}
