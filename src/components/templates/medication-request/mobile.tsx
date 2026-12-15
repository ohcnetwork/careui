import * as React from "react";
import { flushSync } from "react-dom";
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
  ClipboardList,
  Clock,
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
  FieldDescription,
  FieldError,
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
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import {
  drawerList,
  drawerListGroup,
  drawerListHeader,
  popoverListLabel,
} from "@/components/ui/popover-list-styles";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import {
  COMMAND_HEADING_CLASS,
  DatePresetList,
  OptionList,
} from "../diagnosis/date-pickers";
import { Highlight } from "../diagnosis/parts";
import {
  ADMINISTRATION_METHODS,
  authoredOnForDay,
  authoredOnPresets,
  createMedication,
  DOSE_UNITS,
  type DoseLine,
  DURATION_UNITS,
  DURATIONS,
  durationView,
  type FavoritePicks,
  formatAuthoredOn,
  formatBounds,
  formatDosage,
  formatDoseRange,
  frequencyOptions,
  INSTRUCTIONS,
  MEDICATION_FORM_ICONS,
  MEDICATION_INTENTS,
  MEDICATION_PICKER_ITEMS,
  MEDICATION_PRODUCT_CATEGORIES,
  MEDICATION_PRODUCT_TYPES,
  MEDICATION_SITES,
  MEDICATION_SOURCES,
  type MedicationCatalogItem,
  matchDoseUnit,
  nextDose,
  nextPeriodStart,
  nextRangeStart,
  nextRangeUnit,
  type MedicationProductType,
  type MedicationRequest,
  type MedicationRequestState,
  type MedicationSource,
  parseBounds,
  parseDosage,
  parseDoseRange,
  parseDoseText,
  PICKER_ITEM_BY_MEDICINE,
  PRN_REASONS,
  PRN_SCHEDULE,
  productCategoryKey,
  RANGE_UNITS,
  type RangeUnit,
  rangeDraftError,
  REQUESTERS,
  ROUTES,
  SCHEDULE_DESCRIPTIONS,
  SCHEDULE_VALUES,
  shortDoseUnit,
  stepRangeValue,
  TYPED_DOSE_RANGE,
} from "./model";

type DoseTarget = { medId: string; doseId: string };
type DurationPanel = "list" | "custom" | "range" | "dates";

/**
 * A new medicine or taper step walks through the drawers in the order a
 * prescription is written: dose, frequency, reason for SOS (SOS only), then
 * duration. Each step's Back returns to the one before.
 */
type Guided = { guided?: boolean };

type DrawerState =
  | ({ kind: "dosage" } & Guided & DoseTarget)
  | ({ kind: "schedule" } & Guided & DoseTarget)
  | ({
      kind: "duration";
      panel: DurationPanel;
      /** Picking a frequency chains on to the duration; Back returns to it. */
      fromSchedule?: boolean;
    } & Guided &
      DoseTarget)
  | ({ kind: "instructions" } & DoseTarget)
  | ({ kind: "prn" } & Guided & DoseTarget)
  | ({ kind: "administration" } & DoseTarget)
  | { kind: "intent"; medId: string }
  | { kind: "authored-on"; medId: string }
  | { kind: "authored-on-calendar"; medId: string }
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

/** "1 tablet", "10–12 mg", "5 mL": a dose as the card shows it. */
function shortDosage(dosage: string) {
  const { amount, unit } = parseDosage(dosage);
  return [amount, unit && shortDoseUnit(amount, unit)]
    .filter(Boolean)
    .join(" ");
}

