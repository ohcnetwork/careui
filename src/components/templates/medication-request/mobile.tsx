import * as React from "react";
import {
  addMonths,
  differenceInCalendarDays,
  format,
  isSameMonth,
  startOfDay,
  startOfMonth,
} from "date-fns";
import type { DateRange } from "react-day-picker";
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleMinus,
  ClipboardList,
  History,
  ListFilter,
  MoreHorizontal,
  Pill,
  Plus,
  Search,
  Star,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Indicator } from "@/components/ui/indicator";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Item } from "@/components/ui/item";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import {
  COMMAND_HEADING_CLASS,
  LIST_HEADING_CLASS,
  OptionList,
} from "../diagnosis/date-pickers";
import { Highlight } from "../diagnosis/parts";
import {
  ADMINISTRATION_METHODS,
  createMedication,
  DAY_RANGE_PATTERN,
  DOSE_UNITS,
  type DoseLine,
  DURATION_UNITS,
  DURATIONS,
  type FavoritePicks,
  formatDosage,
  INSTRUCTIONS,
  MEDICATION_FORM_ICONS,
  MEDICATION_INTENTS,
  MEDICATION_PICKER_ITEMS,
  MEDICATION_PRODUCT_CATEGORIES,
  MEDICATION_PRODUCT_TYPES,
  MEDICATION_SITES,
  MEDICATION_SOURCES,
  type MedicationCatalogItem,
  nextDose,
  type MedicationProductType,
  type MedicationRequest,
  type MedicationRequestState,
  type MedicationSource,
  parseDosage,
  PICKER_ITEM_BY_MEDICINE,
  PRN_REASONS,
  PRN_SCHEDULE,
  productCategoryKey,
  REQUESTERS,
  ROUTES,
  SCHEDULE_DESCRIPTIONS,
  SCHEDULE_VALUES,
} from "./model";

type DoseTarget = { medId: string; doseId: string };
type DurationPanel = "list" | "custom" | "range" | "dates";

/**
 * A new medicine or taper step walks through the drawers in the order a
 * prescription is written: dose, schedule, reason for SOS (SOS only), then
 * duration. Each step's Back returns to the one before.
 */
type Guided = { guided?: boolean };

type DrawerState =
  | ({ kind: "dosage" } & Guided & DoseTarget)
  | ({ kind: "schedule" } & Guided & DoseTarget)
  | ({
      kind: "duration";
      panel: DurationPanel;
      /** Picking a schedule chains on to the duration; Back returns to it. */
      fromSchedule?: boolean;
    } & Guided &
      DoseTarget)
  | ({ kind: "instructions" } & DoseTarget)
  | ({ kind: "prn" } & Guided & DoseTarget)
  | ({ kind: "administration" } & DoseTarget)
  | { kind: "intent"; medId: string }
  | { kind: "medication-requester"; medId: string }
  | { kind: "requester" }
  | { kind: "filters" };

const SOURCE_BADGE_VARIANTS: Record<
  MedicationSource,
  "success" | "info" | "warning" | "neutral"
> = {
  Personal: "success",
  Formulary: "info",
  Org: "warning",
  Catalog: "neutral",
};

/** Sentinel for "Not specified" in radio lists, which can't hold null. */
const NONE = "__none__";
const ALL_ENTRIES = "__all__";

/** Chosen chips get the same primary tint as a checked option row. */
const chipPressedClassName =
  "aria-pressed:border-primary aria-pressed:bg-primary-50 aria-pressed:text-foreground dark:aria-pressed:bg-primary-950/40";

