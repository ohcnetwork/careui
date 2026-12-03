import * as React from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import {
  type DatePreset,
  formatLongDate,
  formatShortDate,
  fromISODate,
  parseTypedDate,
  toISODate,
} from "./model";

export interface DateOption extends DatePreset {
  /** Right-hand detail, e.g. "Lasted 5 days" or "3 Dec". */
  detail?: string;
}

export interface DateChoiceProps {
  title: string;
  description?: string;
  options: DateOption[];
  /** Pre-selected option value, so Enter accepts it. */
  initialValue?: string;
  /** Why a date can't be used, or null. */
  validate: (value: string) => string | null;
  detailFor: (value: string) => string | undefined;
  /** Bounds for the calendar. */
  min?: string;
  max: string;
  /** Shown under the calendar, e.g. "Between 2 Dec 2026 and today." */
  rangeHint: string;
  onPick: (value: string) => void;
  /** Hide the title when the surrounding UI already names the date. */
  hideHeader?: boolean;
}

// ─── Desktop: Command list inside a Popover ──────────────────────────────────

/** Presets, a typed date and "Other date" with a calendar. Today is pre-selected. */
export function DatePresetCommand({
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
}: DateChoiceProps) {
  const [view, setView] = React.useState<"list" | "calendar">("list");
  const [text, setText] = React.useState("");
  const fallback = initialValue ?? options[0]?.value ?? "other";
  const [selected, setSelected] = React.useState(fallback);
  const typed = parseTypedDate(text);
  const typedProblem = typed ? validate(typed) : null;

  if (view === "calendar") {
    return (
      <div className="flex flex-col gap-2 p-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="no-underline"
            aria-label="Back to quick picks"
            onClick={() => setView("list")}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <p className="text-sm font-medium">{title}</p>
        </div>
        <Calendar
          autoFocus
          mode="single"
          selected={initialValue ? fromISODate(initialValue) : undefined}
          defaultMonth={fromISODate(initialValue ?? max)}
          startMonth={min ? fromISODate(min) : undefined}
          endMonth={fromISODate(max)}
          disabled={[
            ...(min ? [{ before: fromISODate(min) }] : []),
            { after: fromISODate(max) },
          ]}
          onSelect={(date) => date && onPick(toISODate(date))}
          className="bg-transparent p-0"
        />
        <p className="text-muted-foreground px-1 text-xs">{rangeHint}</p>
      </div>
    );
  }

  return (
    <Command
      shouldFilter={false}
      loop
      value={selected}
      onValueChange={setSelected}
      className="rounded-md! bg-transparent"
    >
      {!hideHeader && (
        <div className="px-3 pt-3">
          <p className="text-sm font-medium">{title}</p>
          {description && (
            <p className="text-muted-foreground text-xs">{description}</p>
          )}
        </div>
      )}
      <CommandInput
        autoFocus
        aria-label={`${title} — type a date`}
        placeholder="Type a date, e.g. 3 Dec"
        value={text}
        onValueChange={(next) => {
          setText(next);
          const parsed = parseTypedDate(next);
          setSelected(parsed ? `typed:${parsed}` : fallback);
        }}
      />
      <CommandList className="max-h-80 p-1">
        {text.trim() && !typed && (
          <p className="text-muted-foreground px-2 py-2 text-xs" role="status">
            Not a date yet. Try “3 Dec” or “03/12/2026”.
          </p>
        )}
        {typed && (
          <CommandItem
            value={`typed:${typed}`}
            disabled={!!typedProblem}
            onSelect={() => onPick(typed)}
            className="[&>svg:last-child]:hidden"
          >
            <span className="font-medium">{formatLongDate(typed)}</span>
            <span
              className={cn(
                "ml-auto text-xs",
                typedProblem ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {typedProblem ?? detailFor(typed)}
            </span>
          </CommandItem>
        )}
        <CommandGroup heading="Quick picks">
          {options.map((option) => (
            <CommandItem
              key={option.value}
              value={option.value}
              onSelect={() => onPick(option.value)}
              className="gap-4 [&>svg:last-child]:hidden"
            >
              <span>{option.label}</span>
              <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                {option.detail}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup>
          <CommandItem value="other" onSelect={() => setView("calendar")}>
            <CalendarDays aria-hidden="true" />
            Other date…
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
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

/** Big-target radio rows. Tapping a row picks it; arrow keys move between rows. */
export function OptionList({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: OptionRow[];
  value?: string;
  onSelect: (value: string) => void;
}) {
  const enabled = options.filter((option) => !option.disabled);
  const tabStop =
    enabled.find((option) => option.value === value)?.value ??
    enabled[0]?.value;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-col gap-0.5"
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
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <React.Fragment key={option.value}>
            {option.separatorBefore && <Separator className="my-1.5" />}
            {option.heading && (
              <p className="text-muted-foreground px-3 pt-3 pb-1 text-xs font-medium">
                {option.heading}
              </p>
            )}
            <Item
              asChild
              size="sm"
              className={cn(
                "min-h-14 flex-nowrap text-left text-base",
                checked && "bg-primary-50 dark:bg-primary-950/40",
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
                <ItemContent className="min-w-0">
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
          </React.Fragment>
        );
      })}
    </div>
  );
}

/** Presets with details, plus "Other date" that reveals a calendar. */
export function DatePresetList({
  title,
  options,
  initialValue,
  onPick,
  onOther,
}: DateChoiceProps & {
  /** Opens the full date picker in place of these presets. */
  onOther: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <OptionList
        label={title}
        value={initialValue}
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