/** "3 tablets, 1-0-0, Day 1–3" for row names and chips. */
function describeDose(dose: DoseLine) {
  return [
    parseDosage(dose.dosage).amount ? dose.dosage : "no dose",
    dose.schedule
      ? `${dose.schedule} (${SCHEDULE_DESCRIPTIONS.get(dose.schedule) ?? ""})`
      : "no frequency",
    dose.duration ?? "no duration",
    dose.instructions.join(", "),
    dose.schedule === PRN_SCHEDULE && dose.prnReason
      ? `as needed for ${dose.prnReason}`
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
        shortDosage(dose.dosage)
      ) : (
        <Missing>No dose</Missing>
      )}
      {" · "}
      {dose.schedule ?? <Missing>No frequency</Missing>}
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
                  (dose.schedule === PRN_SCHEDULE && dose.prnReason)) && (
                  <span className="text-muted-foreground text-sm">
                    {[
                      dose.schedule === PRN_SCHEDULE && dose.prnReason
                        ? `Reason for SOS: ${dose.prnReason}`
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

/**
 * One field of the card: its label at the start, its value at the end,
 * centred against each other; a long value wraps beside the label. A list
 * value (instructions, route with site and method) sits under the label
 * instead. Empty, it offers "Add".
 */
function SettingRow({
  id,
  label,
  value,
  meaning,
  below,
  required = false,
  ariaLabel,
  onClick,
}: {
  id: string;
  label: string;
  /** Leave empty for "Add". */
  value?: React.ReactNode;
  /** Muted after the value, on its line: "1-0-1  Twice a day". */
  meaning?: string;
  /** A value that lists several things, shown under the label. */
  below?: React.ReactNode;
  required?: boolean;
  ariaLabel?: string;
  onClick: () => void;
}) {
  const empty = !value && !below;
  return (
    <Item
      asChild
      size="sm"
      className="active:bg-muted/60 min-h-12 flex-nowrap gap-3 rounded-none border-0 border-t px-1 py-2 text-left"
    >
      <button
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        onClick={onClick}
      >
        <ItemContent className="min-w-0 flex-row flex-wrap items-center gap-x-3 gap-y-1.5">
          <ItemDescription className="line-clamp-none max-w-1/2 shrink-0 text-sm">
            {label}
            {required && (
              <span className="text-destructive" aria-hidden="true">
                {" "}
                *
              </span>
            )}
          </ItemDescription>
          {(value || empty) && (
            <ItemTitle className="line-clamp-none w-auto min-w-0 flex-1 text-end text-base tabular-nums">
              {value ? (
                <>
                  <span>{value}</span>
                  {meaning && (
                    <span className="text-muted-foreground ms-2 inline-block text-sm font-normal">
                      {meaning}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground font-normal">Add</span>
              )}
            </ItemTitle>
          )}
          {below && <div className="min-w-0 basis-full">{below}</div>}
        </ItemContent>
        <ChevronRight
          aria-hidden="true"
          className="text-muted-foreground size-5 shrink-0"
        />
      </button>
    </Item>
  );
}

/**
 * A drawer's title, 16px in, with the close button 8px from the end and
 * centred on it, as every drawer of the form has (care_fe's drawer spacing).
 */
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
    <DrawerHeader className={drawerListHeader}>
      <div className="flex items-center gap-1">
        {onBack && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-ms-2 no-underline"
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
  detail,
  onClick,
}: {
  icon: typeof CalendarDays;
  label: string;
  /** What the panel holds now, under the label. */
  detail?: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-auto min-h-12 justify-start gap-3 px-2 py-2 text-base no-underline"
      aria-label={detail ? `${label}: ${detail}` : undefined}
      onClick={onClick}
    >
      <Icon aria-hidden="true" className="size-5" />
      <span className="flex min-w-0 flex-col items-start">
        <span>{label}</span>
        {detail && (
          <span className="text-muted-foreground text-sm font-normal tabular-nums">
            {detail}
          </span>
        )}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="text-muted-foreground ms-auto size-5"
      />
    </Button>
  );
}

/**
 * The drawer's footer, in the desktop footer's order: what's picked (a count
 * or a value), Clear, then Done. Touch-sized.
 */
function PickFooter({
  count,
  status,
  onDone,
  onClear,
  clearDisabled,
  doneLabel = "Done",
  doneDisabled = false,
}: {
  count?: number;
  /** What's picked, for a single choice. */
  status?: React.ReactNode;
  onDone: () => void;
  onClear?: () => void;
  clearDisabled?: boolean;
  doneLabel?: string;
  doneDisabled?: boolean;
}) {
  return (
    <DrawerFooter className="flex-row items-center gap-2 border-t">
      <span
        role={
          count === undefined && status === undefined ? undefined : "status"
        }
        className="text-muted-foreground flex min-w-0 flex-1 items-center gap-1.5 px-1 text-sm"
      >
        {count === undefined ? status : `${count} selected`}
      </span>
      <Button
        type="button"
        size="lg"
        className="order-last"
        disabled={doneDisabled}
        onClick={onDone}
      >
        {doneLabel}
      </Button>
      {onClear && (
        <Button
          type="button"
          variant="ghost"
          size="lg"
          focusableWhenDisabled
          disabled={clearDisabled ?? count === 0}
          className="text-muted-foreground no-underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
          onClick={onClear}
        >
          Clear
        </Button>
      )}
    </DrawerFooter>
  );
}

// ─── Picks with favourites (instructions, reason for SOS) ─────────────────────

/** Starred, recently used, then the rest, each option once, matching `search`. */
function favouriteGroups(
  options: string[],
  picks: FavoritePicks,
  search: string,
  allLabel: string
) {
  const { favorites, recents } = picks;
  const matches = (item: string) => item.toLowerCase().includes(search);
  const favoriteItems = favorites.filter(matches);
  const recentItems = recents.filter(
    (item) => !favorites.includes(item) && matches(item)
  );
  const listed = new Set([...favoriteItems, ...recentItems]);
  return [
    { heading: "Starred", items: favoriteItems },
    { heading: "Recently used", items: recentItems },
    {
      heading: allLabel,
      items: options.filter((o) => !listed.has(o) && matches(o)),
    },
  ].filter((group) => group.items.length > 0);
}

/** The search over a drawer's list: full width, 8px from the drawer's edges. */
function DrawerSearch({
  label,
  value,
  onChange,
  autoFocus = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-lg shrink-0 px-2 pb-2">
      <InputGroup className="bg-background h-12">
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          className="text-base md:text-base"
          placeholder={label}
          aria-label={label}
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </InputGroup>
    </div>
  );
}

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
}) {
  const [query, setQuery] = React.useState("");
  const { favorites, toggleFavorite, recordRecents } = picks;
  const groups = favouriteGroups(
    options,
    picks,
    query.trim().toLowerCase(),
    allLabel
  );

  const toggle = (item: string, checked: boolean) => {
    if (checked) recordRecents([item]);
    onChange(checked ? [...value, item] : value.filter((v) => v !== item));
  };

  return (
    <>
      <DrawerHead title={title} description={description} />
      <DrawerSearch label={searchLabel} value={query} onChange={setQuery} />
      <DrawerBody className={cn(drawerList, "pt-0")}>
        {groups.map((group) => (
          <div
            key={group.heading}
            role="group"
            aria-label={group.heading}
            className={drawerListGroup}
          >
            <p className={popoverListLabel}>{group.heading}</p>
            {group.items.map((item) => {
              const starred = favorites.includes(item);
              return (
                <div key={item} className="relative">
                  <Item
                    asChild
                    size="sm"
                    className="active:bg-muted min-h-12 flex-nowrap px-2 pr-14"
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
                    aria-label={`${starred ? "Unstar" : "Star"}: ${item}`}
                    aria-pressed={starred}
                    className="absolute end-0 top-1/2 -translate-y-1/2 no-underline"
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
        onClear={() => onChange([])}
      />
    </>
  );
}

/**
 * Reason for SOS: one choice, as FHIR's as_needed_for holds one. A pick
 * moves on (the guided flow) or closes, as Frequency does.
 */
function ReasonPick({
  description,
  value,
  picks,
  onPick,
  onClear,
  onDone,
  doneLabel,
  onBack,
}: {
  description: string;
  value: string | null;
  picks: FavoritePicks;
  onPick: (reason: string) => void;
  onClear: () => void;
  onDone: () => void;
  doneLabel: string;
  onBack?: { label: string; run: () => void };
}) {
  const [query, setQuery] = React.useState("");
  const groups = favouriteGroups(
    PRN_REASONS,
    picks,
    query.trim().toLowerCase(),
    "All reasons"
  );
  return (
    <>
      <DrawerHead
        title="Reason for SOS"
        description={description}
        backLabel={onBack?.label}
        onBack={onBack?.run}
      />
      <DrawerSearch
        label="Select when to give, e.g. pain"
        value={query}
        onChange={setQuery}
      />
      <DrawerBody className={cn(drawerList, "pt-0")}>
        {groups.length > 0 ? (
          <OptionList
            label="Reason for SOS"
            grouped
            value={value ?? undefined}
            options={groups.flatMap((group) =>
              group.items.map((item, index) => ({
                value: item,
                label: item,
                heading: index === 0 ? group.heading : undefined,
              }))
            )}
            onSelect={(reason) => {
              picks.recordRecents([reason]);
              onPick(reason);
            }}
          />
        ) : (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No reasons match.
          </p>
        )}
      </DrawerBody>
      <PickFooter
        status={value ?? "No reason picked"}
        onClear={onClear}
        clearDisabled={!value}
        doneLabel={doneLabel}
        onDone={onDone}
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
  onBack,
}: {
  dose: DoseLine;
  description: string;
  onChange: (dosage: string) => void;
  onDone: () => void;
  doneLabel?: string;
  onBack?: { label: string; run: () => void };
}) {
  const idPrefix = React.useId();
  const { amount, unit } = parseDosage(dose.dosage);
  const savedRange = parseDoseRange(dose.dosage);
  const [mode, setMode] = React.useState<"single" | "range">(
    savedRange ? "range" : "single"
  );
  // "Other amount" as typed: "5 m" stays while a unit is being typed.
  const [otherText, setOtherText] = React.useState<string | null>(null);
  // A range is a draft until it holds: a reversed one stays here, unsaved.
  const [min, setMin] = React.useState(savedRange?.min ?? "");
  const [max, setMax] = React.useState(savedRange?.max ?? "");
  const maxRef = React.useRef<HTMLInputElement>(null);
  const reversed = min !== "" && max !== "" && Number(max) < Number(min);
  const rangeValid = min !== "" && max !== "" && !reversed;
  const single = mode === "single" ? amount : "";
  const fraction = /^\d+\/[1-9]\d*$/.test(single);
  const valid = mode === "single" ? !!amount && !savedRange : rangeValid;

  // Until the range holds, the dose keeps one amount: the minimum.
  const setRange = (nextMin: string, nextMax: string, nextUnit = unit) => {
    setMin(nextMin);
    setMax(nextMax);
    if (
      nextMin !== "" &&
      nextMax !== "" &&
      Number(nextMax) >= Number(nextMin)
    ) {
      onChange(formatDoseRange(nextMin, nextMax, nextUnit));
    } else if (
      // A reversed range stays a draft here; the saved dose waits for it.
      !(nextMin !== "" && nextMax !== "") &&
      (nextUnit !== unit || parseDoseRange(dose.dosage))
    ) {
      onChange(formatDosage(nextMin, nextUnit));
    }
  };

  // Render the range now so the next key typed lands in the maximum.
  const toRange = (nextMin: string, nextMax = "") => {
    flushSync(() => {
      setMode("range");
      setOtherText(null);
      setRange(nextMin, nextMax);
    });
    const input = maxRef.current;
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  };

  // Back to one amount keeps the minimum as last typed.
  const toSingle = () => {
    setMode("single");
    onChange(formatDosage(min, unit));
  };

  const typeOther = (text: string) => {
    const range = text.match(TYPED_DOSE_RANGE);
    if (range) return toRange(range[1], range[2]);
    const parsed = parseDoseText(text);
    if (!parsed) return;
    setOtherText(text);
    onChange(
      formatDosage(parsed.amount, matchDoseUnit(parsed.unitText) ?? unit)
    );
  };

  const status =
    mode === "range"
      ? rangeValid
        ? `${min}–${max} ${shortDoseUnit(max, unit)}`.trim()
        : null
      : amount && !savedRange
        ? shortDosage(dose.dosage)
        : null;

  const unitList = (
    <OptionList
      label="Unit"
      showLabel
      value={unit || undefined}
      options={DOSE_UNITS.map((option) => ({
        value: option,
        label: option,
      }))}
      onSelect={(next) =>
        mode === "range"
          ? setRange(min, max, next)
          : onChange(formatDosage(amount, next))
      }
    />
  );

  return (
    <>
      <DrawerHead
        title="Dose"
        description={description}
        backLabel={onBack?.label}
        onBack={onBack?.run}
      />
      <DrawerBody className="flex flex-col gap-4 pt-0">
        <Tabs
          value={mode}
          onValueChange={(next) => {
            if (next === mode) return;
            if (next === "range") toRange(amount);
            else toSingle();
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="single">Single dose</TabsTrigger>
            <TabsTrigger value="range">Dose range</TabsTrigger>
          </TabsList>
        </Tabs>
        {mode === "single" ? (
          <>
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
                  pressed={single === option.value}
                  onPressedChange={() => {
                    setOtherText(null);
                    onChange(formatDosage(option.value, unit));
                  }}
                >
                  {option.label}
                </Toggle>
              ))}
            </div>
            <Field>
              <FieldLabel htmlFor={`${idPrefix}-amount`}>
                Other amount
              </FieldLabel>
              <Input
                id={`${idPrefix}-amount`}
                type="text"
                inputMode="decimal"
                enterKeyHint="done"
                placeholder="e.g. 1.5, 1/4 or 5 ml"
                className={cn(
                  "bg-background h-12 text-base tabular-nums md:text-base",
                  fraction && "diagonal-fractions"
                )}
                value={otherText ?? single}
                onChange={(event) => typeOther(event.target.value)}
                onBlur={() => setOtherText(null)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && valid) onDone();
                }}
              />
              <FieldDescription>
                Type 10-12 for a range of doses.
              </FieldDescription>
            </Field>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-muted-foreground text-sm">
              Choose how much to give each time, such as 1–2 tablets. To change
              the dose over time, add another dose instead.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor={`${idPrefix}-min`}>
                  Minimum dose
                </FieldLabel>
                <Input
                  id={`${idPrefix}-min`}
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="next"
                  placeholder="e.g. 1"
                  className="bg-background h-12 text-base tabular-nums md:text-base"
                  value={min}
                  onChange={(event) =>
                    setRange(event.target.value.replace(/[^0-9./]/g, ""), max)
                  }
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    maxRef.current?.focus();
                  }}
                />
              </Field>
              <Field data-invalid={reversed || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-max`}>
                  Maximum dose
                </FieldLabel>
                <Input
                  ref={maxRef}
                  id={`${idPrefix}-max`}
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="done"
                  placeholder="e.g. 2"
                  disabled={min === ""}
                  aria-invalid={reversed || undefined}
                  aria-describedby={reversed ? `${idPrefix}-error` : undefined}
                  className="bg-background h-12 text-base tabular-nums md:text-base"
                  value={max}
                  onChange={(event) =>
                    setRange(min, event.target.value.replace(/[^0-9./]/g, ""))
                  }
                  onKeyDown={(event) => {
                    // Backspace in an empty maximum: back to a single dose.
                    if (event.key === "Backspace" && max === "") {
                      event.preventDefault();
                      toSingle();
                      return;
                    }
                    if (event.key === "Enter" && rangeValid) onDone();
                  }}
                />
              </Field>
            </div>
            {reversed && (
              <FieldError id={`${idPrefix}-error`}>
                The maximum dose can&apos;t be smaller than the minimum.
              </FieldError>
            )}
          </div>
        )}
        {unitList}
      </DrawerBody>
      <DrawerFooter className="flex-row items-center gap-2 border-t">
        <span
          role="status"
          className={cn(
            "min-w-0 flex-1 truncate px-1 text-base font-medium tabular-nums",
            fraction && "diagonal-fractions"
          )}
        >
          {status ?? (
            <Missing>
              {mode === "range" ? "Type both ends" : "Pick an amount"}
            </Missing>
          )}
        </span>
        {/* No amount, no dose: nothing to confirm or carry on with yet. */}
        <Button type="button" size="lg" disabled={!valid} onClick={onDone}>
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
  return durationView(value, previous);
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
  /** The prior dose's duration: a range or dates there make this dose continue it. */
  previousDuration?: string | null;
  description: string;
  onPanelChange: (panel: DurationPanel) => void;
  /** Back from the list, e.g. to the frequency that chained here. */
  onBack?: { label: string; run: () => void };
  onPick: (duration: string | null) => void;
}) {
  const idPrefix = React.useId();
  const bounds = parseBounds(value);
  const [customAmount, setCustomAmount] = React.useState(() =>
    bounds?.type === "duration" ? String(bounds.amount) : ""
  );
  const [customUnit, setCustomUnit] = React.useState(() =>
    bounds?.type === "duration" && DURATION_UNITS.includes(bounds.unit)
      ? bounds.unit
      : "day"
  );
  const [rangeUnit, setRangeUnit] = React.useState<RangeUnit>(() =>
    bounds?.type === "range" ? bounds.unit : nextRangeUnit(previousDuration)
  );
  const [rangeStart, setRangeStart] = React.useState(() =>
    bounds?.type === "range"
      ? String(bounds.low)
      : nextRangeStart(previousDuration)
  );
  const [rangeEnd, setRangeEnd] = React.useState(() =>
    bounds?.type === "range" ? String(bounds.high) : ""
  );
  // Fixed dates: their own, else the day after the dose before's end, else
  // today; the next tap sets the end.
  const [dates, setDates] = React.useState<DateRange>(() =>
    bounds?.type === "period"
      ? { from: bounds.start, to: bounds.end }
      : {
          from: nextPeriodStart(previousDuration) ?? startOfDay(new Date()),
        }
  );
  const [dateEdge, setDateEdge] = React.useState<"from" | "to">(() =>
    bounds?.type === "period" ? "from" : "to"
  );
  const [shownMonth, setShownMonth] = React.useState(() =>
    startOfMonth(dates.from ?? new Date())
  );

  const amount = Number(customAmount);
  const customValid = customAmount !== "" && amount > 0;
  const start = Number(rangeStart);
  const end = Number(rangeEnd);
  const rangeError = rangeDraftError(rangeStart, rangeEnd, rangeUnit);
  const rangeValid =
    rangeStart !== "" && rangeEnd !== "" && !rangeError && start >= 1;
  const rangeLabel = rangeValid
    ? formatBounds({ type: "range", low: start, high: end, unit: rangeUnit })
    : null;
  const datesText =
    dates?.from && dates.to
      ? formatBounds({ type: "period", start: dates.from, end: dates.to })
      : null;

  const backToList = {
    label: "Back to durations",
    run: () => onPanelChange("list"),
  };

  if (panel === "list") {
    const presets = DURATIONS.includes(value ?? "")
      ? DURATIONS
      : bounds?.type === "duration" && value
        ? [value, ...DURATIONS]
        : DURATIONS;
    return (
      <>
        <DrawerHead
          title="Duration"
          description={description}
          backLabel={onBack?.label}
          onBack={onBack?.run}
        />
        <DrawerBody className={cn(drawerList, "flex flex-col gap-1 pt-0")}>
          <OptionList
            label="Duration"
            grouped
            value={value ?? undefined}
            options={presets.map((option) => ({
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
            detail={bounds?.type === "range" ? (value ?? undefined) : undefined}
            onClick={() => onPanelChange("range")}
          />
          <NavRow
            icon={CalendarDays}
            label="Fixed start & end dates"
            detail={
              bounds?.type === "period" ? (value ?? undefined) : undefined
            }
            onClick={() => onPanelChange("dates")}
          />
        </DrawerBody>
        <PickFooter
          status={
            <>
              <Clock aria-hidden="true" className="size-4 shrink-0" />
              <span
                className={cn(
                  "truncate tabular-nums",
                  value && "text-foreground font-medium"
                )}
              >
                {value ?? "No duration"}
              </span>
            </>
          }
          onClear={() => onPick(null)}
          clearDisabled={!value}
          onDone={() => onPick(value)}
        />
      </>
    );
  }

  const setLabel =
    panel === "custom"
      ? customValid
        ? `Set ${formatBounds({ type: "duration", amount, unit: customUnit })}`
        : "Set duration"
      : panel === "range"
        ? rangeLabel
          ? `Set ${rangeLabel}`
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
    if (panel === "custom") {
      onPick(formatBounds({ type: "duration", amount, unit: customUnit }));
    } else if (panel === "range" && rangeLabel) onPick(rangeLabel);
    else if (datesText) onPick(datesText);
  };

  /** ↑/↓ step a range number, as on desktop. */
  const stepKeys =
    (value: string, setValue: (next: string) => void, from = "") =>
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      setValue(stepRangeValue(value, event.key === "ArrowUp" ? 1 : -1, from));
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
                inputMode="numeric"
                enterKeyHint="done"
                placeholder="e.g. 5"
                className="bg-background h-12 text-base tabular-nums md:text-base"
                value={customAmount}
                onChange={(event) =>
                  setCustomAmount(event.target.value.replace(/\D/g, ""))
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
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field
                data-invalid={rangeError?.field === "low" ? true : undefined}
              >
                <FieldLabel htmlFor={`${idPrefix}-from`}>
                  From {rangeUnit}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-from`}
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="next"
                  placeholder="e.g. 1"
                  autoFocus={rangeStart === ""}
                  aria-invalid={rangeError?.field === "low" || undefined}
                  className="bg-background h-12 text-base tabular-nums md:text-base"
                  value={rangeStart}
                  onChange={(event) =>
                    setRangeStart(event.target.value.replace(/\D/g, ""))
                  }
                  onKeyDown={(event) => {
                    stepKeys(rangeStart, setRangeStart)(event);
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    document.getElementById(`${idPrefix}-to`)?.focus();
                  }}
                />
              </Field>
              <Field
                data-invalid={rangeError?.field === "high" ? true : undefined}
              >
                <FieldLabel htmlFor={`${idPrefix}-to`}>
                  To {rangeUnit}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-to`}
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="done"
                  placeholder="e.g. 3"
                  autoFocus={rangeStart !== ""}
                  aria-invalid={rangeError?.field === "high" || undefined}
                  className="bg-background h-12 text-base tabular-nums md:text-base"
                  value={rangeEnd}
                  onChange={(event) =>
                    setRangeEnd(event.target.value.replace(/\D/g, ""))
                  }
                  onKeyDown={(event) => {
                    stepKeys(rangeEnd, setRangeEnd, rangeStart)(event);
                    if (event.key === "Enter") set();
                  }}
                />
              </Field>
            </div>
            {rangeError && (
              <FieldError role="alert">{rangeError.message}</FieldError>
            )}
            {/* Chips, not a list, so the keyboard doesn't cover the units. */}
            <ToggleGroup
              aria-label="Unit"
              variant="outline"
              spacing={1}
              className="grid w-full grid-cols-4"
              value={[rangeUnit]}
              onValueChange={(next) => {
                if (next[0]) setRangeUnit(next[0] as RangeUnit);
              }}
            >
              {RANGE_UNITS.map((unit) => (
                <ToggleGroupItem
                  key={unit}
                  value={unit}
                  className={cn("h-12 text-base", chipPressedClassName)}
                >
                  {`${unit}s`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {previousDuration && (
              <p className="text-muted-foreground text-sm">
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
                // A start after the end swaps them.
                setDates(
                  dates.to && dates.to < day
                    ? { from: dates.to, to: day }
                    : { from: day, to: dates.to }
                );
                setDateEdge("to");
              } else if (dates.from && day < dates.from) {
                setDates({ from: day, to: dates.from });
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
            <p className="truncate text-base font-medium tabular-nums">
              {dates.from && dates.to
                ? `${format(dates.from, "d MMM")} – ${format(dates.to, "d MMM")} · ${differenceInCalendarDays(dates.to, dates.from) + 1} ${
                    differenceInCalendarDays(dates.to, dates.from) === 0
                      ? "day"
                      : "days"
                  }`
                : dates.from
                  ? "Pick an end date"
                  : "Pick a start date"}
            </p>
          </div>
          <Button type="button" size="lg" disabled={!canSet} onClick={set}>
            Apply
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
 * and a full-width calendar so each day is a large target. Past days can be
 * picked: a course entered late, or continuing an earlier dose's dates.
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
        fixedWeeks
        hideNavigation
        classNames={{ month_caption: "hidden", root: "w-full" }}
        className="bg-transparent p-0"
      />
    </div>
  );
}

/**
 * Authored on's "Other date": one day on a calendar, today at the latest, as
 * a prescription can't be dated ahead.
 */
function AuthoredOnCalendar({
  value,
  onApply,
}: {
  value: string;
  onApply: (day: string) => void;
}) {
  const today = startOfDay(new Date());
  const [picked, setPicked] = React.useState(() => startOfDay(new Date(value)));
  const [month, setMonth] = React.useState(() => startOfMonth(picked));
  return (
    <>
      <DrawerBody className="flex flex-col gap-2 pt-0">
        <div className="flex items-center">
          <p className="min-w-0 flex-1 truncate px-1 text-base font-medium">
            {format(month, "MMMM yyyy")}
          </p>
          {!isSameMonth(month, today) && (
            <Button
              type="button"
              variant="ghost"
              className="px-3"
              onClick={() => setMonth(startOfMonth(today))}
            >
              Today
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next month"
            disabled={isSameMonth(month, today)}
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <Calendar
          mode="single"
          required
          selected={picked}
          onSelect={(day) => day && setPicked(day)}
          month={month}
          onMonthChange={setMonth}
          disabled={{ after: today }}
          endMonth={today}
          fixedWeeks
          hideNavigation
          classNames={{ month_caption: "hidden", root: "w-full" }}
          className="bg-transparent p-0"
        />
      </DrawerBody>
      <DrawerFooter className="flex-row items-center gap-2 border-t">
        <p className="min-w-0 flex-1 truncate px-1 text-base font-medium">
          {format(picked, "d MMM yyyy")}
        </p>
        <Button
          type="button"
          size="lg"
          onClick={() => onApply(format(picked, "yyyy-MM-dd"))}
        >
          Apply
        </Button>
      </DrawerFooter>
    </>
  );
}

/** Frequency: the patterns in groups, or what a search finds and generates. */
function FrequencyPanel({
  value,
  description,
  onBack,
  onPick,
}: {
  value: string | null;
  description: string;
  onBack?: () => void;
  onPick: (frequency: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const search = query.trim();
  const options = search
    ? frequencyOptions(search, null).map((option) => ({
        value: option,
        label: option,
        meaning: SCHEDULE_DESCRIPTIONS.get(option),
      }))
    : SCHEDULE_VALUES.map((option, index) => ({
        value: option,
        label: option,
        meaning: SCHEDULE_DESCRIPTIONS.get(option),
        heading:
          index === 0
            ? "Morning – noon – night"
            : !option.includes("-") && SCHEDULE_VALUES[index - 1]?.includes("-")
              ? "Other frequencies"
              : undefined,
      }));
  return (
    <>
      <DrawerHead
        title="Frequency"
        description={description}
        backLabel="Back to dose"
        onBack={onBack}
      />
      <DrawerSearch
        label="Type eg. 1-0-1, SOS, Q6H"
        value={query}
        onChange={setQuery}
      />
      <DrawerBody className={cn(drawerList, "pt-0")}>
        {options.length > 0 ? (
          <OptionList
            label="Frequency"
            grouped
            value={value ?? undefined}
            options={options}
            onSelect={onPick}
          />
        ) : (
          <p
            role="status"
            className="text-muted-foreground py-6 text-center text-sm"
          >
            No frequency found
          </p>
        )}
      </DrawerBody>
    </>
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

/**
 * The search's groups. With no source picked, as care_fe: starred, recently
 * used, then every product (the inventory: every source but the catalog);
 * when a search matches no product, the catalog's matches follow. A picked
 * source lists its own medicines.
 */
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
    return {
      catalogOffer: false,
      groups: [...sources].map((source) => ({
        heading: source,
        items: matching.filter((item) => item.source === source),
      })),
    };
  }
  const featured = matching.filter((item) => starred.has(item.medicine));
  const recent = matching.filter(
    (item) => item.frequent && !starred.has(item.medicine)
  );
  const shown = new Set([...featured, ...recent]);
  const products = matching.filter(
    (item) => item.source !== "Catalog" && !shown.has(item)
  );
  const catalog = matching.filter(
    (item) => item.source === "Catalog" && !shown.has(item)
  );
  const anyProduct = matching.some((item) => item.source !== "Catalog");
  return {
    // A product matched: the catalog is a search away, not listed.
    catalogOffer: !!query && anyProduct && catalog.length > 0,
    groups: [
      { heading: "Your starred list", items: featured },
      { heading: "Recently used", items: recent },
      { heading: "All products", items: products },
      {
        heading: "No products match · from catalog",
        items: query && !anyProduct ? catalog : [],
      },
    ],
  };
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
          <span className="text-base wrap-anywhere">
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
        aria-label={`${starred ? "Unstar" : "Star"}: ${item.title}`}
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
  // A field on the list page has the keyboard: the add bar steps aside.
  const [typingElsewhere, setTypingElsewhere] = React.useState(false);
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
    // The new dose keeps the last one's unit, instructions and route, then
    // walks dose, frequency (and reason for SOS) and duration at once.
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
    // One toast a medicine: a later removal replaces it, and Undo puts back
    // the last dose removed. It stays long enough to fix another dose first.
    toast(`Removed dose ${index + 1} of ${title}`, {
      id: `medication-dose-removed-${medication.id}`,
      duration: 10_000,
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
          toast(`Restored dose ${index + 1}`, {
            id: `medication-dose-removed-${medication.id}`,
          });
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
  const { groups, catalogOffer } = medicineGroups({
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

  const pickMedicine = (medicine: string, again = false) => {
    closeSearch(true);
    const existing = medications.find((m) => m.medicine === medicine);
    if (existing && !again) {
      openCard(existing.id);
      toast("Already in the list. Opened it.", {
        id: "medication-already-listed",
        // A second order of the same medicine, e.g. a different strength.
        action: {
          label: "Add again",
          onClick: () => pickMedicine(medicine, true),
        },
      });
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
      `${willStar ? "Added" : "Removed"} ${item.title} ${willStar ? "to" : "from"} your starred list`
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

    if (drawer.kind === "authored-on") {
      const day = medication.authoredOn.slice(0, 10);
      const presets = authoredOnPresets();
      const isPreset = presets.some((preset) => preset.value === day);
      const pick = (next: string) => {
        updateMedication(medication.id, (m) => ({
          ...m,
          authoredOn: authoredOnForDay(next, m.authoredOn),
        }));
        announce(
          `Authored on ${format(new Date(`${next}T00:00`), "d MMM yyyy")}`
        );
        closeDrawer();
      };
      const todayISO = format(new Date(), "yyyy-MM-dd");
      return (
        <>
          <DrawerHead title="Authored on" description={title} />
          <DrawerBody className="pt-0">
            <DatePresetList
              title="Authored on"
              options={[
                // A date that isn't a quick pick is listed first, as it is.
                ...(isPreset
                  ? []
                  : [
                      {
                        label: "Current date",
                        value: day,
                        detail: formatAuthoredOn(medication.authoredOn),
                      },
                    ]),
                ...presets,
              ]}
              value={day}
              validate={(next) =>
                next > todayISO
                  ? "A prescription can't be dated in the future"
                  : null
              }
              detailFor={(next) =>
                format(new Date(`${next}T00:00`), "d MMM yyyy")
              }
              max={todayISO}
              rangeHint="Up to today."
              onPick={pick}
              onOther={() =>
                setDrawer({
                  kind: "authored-on-calendar",
                  medId: medication.id,
                })
              }
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "authored-on-calendar") {
      return (
        <>
          <DrawerHead
            title="Authored on"
            description={title}
            backLabel="Back to quick picks"
            onBack={() =>
              setDrawer({ kind: "authored-on", medId: medication.id })
            }
          />
          <AuthoredOnCalendar
            value={medication.authoredOn}
            onApply={(next) => {
              updateMedication(medication.id, (m) => ({
                ...m,
                authoredOn: authoredOnForDay(next, m.authoredOn),
              }));
              announce(
                `Authored on ${format(new Date(`${next}T00:00`), "d MMM yyyy")}`
              );
              closeDrawer();
            }}
          />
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
        <FrequencyPanel
          key={drawerKey}
          value={dose.schedule}
          description={description}
          onBack={
            drawer.guided
              ? () => setDrawer({ ...target, kind: "dosage", guided: true })
              : undefined
          }
          onPick={(schedule) => {
            updateDose(medication.id, dose.id, {
              schedule,
              ...(schedule !== PRN_SCHEDULE && { prnReason: null }),
            });
            announce(
              `Frequency ${schedule}, ${SCHEDULE_DESCRIPTIONS.get(schedule) ?? ""}`
            );
            if (drawer.guided) {
              // SOS needs its reason before the duration.
              if (schedule === PRN_SCHEDULE) {
                setDrawer({ ...target, kind: "prn", guided: true });
              } else {
                toDuration({ guided: true });
              }
            } else if (schedule === PRN_SCHEDULE && !dose.prnReason) {
              setDrawer({ ...target, kind: "prn" });
            } else if (!dose.duration) {
              // As in the grid, a frequency leads on to the duration.
              toDuration({ fromSchedule: true });
            } else {
              closeDrawer();
            }
          }}
        />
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
                    label: "Back to frequency",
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

    if (drawer.kind === "prn") {
      const guided = drawer.guided;
      return (
        <ReasonPick
          key={drawerKey}
          description={description}
          value={dose.prnReason}
          picks={prnReasonPicks}
          onPick={(prnReason) => {
            updateDose(medication.id, dose.id, { prnReason });
            announce(`Reason for SOS ${prnReason}`);
            // A pick moves on, as a frequency does.
            if (guided) toDuration({ guided: true });
            else closeDrawer();
          }}
          onClear={() =>
            updateDose(medication.id, dose.id, { prnReason: null })
          }
          doneLabel={guided ? "Next" : "Done"}
          onDone={() => (guided ? toDuration({ guided: true }) : closeDrawer())}
          onBack={
            guided
              ? {
                  label: "Back to frequency",
                  run: () =>
                    setDrawer({ ...target, kind: "schedule", guided: true }),
                }
              : undefined
          }
        />
      );
    }

    if (drawer.kind === "instructions") {
      return (
        <MultiPick
          key={drawerKey}
          title="Instructions"
          description={description}
          value={dose.instructions}
          onChange={(instructions) =>
            updateDose(medication.id, dose.id, { instructions })
          }
          options={INSTRUCTIONS}
          picks={instructionPicks}
          allLabel="All instructions"
          searchLabel="Search instructions"
          emptyText="No instructions match."
          onDone={closeDrawer}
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
    drawer?.kind === "schedule" ||
    drawer?.kind === "administration" ||
    drawer?.kind === "dosage";

  // One search per surface: pinned to the bottom, or taking over that surface.
  const renderSearch = (where: "list" | "card") => {
    const active = searchIn === where;
    // The card adds from its footer; its search only shows once opened.
    if (where === "card" && !active) return null;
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
            "absolute inset-x-0 bottom-0 shadow-[0_-6px_16px_-10px_rgb(0_0_0/0.15)]",
          // While another field on the page has the keyboard, the bar steps
          // out of its way instead of sticking over what's being typed.
          !active && typingElsewhere && "hidden"
        )}
      >
        <div className="flex items-center gap-1">
          {/* CareUI's search field: InputGroup with a leading icon
              and, while searching, the filter button at its end. */}
          <InputGroup
            className={cn(
              "bg-background min-w-0 flex-1",
              !active && "border-primary"
            )}
          >
            {/* A plus while it's a bar to add from; a search glass once open. */}
            <InputGroupAddon className={cn(!active && "text-primary")}>
              {active ? (
                <Search aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              ref={where === "list" ? listSearchRef : undefined}
              autoFocus={where === "card"}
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
              {catalogOffer && (
                <CommandGroup>
                  <CommandItem
                    value="__search-catalog__"
                    onSelect={() =>
                      setFilters({
                        ...filters,
                        sources: new Set<MedicationSource>(["Catalog"]),
                      })
                    }
                    className="text-primary data-selected:text-primary min-h-12 gap-3 px-2 text-base"
                  >
                    <Search
                      aria-hidden="true"
                      className="text-primary size-5"
                    />
                    {`Search catalog for “${search}”`}
                  </CommandItem>
                </CommandGroup>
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
    const detailsId = `${baseId}-details-${medication.id}`;
    const authoredText = medication.authoredOn
      ? formatAuthoredOn(medication.authoredOn)
      : "";

    const doseFields = (dose: DoseLine, doseIndex: number) => {
      const target = { medId: medication.id, doseId: dose.id };
      const { amount } = parseDosage(dose.dosage);
      const hidden = dose.instructions.length - 2;
      const administration = [
        { label: "Route", value: dose.route },
        { label: "Site", value: dose.site },
        { label: "Method", value: dose.method },
      ].filter((entry): entry is { label: string; value: string } =>
        Boolean(entry.value)
      );
      return (
        <>
          <SettingRow
            id={`${baseId}-dosage-${dose.id}`}
            label="Dose"
            required
            value={
              amount && (
                <span
                  className={cn(
                    /^\d+\/[1-9]\d*/.test(dose.dosage) && "diagonal-fractions"
                  )}
                >
                  {shortDosage(dose.dosage)}
                </span>
              )
            }
            ariaLabel={`Dose: ${amount ? dose.dosage : "not set"}. Change`}
            onClick={() => openDrawer({ kind: "dosage", ...target })}
          />
          <SettingRow
            id={`${baseId}-schedule-${dose.id}`}
            label="Frequency"
            required
            value={dose.schedule}
            meaning={
              dose.schedule
                ? SCHEDULE_DESCRIPTIONS.get(dose.schedule)
                : undefined
            }
            ariaLabel={`Frequency: ${
              dose.schedule
                ? `${dose.schedule}, ${SCHEDULE_DESCRIPTIONS.get(dose.schedule) ?? ""}`
                : "not set"
            }. Change`}
            onClick={() => openDrawer({ kind: "schedule", ...target })}
          />
          {dose.schedule === PRN_SCHEDULE && (
            <SettingRow
              id={`${baseId}-prn-${dose.id}`}
              label="Reason for SOS"
              value={dose.prnReason}
              ariaLabel={`Reason for SOS${
                tapering ? ` · Dose ${doseIndex + 1}` : ""
              }: ${dose.prnReason ?? "none"}. Change`}
              onClick={() => openDrawer({ kind: "prn", ...target })}
            />
          )}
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
          <SettingRow
            id={`${baseId}-instructions-${dose.id}`}
            label="Instructions"
            below={
              dose.instructions.length > 0 && (
                <span className="flex flex-wrap gap-1">
                  {dose.instructions.slice(0, 2).map((instruction) => (
                    <Badge
                      key={instruction}
                      variant="pink"
                      size="sm"
                      className="max-w-full"
                    >
                      <span className="truncate">{instruction}</span>
                    </Badge>
                  ))}
                  {hidden > 0 && (
                    <Badge variant="neutral" size="sm">
                      +{hidden} more
                    </Badge>
                  )}
                </span>
              )
            }
            ariaLabel={`Instructions: ${dose.instructions.join(", ") || "none"}. Change`}
            onClick={() => openDrawer({ kind: "instructions", ...target })}
          />
          <SettingRow
            id={`${baseId}-route-${dose.id}`}
            label="Route, site & method"
            // Route alone stays on one line; with a site or method, each
            // is named on its own line under the label.
            value={administration.length === 1 ? dose.route : undefined}
            below={
              administration.length > 1 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
                  {administration.map((entry) => (
                    <React.Fragment key={entry.label}>
                      <dt className="text-muted-foreground">{entry.label}</dt>
                      <dd className="font-medium">{entry.value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              )
            }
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
          {/* Buttons 8px from the card's edges. */}
          <div className="@container border-b px-2 pb-1">
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="mr-auto min-w-0 px-2"
                onClick={closeCard}
              >
                <ChevronLeft aria-hidden="true" data-icon="inline-start" />
                <span className="truncate">All medicines</span>
              </Button>
              <span className="text-muted-foreground px-1 text-sm whitespace-nowrap tabular-nums @max-xs:hidden">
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
                the step node (26px) plus its gap (8px). */}
            <DrawerTitle
              ref={cardTitleRef}
              id={titleId}
              tabIndex={-1}
              className="px-1 text-xl leading-snug font-bold outline-none"
            >
              {medicineTitle(medication.medicine)}
            </DrawerTitle>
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

            {tapering && (
              // A taper reads top to bottom, the way it's written on paper:
              // this dose, then the next. Only the dose being edited opens.
              <ol aria-label="Doses, taken in order">
                {medication.doses.map((entry, entryIndex) => {
                  const open = entry.id === focusDoseId;
                  const last = entryIndex === medication.doses.length - 1;
                  const headId = `${baseId}-dose-head-${entry.id}`;
                  const panelId = `${baseId}-dose-panel-${entry.id}`;
                  return (
                    <li
                      key={entry.id}
                      className={cn("relative", last ? "pb-1" : "pb-2")}
                    >
                      {/* The line between the numbers ends at the last. */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "bg-border absolute left-[17px] w-px -translate-x-1/2",
                          entryIndex === 0 ? "top-5.5" : "top-0",
                          last ? "h-5.5" : "bottom-0"
                        )}
                      />
                      <Item
                        asChild
                        size="sm"
                        className="active:bg-muted/60 min-h-12 flex-nowrap items-start gap-2 rounded-lg border-0 px-1 py-2.5 text-left"
                      >
                        <button
                          type="button"
                          id={headId}
                          aria-expanded={open}
                          aria-controls={open ? panelId : undefined}
                          aria-label={`Dose ${entryIndex + 1}: ${describeDose(entry)}`}
                          onClick={() => {
                            setFocusDoseId(open ? null : entry.id);
                            // Closing a dose above shifts this one up.
                            focusById(headId);
                          }}
                        >
                          <span
                            className={cn(
                              "relative grid size-6.5 shrink-0 place-items-center rounded-full border text-xs tabular-nums",
                              open
                                ? "border-primary bg-primary text-primary-foreground"
                                : "bg-background text-muted-foreground"
                            )}
                          >
                            {entryIndex + 1}
                          </span>
                          <ItemContent className="min-w-0 gap-0.5">
                            <ItemTitle className="text-base leading-6.5 font-semibold">
                              {entryIndex === 0
                                ? "Dose 1"
                                : `Then dose ${entryIndex + 1}`}
                            </ItemTitle>
                            {!open && (
                              <ItemDescription className="line-clamp-none tabular-nums">
                                <DoseSummary dose={entry} />
                              </ItemDescription>
                            )}
                          </ItemContent>
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "text-muted-foreground mt-0.75 size-5 shrink-0 transition-transform motion-reduce:transition-none",
                              open && "rotate-180"
                            )}
                          />
                        </button>
                      </Item>
                      {open && (
                        <div
                          id={panelId}
                          role="group"
                          aria-labelledby={headId}
                          className="ps-8.5"
                        >
                          {doseFields(entry, entryIndex)}
                          {/* A quiet remove right under the dose's fields,
                              at the end, away from "Add dose" below. */}
                          <div className="flex justify-end border-t pt-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="lg"
                              className="text-destructive hover:text-destructive -me-1.5 no-underline"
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
              </ol>
            )}
            {!tapering && doseFields(medication.doses[0], 0)}
            {/* A border closes the doses; adding the next is a full-width
                button under it. */}
            <div className="border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => addDose(medication)}
              >
                <Plus aria-hidden="true" data-icon="inline-start" />
                {tapering
                  ? `Add dose ${medication.doses.length + 1}`
                  : "Add dose (taper or titrate)"}
              </Button>
            </div>

            <Field className="mt-6 gap-1.5">
              <FieldLabel
                htmlFor={`${baseId}-note-${medication.id}`}
                className="px-1"
              >
                Note
              </FieldLabel>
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
            </Field>

            {/* Rarely changed: one summary row until asked for. */}
            <div className="mt-6 border-b">
              <Item
                asChild
                size="sm"
                className="active:bg-muted/60 min-h-16 flex-nowrap gap-3 rounded-none border-0 border-t px-1 py-3 text-left"
              >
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
                >
                  {/* A section to open, not a field: its name, then a
                      preview. "Order" is the default intent, so only another
                      is named. */}
                  <ItemContent className="min-w-0 gap-0.5">
                    <ItemTitle className="text-base">Order details</ItemTitle>
                    {!detailsOpen && (
                      <ItemDescription className="line-clamp-none">
                        {[
                          medRequester?.name,
                          authoredText,
                          medication.intent !== "Order"
                            ? medication.intent
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </ItemDescription>
                    )}
                  </ItemContent>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "text-muted-foreground size-5 shrink-0 transition-transform motion-reduce:transition-none",
                      detailsOpen && "rotate-180"
                    )}
                  />
                </button>
              </Item>
              {detailsOpen && (
                <div id={detailsId}>
                  <SettingRow
                    id={`${baseId}-requester-${medication.id}`}
                    label="Requester"
                    value={medRequester?.name}
                    meaning={
                      medication.requester || medications.length < 2
                        ? undefined
                        : "Same as all entries"
                    }
                    ariaLabel={`Requester: ${medRequester?.name}. Change`}
                    onClick={() =>
                      openDrawer({
                        kind: "medication-requester",
                        medId: medication.id,
                      })
                    }
                  />
                  <SettingRow
                    id={`${baseId}-authored-${medication.id}`}
                    label="Authored on"
                    value={authoredText}
                    ariaLabel={`Authored on: ${authoredText}. Change`}
                    onClick={() =>
                      openDrawer({ kind: "authored-on", medId: medication.id })
                    }
                  />
                  <SettingRow
                    id={`${baseId}-intent-${medication.id}`}
                    label="Intent"
                    value={medication.intent}
                    ariaLabel={`Intent: ${medication.intent}. Change`}
                    onClick={() =>
                      openDrawer({ kind: "intent", medId: medication.id })
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Pinned under the card: add the next medicine, or finish. Done
            closes the card like swiping down; edits are already kept. */}
        {searchIn !== "card" && (
          <div className="bg-soft-background grid shrink-0 grid-cols-2 gap-2 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              size="xl"
              aria-haspopup="dialog"
              onClick={() => {
                setQuery("");
                setSearchIn("card");
              }}
            >
              <Plus aria-hidden="true" data-icon="inline-start" />
              Add another
            </Button>
            <Button type="button" size="xl" onClick={closeCard}>
              Done
            </Button>
          </div>
        )}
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
          className={cn(
            "absolute inset-0 overflow-y-auto overscroll-contain px-3 pt-4",
            typingElsewhere ? "pb-4" : "pb-28"
          )}
          onFocusCapture={(event) => {
            if (event.target.matches("input, textarea")) {
              setTypingElsewhere(true);
            }
          }}
          onBlurCapture={() => setTypingElsewhere(false)}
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
                {/* One medicine names its requester on its card. */}
                {count > 1 && (
                  <SettingRow
                    id={`${baseId}-requester`}
                    label="Requester for all entries"
                    value={activeRequester && requesterLabel(activeRequester)}
                    ariaLabel={`Requester for all entries: ${activeRequester?.name}. Change`}
                    onClick={() => openDrawer({ kind: "requester" })}
                  />
                )}
                <Field className="gap-1.5 border-t px-1 pt-3 pb-3">
                  <FieldLabel htmlFor={`${baseId}-request-note`}>
                    Note for the whole request
                  </FieldLabel>
                  <Textarea
                    id={`${baseId}-request-note`}
                    className="bg-background min-h-16 text-base md:text-base"
                    placeholder="Add a note"
                    value={requestNote}
                    onChange={(event) => setRequestNote(event.target.value)}
                  />
                </Field>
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