const QUICK_AMOUNTS = [
  { value: "1/2", label: "½" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
];

function medicineTitle(medicine: string) {
  return PICKER_ITEM_BY_MEDICINE.get(medicine)?.title ?? medicine;
}

function listSummary(items: string[], max = 2) {
  return `${items.slice(0, max).join(", ")}${items.length > max ? ` +${items.length - max}` : ""}`;
}

function unitLabel(unit: string) {
  return unit === "international unit" ? "IU" : unit;
}

function durationText(amount: number, unit: string) {
  return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

/** "3 tablets, 1-0-0, Day 1–3" for row names and chips. */
function describeDose(dose: DoseLine) {
  return [
    parseDosage(dose.dosage).amount ? dose.dosage : "no dose",
    dose.schedule
      ? `${dose.schedule} (${SCHEDULE_DESCRIPTIONS.get(dose.schedule) ?? ""})`
      : "no schedule",
    dose.duration ?? "no duration",
    dose.instructions.join(", "),
    dose.schedule === PRN_SCHEDULE && dose.prnReasons.length
      ? `as needed for ${dose.prnReasons.join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join(", ");
}

function useFocusById() {
  const [target, setTarget] = React.useState<{ id: string } | null>(null);
  React.useEffect(() => {
    if (!target) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const el = document.getElementById(target.id);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "nearest" });
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [target]);
  return React.useCallback((id: string) => setTarget({ id }), []);
}

/**
 * A single dose opens ready to edit. A taper opens with every step closed so
 * the whole plan reads at a glance; a tap opens the step to change.
 */
function firstOpenDose(medication: MedicationRequest | undefined) {
  return medication?.doses.length === 1 ? medication.doses[0].id : null;
}

// ─── List row (text only) ────────────────────────────────────────────────────

function Missing({ children }: { children: React.ReactNode }) {
  return <span className="text-placeholder-foreground">{children}</span>;
}

/** "1 Tablet · 1-0-1 · 5 days", with the gaps called out. */
function DoseSummary({ dose }: { dose: DoseLine }) {
  return (
    <>
      {parseDosage(dose.dosage).amount ? (
        dose.dosage
      ) : (
        <Missing>No dose</Missing>
      )}
      {" · "}
      {dose.schedule ?? <Missing>No schedule</Missing>}
      {" · "}
      {dose.duration ?? <Missing>No duration</Missing>}
    </>
  );
}

function MobileRow({
  id,
  medication,
  index,
  flash,
  onOpen,
}: {
  id: string;
  medication: MedicationRequest;
  index: number;
  flash: boolean;
  onOpen: () => void;
}) {
  const tapering = medication.doses.length > 1;
  const routes = Array.from(
    new Set(medication.doses.map((dose) => dose.route))
  ).filter((route) => route !== "Oral");
  const meta = [
    ...routes,
    medication.intent !== "Order" ? medication.intent : "",
    medication.note.trim() ? "Note" : "",
  ].filter(Boolean);

  return (
    <Item
      asChild
      className={cn(
        "flex-nowrap items-start gap-0 rounded-none border-0 py-4 pr-4 pl-0 text-left transition-colors duration-700",
        "active:bg-muted/60",
        flash && "motion-safe:bg-primary-50 motion-safe:dark:bg-primary-950/40"
      )}
    >
      <button
        type="button"
        id={id}
        aria-label={`${index + 1}. ${medicineTitle(medication.medicine)}. ${medication.doses
          .map(
            (dose, doseIndex) =>
              `${tapering ? `Dose ${doseIndex + 1}: ` : ""}${describeDose(dose)}`
          )
          .join(
            ". "
          )}${medication.note.trim() ? ". Has a note" : ""}. Open details`}
        onClick={onOpen}
      >
        <span className="text-muted-foreground w-11 shrink-0 text-center text-sm leading-5.5 tabular-nums">
          {index + 1}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="line-clamp-2 text-base leading-5.5 font-semibold">
            {medicineTitle(medication.medicine)}
          </span>
          <span
            className={cn(
              "flex flex-col",
              tapering && "divide-border divide-y divide-dashed"
            )}
          >
            {medication.doses.map((dose) => (
              <span
                key={dose.id}
                className={cn("flex flex-col", tapering && "py-1")}
              >
                <span className="text-sm tabular-nums">
                  <DoseSummary dose={dose} />
                </span>
                {(dose.instructions.length > 0 ||
                  (dose.schedule === PRN_SCHEDULE &&
                    dose.prnReasons.length > 0)) && (
                  <span className="text-muted-foreground text-sm">
                    {[
                      dose.schedule === PRN_SCHEDULE && dose.prnReasons.length
                        ? `SOS for ${dose.prnReasons.join(", ")}`
                        : "",
                      dose.instructions.join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </span>
            ))}
          </span>
          {meta.length > 0 && (
            <span className="text-muted-foreground text-xs">
              {meta.map((part, partIndex) => (
                <React.Fragment key={part}>
                  {partIndex > 0 && " · "}
                  <span className={cn(part === "Note" && "font-semibold")}>
                    {part}
                  </span>
                </React.Fragment>
              ))}
            </span>
          )}
        </span>
      </button>
    </Item>
  );
}

// ─── Focused card setting row ────────────────────────────────────────────────

function SettingRow({
  id,
  label,
  value,
  sub,
  ariaLabel,
  onClick,
}: {
  id: string;
  label: React.ReactNode;
  /** Leave empty for "Add". */
  value?: React.ReactNode;
  sub?: string;
  ariaLabel?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      id={id}
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      onClick={onClick}
      className="focus-visible:ring-ring/50 active:bg-muted/60 flex min-h-16 w-full items-center gap-3 border-t px-1 py-2 text-left outline-none focus-visible:ring-3"
    >
      <span className="text-muted-foreground w-24 shrink-0 text-sm">
        {label}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-end text-right">
        <span className="text-base font-medium tabular-nums">
          {value || (
            <span className="text-muted-foreground font-normal">Add</span>
          )}
        </span>
        {sub && <span className="text-muted-foreground text-sm">{sub}</span>}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="text-muted-foreground size-5"
      />
    </button>
  );
}

function DrawerHead({
  title,
  description,
  onBack,
  backLabel = "Back",
}: {
  title: React.ReactNode;
  description?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  return (
    <DrawerHeader className="pb-2">
      <div className="flex items-center gap-1">
        {onBack && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-ml-2 no-underline"
            aria-label={backLabel}
            onClick={onBack}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
      </div>
      {description && <DrawerDescription>{description}</DrawerDescription>}
    </DrawerHeader>
  );
}

/** A row that leads to another panel in the same drawer. */
function NavRow({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof CalendarDays;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-12 justify-start gap-3 px-3 text-base no-underline"
      onClick={onClick}
    >
      <Icon aria-hidden="true" className="size-5" />
      {label}
      <ChevronRight
        aria-hidden="true"
        className="text-muted-foreground ms-auto size-5"
      />
    </Button>
  );
}

/** Count, Done and Clear, in the desktop footer's order. Touch-sized. */
function PickFooter({
  count,
  onDone,
  onClear,
  doneLabel = "Done",
}: {
  count?: number;
  onDone: () => void;
  onClear?: () => void;
  doneLabel?: string;
}) {
  return (
    <DrawerFooter className="flex-row items-center gap-2 border-t">
      <span
        role={count === undefined ? undefined : "status"}
        className="text-muted-foreground min-w-0 flex-1 truncate px-1 text-sm"
      >
        {count === undefined ? "" : `${count} selected`}
      </span>
      <Button type="button" size="lg" className="order-last" onClick={onDone}>
        {doneLabel}
      </Button>
      {onClear && (
        <Button
          type="button"
          variant="ghost"
          size="lg"
          focusableWhenDisabled
          disabled={count === 0}
          className="text-muted-foreground no-underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
          onClick={onClear}
        >
          Clear
        </Button>
      )}
    </DrawerFooter>
  );
}

// ─── Multi-select with favourites (instructions, reasons for SOS) ────────────

function MultiPick({
  title,
  description,
  value,
  onChange,
  options,
  picks,
  allLabel,
  searchLabel,
  emptyText,
  onDone,
  doneLabel,
  onBack,
}: {
  title: string;
  description: string;
  value: string[];
  onChange: (next: string[]) => void;
  options: string[];
  picks: FavoritePicks;
  allLabel: string;
  searchLabel: string;
  emptyText: string;
  onDone: () => void;
  doneLabel?: string;
  onBack?: { label: string; run: () => void };
}) {
  const [query, setQuery] = React.useState("");
  const search = query.trim().toLowerCase();
  const { favorites, toggleFavorite, recents, recordRecents } = picks;
  const matches = (item: string) => item.toLowerCase().includes(search);
  const favoriteItems = favorites.filter(matches);
  const recentItems = recents.filter(
    (item) => !favorites.includes(item) && matches(item)
  );
  const listed = new Set([...favoriteItems, ...recentItems]);
  const groups = [
    { heading: "Favourites", items: favoriteItems },
    { heading: "Recently used", items: recentItems },
    {
      heading: allLabel,
      items: options.filter((o) => !listed.has(o) && matches(o)),
    },
  ].filter((group) => group.items.length > 0);

  const toggle = (item: string, checked: boolean) => {
    if (checked) recordRecents([item]);
    onChange(checked ? [...value, item] : value.filter((v) => v !== item));
  };

  return (
    <>
      <DrawerHead
        title={title}
        description={description}
        backLabel={onBack?.label}
        onBack={onBack?.run}
      />
      <div className="mx-auto w-full max-w-lg px-4 pb-2">
        <Input
          type="search"
          className="bg-background h-12 text-base md:text-base"
          placeholder={searchLabel}
          aria-label={searchLabel}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <DrawerBody className="pt-0">
        {groups.map((group) => (
          <div key={group.heading} role="group" aria-label={group.heading}>
            <p className={LIST_HEADING_CLASS}>{group.heading}</p>
            {group.items.map((item) => {
              const starred = favorites.includes(item);
              return (
                <div key={item} className="relative">
                  <Item
                    asChild
                    size="sm"
                    className="active:bg-muted min-h-12 flex-nowrap pr-14"
                  >
                    <label>
                      <Checkbox
                        checked={value.includes(item)}
                        onCheckedChange={(checked) => toggle(item, !!checked)}
                      />
                      <span className="text-base">{item}</span>
                    </label>
                  </Item>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    aria-label={`${starred ? "Remove" : "Add"} ${item} ${starred ? "from" : "to"} favourites`}
                    aria-pressed={starred}
                    className="absolute end-1 top-1/2 -translate-y-1/2 no-underline"
                    onClick={() => toggleFavorite(item)}
                  >
                    <Star
                      aria-hidden="true"
                      className={cn(
                        "size-5",
                        starred && "fill-current text-amber-500"
                      )}
                    />
                  </Button>
                </div>
              );
            })}
          </div>
        ))}
        {groups.length === 0 && (
          <p className="text-muted-foreground py-6 text-center text-sm">
            {emptyText}
          </p>
        )}
      </DrawerBody>
      <PickFooter
        count={value.length}
        onDone={onDone}
        doneLabel={doneLabel}
        onClear={() => onChange([])}
      />
    </>
  );
}

// ─── Dose amount ─────────────────────────────────────────────────────────────

function DosagePanel({
  dose,
  description,
  onChange,
  onDone,
  doneLabel = "Done",
}: {
  dose: DoseLine;
  description: string;
  onChange: (dosage: string) => void;
  onDone: () => void;
  doneLabel?: string;
}) {
  const inputId = React.useId();
  const { amount, unit } = parseDosage(dose.dosage);
  const fraction = /^\d+\/[1-9]\d*$/.test(amount);
  return (
    <>
      <DrawerHead title="Dose" description={description} />
      <DrawerBody className="flex flex-col gap-3 pt-0">
        <div
          role="group"
          aria-label="Common amounts"
          className="grid grid-cols-4 gap-2"
        >
          {QUICK_AMOUNTS.map((option) => (
            <Toggle
              key={option.value}
              type="button"
              variant="outline"
              size="lg"
              className={cn(
                "h-12 text-base tabular-nums",
                chipPressedClassName
              )}
              aria-label={option.value === "1/2" ? "Half" : option.value}
              pressed={amount === option.value}
              onPressedChange={() => onChange(formatDosage(option.value, unit))}
            >
              {option.label}
            </Toggle>
          ))}
        </div>
        <Field>
          <FieldLabel htmlFor={inputId}>Other amount</FieldLabel>
          <Input
            id={inputId}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            placeholder="e.g. 1.5 or 1/4"
            className={cn(
              "bg-background h-12 text-base tabular-nums md:text-base",
              fraction && "diagonal-fractions"
            )}
            value={amount}
            onChange={(event) =>
              onChange(
                formatDosage(event.target.value.replace(/[^0-9./]/g, ""), unit)
              )
            }
          />
        </Field>
        <OptionList
          label="Unit"
          showLabel
          value={unit || undefined}
          options={DOSE_UNITS.map((option) => ({
            value: option,
            label: option,
          }))}
          onSelect={(next) => onChange(formatDosage(amount, next))}
        />
      </DrawerBody>
      <DrawerFooter className="flex-row items-center gap-2 border-t">
        <span
          role="status"
          className={cn(
            "min-w-0 flex-1 truncate px-1 text-base font-medium tabular-nums",
            fraction && "diagonal-fractions"
          )}
        >
          {amount ? (
            formatDosage(amount, unitLabel(unit))
          ) : (
            <Missing>Pick an amount</Missing>
          )}
        </span>
        {/* No amount, no dose: nothing to confirm or carry on with yet. */}
        <Button type="button" size="lg" disabled={!amount} onClick={onDone}>
          {doneLabel}
        </Button>
      </DrawerFooter>
    </>
  );
}

// ─── Duration ────────────────────────────────────────────────────────────────

function initialDurationPanel(
  value: string | null,
  previous?: string | null
): DurationPanel {
  return DAY_RANGE_PATTERN.test(value ?? "") ||
    (!value && DAY_RANGE_PATTERN.test(previous ?? ""))
    ? "range"
    : "list";
}

function DurationPanels({
  panel,
  value,
  previousDuration,
  description,
  onPanelChange,
  onBack,
  onPick,
}: {
  panel: DurationPanel;
  value: string | null;
  /** The prior dose's duration; a day range there makes this dose continue it. */
  previousDuration?: string | null;
  description: string;
  onPanelChange: (panel: DurationPanel) => void;
  /** Back from the list, e.g. to the schedule that chained here. */
  onBack?: { label: string; run: () => void };
  onPick: (duration: string | null) => void;
}) {
  const idPrefix = React.useId();
  const [customAmount, setCustomAmount] = React.useState(() => {
    const match = value?.match(/^(\d+(?:\.\d+)?)\s/);
    return match?.[1] ?? "";
  });
  const [customUnit, setCustomUnit] = React.useState(() => {
    const unit = value?.match(/^\d+(?:\.\d+)?\s+([a-z]+?)s?$/i)?.[1];
    return unit && DURATION_UNITS.includes(unit) ? unit : "day";
  });
  const [rangeStart, setRangeStart] = React.useState(() => {
    const [, start = ""] = value?.match(DAY_RANGE_PATTERN) ?? [];
    const previousEnd = previousDuration?.match(DAY_RANGE_PATTERN)?.[2];
    return start || (previousEnd ? String(Number(previousEnd) + 1) : "");
  });
  const [rangeEnd, setRangeEnd] = React.useState(
    () => value?.match(DAY_RANGE_PATTERN)?.[2] ?? ""
  );
  // Fixed dates: a course usually starts today, so the next tap sets the end.
  const [dates, setDates] = React.useState<DateRange>(() => ({
    from: startOfDay(new Date()),
  }));
  const [dateEdge, setDateEdge] = React.useState<"from" | "to">("to");
  const [shownMonth, setShownMonth] = React.useState(() =>
    startOfMonth(new Date())
  );

  const amount = Number(customAmount);
  const customValid = customAmount !== "" && amount > 0;
  const start = Number(rangeStart);
  const end = Number(rangeEnd);
  const rangeValid =
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 1 &&
    end >= start &&
    rangeEnd !== "";
  const datesText =
    dates?.from && dates.to
      ? `${format(dates.from, "d MMM")} – ${format(dates.to, "d MMM")}`
      : null;

  const backToList = {
    label: "Back to durations",
    run: () => onPanelChange("list"),
  };

  if (panel === "list") {
    return (
      <>
        <DrawerHead
          title="Duration"
          description={description}
          backLabel={onBack?.label}
          onBack={onBack?.run}
        />
        <DrawerBody className="flex flex-col gap-2 pt-0">
          <OptionList
            label="Duration"
            value={value ?? undefined}
            options={DURATIONS.map((option) => ({
              value: option,
              label: option,
            }))}
            onSelect={onPick}
          />
          <Separator />
          <NavRow
            icon={Timer}
            label="Other duration"
            onClick={() => onPanelChange("custom")}
          />
          <NavRow
            icon={ArrowLeftRight}
            label="Range of days"
            onClick={() => onPanelChange("range")}
          />
          <NavRow
            icon={CalendarDays}
            label="Fixed start & end dates"
            onClick={() => onPanelChange("dates")}
          />
          {value && (
            <>
              <Separator />
              <Button
                type="button"
                variant="ghost"
                className="text-destructive h-12 justify-start gap-3 px-3 text-base no-underline"
                onClick={() => onPick(null)}
              >
                <CircleMinus aria-hidden="true" className="size-5" />
                Clear duration
              </Button>
            </>
          )}
        </DrawerBody>
      </>
    );
  }

  const setLabel =
    panel === "custom"
      ? customValid
        ? `Set ${durationText(amount, customUnit)}`
        : "Set duration"
      : panel === "range"
        ? rangeValid
          ? `Set Day ${start}–${end}`
          : "Set range"
        : datesText
          ? `Set ${datesText}`
          : "Set dates";
  const canSet =
    panel === "custom"
      ? customValid
      : panel === "range"
        ? rangeValid
        : !!datesText;
  const set = () => {
    if (!canSet) return;
    if (panel === "custom") onPick(durationText(amount, customUnit));
    else if (panel === "range") onPick(`Day ${start}–${end}`);
    else if (datesText) onPick(datesText);
  };

  return (
    <>
      <DrawerHead
        title={
          panel === "custom"
            ? "Other duration"
            : panel === "range"
              ? "Range of days"
              : "Fixed start & end dates"
        }
        description={description}
        backLabel={backToList.label}
        onBack={backToList.run}
      />
      <DrawerBody className="flex flex-col gap-4 pt-0">
        {panel === "custom" && (
          <>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-amount`}>Number</FieldLabel>
              <Input
                id={`${idPrefix}-amount`}
                type="text"
                inputMode="decimal"
                enterKeyHint="done"
                placeholder="e.g. 5"
                className="bg-background h-12 text-base tabular-nums md:text-base"
                value={customAmount}
                onChange={(event) =>
                  setCustomAmount(event.target.value.replace(/[^0-9.]/g, ""))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") set();
                }}
              />
            </Field>
            {/* Chips, not a list, so the keyboard doesn't cover the units. */}
            <div
              role="group"
              aria-label="Unit"
              className="grid grid-cols-3 gap-2"
            >
              {DURATION_UNITS.map((unit) => (
                <Toggle
                  key={unit}
                  type="button"
                  variant="outline"
                  size="lg"
                  pressed={customUnit === unit}
                  className={cn("h-12 text-base", chipPressedClassName)}
                  onPressedChange={() => setCustomUnit(unit)}
                >
                  {amount === 1 ? unit : `${unit}s`}
                </Toggle>
              ))}
            </div>
          </>
        )}
        {panel === "range" && (
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-from`}>From day</FieldLabel>
              <Input
                id={`${idPrefix}-from`}
                type="number"
                min="1"
                inputMode="numeric"
                enterKeyHint="next"
                placeholder="e.g. 1"
                className="bg-background h-12 text-base tabular-nums md:text-base"
                value={rangeStart}
                onChange={(event) => setRangeStart(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  document.getElementById(`${idPrefix}-to`)?.focus();
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-to`}>To day</FieldLabel>
              <Input
                id={`${idPrefix}-to`}
                type="number"
                min={rangeStart || "1"}
                inputMode="numeric"
                enterKeyHint="done"
                placeholder="e.g. 3"
                className="bg-background h-12 text-base tabular-nums md:text-base"
                value={rangeEnd}
                onChange={(event) => setRangeEnd(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") set();
                }}
              />
            </Field>
            {previousDuration && DAY_RANGE_PATTERN.test(previousDuration) && (
              <p className="text-muted-foreground col-span-2 text-sm">
                The dose before runs {previousDuration}.
              </p>
            )}
          </div>
        )}
        {panel === "dates" && (
          <DateRangeFields
            dates={dates}
            edge={dateEdge}
            month={shownMonth}
            onEdgeChange={(edge) => {
              setDateEdge(edge);
              const date = dates[edge];
              if (date) setShownMonth(startOfMonth(date));
            }}
            onMonthChange={setShownMonth}
            onPick={(day) => {
              if (dateEdge === "from") {
                // A start after the end clears the end, to pick it again.
                setDates({
                  from: day,
                  to: dates.to && dates.to < day ? undefined : dates.to,
                });
                setDateEdge("to");
              } else {
                setDates({ ...dates, to: day });
              }
            }}
          />
        )}
      </DrawerBody>
      {panel === "dates" ? (
        <DrawerFooter className="flex-row items-center gap-2 border-t">
          <div aria-live="polite" className="min-w-0 flex-1 px-1">
            <p className="truncate text-base font-medium">
              {datesText ??
                (dates.from ? format(dates.from, "d MMM") : "Pick dates")}
            </p>
            <p className="text-muted-foreground truncate text-sm">
              {dates.from && dates.to
                ? durationText(
                    differenceInCalendarDays(dates.to, dates.from) + 1,
                    "day"
                  )
                : "Now pick the end date"}
            </p>
          </div>
          <Button type="button" size="lg" disabled={!canSet} onClick={set}>
            Set
          </Button>
        </DrawerFooter>
      ) : (
        <DrawerFooter className="border-t">
          <Button type="button" size="lg" disabled={!canSet} onClick={set}>
            {setLabel}
          </Button>
        </DrawerFooter>
      )}
    </>
  );
}

/** Start and End as one choice: which date the next calendar tap sets. */
const segmentClassName =
  "data-pressed:border-primary data-pressed:bg-primary-50 dark:data-pressed:bg-primary-950/40 h-auto min-w-0 flex-1 flex-col items-start gap-0 px-3 py-2 text-left";

/**
 * Mobile start–end picker, laid out like Diagnosis's date panel (after
 * care_fe): the two dates on top, month controls with touch-sized buttons,
 * and a full-width calendar so each day is a large target. A course runs
 * forward, so days before today (or before the start) can't be picked.
 */
function DateRangeFields({
  dates,
  edge,
  month,
  onEdgeChange,
  onMonthChange,
  onPick,
}: {
  dates: DateRange;
  edge: "from" | "to";
  month: Date;
  onEdgeChange: (edge: "from" | "to") => void;
  onMonthChange: (month: Date) => void;
  onPick: (day: Date) => void;
}) {
  const today = startOfDay(new Date());
  const thisMonth = startOfMonth(today);
  const earliest = edge === "to" && dates.from ? dates.from : today;
  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        aria-label="Date the calendar sets"
        variant="outline"
        spacing={1}
        className="w-full"
        value={[edge]}
        onValueChange={(next) =>
          next[0] && onEdgeChange(next[0] as "from" | "to")
        }
      >
        {(["from", "to"] as const).map((which) => (
          <ToggleGroupItem
            key={which}
            value={which}
            className={segmentClassName}
          >
            <span className="text-muted-foreground text-xs">
              {which === "from" ? "Start" : "End"}
            </span>
            <span
              className={cn(
                "text-base font-medium",
                !dates[which] && "text-placeholder-foreground"
              )}
            >
              {dates[which]
                ? format(dates[which], "EEE, d MMM yyyy")
                : "Pick a date"}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex items-center">
        <p className="min-w-0 flex-1 truncate px-1 text-base font-medium">
          {format(month, "MMMM yyyy")}
        </p>
        {!isSameMonth(month, today) && (
          <Button
            type="button"
            variant="ghost"
            className="px-3"
            onClick={() => onMonthChange(thisMonth)}
          >
            Today
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          disabled={month <= thisMonth}
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next month"
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      {/* Taps go through onPick, so Start/End decides what a tap sets. */}
      <Calendar
        mode="range"
        selected={dates}
        onSelect={(_, day) => onPick(day)}
        month={month}
        onMonthChange={onMonthChange}
        disabled={{ before: earliest }}
        startMonth={thisMonth}
        fixedWeeks
        hideNavigation
        classNames={{ month_caption: "hidden", root: "w-full" }}
        className="bg-transparent p-0"
      />
    </div>
  );
}

// ─── Medicine search ─────────────────────────────────────────────────────────

type MedicineFilters = {
  sources: Set<MedicationSource>;
  types: Set<MedicationProductType>;
  /** productCategoryKey(type, category); only under a picked type. */
  categories: Set<string>;
};

const NO_FILTERS: MedicineFilters = {
  sources: new Set(),
  types: new Set(),
  categories: new Set(),
};

function filterCount({ sources, types, categories }: MedicineFilters) {
  return sources.size + types.size + categories.size;
}

/** "Personal · Medication · Analgesics", in the drawer's order. */
function filterSummary({ sources, types, categories }: MedicineFilters) {
  return [
    ...MEDICATION_SOURCES.filter((source) =>
      sources.has(source as MedicationSource)
    ),
    ...MEDICATION_PRODUCT_TYPES.filter((type) => types.has(type)),
    ...MEDICATION_PRODUCT_CATEGORIES.filter(({ productType, category }) =>
      categories.has(productCategoryKey(productType, category))
    ).map(({ category }) => category),
  ].join(" · ");
}

function medicineGroups({
  search,
  filters: { sources, types, categories },
  starred,
}: {
  search: string;
  filters: MedicineFilters;
  starred: Set<string>;
}) {
  const query = search.toLowerCase();
  const matching = MEDICATION_PICKER_ITEMS.filter(
    (item) =>
      (!sources.size || sources.has(item.source)) &&
      (!types.size || types.has(item.productType)) &&
      (!categories.size ||
        categories.has(productCategoryKey(item.productType, item.category))) &&
      (!query ||
        `${item.title} ${item.detail ?? ""} ${item.medicine}`
          .toLowerCase()
          .includes(query))
  );
  if (sources.size) {
    return [...sources].map((source) => ({
      heading: source,
      items: matching.filter((item) => item.source === source),
    }));
  }
  if (types.size) return [{ heading: "Products", items: matching }];
  const featured = matching.filter((item) => starred.has(item.medicine));
  const frequent = matching.filter(
    (item) => item.frequent && !starred.has(item.medicine)
  );
  const shown = new Set([...featured, ...frequent]);
  return [
    { heading: "Personal + your starred list", items: featured },
    { heading: "Frequently used", items: frequent },
    {
      heading: "All medications",
      items: query ? matching.filter((item) => !shown.has(item)) : [],
    },
  ];
}

const SOURCE_FILTERS = MEDICATION_SOURCES.filter(
  (source): source is MedicationSource => source !== "All"
);

/** A checkbox row in the filter drawer. */
function FilterRow({
  label,
  checked,
  onCheckedChange,
  nested = false,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** A category under its type: indented so its box lines up with the type's name. */
  nested?: boolean;
}) {
  return (
    <Item
      asChild
      size="sm"
      className={cn("active:bg-muted min-h-12 flex-nowrap", nested && "ps-9.5")}
    >
      <label>
        <Checkbox
          checked={checked}
          onCheckedChange={(next) => onCheckedChange(!!next)}
        />
        <span className="flex-1 text-base">{label}</span>
      </label>
    </Item>
  );
}

/**
 * Mobile filters, the desktop picker's in one sheet: sources, then product
 * types, each type opening its categories underneath once it's ticked.
 */
function FilterPanel({
  filters,
  onChange,
  onDone,
}: {
  filters: MedicineFilters;
  onChange: (next: MedicineFilters) => void;
  onDone: () => void;
}) {
  const { sources, types, categories } = filters;
  const toggle = <T,>(set: Set<T>, value: T, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(value);
    else next.delete(value);
    return next;
  };
  return (
    <>
      <DrawerHead
        title="Filter medicines"
        description="Nothing ticked shows everything."
      />
      <DrawerBody className="flex flex-col gap-4 pt-0">
        <FieldSet className="gap-0">
          <FieldLegend variant="label" className="mb-1 leading-snug">
            Source
          </FieldLegend>
          {SOURCE_FILTERS.map((source) => (
            <FilterRow
              key={source}
              label={source}
              checked={sources.has(source)}
              onCheckedChange={(on) =>
                onChange({ ...filters, sources: toggle(sources, source, on) })
              }
            />
          ))}
        </FieldSet>
        <FieldSet className="gap-0">
          <FieldLegend variant="label" className="mb-1 leading-snug">
            Product type
          </FieldLegend>
          {MEDICATION_PRODUCT_TYPES.map((type) => (
            <React.Fragment key={type}>
              <FilterRow
                label={type}
                checked={types.has(type)}
                onCheckedChange={(on) =>
                  onChange({
                    ...filters,
                    types: toggle(types, type, on),
                    // Unticking a type drops its categories too.
                    categories: on
                      ? categories
                      : new Set(
                          [...categories].filter(
                            (key) => !key.startsWith(`${type}::`)
                          )
                        ),
                  })
                }
              />
              {types.has(type) && (
                <div role="group" aria-label={`${type} categories`}>
                  {MEDICATION_PRODUCT_CATEGORIES.filter(
                    (entry) => entry.productType === type
                  ).map(({ category }) => {
                    const key = productCategoryKey(type, category);
                    return (
                      <FilterRow
                        key={key}
                        nested
                        label={category}
                        checked={categories.has(key)}
                        onCheckedChange={(on) =>
                          onChange({
                            ...filters,
                            categories: toggle(categories, key, on),
                          })
                        }
                      />
                    );
                  })}
                </div>
              )}
            </React.Fragment>
          ))}
        </FieldSet>
      </DrawerBody>
      <PickFooter
        count={filterCount(filters)}
        onDone={onDone}
        onClear={() => onChange(NO_FILTERS)}
      />
    </>
  );
}

function SearchResult({
  item,
  query,
  inList,
  starred,
  onSelect,
  onToggleStar,
}: {
  item: MedicationCatalogItem;
  query: string;
  inList: boolean;
  starred: boolean;
  onSelect: () => void;
  onToggleStar: () => void;
}) {
  const FormIcon = MEDICATION_FORM_ICONS[item.form];
  return (
    <div className="relative">
      <CommandItem
        value={item.medicine}
        onSelect={onSelect}
        className="h-auto min-h-14 gap-3 rounded-lg px-2 py-2 pr-13 md:h-auto [&>svg:last-child]:hidden"
      >
        <FormIcon
          aria-hidden="true"
          className="text-muted-foreground size-5 shrink-0"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base">
            <Highlight text={item.title} query={query} />
          </span>
          <span className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <Badge variant={SOURCE_BADGE_VARIANTS[item.source]} size="sm">
              {item.source}
            </Badge>
            <span className="truncate">{item.detail ?? item.category}</span>
          </span>
        </span>
        {inList && (
          <Badge variant="neutral" size="md">
            In list
          </Badge>
        )}
      </CommandItem>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={`${starred ? "Remove" : "Add"} ${item.title} ${starred ? "from" : "to"} favourites`}
        aria-pressed={starred}
        className="absolute end-1 top-1/2 -translate-y-1/2 no-underline"
        onPointerDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.stopPropagation();
          onToggleStar();
        }}
      >
        <Star
          aria-hidden="true"
          className={cn("size-5", starred && "fill-current text-amber-500")}
        />
      </Button>
    </div>
  );
}

// ─── Mobile layout ───────────────────────────────────────────────────────────

/** Mobile: a text-only list with search built in, a full-height card, and drawers. */
export function MedicationRequestMobile({
  state,
  onSave,
  onBack,
  className,
}: {
  state: MedicationRequestState;
  onSave?: (medications: MedicationRequest[]) => Promise<void> | void;
  onBack?: () => void;
  className?: string;
}) {
  const {
    medications,
    setMedications,
    requester,
    setRequester,
    requestNote,
    setRequestNote,
    instructionPicks,
    prnReasonPicks,
    starredMedicines,
  } = state;
  const baseId = React.useId();
  const titleId = `${baseId}-card-title`;
  const subtitleId = `${baseId}-subtitle`;
  const rowId = (id: string) => `${baseId}-row-${id}`;
  const focusById = useFocusById();

  const [focusId, setFocusId] = React.useState<string | null>(null);
  const [focusDoseId, setFocusDoseId] = React.useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [swap, setSwap] = React.useState(0);
  // Which search field has taken over its area: the list's or the card's.
  const [searchIn, setSearchIn] = React.useState<"list" | "card" | null>(null);
  const [query, setQuery] = React.useState("");
  const [filters, setFilters] = React.useState<MedicineFilters>(NO_FILTERS);
  const [drawer, setDrawer] = React.useState<DrawerState | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  // Remounts a drawer's panel so its local state starts fresh each time.
  const [drawerKey, setDrawerKey] = React.useState(0);
  const [flashId, setFlashId] = React.useState<string | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [savedValue, setSavedValue] = React.useState<
    MedicationRequest[] | null
  >(null);
  // The card is a real Drawer. focusId stays set until its exit animation ends.
  const [cardOpen, setCardOpen] = React.useState(false);
  const cardTitleRef = React.useRef<HTMLHeadingElement>(null);
  // Where focus goes when the card closes: a row id, or the list search.
  const cardReturnRef = React.useRef<string | null>(null);
  // The list search, focused when the card closes back to it.
  const listSearchRef = React.useRef<HTMLInputElement>(null);

  const focusedIndex = medications.findIndex((m) => m.id === focusId);
  const focused = focusedIndex >= 0 ? medications[focusedIndex] : undefined;
  const listed = React.useMemo(
    () => new Set(medications.map((m) => m.medicine)),
    [medications]
  );

  React.useEffect(() => {
    if (!flashId) return;
    const timer = window.setTimeout(() => setFlashId(null), 1300);
    return () => window.clearTimeout(timer);
  }, [flashId]);

  const announce = (message: string) => {
    // Clear first so the same message twice is still read out.
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));
  };

  // ─── Edits ──────────────────────────────────────────────────────────────
  const updateMedication = (
    medId: string,
    update: (m: MedicationRequest) => MedicationRequest
  ) =>
    setMedications((prev) => prev.map((m) => (m.id === medId ? update(m) : m)));

  const updateDose = (
    medId: string,
    doseId: string,
    patch: Partial<DoseLine>
  ) =>
    updateMedication(medId, (m) => ({
      ...m,
      doses: m.doses.map((d) => (d.id === doseId ? { ...d, ...patch } : d)),
    }));

  const addDose = (medication: MedicationRequest) => {
    // The new step copies the last one, then asks for its amount at once.
    const dose = nextDose(medication.doses.at(-1));
    updateMedication(medication.id, (m) => ({
      ...m,
      doses: [...m.doses, dose],
    }));
    setFocusDoseId(dose.id);
    announce(`Dose ${medication.doses.length + 1} added`);
    openDrawer({
      kind: "dosage",
      medId: medication.id,
      doseId: dose.id,
      guided: true,
    });
  };

  const removeDose = (medication: MedicationRequest, doseId: string) => {
    const index = medication.doses.findIndex((d) => d.id === doseId);
    const removed = medication.doses[index];
    if (!removed || medication.doses.length < 2) return;
    const neighbour =
      medication.doses[index + 1] ?? medication.doses[index - 1];
    updateMedication(medication.id, (m) => ({
      ...m,
      doses: m.doses.filter((d) => d.id !== doseId),
    }));
    if (focusDoseId === doseId || !focusDoseId) setFocusDoseId(neighbour.id);
    const title = medicineTitle(medication.medicine);
    toast(`Removed dose ${index + 1} of ${title}`, {
      id: `medication-dose-removed-${doseId}`,
      action: {
        label: "Undo",
        onClick: () => {
          updateMedication(medication.id, (m) =>
            m.doses.some((d) => d.id === doseId)
              ? m
              : {
                  ...m,
                  doses: [
                    ...m.doses.slice(0, index),
                    removed,
                    ...m.doses.slice(index),
                  ],
                }
          );
          setFocusDoseId(doseId);
          announce(`Restored dose ${index + 1}.`);
        },
      },
    });
    announce(`Removed dose ${index + 1}. Undo is available.`);
  };

  const removeMedication = (medId: string) => {
    const index = medications.findIndex((m) => m.id === medId);
    const removed = medications[index];
    if (!removed) return;
    const next = medications[index + 1] ?? medications[index - 1];
    if (cardOpen && focusId === medId) {
      if (next) {
        setSwap((n) => n + 1);
        setFocusId(next.id);
        setFocusDoseId(firstOpenDose(next));
        focusById(titleId);
      } else {
        cardReturnRef.current = "search";
        setCardOpen(false);
      }
    } else if (next) {
      focusById(rowId(next.id));
    }
    setMedications((prev) => prev.filter((m) => m.id !== medId));
    const title = medicineTitle(removed.medicine);
    toast(`Removed ${title}`, {
      id: `medication-removed-${medId}`,
      action: {
        label: "Undo",
        onClick: () => {
          setMedications((prev) =>
            prev.some((m) => m.id === medId)
              ? prev
              : [...prev.slice(0, index), removed, ...prev.slice(index)]
          );
          announce(`Restored ${title}.`);
          setFlashId(medId);
          focusById(rowId(medId));
        },
      },
    });
    announce(`Removed ${title}. Undo is available.`);
  };

  /** The card's ⋯ menu: removes the medicine the card shows. */
  const removeFocused = () => {
    if (focusId) removeMedication(focusId);
  };

  // ─── Card ───────────────────────────────────────────────────────────────
  const openCard = (id: string) => {
    if (cardOpen && focusId && focusId !== id) {
      // Already open: swap to the other medicine in place.
      setSwap((n) => n + 1);
      focusById(titleId);
    }
    setFocusId(id);
    setFocusDoseId(firstOpenDose(medications.find((m) => m.id === id)));
    setCardOpen(true);
  };

  const closeCard = () => {
    if (searchIn === "card") {
      setSearchIn(null);
      setQuery("");
    }
    setCardOpen(false);
    if (focusId) {
      setFlashId(focusId);
      cardReturnRef.current = rowId(focusId);
    }
  };

  // ─── Search ─────────────────────────────────────────────────────────────
  const search = query.trim();
  const groups = medicineGroups({
    search,
    filters,
    starred: starredMedicines.starred,
  });
  const activeFilters = filterCount(filters);
  const resultCount = groups.reduce((sum, g) => sum + g.items.length, 0);

  const closeSearch = (blur: boolean) => {
    setSearchIn(null);
    setQuery("");
    setFilters(NO_FILTERS);
    if (blur && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const pickMedicine = (medicine: string) => {
    closeSearch(true);
    const existing = medications.find((m) => m.medicine === medicine);
    if (existing) {
      openCard(existing.id);
      toast("Already in the list. Opened it.");
      return;
    }
    const created = createMedication(medicine);
    setMedications((prev) => [...prev, created]);
    if (cardOpen && focusId) {
      setSwap((n) => n + 1);
      focusById(titleId);
    }
    setFocusId(created.id);
    setFocusDoseId(created.doses[0].id);
    setCardOpen(true);
    announce(`Added ${medicineTitle(medicine)}.`);
    // Straight on to the dose, then schedule and duration.
    openDrawer({
      kind: "dosage",
      medId: created.id,
      doseId: created.doses[0].id,
      guided: true,
    });
  };

  const toggleStar = (item: MedicationCatalogItem) => {
    const willStar = !starredMedicines.starred.has(item.medicine);
    starredMedicines.toggle(item.medicine);
    announce(
      `${willStar ? "Added" : "Removed"} ${item.title} ${willStar ? "to" : "from"} favourites.`
    );
  };

  // ─── Drawers ────────────────────────────────────────────────────────────
  const openDrawer = (next: DrawerState) => {
    setDrawerKey((n) => n + 1);
    setDrawer(next);
    setDrawerOpen(true);
  };
  const closeDrawer = () => setDrawerOpen(false);

  // ─── Save ───────────────────────────────────────────────────────────────
  const count = medications.length;
  const blockedReason = count === 0 ? "Add at least one medicine" : null;
  const countText = `${count} medicine${count === 1 ? "" : "s"}`;
  const subtitle =
    count === 0
      ? "Required — add at least one"
      : `${countText} · ${savedValue === medications ? "saved" : "not saved"}`;

  const save = async () => {
    if (!onSave || blockedReason || saving) return;
    setSaving(true);
    try {
      await onSave(medications);
      setSavedValue(medications);
      toast.success(`${countText} saved`);
    } catch {
      toast.error("Couldn’t save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────
  const activeRequester = REQUESTERS.find((r) => r.value === requester);

  const requesterLabel = (person: (typeof REQUESTERS)[number]) => (
    <span className="inline-flex items-center gap-2">
      <Avatar size="sm">
        <AvatarFallback color={person.avatarColor}>
          {person.initials}
        </AvatarFallback>
      </Avatar>
      {person.name}
    </span>
  );

  const renderDrawer = () => {
    if (!drawer) return null;
    if (drawer.kind === "filters") {
      return (
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          onDone={closeDrawer}
        />
      );
    }
    if (drawer.kind === "requester") {
      return (
        <>
          <DrawerHead
            title="Requester for all entries"
            description="Each medicine can still name its own."
          />
          <DrawerBody className="pt-0">
            <OptionList
              label="Requester"
              value={requester}
              options={REQUESTERS.map((person) => ({
                value: person.value,
                label: requesterLabel(person),
                text: person.name,
              }))}
              onSelect={(next) => {
                setRequester(next);
                announce(
                  `Requester ${REQUESTERS.find((r) => r.value === next)?.name}`
                );
                closeDrawer();
              }}
            />
          </DrawerBody>
        </>
      );
    }

    const medication = medications.find((m) => m.id === drawer.medId);
    if (!medication) return null;
    const title = medicineTitle(medication.medicine);

    if (drawer.kind === "intent") {
      return (
        <>
          <DrawerHead title="Intent" description={title} />
          <DrawerBody className="pt-0">
            <OptionList
              label="Intent"
              value={medication.intent}
              options={MEDICATION_INTENTS.map((intent) => ({
                value: intent,
                label: intent,
              }))}
              onSelect={(intent) => {
                updateMedication(medication.id, (m) => ({ ...m, intent }));
                announce(`Intent ${intent}`);
                closeDrawer();
              }}
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "medication-requester") {
      return (
        <>
          <DrawerHead title="Requester" description={title} />
          <DrawerBody className="pt-0">
            <OptionList
              label="Requester"
              value={medication.requester ?? ALL_ENTRIES}
              options={[
                {
                  value: ALL_ENTRIES,
                  label: "Use requester for all entries",
                  meaning: activeRequester?.name,
                  separatorBefore: false,
                },
                ...REQUESTERS.map((person, index) => ({
                  value: person.value,
                  label: requesterLabel(person),
                  text: person.name,
                  separatorBefore: index === 0,
                })),
              ]}
              onSelect={(next) => {
                updateMedication(medication.id, (m) => ({
                  ...m,
                  requester: next === ALL_ENTRIES ? null : next,
                }));
                closeDrawer();
              }}
            />
          </DrawerBody>
        </>
      );
    }

    const doseIndex = medication.doses.findIndex((d) => d.id === drawer.doseId);
    const dose = medication.doses[doseIndex];
    if (!dose) return null;
    const tapering = medication.doses.length > 1;
    const description = tapering ? `${title} · Dose ${doseIndex + 1}` : title;
    const target = { medId: medication.id, doseId: dose.id };
    const toDuration = (from: { guided?: boolean; fromSchedule?: boolean }) =>
      setDrawer({
        ...target,
        ...from,
        kind: "duration",
        panel: initialDurationPanel(
          dose.duration,
          medication.doses[doseIndex - 1]?.duration
        ),
      });

    if (drawer.kind === "dosage") {
      return (
        <DosagePanel
          dose={dose}
          description={description}
          onChange={(dosage) => updateDose(medication.id, dose.id, { dosage })}
          doneLabel={drawer.guided ? "Next" : "Done"}
          onDone={() => {
            if (!drawer.guided) return closeDrawer();
            setDrawer({ ...target, kind: "schedule", guided: true });
          }}
        />
      );
    }

    if (drawer.kind === "schedule") {
      return (
        <>
          <DrawerHead
            title="Schedule"
            description={description}
            backLabel="Back to dose"
            onBack={
              drawer.guided
                ? () => setDrawer({ ...target, kind: "dosage", guided: true })
                : undefined
            }
          />
          <DrawerBody className="pt-0">
            <OptionList
              label="Schedule"
              value={dose.schedule ?? undefined}
              options={SCHEDULE_VALUES.map((value, index) => ({
                value,
                label: value,
                meaning: SCHEDULE_DESCRIPTIONS.get(value),
                heading:
                  index === 0
                    ? "Morning – noon – night"
                    : !value.includes("-") &&
                        SCHEDULE_VALUES[index - 1]?.includes("-")
                      ? "Other schedules"
                      : undefined,
              }))}
              onSelect={(schedule) => {
                updateDose(medication.id, dose.id, {
                  schedule,
                  ...(schedule !== PRN_SCHEDULE && { prnReasons: [] }),
                });
                announce(
                  `Schedule ${schedule}, ${SCHEDULE_DESCRIPTIONS.get(schedule) ?? ""}`
                );
                if (drawer.guided) {
                  // SOS needs its reason before the duration.
                  if (schedule === PRN_SCHEDULE) {
                    setDrawer({ ...target, kind: "prn", guided: true });
                  } else {
                    toDuration({ guided: true });
                  }
                } else if (!dose.duration) {
                  // As in the grid, a schedule leads on to the duration.
                  toDuration({ fromSchedule: true });
                } else {
                  closeDrawer();
                }
              }}
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "duration") {
      return (
        <DurationPanels
          key={drawerKey}
          panel={drawer.panel}
          value={dose.duration}
          previousDuration={medication.doses[doseIndex - 1]?.duration}
          description={description}
          onPanelChange={(panel) => setDrawer({ ...drawer, panel })}
          onBack={
            drawer.guided && dose.schedule === PRN_SCHEDULE
              ? {
                  label: "Back to reason for SOS",
                  run: () =>
                    setDrawer({ ...target, kind: "prn", guided: true }),
                }
              : drawer.guided || drawer.fromSchedule
                ? {
                    label: "Back to schedule",
                    run: () =>
                      setDrawer({
                        ...target,
                        kind: "schedule",
                        guided: drawer.guided,
                      }),
                  }
                : undefined
          }
          onPick={(duration) => {
            updateDose(medication.id, dose.id, { duration });
            announce(duration ? `Duration ${duration}` : "Duration cleared");
            closeDrawer();
          }}
        />
      );
    }

    if (drawer.kind === "instructions" || drawer.kind === "prn") {
      const prn = drawer.kind === "prn";
      return (
        <MultiPick
          key={drawerKey}
          title={prn ? "Reason for SOS" : "Instructions"}
          description={description}
          value={prn ? dose.prnReasons : dose.instructions}
          onChange={(next) =>
            updateDose(
              medication.id,
              dose.id,
              prn ? { prnReasons: next } : { instructions: next }
            )
          }
          options={prn ? PRN_REASONS : INSTRUCTIONS}
          picks={prn ? prnReasonPicks : instructionPicks}
          allLabel={prn ? "All reasons" : "All instructions"}
          searchLabel={prn ? "Search reasons for SOS" : "Search instructions"}
          emptyText={prn ? "No reasons match." : "No instructions match."}
          {...(drawer.kind === "prn" && drawer.guided
            ? {
                doneLabel: "Next",
                onDone: () => toDuration({ guided: true }),
                onBack: {
                  label: "Back to schedule",
                  run: () =>
                    setDrawer({ ...target, kind: "schedule", guided: true }),
                },
              }
            : { onDone: closeDrawer })}
        />
      );
    }

    if (drawer.kind === "administration") {
      const fields = [
        { field: "route", label: "Route", options: ROUTES },
        { field: "site", label: "Site", options: MEDICATION_SITES },
        { field: "method", label: "Method", options: ADMINISTRATION_METHODS },
      ] as const;
      return (
        <>
          <DrawerHead title="Route, site & method" description={description} />
          <DrawerBody className="flex flex-col gap-4 pt-0">
            {fields.map(({ field, label, options }) => (
              <OptionList
                key={field}
                label={label}
                showLabel
                value={dose[field] ?? NONE}
                options={[
                  ...(field === "route"
                    ? []
                    : [{ value: NONE, label: "Not specified" }]),
                  ...options.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
                onSelect={(next) =>
                  updateDose(medication.id, dose.id, {
                    [field]: next === NONE ? null : next,
                  })
                }
              />
            ))}
          </DrawerBody>
          <PickFooter onDone={closeDrawer} />
        </>
      );
    }

    return null;
  };

  const tallDrawer =
    drawer?.kind === "instructions" ||
    drawer?.kind === "prn" ||
    drawer?.kind === "administration" ||
    drawer?.kind === "dosage";

  // One search per surface: pinned to the bottom, or taking over that surface.
  const renderSearch = (where: "list" | "card") => {
    const active = searchIn === where;
    return (
      <Command
        shouldFilter={false}
        loop
        label="Search medicine to add"
        className={cn(
          "z-30 rounded-none! px-3 pt-2",
          active
            ? "bg-card motion-safe:animate-in motion-safe:fade-in-0 absolute inset-0 motion-safe:duration-150"
            : "bg-soft-background size-auto shrink-0 border-t pb-[calc(0.5rem+env(safe-area-inset-bottom))]",
          // The list's search floats over its scrolling rows. The card's sits
          // under its scroll area instead, so the drawer's keyboard handling
          // centres a focused field in space the search doesn't cover.
          !active &&
            (where === "list"
              ? "absolute inset-x-0 bottom-0 shadow-[0_-6px_16px_-10px_rgb(0_0_0/0.15)]"
              : // Command fills a drawer by default; this one is just a bar.
                "relative in-data-[slot=drawer-content]:flex-none")
        )}
      >
        <div className="flex items-center gap-1">
          {/* CareUI's search field: InputGroup with a leading icon
              and, while searching, the filter button at its end. */}
          <InputGroup className="bg-background min-w-0 flex-1">
            {/* A plus while it's a bar to add from; a search glass once open. */}
            <InputGroupAddon>
              {active ? (
                <Search aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              ref={where === "list" ? listSearchRef : undefined}
              type="search"
              aria-label="Search medicine to add"
              placeholder={
                active
                  ? count
                    ? "Search another medicine"
                    : "Search medicine to add"
                  : count
                    ? "Add another medicine"
                    : "Add medicine"
              }
              enterKeyHint="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchIn(where);
              }}
              onFocus={() => setSearchIn(where)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && active) {
                  event.preventDefault();
                  event.stopPropagation();
                  closeSearch(false);
                }
              }}
            />
            {active && (
              <InputGroupAddon align="inline-end">
                <Separator
                  orientation="vertical"
                  className="h-6 data-vertical:self-center"
                />
                <InputGroupButton
                  size="icon-sm"
                  className="relative"
                  aria-label={
                    activeFilters
                      ? `Filters, ${activeFilters} on`
                      : "Filter medicines"
                  }
                  aria-haspopup="dialog"
                  onClick={() => openDrawer({ kind: "filters" })}
                >
                  <ListFilter aria-hidden="true" />
                  {activeFilters > 0 && (
                    <Indicator
                      variant="filled"
                      tone="primary"
                      size="sm"
                      className="absolute end-2.5 top-2.5"
                    />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {active && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close search"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => closeSearch(true)}
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
        {active && (
          <>
            {activeFilters > 0 && (
              <p className="text-muted-foreground truncate px-1 pt-2 text-sm">
                {filterSummary(filters)}
              </p>
            )}
            <CommandList className="-mx-1 max-h-none min-h-0 flex-1 px-1 pb-4">
              {groups.map(
                (group) =>
                  group.items.length > 0 && (
                    <CommandGroup
                      key={group.heading}
                      heading={group.heading}
                      className={COMMAND_HEADING_CLASS}
                    >
                      {group.items.map((item) => (
                        <SearchResult
                          key={item.medicine}
                          item={item}
                          query={search}
                          inList={listed.has(item.medicine)}
                          starred={starredMedicines.starred.has(item.medicine)}
                          onSelect={() => pickMedicine(item.medicine)}
                          onToggleStar={() => toggleStar(item)}
                        />
                      ))}
                    </CommandGroup>
                  )
              )}
              {resultCount === 0 && (
                <p
                  className="text-muted-foreground px-3 py-8 text-center text-sm"
                  role="status"
                >
                  {search || activeFilters
                    ? "No medicines match. Try another name or filter."
                    : "Type a medicine name."}
                </p>
              )}
            </CommandList>
          </>
        )}
      </Command>
    );
  };

  const pickerDrawer = (
    <Drawer
      open={drawerOpen}
      onOpenChange={(open) => {
        if (!open) closeDrawer();
      }}
    >
      <DrawerContent
        size="md"
        height={tallDrawer ? (cardOpen ? "child" : "fixed") : "auto"}
      >
        {renderDrawer()}
      </DrawerContent>
    </Drawer>
  );

  const renderCard = (medication: MedicationRequest, index: number) => {
    const item = PICKER_ITEM_BY_MEDICINE.get(medication.medicine);
    const FormIcon = item ? MEDICATION_FORM_ICONS[item.form] : Pill;
    const tapering = medication.doses.length > 1;
    const medRequester = REQUESTERS.find(
      (person) => person.value === (medication.requester ?? requester)
    );
    const authoredId = `${baseId}-authored-${medication.id}`;
    const detailsId = `${baseId}-details-${medication.id}`;
    const authoredText = medication.authoredOn
      ? format(new Date(medication.authoredOn), "d MMM, h:mm a")
      : "";

    const doseFields = (dose: DoseLine, doseIndex: number) => {
      const target = { medId: medication.id, doseId: dose.id };
      const { amount, unit } = parseDosage(dose.dosage);
      const site = [dose.site, dose.method].filter(Boolean).join(" · ");
      return (
        <>
          <SettingRow
            id={`${baseId}-dosage-${dose.id}`}
            label="Dose"
            value={
              amount && (
                <span
                  className={cn(
                    /^\d+\/[1-9]\d*/.test(dose.dosage) && "diagonal-fractions"
                  )}
                >
                  {formatDosage(amount, unitLabel(unit))}
                </span>
              )
            }
            ariaLabel={`Dose: ${amount ? dose.dosage : "not set"}. Change`}
            onClick={() => openDrawer({ kind: "dosage", ...target })}
          />
          <SettingRow
            id={`${baseId}-schedule-${dose.id}`}
            label="Schedule"
            value={dose.schedule}
            sub={
              dose.schedule
                ? SCHEDULE_DESCRIPTIONS.get(dose.schedule)
                : undefined
            }
            ariaLabel={`Schedule: ${
              dose.schedule
                ? `${dose.schedule}, ${SCHEDULE_DESCRIPTIONS.get(dose.schedule)}`
                : "not set"
            }. Change`}
            onClick={() => openDrawer({ kind: "schedule", ...target })}
          />
          <SettingRow
            id={`${baseId}-duration-${dose.id}`}
            label="Duration"
            value={dose.duration}
            ariaLabel={`Duration: ${dose.duration ?? "not set"}. Change`}
            onClick={() =>
              openDrawer({
                kind: "duration",
                ...target,
                panel: initialDurationPanel(
                  dose.duration,
                  medication.doses[doseIndex - 1]?.duration
                ),
              })
            }
          />
          {dose.schedule === PRN_SCHEDULE && (
            <SettingRow
              id={`${baseId}-prn-${dose.id}`}
              label="Reason for SOS"
              value={
                dose.prnReasons.length > 0 && listSummary(dose.prnReasons, 1)
              }
              ariaLabel={`Reason for SOS: ${dose.prnReasons.join(", ") || "none"}. Change`}
              onClick={() => openDrawer({ kind: "prn", ...target })}
            />
          )}
          <SettingRow
            id={`${baseId}-instructions-${dose.id}`}
            label="Instructions"
            value={
              dose.instructions.length > 0 && listSummary(dose.instructions, 1)
            }
            ariaLabel={`Instructions: ${dose.instructions.join(", ") || "none"}. Change`}
            onClick={() => openDrawer({ kind: "instructions", ...target })}
          />
          <SettingRow
            id={`${baseId}-route-${dose.id}`}
            label="Route"
            value={dose.route}
            sub={site || undefined}
            ariaLabel={`Route ${dose.route}${dose.site ? `, site ${dose.site}` : ""}${dose.method ? `, method ${dose.method}` : ""}. Change`}
            onClick={() => openDrawer({ kind: "administration", ...target })}
          />
        </>
      );
    };

    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          inert={searchIn === "card"}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="border-b px-1.5 pb-1">
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="mr-auto"
                onClick={closeCard}
              >
                <ChevronLeft aria-hidden="true" data-icon="inline-start" />
                All medicines
              </Button>
              <span className="text-muted-foreground px-1 text-sm whitespace-nowrap tabular-nums">
                {index + 1} of {medications.length}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="no-underline"
                aria-label="Previous medicine"
                disabled={index === 0}
                onClick={() => openCard(medications[index - 1].id)}
              >
                <ChevronUp aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="no-underline"
                aria-label="Next medicine"
                disabled={index === medications.length - 1}
                onClick={() => openCard(medications[index + 1].id)}
              >
                <ChevronDown aria-hidden="true" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      className="no-underline"
                      aria-label={`Actions for ${medicineTitle(medication.medicine)}`}
                    />
                  }
                >
                  <MoreHorizontal aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-auto min-w-48">
                  {/* The toast after removing offers Undo. */}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={removeFocused}
                  >
                    <Trash2 aria-hidden="true" />
                    {tapering
                      ? `Remove medicine (${medication.doses.length} doses)`
                      : "Remove medicine"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div
            key={`${medication.id}-${swap}`}
            className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6 motion-safe:duration-300"
          >
            {/* Grid: dividers, fields and outline buttons run edge to edge of
                the content; text and icons sit 4px in (px-1), so labels and
                chevrons line up down the card. A taper indents its fields by
                the step node (32px) plus its gap (12px). */}
            <h3
              ref={cardTitleRef}
              id={titleId}
              tabIndex={-1}
              className="px-1 text-[19px] leading-snug font-bold outline-none"
            >
              {medicineTitle(medication.medicine)}
            </h3>
            <div className="text-muted-foreground mt-1 mb-3 flex flex-wrap items-center gap-1.5 px-1 text-sm">
              <FormIcon aria-hidden="true" className="size-4" />
              {item && (
                <>
                  <span>{item.category}</span>
                  <Badge variant={SOURCE_BADGE_VARIANTS[item.source]} size="sm">
                    {item.source}
                  </Badge>
                </>
              )}
            </div>

            {tapering ? (
              // A taper reads top to bottom, the way it's written on paper:
              // this dose, then the next. Only the step being edited opens.
              <ol aria-label="Doses, taken in order">
                {medication.doses.map((entry, entryIndex) => {
                  const open = entry.id === focusDoseId;
                  const headId = `${baseId}-dose-head-${entry.id}`;
                  const panelId = `${baseId}-dose-panel-${entry.id}`;
                  return (
                    <li key={entry.id} className="relative">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "bg-border absolute left-5 w-px -translate-x-1/2",
                          entryIndex === 0 ? "top-7" : "top-0",
                          "bottom-0"
                        )}
                      />
                      <button
                        type="button"
                        id={headId}
                        aria-expanded={open}
                        aria-controls={open ? panelId : undefined}
                        aria-label={`Dose ${entryIndex + 1}: ${describeDose(entry)}`}
                        onClick={() => {
                          setFocusDoseId(open ? null : entry.id);
                          // Closing a step above shifts this one up.
                          focusById(headId);
                        }}
                        className="focus-visible:ring-ring/50 active:bg-muted/60 flex min-h-14 w-full items-start gap-3 rounded-lg px-1 py-3 text-left outline-none focus-visible:ring-3"
                      >
                        <span
                          className={cn(
                            "relative grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold tabular-nums",
                            open
                              ? "border-primary bg-primary text-primary-foreground"
                              : "bg-background text-muted-foreground"
                          )}
                        >
                          {entryIndex + 1}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
                          <span className="text-base leading-6 font-semibold">
                            {entryIndex === 0
                              ? "Dose 1"
                              : `Then dose ${entryIndex + 1}`}
                          </span>
                          {!open && (
                            <span className="text-muted-foreground text-sm tabular-nums">
                              <DoseSummary dose={entry} />
                            </span>
                          )}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            "text-muted-foreground mt-1.5 size-5 shrink-0 transition-transform motion-reduce:transition-none",
                            open && "rotate-180"
                          )}
                        />
                      </button>
                      {open && (
                        <div
                          id={panelId}
                          role="group"
                          aria-labelledby={headId}
                          className="pb-3 pl-11"
                        >
                          {doseFields(entry, entryIndex)}
                          {/* Right-aligned, away from the step's toggle above
                              and from "Add dose", which sits left below. */}
                          <div className="flex justify-end border-t pt-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="lg"
                              className="text-destructive hover:text-destructive -mr-1.5 no-underline"
                              onClick={() => removeDose(medication, entry.id)}
                            >
                              <Trash2 aria-hidden="true" />
                              Remove dose {entryIndex + 1}
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
                {/* The open slot at the end of the line: the next step. */}
                <li className="relative flex items-center gap-2 px-1 pt-4">
                  <span
                    aria-hidden="true"
                    className="bg-border absolute top-0 left-5 h-[38px] w-px -translate-x-1/2"
                  />
                  <span
                    aria-hidden="true"
                    className="bg-background border-stronger-border relative size-8 shrink-0 rounded-full border border-dashed"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => addDose(medication)}
                  >
                    <Plus aria-hidden="true" data-icon="inline-start" />
                    Add dose {medication.doses.length + 1}
                  </Button>
                </li>
              </ol>
            ) : (
              <>
                {doseFields(medication.doses[0], 0)}
                <div className="border-t pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => addDose(medication)}
                  >
                    <Plus aria-hidden="true" data-icon="inline-start" />
                    Add another dose
                  </Button>
                </div>
              </>
            )}

            <div className="mt-6">
              <Label
                htmlFor={`${baseId}-note-${medication.id}`}
                className="text-muted-foreground mb-1.5 px-1 text-sm font-normal"
              >
                Note
              </Label>
              <Textarea
                id={`${baseId}-note-${medication.id}`}
                className="bg-background min-h-21 text-base md:text-base"
                placeholder="Add a note"
                value={medication.note}
                onChange={(event) =>
                  updateMedication(medication.id, (m) => ({
                    ...m,
                    note: event.target.value,
                  }))
                }
              />
            </div>

            {/* Rarely changed: one summary row until asked for. */}
            <div className="mt-6 border-b">
              <button
                type="button"
                aria-expanded={detailsOpen}
                aria-controls={detailsOpen ? detailsId : undefined}
                onClick={() => {
                  setDetailsOpen(!detailsOpen);
                  // The rows open below the fold; bring them up.
                  if (!detailsOpen) {
                    requestAnimationFrame(() =>
                      document
                        .getElementById(detailsId)
                        ?.scrollIntoView({ block: "nearest" })
                    );
                  }
                }}
                className="focus-visible:ring-ring/50 active:bg-muted/60 flex min-h-16 w-full items-center gap-3 border-t px-1 py-3 text-left outline-none focus-visible:ring-3"
              >
                {/* A section to open, not a field: its name, then a preview.
                    "Order" is the default intent, so only another is named. */}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-base font-medium">Order details</span>
                  {!detailsOpen && (
                    <span className="text-muted-foreground text-sm">
                      {[
                        medication.intent !== "Order" ? medication.intent : "",
                        medRequester?.name,
                        authoredText,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "text-muted-foreground size-5 shrink-0 transition-transform motion-reduce:transition-none",
                    detailsOpen && "rotate-180"
                  )}
                />
              </button>
              {detailsOpen && (
                <div id={detailsId}>
                  <SettingRow
                    id={`${baseId}-intent-${medication.id}`}
                    label="Intent"
                    value={medication.intent}
                    onClick={() =>
                      openDrawer({ kind: "intent", medId: medication.id })
                    }
                  />
                  <SettingRow
                    id={`${baseId}-requester-${medication.id}`}
                    label="Requester"
                    value={medRequester?.name}
                    sub={
                      medication.requester ? undefined : "Same as all entries"
                    }
                    onClick={() =>
                      openDrawer({
                        kind: "medication-requester",
                        medId: medication.id,
                      })
                    }
                  />
                  {/* Label above: beside it, a phone is too narrow for the
                      date, the time and the picker icon. */}
                  <div className="flex flex-col gap-1.5 border-t pt-3 pb-4">
                    <Label
                      htmlFor={authoredId}
                      className="text-muted-foreground px-1 text-sm font-normal"
                    >
                      Authored on
                    </Label>
                    <Input
                      id={authoredId}
                      type="datetime-local"
                      className="bg-background h-11 w-full text-base md:text-base"
                      value={medication.authoredOn}
                      onChange={(event) =>
                        updateMedication(medication.id, (m) => ({
                          ...m,
                          authoredOn: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        {/* "Add another medicine" stays pinned to the card's bottom. */}
        {renderSearch("card")}
        {/* Pickers opened from the card stack on top of its drawer. */}
        {pickerDrawer}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "bg-background text-foreground relative flex h-dvh min-h-0 flex-col overflow-hidden",
        className
      )}
    >
      <header className="bg-card flex items-center gap-1 border-b px-1 py-2">
        {onBack && (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="no-underline"
            aria-label="Back to encounter"
            onClick={onBack}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        <div className={cn("min-w-0 flex-1", !onBack && "pl-3")}>
          <h2 className="text-lg leading-tight font-bold">
            Advice medicine{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
            <span className="sr-only">(required)</span>
          </h2>
          <p
            id={subtitleId}
            className={cn(
              "truncate text-xs",
              blockedReason ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {subtitle}
          </p>
        </div>
        {onSave && (
          <Button
            type="button"
            size="sm"
            className="mr-2"
            disabled={!!blockedReason || saving}
            aria-describedby={subtitleId}
            onClick={save}
          >
            {saving && <Spinner aria-hidden="true" />}
            {saving ? "Saving" : "Save"}
          </Button>
        )}
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          inert={searchIn === "list"}
          className="absolute inset-0 overflow-y-auto overscroll-contain px-3 pt-4 pb-28"
        >
          {count === 0 ? (
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Pill aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No medicines added</EmptyTitle>
                <EmptyDescription>
                  Search below to add one, or start from a template or
                  medication history.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div
                role="list"
                aria-label="Medicines"
                className="bg-card overflow-hidden rounded-2xl border shadow-xs"
              >
                {medications.map((medication, index) => (
                  <div role="listitem" key={medication.id}>
                    {index > 0 && (
                      <Separator className="ms-11 data-horizontal:w-auto" />
                    )}
                    <MobileRow
                      id={rowId(medication.id)}
                      medication={medication}
                      index={index}
                      flash={flashId === medication.id}
                      onOpen={() => openCard(medication.id)}
                    />
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground mt-2 px-1 text-sm">
                Tap a medicine to edit it.
              </p>

              <div className="bg-card mt-4 rounded-2xl border px-3 shadow-xs [&>*:first-child]:border-t-0">
                <SettingRow
                  id={`${baseId}-requester`}
                  label="Requester"
                  value={activeRequester && requesterLabel(activeRequester)}
                  sub="For all entries"
                  ariaLabel={`Requester for all entries: ${activeRequester?.name}. Change`}
                  onClick={() => openDrawer({ kind: "requester" })}
                />
                <div className="border-t px-1 pt-3 pb-3">
                  <Label
                    htmlFor={`${baseId}-request-note`}
                    className="text-muted-foreground mb-1.5 text-sm font-normal"
                  >
                    Note for the whole request
                  </Label>
                  <Textarea
                    id={`${baseId}-request-note`}
                    className="bg-background min-h-16 text-base md:text-base"
                    placeholder="Add a note"
                    value={requestNote}
                    onChange={(event) => setRequestNote(event.target.value)}
                  />
                </div>
              </div>
            </>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => toast("Would open medication history")}
            >
              <History aria-hidden="true" />
              History
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => toast("Would open templates")}
            >
              <ClipboardList aria-hidden="true" />
              Template
            </Button>
          </div>
        </div>

        {renderSearch("list")}
      </div>

      {!cardOpen && pickerDrawer}

      {/* The focused medicine: a full-height Drawer over the whole screen. */}
      <Drawer
        open={cardOpen}
        showSwipeHandle
        onOpenChange={(open, details) => {
          if (open) return;
          // Esc in the card's search closes the search, not the card.
          if (searchIn === "card" && details.reason === "escape-key") {
            closeSearch(false);
            return;
          }
          closeCard();
        }}
        onOpenChangeComplete={(open) => {
          if (!open) setFocusId(null);
        }}
      >
        <DrawerContent
          aria-labelledby={titleId}
          initialFocus={cardTitleRef}
          finalFocus={() => {
            const target = cardReturnRef.current;
            cardReturnRef.current = null;
            if (target === "search") return listSearchRef.current ?? true;
            return (target && document.getElementById(target)) || true;
          }}
          className="h-dvh"
        >
          {focused && renderCard(focused, focusedIndex)}
        </DrawerContent>
      </Drawer>

      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
