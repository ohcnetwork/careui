import * as React from "react";
import type { ColumnDef, Row } from "@tanstack/react-table";
import { format, subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleMinus,
  Clock,
  ClipboardList,
  Folder,
  History,
  ListFilter,
  NotebookPen,
  Pill,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxCollection,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { DataTable, DataTableRowActions } from "@/components/ui/data-table";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Indicator } from "@/components/ui/indicator";
import { Input } from "@/components/ui/input";
import { InputGroupAddon, InputGroupButton } from "@/components/ui/input-group";
import { FilterChoiceMark, FilterFooter } from "@/components/ui/filters";
import {
  popoverList,
  popoverListAction,
  popoverListGroup,
  popoverListHeader,
  popoverListItem,
  popoverListItemWithAction,
  popoverListLabel,
} from "@/components/ui/popover-list-styles";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { SectionTitle } from "@/components/ui/typography";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import {
  type DoseLine,
  type MedicationRequest,
  type MedicationOptionsTarget,
  type DuplicateMedicationNotice,
  type VaccinationRequest,
  SCHEDULE_DESCRIPTIONS,
  frequencyOptions,
  PRN_SCHEDULE,
  getPrimaryShortcutModifier,
  PRN_REASONS,
  DURATIONS,
  RANGE_UNITS,
  type RangeUnit,
  formatBounds,
  parseBounds,
  parseTypedBounds,
  durationSuggestions,
  durationView,
  nextRangeStart,
  nextRangeUnit,
  nextPeriodStart,
  rangeDraftError,
  stepRangeValue,
  DOSE_UNITS,
  INSTRUCTIONS,
  ROUTES,
  MEDICATION_SITES,
  ADMINISTRATION_METHODS,
  MEDICATION_INTENTS,
  type MedicationSource,
  type MedicationProductType,
  MEDICATION_FORM_ICONS,
  MEDICATION_PRODUCT_TYPE_ICONS,
  MEDICATION_PRODUCT_TYPES,
  MEDICATION_PICKER_ITEMS,
  MEDICATION_PRODUCT_CATEGORIES,
  productCategoryKey,
  PRODUCT_TYPE_FILTER_GROUP,
  PRODUCT_CATEGORY_FILTER_GROUP,
  FILTER_TYPE_PREFIX,
  FILTER_CATEGORY_PREFIX,
  PICKER_ITEM_BY_MEDICINE,
  MEDICATION_SOURCES,
  VACCINES,
  VACCINE_DOSES,
  VACCINE_ROUTES,
  VACCINE_SITES,
  REQUESTERS,
  uid,
  parseDosage,
  parseDoseRange,
  parseDoseText,
  matchDoseUnit,
  unitsMatching,
  shortDoseUnit,
  formatDoseRange,
  TYPED_DOSE_RANGE,
  formatDosage,
  createDose,
  nextDose,
  createMedication,
  type FavoritePicks,
  type MedicationRequestState,
  type StarredMedicines,
  useMedicationRequestState,
} from "./medication-request/model";
import { DatePresetCommand } from "./diagnosis/date-pickers";
import { MedicationRequestMobile } from "./medication-request/mobile";
import {
  isStarShortcut,
  STAR_SHORTCUT_ARIA,
  STAR_SHORTCUT_KEYS,
} from "./star-shortcut";

// ─── Grid actions ─────────────────────────────────────────────────────────────

interface MedicationGridActions {
  openOptions: (
    medicationId: string,
    doseId: string,
    trigger: HTMLButtonElement
  ) => void;
  updateDose: (medId: string, doseId: string, patch: Partial<DoseLine>) => void;
  doseRowHeights: Record<string, number>;
  setDoseRowHeight: (doseId: string, height: number | null) => void;
  addDose: (medId: string) => void;
  removeDose: (medId: string, doseId: string) => void;
  removeMedication: (medId: string) => void;
  /** Asks before removing the medicine. */
  confirmRemoveMedication: (medId: string) => void;
  updateNote: (medId: string, note: string) => void;
  activeId: string | null;
  /** A row just left by a click, keeping its empty note until the click ends. */
  heldNoteId: string | null;
  duplicateNotice: DuplicateMedicationNotice | null;
  setActiveId: (medId: string | null) => void;
  instructionPicks: FavoritePicks;
  prnReasonPicks: FavoritePicks;
  durationFocusDoseId: string | null;
  focusDuration: (doseId: string | null) => void;
  /** The dose line the options sheet shows, or null when it's closed. */
  optionsDoseId: string | null;
}

const MedicationGridContext = React.createContext<MedicationGridActions | null>(
  null
);

function useMedicationGrid() {
  const ctx = React.useContext(MedicationGridContext);
  if (!ctx) {
    throw new Error("useMedicationGrid must be used within MedicationRequest");
  }
  return ctx;
}

interface DoseCellProps {
  row: Row<MedicationRequest>;
}

function MedicineCell({ row }: DoseCellProps) {
  const { duplicateNotice } = useMedicationGrid();
  const catalogItem = PICKER_ITEM_BY_MEDICINE.get(row.original.medicine);
  const notice =
    duplicateNotice?.medicationId === row.original.id ? duplicateNotice : null;

  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <p className="font-semibold wrap-anywhere">
        {/* Where the Sl. column folds away, the number leads the name. */}
        <span className="text-muted-foreground hidden font-normal @max-6xl:inline">
          {row.index + 1}.{" "}
        </span>
        {catalogItem?.title ?? row.original.medicine}
      </p>
      {catalogItem?.detail && (
        <span className="text-muted-foreground text-sm font-normal">
          {catalogItem.detail}
        </span>
      )}
      <span role="status" aria-live="polite" className="empty:hidden">
        {notice?.visible && (
          <Badge variant="warning" size="sm">
            Already in the list
          </Badge>
        )}
      </span>
    </div>
  );
}

// The dose line the options sheet shows, of several: a tinted, dashed box,
// dashed to tell it from the medicine's solid outline. The row can't draw it,
// as the medicine cell spans every line, so each cell's line draws its part
// behind its content, out to the cell's edges: the tint, its top and bottom,
// the first cell its start and the last its end. Stacked, each line is boxed.
const shownDoseLineClassName =
  "relative isolate before:pointer-events-none before:absolute before:inset-y-1 before:-z-10 before:border-y before:border-dashed before:border-primary before:bg-primary-100 dark:before:bg-primary-900 @max-2xl:before:start-0 @max-2xl:before:end-0 @max-2xl:before:rounded-md @max-2xl:before:border-x";
// Cells are p-2: the box reaches the cell's edges, and its ends stay inside
// the medicine's outline.
const shownDoseEdgeClassName = {
  start: "before:-start-1 before:-end-2 before:border-s",
  middle: "before:-start-2 before:-end-2",
  end: "before:-start-2 before:-end-1 before:border-e",
} as const;

function DoseStack({
  row,
  children,
  markActive = false,
  edge,
  label,
}: DoseCellProps & {
  children: (dose: DoseLine, index: number) => React.ReactNode;
  markActive?: boolean;
  /** Which end of the shown dose line's box this column draws. */
  edge?: "start" | "end";
  /** The column's name, shown above its field where the rows stack. */
  label?: string;
}) {
  const { activeId, doseRowHeights, optionsDoseId } = useMedicationGrid();
  const multiple = row.original.doses.length > 1;
  return (
    <div
      className="divide-border flex flex-col divide-y divide-dashed @max-4xl:divide-y-0"
      data-row-active={
        markActive && activeId === row.original.id ? true : undefined
      }
      data-medication-row-id={row.original.id}
    >
      {row.original.doses.map((dose, index) => (
        <div
          key={dose.id}
          data-dose-row-id={dose.id}
          data-options-shown={
            multiple && optionsDoseId === dose.id ? true : undefined
          }
          className={cn(
            "flex min-h-14 items-center gap-1 py-2 @max-4xl:min-h-0 @max-4xl:flex-wrap @max-4xl:py-1",
            multiple &&
              optionsDoseId === dose.id && [
                shownDoseLineClassName,
                shownDoseEdgeClassName[edge ?? "middle"],
              ]
          )}
          style={
            doseRowHeights[dose.id]
              ? { minHeight: doseRowHeights[dose.id] }
              : undefined
          }
        >
          {label && (
            // Stacked, each field names itself, and each dose its number.
            <span
              aria-hidden="true"
              className="text-muted-foreground hidden w-full text-xs font-medium @max-4xl:block"
            >
              {multiple ? `${label} · Dose ${index + 1}` : label}
            </span>
          )}
          {children(dose, index)}
        </div>
      ))}
    </div>
  );
}

function doseLabel(row: Row<MedicationRequest>, index: number) {
  const suffix = row.original.doses.length > 1 ? `, dose ${index + 1}` : "";
  return `${row.original.medicine}${suffix}`;
}

/**
 * A field trigger as CareUI's SelectTrigger draws it, for the comboboxes
 * whose trigger is a button (frequency, instructions, reason). One place, so
 * they match the Selects beside them.
 */
const fieldTriggerClassName =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 bg-background dark:bg-input/30 dark:hover:bg-input/50 flex h-12 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border py-2 pr-2.5 pl-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 md:h-10 md:pr-2 md:pl-2.5";

/** A picker's key hints: Enter picks, and Ctrl+D (⌘D) stars where it can. */
function PickerKeyHints({
  enter = "selects",
  star = true,
}: {
  enter?: string;
  star?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="text-muted-foreground flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-t px-3 py-2 text-xs"
    >
      <Kbd>Enter</Kbd>
      <span>{enter}</span>
      {star && (
        <>
          <span>·</span>
          <KbdGroup>
            {STAR_SHORTCUT_KEYS.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </KbdGroup>
          <span>stars</span>
        </>
      )}
    </div>
  );
}

const medicationDropdownListClassName =
  "max-h-(--available-height) [scrollbar-gutter:stable] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/40 [&::-webkit-scrollbar-track]:bg-transparent";

/**
 * The dose: an amount, then its unit. The list offers the amount in every
 * unit, the field's own first, so Enter keeps it; a unit typed after the
 * amount ("5 ml", "500mg") narrows it. "10-12" makes a range, with its own
 * minimum and maximum under a Single dose / Dose range switch.
 */
function DosageInput({
  dose,
  label,
  onChange,
}: {
  dose: DoseLine;
  label: string;
  onChange: (dosage: string) => void;
}) {
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const minRef = React.useRef<HTMLInputElement>(null);
  const maxRef = React.useRef<HTMLInputElement>(null);
  const idPrefix = React.useId();
  const { amount, unit } = parseDosage(dose.dosage);
  const range = parseDoseRange(dose.dosage);
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [draft, setDraft] = React.useState(amount);
  const [unitText, setUnitText] = React.useState("");
  const isFraction = /^\d+\/[1-9]\d*$/.test(amount);
  const shown = focused ? draft : amount;
  const units = unitText
    ? unitsMatching(unitText)
    : [...(unit ? [unit] : []), ...DOSE_UNITS.filter((u) => u !== unit)];
  const reversed =
    !!range?.min &&
    !!range.max &&
    Number(range.max) < Number(range.min) &&
    !range.max.includes("/");

  const mainInput = () => fieldRef.current?.querySelector("input");
  const focusMain = (select = false) =>
    requestAnimationFrame(() => {
      const input = mainInput();
      input?.focus();
      if (select) input?.select();
    });

  const toRange = (min: string, max: string, focusMax = true) => {
    onChange(formatDoseRange(min, max, unit));
    setDraft(`${min}–${max}`);
    setUnitText("");
    setOpen(true);
    if (focusMax) {
      requestAnimationFrame(() => {
        const input = maxRef.current;
        input?.focus();
        input?.setSelectionRange(input.value.length, input.value.length);
      });
    }
  };
  const toSingle = () => {
    // Back to one amount: the minimum as last typed.
    const min = range?.min ?? amount;
    onChange(formatDosage(min, unit));
    setDraft(min);
    focusMain(true);
  };

  const pickUnit = (next: string) => {
    onChange(formatDosage(amount, next));
    setUnitText("");
    setDraft(amount);
    // A complete range is done; otherwise its missing end is next.
    if (range && (!range.min || !range.max)) {
      requestAnimationFrame(() =>
        (range.min ? maxRef : minRef).current?.focus()
      );
      return;
    }
    setOpen(false);
    focusMain();
  };

  /** Min and max hand their arrows and Enter to the unit list. */
  const forwardToList = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return false;
    event.preventDefault();
    mainInput()?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: event.key,
        bubbles: true,
        cancelable: true,
      })
    );
    return true;
  };

  return (
    <Combobox
      items={units}
      filter={null}
      autoHighlight
      openOnInputClick
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setUnitText("");
      }}
      value={unit || null}
      inputValue={range ? (focused ? draft : amount) : shown}
      onInputValueChange={(next, details) => {
        if (details.reason !== "input-change") return;
        const typedRange = next.trim().match(TYPED_DOSE_RANGE);
        if (typedRange) {
          toRange(typedRange[1], typedRange[2]);
          return;
        }
        const parsed = parseDoseText(next);
        if (!parsed) return;
        setDraft(next);
        setUnitText(parsed.unitText);
        setOpen(true);
        onChange(
          formatDosage(parsed.amount, matchDoseUnit(parsed.unitText) ?? unit)
        );
      }}
      onValueChange={(next: string | null) => {
        if (next) pickUnit(next);
      }}
    >
      <div ref={fieldRef} className="relative min-w-0 flex-1">
        <ComboboxInput
          id={`${dose.id}-dosage`}
          type="text"
          inputMode="text"
          autoComplete="off"
          aria-label={label}
          placeholder={unit ? undefined : "e.g. 1"}
          className="bg-background w-full min-w-0"
          inputClassName={cn(
            "tabular-nums",
            isFraction && "diagonal-fractions",
            unit && "pr-20"
          )}
          showTrigger={false}
          onFocus={(event) => {
            setFocused(true);
            setDraft(range ? `${range.min}–${range.max}` : amount);
            // A range is replaced whole.
            if (range) event.currentTarget.select();
          }}
          onBlur={() => {
            setFocused(false);
            setUnitText("");
          }}
          onKeyDown={(event) => {
            // Enter never submits a form; with the list closed it settles
            // "5 ml" to "5".
            if (event.key === "Enter" && !open) {
              event.preventDefault();
              setDraft(amount);
              setUnitText("");
            }
          }}
        >
          {unit && (
            <ComboboxTrigger
              tabIndex={-1}
              className="text-muted-foreground absolute top-1/2 right-2 z-10 -translate-y-1/2 border-0 bg-transparent px-1 text-sm font-normal whitespace-nowrap shadow-none hover:bg-transparent"
              aria-label={`Unit: ${shortDoseUnit(amount, unit)}`}
              showChevron={false}
            >
              {shortDoseUnit(amount, unit)}
            </ComboboxTrigger>
          )}
        </ComboboxInput>
      </div>
      <ComboboxContent
        side="bottom"
        anchor={fieldRef}
        className="flex w-(--anchor-width) min-w-72 flex-col tabular-nums data-[chips=true]:min-w-72"
      >
        <Tabs
          value={range ? "range" : "single"}
          onValueChange={(mode) => {
            if (mode === "range" && !range) toRange(amount, "");
            if (mode === "single" && range) toSingle();
          }}
          className="border-b p-1.5"
        >
          <TabsList className="w-full">
            <TabsTrigger
              value="single"
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
            >
              Single dose
            </TabsTrigger>
            <TabsTrigger
              value="range"
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
            >
              Dose range
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {range && (
          <div className="flex flex-col gap-2 border-b p-2">
            <div className="grid grid-cols-2 gap-2">
              <Field className="gap-1">
                <FieldLabel htmlFor={`${idPrefix}-min`} className="text-xs">
                  Minimum dose
                </FieldLabel>
                <Input
                  ref={minRef}
                  id={`${idPrefix}-min`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={range.min}
                  placeholder="e.g. 1"
                  onChange={(event) =>
                    onChange(
                      formatDoseRange(
                        event.target.value.replace(/[^0-9./]/g, ""),
                        range.max,
                        unit
                      )
                    )
                  }
                  onKeyDown={(event) => {
                    if (forwardToList(event)) return;
                    if (event.key === "Enter") {
                      event.preventDefault();
                      maxRef.current?.focus();
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      setOpen(false);
                      focusMain();
                    }
                  }}
                />
              </Field>
              <Field className="gap-1" data-invalid={reversed || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-max`} className="text-xs">
                  Maximum dose
                </FieldLabel>
                <Input
                  ref={maxRef}
                  id={`${idPrefix}-max`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={range.max}
                  placeholder="e.g. 2"
                  aria-invalid={reversed || undefined}
                  aria-describedby={
                    reversed ? `${idPrefix}-range-error` : undefined
                  }
                  onChange={(event) =>
                    onChange(
                      formatDoseRange(
                        range.min,
                        event.target.value.replace(/[^0-9./]/g, ""),
                        unit
                      )
                    )
                  }
                  onKeyDown={(event) => {
                    if (forwardToList(event)) return;
                    // Backspace in an empty maximum goes back to one amount.
                    if (event.key === "Backspace" && !range.max) {
                      event.preventDefault();
                      toSingle();
                    } else if (event.key === "Enter") {
                      event.preventDefault();
                      if (range.min && range.max && !reversed) {
                        setOpen(false);
                        focusMain();
                      }
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      setOpen(false);
                      focusMain();
                    }
                  }}
                />
              </Field>
            </div>
            {reversed && (
              <FieldError id={`${idPrefix}-range-error`} role="alert">
                The maximum dose can&rsquo;t be smaller than the minimum.
              </FieldError>
            )}
          </div>
        )}
        <ComboboxEmpty>No dose units found.</ComboboxEmpty>
        <ComboboxList
          className={cn(popoverList, medicationDropdownListClassName)}
        >
          {(option: string) => (
            <ComboboxItem
              key={option}
              value={option}
              className={cn(
                popoverListItem,
                "whitespace-nowrap",
                isFraction && "diagonal-fractions"
              )}
            >
              {amount ? formatDosage(amount, option) : option}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function DosageCell({ row }: DoseCellProps) {
  const { updateDose, addDose } = useMedicationGrid();
  return (
    <DoseStack row={row} markActive edge="start" label="Dose">
      {(dose, index) => (
        <>
          <DosageInput
            dose={dose}
            label={`Dosage amount for ${doseLabel(row, index)}`}
            onChange={(dosage) =>
              updateDose(row.original.id, dose.id, { dosage })
            }
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Add dose (taper or titrate) to ${row.original.medicine}`}
                onPointerDown={(event) => {
                  if (event.button === 0) event.preventDefault();
                }}
                onClick={() => addDose(row.original.id)}
              >
                <Plus />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add dose (taper or titrate)</TooltipContent>
          </Tooltip>
        </>
      )}
    </DoseStack>
  );
}

/**
 * What the duration list offers for typed text: the ranges or fixed dates it
 * names first ("4-6" → Day 4–6 …, "12/12 - 20/12" → 12–20 Dec), then plain
 * durations, days first ("14" → 14 days … 2 weeks).
 */
function durationOptions(input: string) {
  const bounds = parseTypedBounds(input).map((entry) => formatBounds(entry));
  return [...new Set([...bounds, ...durationSuggestions(input)])];
}

type DurationPanel = "list" | "range" | "dates";

const DURATION_PANEL_OPTIONS = [
  { panel: "range", label: "Set a range of days", icon: ArrowLeftRight },
  { panel: "dates", label: "Set fixed start & end dates", icon: CalendarDays },
] as const;

const BOUNDS_ICONS = {
  duration: Clock,
  range: ArrowLeftRight,
  period: CalendarDays,
} as const;

function DurationInput({
  value,
  previousDuration,
  label,
  onChange,
  autoOpen = false,
  onAutoOpened,
}: {
  value: string | null;
  /** The prior dose's duration; a range or dates there make this dose continue it. */
  previousDuration?: string | null;
  label: string;
  onChange: (duration: string | null) => void;
  autoOpen?: boolean;
  onAutoOpened?: () => void;
}) {
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const idPrefix = React.useId();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState<string | null>(null);
  const [panel, setPanel] = React.useState<DurationPanel>("list");
  const [rangeStart, setRangeStart] = React.useState("");
  const [rangeEnd, setRangeEnd] = React.useState("");
  const [rangeUnit, setRangeUnit] = React.useState<RangeUnit>("day");
  const [dates, setDates] = React.useState<DateRange | undefined>();
  const typed = query !== null && query.trim() !== "";
  const options = typed ? durationOptions(query) : DURATIONS;
  const bounds = parseBounds(value);
  const BoundsIcon = bounds ? BOUNDS_ICONS[bounds.type] : null;

  const commit = (duration: string) => {
    onChange(duration);
    setOpen(false);
    setQuery(null);
    requestAnimationFrame(() =>
      fieldRef.current?.querySelector("input")?.focus()
    );
  };

  const openPanel = (next: DurationPanel) => {
    if (next === "range") {
      const own = bounds?.type === "range" ? bounds : undefined;
      setRangeStart(own ? String(own.low) : nextRangeStart(previousDuration));
      setRangeEnd(own ? String(own.high) : "");
      setRangeUnit(own ? own.unit : nextRangeUnit(previousDuration));
    }
    if (next === "dates") {
      // Dates continue from the day after the dose before's.
      const start = nextPeriodStart(previousDuration);
      setDates(
        bounds?.type === "period"
          ? { from: bounds.start, to: bounds.end }
          : start
            ? { from: start, to: undefined }
            : undefined
      );
    }
    setPanel(next);
  };

  const openPopup = () => {
    setOpen(true);
    setQuery(null);
    const view = durationView(value, previousDuration);
    openPanel(view);
  };

  const autoOpenPopup = React.useEffectEvent(() => {
    openPopup();
    fieldRef.current?.querySelector("input")?.focus();
    onAutoOpened?.();
  });

  React.useEffect(() => {
    if (!autoOpen) return;
    const timer = setTimeout(autoOpenPopup);
    return () => clearTimeout(timer);
  }, [autoOpen]);

  React.useLayoutEffect(() => {
    if (open && panel === "list") {
      fieldRef.current?.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [open, panel]);

  const rangeError = rangeDraftError(rangeStart, rangeEnd, rangeUnit);
  const start = Number(rangeStart);
  const end = Number(rangeEnd);
  const rangeValid =
    rangeStart !== "" && rangeEnd !== "" && !rangeError && start >= 1;
  const rangeLabel = rangeValid
    ? formatBounds({ type: "range", low: start, high: end, unit: rangeUnit })
    : null;
  const datesLabel =
    dates?.from && dates.to
      ? formatBounds({ type: "period", start: dates.from, end: dates.to })
      : null;
  const previousBounds = parseBounds(previousDuration);

  const rangeInput = (which: "from" | "to") => {
    const isFrom = which === "from";
    const current = isFrom ? rangeStart : rangeEnd;
    const set = isFrom ? setRangeStart : setRangeEnd;
    const invalid = rangeError?.field === (isFrom ? "low" : "high");
    return (
      <Field className="gap-1" data-invalid={invalid || undefined}>
        <FieldLabel htmlFor={`${idPrefix}-${which}`} className="text-xs">
          {isFrom ? "From" : "To"} {rangeUnit}
        </FieldLabel>
        <Input
          id={`${idPrefix}-${which}`}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={isFrom ? !rangeStart : !!rangeStart}
          value={current}
          placeholder={isFrom ? "e.g. 1" : "e.g. 3"}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${idPrefix}-range-error` : undefined}
          onChange={(event) => set(event.target.value.replace(/\D/g, ""))}
          onKeyDown={(event) => {
            // ↑/↓ step the number; an empty To starts at From.
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              set(
                stepRangeValue(
                  current,
                  event.key === "ArrowUp" ? 1 : -1,
                  isFrom ? "" : rangeStart
                )
              );
            }
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              if (rangeLabel) commit(rangeLabel);
            }
          }}
        />
      </Field>
    );
  };

  return (
    <Combobox
      items={[
        ...options,
        ...DURATION_PANEL_OPTIONS.map((option) => option.label),
      ]}
      filter={null}
      autoHighlight={typed}
      openOnInputClick
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) {
          // Typing opens to matching suggestions; any other open respects the range flow.
          if (details.reason === "input-change") setOpen(true);
          else openPopup();
          return;
        }
        setOpen(false);
        setQuery(null);
      }}
      value={value && options.includes(value) ? value : null}
      // The field reads its own text back, so "Day 1–3" edits to "Day 1–5".
      inputValue={query ?? value ?? ""}
      onInputValueChange={(next, details) => {
        if (details.reason !== "input-change") return;
        setQuery(next);
        setPanel("list");
      }}
      onValueChange={(next, details) => {
        const action = DURATION_PANEL_OPTIONS.find(
          (option) => option.label === next
        );
        if (action) {
          details.cancel();
          openPanel(action.panel);
          return;
        }
        if (next) commit(next);
      }}
    >
      <div ref={fieldRef} className="w-full min-w-0">
        <ComboboxInput
          aria-label={label}
          autoComplete="off"
          placeholder="e.g. 5 days"
          className="bg-background w-full min-w-0"
          showTrigger={false}
          onFocus={(event) => event.currentTarget.select()}
          onClick={() => {
            if (!open) openPopup();
          }}
          onKeyDown={(event) => {
            // Space opens the presets when the list is closed; while typing it stays a space.
            if (event.key === " " && !open) {
              event.preventDefault();
              openPopup();
            }
            // Enter never submits the form.
            if (event.key === "Enter") event.preventDefault();
          }}
        >
          {BoundsIcon && query === null && (
            <InputGroupAddon align="inline-start">
              <BoundsIcon aria-hidden="true" />
            </InputGroupAddon>
          )}
        </ComboboxInput>
      </div>
      <ComboboxContent
        anchor={fieldRef}
        className={cn(
          "max-h-none tabular-nums data-[chips=true]:min-w-72",
          panel === "dates" ? "w-80 data-[chips=true]:min-w-80" : "w-72"
        )}
      >
        {panel === "list" && (
          <>
            <ComboboxEmpty>
              Type 5 days, a range like 1-3, or dates like 12/12 - 20/12
            </ComboboxEmpty>
            <ComboboxList
              className={cn(
                popoverList,
                medicationDropdownListClassName,
                "sm:max-h-80"
              )}
            >
              {(option: string) => {
                const action = DURATION_PANEL_OPTIONS.find(
                  (entry) => entry.label === option
                );
                if (!action) {
                  const typedBounds = typed
                    ? parseBounds(option)?.type
                    : undefined;
                  const Icon =
                    typedBounds && typedBounds !== "duration"
                      ? BOUNDS_ICONS[typedBounds]
                      : null;
                  return (
                    <ComboboxItem
                      key={option}
                      value={option}
                      className={popoverListItem}
                    >
                      {Icon && (
                        <Icon
                          aria-hidden="true"
                          className="text-muted-foreground"
                        />
                      )}
                      {option}
                    </ComboboxItem>
                  );
                }
                const Icon = action.icon;
                const current =
                  (action.panel === "range" && bounds?.type === "range") ||
                  (action.panel === "dates" && bounds?.type === "period")
                    ? value
                    : null;
                return (
                  <ComboboxItem
                    showIndicator={false}
                    key={option}
                    value={option}
                    className={cn(
                      popoverListItem,
                      "pe-2",
                      action.panel === "range" && "mt-1 border-t"
                    )}
                  >
                    <Icon aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span>{option}</span>
                      {current && (
                        <span className="text-muted-foreground text-xs">
                          {current}
                        </span>
                      )}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="text-muted-foreground"
                    />
                  </ComboboxItem>
                );
              }}
            </ComboboxList>
          </>
        )}
        {panel !== "list" && (
          <form
            className="flex flex-col gap-3 p-2"
            onSubmit={(event) => {
              // Not the page's form.
              event.preventDefault();
              event.stopPropagation();
              if (panel === "range" && rangeLabel) commit(rangeLabel);
              if (panel === "dates" && datesLabel) commit(datesLabel);
            }}
          >
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start"
              onClick={() => setPanel("list")}
            >
              <ChevronLeft data-icon="inline-start" />
              {panel === "range" ? "Range of days" : "Fixed start & end dates"}
            </Button>
            {panel === "range" ? (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-3 gap-2">
                  {rangeInput("from")}
                  {rangeInput("to")}
                  <Field className="gap-1">
                    <FieldLabel
                      htmlFor={`${idPrefix}-unit`}
                      className="text-xs"
                    >
                      Unit
                    </FieldLabel>
                    <Select
                      value={rangeUnit}
                      onValueChange={(next) => next && setRangeUnit(next)}
                    >
                      <SelectTrigger
                        id={`${idPrefix}-unit`}
                        className="w-full min-w-0"
                      >
                        <SelectValue>
                          {(unit: RangeUnit) => `${unit}s`}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                          {RANGE_UNITS.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}s
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                {rangeError && (
                  <FieldError id={`${idPrefix}-range-error`} role="alert">
                    {rangeError.message}
                  </FieldError>
                )}
                {previousBounds && (
                  <p className="text-muted-foreground text-xs">
                    The dose before runs {previousDuration}.
                  </p>
                )}
              </div>
            ) : (
              <Calendar
                autoFocus
                mode="range"
                selected={dates}
                defaultMonth={dates?.from}
                onSelect={setDates}
                className="bg-transparent p-0"
              />
            )}
            <Button
              type="submit"
              disabled={panel === "range" ? !rangeLabel : !datesLabel}
            >
              {panel === "range"
                ? rangeLabel
                  ? `Set ${rangeLabel}`
                  : "Set range"
                : datesLabel
                  ? `Set ${datesLabel}`
                  : "Set dates"}
            </Button>
          </form>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

function DurationCell({ row }: DoseCellProps) {
  const { updateDose, durationFocusDoseId, focusDuration } =
    useMedicationGrid();
  return (
    <DoseStack row={row} label="Duration">
      {(dose, index) => (
        <DurationInput
          value={dose.duration}
          previousDuration={row.original.doses[index - 1]?.duration}
          label={`Duration for ${doseLabel(row, index)}`}
          onChange={(duration) =>
            updateDose(row.original.id, dose.id, { duration })
          }
          autoOpen={durationFocusDoseId === dose.id}
          onAutoOpened={() => focusDuration(null)}
        />
      )}
    </DoseStack>
  );
}

/** "1-0-1 (Twice a day)": a frequency as its list row reads. */
function frequencyLabel(value: string) {
  const meaning = SCHEDULE_DESCRIPTIONS.get(value);
  return meaning ? `${value} (${meaning})` : value;
}

/**
 * How often: morning-noon-night patterns (any, typed or generated), SOS,
 * STAT and the timing codes. A letter or digit typed on the closed field
 * opens the list and searches for it; the first match is highlighted, so
 * "sos" and Enter picks SOS. A pick moves on to the duration.
 */
function ScheduleCombobox({
  value,
  label,
  onChange,
}: {
  value: string | null;
  label: string;
  onChange: (schedule: string | null) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  // A pick hands focus to the duration field, so closing must not pull it back.
  const pickedRef = React.useRef(false);
  // Keys typed on the closed field, until the search takes focus.
  const typingRef = React.useRef(false);
  const items = frequencyOptions(query, value);
  return (
    <Combobox
      items={items}
      filter={null}
      autoHighlight
      loopFocus={false}
      value={value}
      open={open}
      onValueChange={(next) => {
        pickedRef.current = next !== null;
        onChange(next);
      }}
      inputValue={query}
      onInputValueChange={(next, details) => {
        if (details.reason === "input-change") setQuery(next);
      }}
      onOpenChange={(next, details) => {
        setOpen(next);
        if (next) pickedRef.current = false;
        else {
          pickedRef.current = details.reason !== "escape-key";
          typingRef.current = false;
          // The list starts whole every time it opens.
          setQuery("");
        }
      }}
    >
      <ComboboxTrigger
        className={cn(fieldTriggerClassName, "whitespace-nowrap")}
        aria-label={`${label}: ${value ?? "Select frequency"}`}
        onKeyDown={(event) => {
          // Type to search: a key on the closed field opens the list with it;
          // keys typed fast keep adding to the search until it has focus.
          if (
            event.key.length !== 1 ||
            event.key === " " ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
          ) {
            return;
          }
          event.preventDefault();
          (
            event as typeof event & { preventBaseUIHandler?: () => void }
          ).preventBaseUIHandler?.();
          const continuing = typingRef.current;
          typingRef.current = true;
          setQuery((current) => (continuing ? current : "") + event.key);
          setOpen(true);
        }}
      >
        <span
          className={cn("truncate", !value && "text-placeholder-foreground")}
        >
          {value ?? "e.g. 1-0-1"}
        </span>
      </ComboboxTrigger>
      <ComboboxContent
        sideOffset={2}
        className="flex w-80 flex-col tabular-nums data-closed:animate-none data-closed:duration-0"
        finalFocus={() => !pickedRef.current}
      >
        <div className={popoverListHeader}>
          <ComboboxInput
            showTrigger={false}
            className="w-full"
            aria-label="Search frequencies"
            placeholder="Type e.g. 1-0-1, SOS, Q6H"
            onFocus={(event) => {
              typingRef.current = false;
              // Typed on the field: the caret goes after what was typed.
              const input = event.currentTarget;
              requestAnimationFrame(() =>
                input.setSelectionRange(input.value.length, input.value.length)
              );
            }}
          />
        </div>
        <ComboboxEmpty>No frequency found</ComboboxEmpty>
        <ComboboxList className={cn(popoverList, "min-h-0 flex-1")}>
          {(item: string) => (
            <ComboboxItem key={item} value={item} className={popoverListItem}>
              {frequencyLabel(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function ScheduleCell({ row }: DoseCellProps) {
  const { updateDose, focusDuration } = useMedicationGrid();
  return (
    <DoseStack row={row} label="Frequency">
      {(dose, index) => (
        <ScheduleCombobox
          value={dose.schedule}
          label={`Frequency, ${doseLabel(row, index)}`}
          onChange={(schedule) => {
            updateDose(row.original.id, dose.id, {
              schedule,
              ...(schedule !== PRN_SCHEDULE && { prnReason: null }),
            });
            if (schedule) focusDuration(dose.id);
          }}
        />
      )}
    </DoseStack>
  );
}

/**
 * Searchable multi-select with checkboxes: what was picked when the list
 * opened heads it under Selected (rows ticked while it's open stay put), then
 * starred, recently used and the rest.
 */
function FavoritesMultiCombobox({
  value,
  label,
  expanded,
  onChange,
  options,
  picks,
  placeholder,
  searchLabel,
  searchPlaceholder,
  emptyText,
  allLabel,
}: {
  value: string[];
  label: string;
  expanded: boolean;
  onChange: (next: string[]) => void;
  options: string[];
  picks: FavoritePicks;
  placeholder: string;
  searchLabel: string;
  searchPlaceholder: string;
  emptyText: string;
  allLabel: string;
}) {
  const { favorites, toggleFavorite, recents, recordRecents } = picks;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [openSnapshot, setOpenedWith] = React.useState<string[]>([]);
  // Closed, the list follows the value, so it opens already in order (and
  // Base UI scrolls to the selected rows at the top, not further down).
  const openedWith = open ? openSnapshot : value;
  const search = query.trim().toLowerCase();

  const groups = React.useMemo(() => {
    const matches = (item: string) => item.toLowerCase().includes(search);
    const selected = openedWith.filter(matches);
    const favoriteItems = favorites.filter(
      (item) => !openedWith.includes(item) && matches(item)
    );
    const recentItems = recents.filter(
      (item) =>
        !openedWith.includes(item) && !favorites.includes(item) && matches(item)
    );
    const listed = new Set([...selected, ...favoriteItems, ...recentItems]);
    const rest = options.filter((item) => !listed.has(item) && matches(item));
    return [
      { value: "Selected", items: selected },
      { value: "Starred", items: favoriteItems },
      { value: "Recently used", items: recentItems },
      { value: allLabel, items: rest },
    ].filter((group) => group.items.length > 0);
  }, [favorites, recents, options, allLabel, search, openedWith]);

  return (
    <Combobox
      multiple
      items={groups}
      filter={null}
      autoHighlight={!!search}
      loopFocus={false}
      value={value}
      onValueChange={(next: string[]) => {
        recordRecents(next.filter((item) => !value.includes(item)));
        onChange(next);
      }}
      inputValue={query}
      onInputValueChange={setQuery}
      open={open}
      onOpenChange={(next) => {
        if (next && !open) setOpenedWith(value);
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <ComboboxTrigger
        className={cn(
          fieldTriggerClassName,
          expanded && "h-auto min-h-12 py-1.5 md:h-auto md:min-h-10"
        )}
        aria-label={label}
      >
        <span
          className={cn(
            "flex min-w-0 flex-1 items-center gap-1.5",
            expanded && "flex-wrap gap-1",
            !value.length && "text-placeholder-foreground"
          )}
        >
          {value.length === 0 ? (
            <span className="min-w-0 truncate">{placeholder}</span>
          ) : (
            (expanded ? value : value.slice(0, 1)).map((item) => (
              <Badge
                key={item}
                variant="pink"
                size="sm"
                className="max-w-full min-w-0 shrink"
              >
                <span className="truncate">{item}</span>
              </Badge>
            ))
          )}
          {!expanded && value.length > 1 && (
            <Badge variant="neutral" size="sm" className="shrink-0">
              +{value.length - 1}
            </Badge>
          )}
        </span>
      </ComboboxTrigger>
      <ComboboxContent
        sideOffset={2}
        className="flex w-(--anchor-width) max-w-2xl min-w-80 flex-col tabular-nums"
      >
        <div className={popoverListHeader}>
          <ComboboxInput
            showTrigger={false}
            className="w-full"
            aria-label={searchLabel}
            aria-keyshortcuts={STAR_SHORTCUT_ARIA}
            placeholder={searchPlaceholder}
            onKeyDown={(event) => {
              // Ctrl+D / ⌘D stars the highlighted option, as in every CareUI search.
              if (!isStarShortcut(event)) return;
              event.preventDefault();
              event.stopPropagation();
              const activeOptionId = event.currentTarget.getAttribute(
                "aria-activedescendant"
              );
              const item = activeOptionId
                ? document.getElementById(activeOptionId)?.dataset
                    .favoriteOption
                : undefined;
              if (item && options.includes(item)) toggleFavorite(item);
            }}
          />
        </div>
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList className={cn(popoverList, "min-h-0 flex-1")}>
          {(group: { value: string; items: string[] }) => (
            <ComboboxGroup
              key={group.value}
              items={group.items}
              className={popoverListGroup}
            >
              <ComboboxLabel className={popoverListLabel}>
                {group.value}
              </ComboboxLabel>
              <ComboboxCollection>
                {(item: string) => (
                  <div key={item} className="relative flex items-center">
                    {/* A checkbox says more than one can be picked; the
                        star owns the row's end. */}
                    <ComboboxItem
                      showIndicator={false}
                      value={item}
                      data-favorite-option={item}
                      className={cn(
                        popoverListItem,
                        popoverListItemWithAction,
                        "flex-1"
                      )}
                    >
                      <FilterChoiceMark
                        multiple
                        checked={value.includes(item)}
                      />
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        {item}
                      </span>
                    </ComboboxItem>
                    <StarButton
                      name={item}
                      starred={favorites.includes(item)}
                      onToggle={() => toggleFavorite(item)}
                    />
                  </div>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
        <FilterFooter
          multiple
          selectedCount={value.length}
          onClear={() => onChange([])}
          onDone={() => setOpen(false)}
        />
      </ComboboxContent>
    </Combobox>
  );
}

function InstructionsCell({ row }: DoseCellProps) {
  const { updateDose, activeId, setDoseRowHeight, instructionPicks } =
    useMedicationGrid();
  const expanded = activeId === row.original.id;
  const stackRef = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const doseRows =
      stackRef.current?.querySelectorAll<HTMLElement>("[data-dose-row-id]");
    if (!expanded || !doseRows) {
      row.original.doses.forEach((dose) => setDoseRowHeight(dose.id, null));
      return;
    }

    const resizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        const doseId = (entry.target as HTMLElement).dataset.doseRowId;
        if (doseId) {
          setDoseRowHeight(
            doseId,
            Math.ceil(entry.target.getBoundingClientRect().height)
          );
        }
      });
    });
    doseRows.forEach((doseRow) => {
      const doseId = doseRow.dataset.doseRowId;
      if (doseId) {
        setDoseRowHeight(
          doseId,
          Math.ceil(doseRow.getBoundingClientRect().height)
        );
      }
      resizeObserver.observe(doseRow);
    });

    return () => resizeObserver.disconnect();
  }, [expanded, row.original.doses, setDoseRowHeight]);

  return (
    <div ref={stackRef}>
      <DoseStack row={row} label="Instructions">
        {(dose, index) => (
          <FavoritesMultiCombobox
            value={dose.instructions}
            label={`Instructions for ${doseLabel(row, index)}`}
            expanded={expanded}
            onChange={(instructions) =>
              updateDose(row.original.id, dose.id, { instructions })
            }
            options={INSTRUCTIONS}
            picks={instructionPicks}
            placeholder="Select instructions…"
            searchLabel="Search instructions"
            searchPlaceholder="Select additional instructions"
            emptyText="No instructions found."
            allLabel="All instructions"
          />
        )}
      </DoseStack>
    </div>
  );
}

function scrollMedicationDoseIntoView(doseId: string) {
  const input = document.getElementById(`${doseId}-dosage`);
  const row = input?.closest("tbody");
  if (!row) return;

  const pickerFooter = document.querySelector<HTMLElement>(
    '[data-slot="medication-picker-sticky"]'
  );
  let scrollContainer: HTMLElement | null = row.parentElement;
  while (scrollContainer) {
    const style = getComputedStyle(scrollContainer);
    if (
      /(auto|scroll)/.test(style.overflowY) &&
      scrollContainer.scrollHeight > scrollContainer.clientHeight
    ) {
      break;
    }
    scrollContainer = scrollContainer.parentElement;
  }

  if (!scrollContainer) {
    row.scrollIntoView({ block: "nearest" });
    return;
  }

  const containerRect = scrollContainer.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const visibleTop = Math.max(containerRect.top, 0) + 12;
  const visibleBottom =
    Math.min(
      containerRect.bottom,
      window.innerHeight,
      pickerFooter?.getBoundingClientRect().top ?? window.innerHeight
    ) - 12;
  const topOverflow = visibleTop - rowRect.top;
  const bottomOverflow = rowRect.bottom - visibleBottom;

  if (topOverflow > 0 || rowRect.height > visibleBottom - visibleTop) {
    scrollContainer.scrollTop -= topOverflow;
  } else if (bottomOverflow > 0) {
    scrollContainer.scrollTop += bottomOverflow;
  }
}

function focusableIn(root: Element) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'input, button, textarea, select, [tabindex]:not([tabindex="-1"])'
    )
  ).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      (el as HTMLInputElement).type !== "hidden" &&
      el.getClientRects().length > 0
  );
}

/** Tab walks each dose line across its columns before moving to the next dose. */
function gridTabOrder(grid: Element) {
  return Array.from(grid.querySelectorAll("tbody")).flatMap((tbody) =>
    focusableIn(tbody)
      .map((el, domIndex) => {
        const doseRow = el.closest<HTMLElement>("[data-dose-row-id]");
        const doseIndex = doseRow
          ? Array.prototype.indexOf.call(
              doseRow.parentElement?.children,
              doseRow
            )
          : Number.POSITIVE_INFINITY;
        const column = el.closest("td")?.cellIndex ?? 0;
        return { el, doseIndex, column, domIndex };
      })
      .sort(
        (a, b) =>
          a.doseIndex - b.doseIndex ||
          a.column - b.column ||
          a.domIndex - b.domIndex
      )
      .map(({ el }) => el)
  );
}

/**
 * The options sheet's fields that hold more than a new medicine starts with:
 * route other than oral, site, method, an intent other than order, a date
 * other than today, or a requester of its own.
 */
function optionsSet(medication: MedicationRequest, dose: DoseLine) {
  return [
    dose.route !== "Oral" && "route",
    dose.site && "site",
    dose.method && "method",
    medication.intent !== "Order" && "intent",
    !medication.authoredOn.startsWith(format(new Date(), "yyyy-MM-dd")) &&
      "authored on",
    medication.requester && "requester",
  ].filter((field): field is string => !!field);
}

function DoseOptionsButton({
  row,
  dose,
  index,
}: DoseCellProps & { dose: DoseLine; index: number }) {
  const { openOptions, optionsDoseId } = useMedicationGrid();
  const set = optionsSet(row.original, dose);
  const setText =
    set.length > 0 &&
    `Set: ${set.join(", ").replace(/^./, (first) => first.toUpperCase())}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          // The line whose options the sheet shows is ringed.
          className="aria-expanded:ring-primary relative aria-expanded:ring-2"
          data-options-dose-id={dose.id}
          aria-label={[`More options, ${doseLabel(row, index)}`, setText]
            .filter(Boolean)
            .join(", ")}
          aria-haspopup="dialog"
          aria-expanded={optionsDoseId === dose.id}
          // Focusing on press re-activates the row and shifts layout before the click lands.
          onPointerDown={(event) => {
            if (event.button === 0) event.preventDefault();
          }}
          onClick={(event) =>
            openOptions(row.original.id, dose.id, event.currentTarget)
          }
        >
          <ArrowRight aria-hidden="true" />
          {setText && (
            // A dot: the sheet holds something for this line.
            <Indicator
              variant="outlined"
              tone="primary"
              size="sm"
              className="absolute end-1.5 top-1.5"
            />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {setText ? (
          <div className="flex flex-col">
            <span>More options</span>
            <span className="opacity-80">{setText}</span>
          </div>
        ) : (
          "More options"
        )}
      </TooltipContent>
    </Tooltip>
  );
}

/** A dose line's dose, schedule and duration: "1 Tablet · 1-0-1 · 5 days". */
function doseSummary(dose: DoseLine) {
  // A new dose holds only its unit until an amount is typed: no dose yet.
  const dosage = parseDosage(dose.dosage).amount ? dose.dosage : null;
  return [dosage, dose.schedule, dose.duration].filter(Boolean).join(" · ");
}

/**
 * Today and the few days back an order is entered late; an older date is
 * typed or picked on the calendar. Future days are blocked, and a new day
 * keeps the order's time.
 */
function AuthoredOnPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const day = value.slice(0, 10);
  const time = value.slice(10) || "T00:00";
  const todayISO = format(new Date(), "yyyy-MM-dd");
  const presets = [0, 1, 2, 3].map((daysBack) => {
    const date = subDays(new Date(), daysBack);
    return {
      label: ["Today", "Yesterday", "2 days ago", "3 days ago"][daysBack],
      value: format(date, "yyyy-MM-dd"),
      detail: format(date, "d MMM"),
    };
  });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full min-w-0 justify-between font-normal"
        >
          {/* Laid out as CareUI's DatePicker trigger. */}
          <span className="inline-flex min-w-0 items-center gap-2">
            <CalendarDays aria-hidden="true" className="size-4" />
            <span className="truncate">
              {format(new Date(value), "d MMM yyyy")}
            </span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <DatePresetCommand
          title="Authored on"
          description="When it was prescribed"
          options={presets}
          initialValue={day}
          validate={(next) =>
            next > todayISO ? "Can’t be in the future" : null
          }
          detailFor={(next) => format(new Date(`${next}T00:00`), "d MMM")}
          max={todayISO}
          rangeHint="Up to today."
          onPick={(next) => {
            if (next !== day) onChange(`${next}${time}`);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function MedicationOptionsSheet({
  medications,
  target,
  onTargetChange,
  defaultRequester,
  onUpdate,
  returnFocusRef,
}: {
  medications: MedicationRequest[];
  target: MedicationOptionsTarget | null;
  onTargetChange: (target: MedicationOptionsTarget | null) => void;
  defaultRequester: string;
  onUpdate: (medicationId: string, patch: Partial<MedicationRequest>) => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const { updateDose, setActiveId } = useMedicationGrid();
  const routeRef = React.useRef<HTMLButtonElement>(null);
  const restoreFocusRef = React.useRef(true);
  const idPrefix = React.useId();
  const index = medications.findIndex(
    (medication) => medication.id === target?.medicationId
  );
  const medication = medications[index];
  const dose = medication?.doses.find((entry) => entry.id === target?.doseId);
  const selectedDoseId = dose?.id;

  React.useLayoutEffect(() => {
    if (!selectedDoseId) return;
    scrollMedicationDoseIntoView(selectedDoseId);
    // Closing returns focus to the dose currently shown, not the one first opened.
    const trigger = document.querySelector<HTMLButtonElement>(
      `[data-options-dose-id="${selectedDoseId}"]`
    );
    if (trigger) returnFocusRef.current = trigger;
  }, [selectedDoseId, returnFocusRef]);

  const doseIndex = medication && dose ? medication.doses.indexOf(dose) : -1;
  /** Moves to the previous or next dose line of the same medicine. */
  const goDose = (offset: number) => {
    const next = medication?.doses[doseIndex + offset];
    if (medication && next) {
      onTargetChange({ medicationId: medication.id, doseId: next.id });
    }
  };

  const navigate = (offset: number) => {
    const next = medications[index + offset];
    if (!next) return;
    onTargetChange({ medicationId: next.id, doseId: next.doses[0].id });
    setActiveId(next.id);
  };

  return (
    <Sheet
      modal={false}
      open={!!medication && !!dose}
      onOpenChange={(open, eventDetails) => {
        if (!open) {
          restoreFocusRef.current =
            eventDetails.reason !== "outside-press" &&
            eventDetails.reason !== "focus-out";
          onTargetChange(null);
        }
      }}
    >
      <SheetContent
        side="right"
        size="md"
        overlay={false}
        dismissible
        className="motion-reduce:animate-none"
        initialFocus={routeRef}
        finalFocus={() =>
          restoreFocusRef.current ? returnFocusRef.current : false
        }
      >
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Previous medicine"
                  disabled={index <= 0}
                  onClick={() => navigate(-1)}
                >
                  <ChevronUp aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Previous medicine</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Next medicine"
                  disabled={index >= medications.length - 1}
                  onClick={() => navigate(1)}
                >
                  <ChevronDown aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Next medicine</TooltipContent>
            </Tooltip>
            <span
              className="text-muted-foreground text-sm whitespace-nowrap tabular-nums"
              role="status"
            >
              Medicine {index + 1} of {medications.length}
            </span>
          </div>
        </SheetHeader>
        {medication && dose && (
          <>
            <SheetBody>
              <div
                className="mb-5 flex min-w-0 flex-col gap-1"
                aria-live="polite"
                aria-atomic="true"
              >
                <SheetDescription>More options</SheetDescription>
                <SheetTitle className="leading-snug wrap-break-word">
                  {medication.medicine}
                </SheetTitle>
              </div>
              <FieldGroup className="gap-5 px-1 pb-1">
                {medication.doses.length > 1 && (
                  // Which dose line the fields below are for.
                  <Field>
                    <FieldLabel htmlFor={`${idPrefix}-dose`}>Dose</FieldLabel>
                    <Select
                      value={dose.id}
                      onValueChange={(doseId) => {
                        if (doseId) {
                          onTargetChange({
                            medicationId: medication.id,
                            doseId,
                          });
                        }
                      }}
                    >
                      {/* The trigger spans the whole field and draws it, so a
                          click on the dose number or the summary opens the
                          list, and the list lines up with the field. The
                          arrows sit above it; the text lets clicks through. */}
                      <div className="relative flex h-12 w-full min-w-0 items-stretch p-px md:h-10">
                        <SelectTrigger
                          id={`${idPrefix}-dose`}
                          className="absolute inset-0 h-auto w-full justify-end md:h-auto"
                        >
                          <SelectValue className="sr-only">
                            {(value: string) => {
                              const at = medication.doses.findIndex(
                                (entry) => entry.id === value
                              );
                              return at < 0
                                ? ""
                                : `Dose ${at + 1}: ${
                                    doseSummary(medication.doses[at]) ||
                                    "No dose"
                                  }`;
                            }}
                          </SelectValue>
                        </SelectTrigger>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="relative h-auto shrink-0 rounded-e-none md:h-auto"
                              aria-label="Previous dose"
                              disabled={doseIndex <= 0}
                              onClick={() => goDose(-1)}
                            >
                              <ChevronLeft aria-hidden="true" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Previous dose</TooltipContent>
                        </Tooltip>
                        <Separator
                          orientation="vertical"
                          className="bg-input pointer-events-none relative"
                        />
                        <span
                          aria-hidden="true"
                          className="bg-soft-background pointer-events-none relative flex shrink-0 items-center gap-1 px-3 text-sm font-medium tabular-nums"
                        >
                          Dose {doseIndex + 1}
                          <span className="text-muted-foreground font-normal">
                            / {medication.doses.length}
                          </span>
                        </span>
                        <Separator
                          orientation="vertical"
                          className="bg-input pointer-events-none relative"
                        />
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="relative h-auto shrink-0 rounded-none md:h-auto"
                              aria-label="Next dose"
                              disabled={
                                doseIndex >= medication.doses.length - 1
                              }
                              onClick={() => goDose(1)}
                            >
                              <ChevronRight aria-hidden="true" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Next dose</TooltipContent>
                        </Tooltip>
                        <Separator
                          orientation="vertical"
                          className="bg-input pointer-events-none relative"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none relative flex min-w-0 flex-1 items-center ps-2.5 pe-9 text-sm tabular-nums"
                        >
                          <span className="truncate">
                            {doseSummary(dose) || (
                              <span className="text-muted-foreground">
                                No dose
                              </span>
                            )}
                          </span>
                        </span>
                      </div>
                      <SelectContent
                        alignItemWithTrigger={false}
                        className="w-(--anchor-width) max-w-(--anchor-width)"
                      >
                        <SelectGroup>
                          {medication.doses.map((entry, at) => (
                            // One line: the dose's number, then what it is.
                            <SelectItem
                              key={entry.id}
                              value={entry.id}
                              className="tabular-nums"
                            >
                              <span className="shrink-0">Dose {at + 1}:</span>
                              <span className="text-muted-foreground truncate">
                                {doseSummary(entry) || "No dose"}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
                {(
                  [
                    { field: "route", label: "Route", options: ROUTES },
                    { field: "site", label: "Site", options: MEDICATION_SITES },
                    {
                      field: "method",
                      label: "Method",
                      options: ADMINISTRATION_METHODS,
                    },
                  ] as const
                ).map(({ field, label, options }) => (
                  <Field key={field}>
                    <FieldLabel htmlFor={`${idPrefix}-${field}`}>
                      {label}
                    </FieldLabel>
                    <Select
                      value={dose[field]}
                      onValueChange={(value) => {
                        if (field === "route" && !value) return;
                        updateDose(medication.id, dose.id, { [field]: value });
                      }}
                    >
                      <SelectTrigger
                        ref={field === "route" ? routeRef : undefined}
                        id={`${idPrefix}-${field}`}
                        className="w-full min-w-0"
                      >
                        <SelectValue
                          placeholder={`Select ${label.toLowerCase()}`}
                        />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                          {field !== "route" && (
                            <SelectItem value={null}>Not specified</SelectItem>
                          )}
                          {options.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                ))}
                <Field>
                  <FieldLabel htmlFor={`${idPrefix}-intent`}>Intent</FieldLabel>
                  <Select
                    value={medication.intent}
                    onValueChange={(intent) => {
                      if (intent) onUpdate(medication.id, { intent });
                    }}
                  >
                    <SelectTrigger id={`${idPrefix}-intent`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectGroup>
                        {MEDICATION_INTENTS.map((intent) => (
                          <SelectItem key={intent} value={intent}>
                            {intent}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${idPrefix}-authored-on`}>
                    Authored on
                  </FieldLabel>
                  <AuthoredOnPicker
                    id={`${idPrefix}-authored-on`}
                    value={medication.authoredOn}
                    onChange={(authoredOn) =>
                      onUpdate(medication.id, { authoredOn })
                    }
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${idPrefix}-requester`}>
                    Requester
                  </FieldLabel>
                  <Select
                    value={medication.requester}
                    onValueChange={(requester) =>
                      onUpdate(medication.id, { requester })
                    }
                  >
                    <SelectTrigger
                      id={`${idPrefix}-requester`}
                      className="w-full min-w-0"
                    >
                      <SelectValue className="min-w-0 truncate">
                        {
                          REQUESTERS.find(
                            (person) =>
                              person.value ===
                              (medication.requester ?? defaultRequester)
                          )?.name
                        }
                        {!medication.requester && " (all entries)"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectGroup>
                        <SelectItem value={null}>
                          Use requester for all entries
                        </SelectItem>
                        {REQUESTERS.map((person) => (
                          <SelectItem key={person.value} value={person.value}>
                            <Avatar size="sm">
                              <AvatarFallback>{person.initials}</AvatarFallback>
                            </Avatar>
                            {person.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </SheetBody>
            <SheetFooter>
              <SheetClose render={<Button variant="default">Done</Button>} />
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function RowActionsCell({ row }: DoseCellProps) {
  const { addDose, removeDose, confirmRemoveMedication } = useMedicationGrid();
  const medication = row.original;
  return (
    <DoseStack row={row} edge="end">
      {(dose, index) => (
        <div className="flex w-full items-center justify-end gap-1">
          <DoseOptionsButton row={row} dose={dose} index={index} />
          <DataTableRowActions triggerClassName="shadow-none">
            <DropdownMenuItem onClick={() => addDose(medication.id)}>
              <Plus aria-hidden="true" />
              Add another dose
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {medication.doses.length > 1 && (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => removeDose(medication.id, dose.id)}
              >
                <CircleMinus aria-hidden="true" />
                Remove this dose
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              variant="destructive"
              onClick={() => confirmRemoveMedication(medication.id)}
            >
              <Trash2 aria-hidden="true" />
              Remove medicine
            </DropdownMenuItem>
          </DataTableRowActions>
        </div>
      )}
    </DoseStack>
  );
}

/** Asks before a medicine and all its doses go (menu, or Alt+Backspace). */
function RemoveMedicationDialog({
  medication,
  onCancel,
  onConfirm,
}: {
  medication: MedicationRequest | undefined;
  onCancel: () => void;
  onConfirm: (medicationId: string) => void;
}) {
  return (
    <AlertDialog
      open={!!medication}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove this medicine?</AlertDialogTitle>
          <AlertDialogDescription>
            {medication?.medicine} and all of its doses will be removed from
            this request. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => medication && onConfirm(medication.id)}
          >
            Remove medicine
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** One reason for SOS, picked from starred, recently used, then all reasons. */
function ReasonCombobox({
  id,
  value,
  label,
  onChange,
  picks,
  defaultOpen = false,
}: {
  id: string;
  value: string | null;
  label: string;
  onChange: (reason: string | null) => void;
  picks: FavoritePicks;
  defaultOpen?: boolean;
}) {
  const { favorites, toggleFavorite, recents, recordRecents } = picks;
  const [open, setOpen] = React.useState(defaultOpen);
  const [query, setQuery] = React.useState("");
  const search = query.trim().toLowerCase();
  const groups = React.useMemo(() => {
    const matches = (item: string) => item.toLowerCase().includes(search);
    const starred = favorites.filter(matches);
    const recent = recents.filter(
      (item) => !favorites.includes(item) && matches(item)
    );
    const listed = new Set([...starred, ...recent]);
    return [
      { value: "Starred", items: starred },
      { value: "Recently used", items: recent },
      {
        value: "All reasons",
        items: PRN_REASONS.filter((item) => !listed.has(item) && matches(item)),
      },
    ].filter((group) => group.items.length > 0);
  }, [favorites, recents, search]);

  return (
    <Combobox
      items={groups}
      filter={null}
      autoHighlight={!!search}
      value={value}
      onValueChange={(next: string | null) => {
        if (next) recordRecents([next]);
        onChange(next);
      }}
      inputValue={query}
      onInputValueChange={setQuery}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <ComboboxTrigger
        id={id}
        className={fieldTriggerClassName}
        aria-label={`${label}: ${value ?? "none"}`}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            !value && "text-placeholder-foreground"
          )}
        >
          {value ?? "Select when to give, e.g. pain"}
        </span>
      </ComboboxTrigger>
      <ComboboxContent
        sideOffset={2}
        className="flex w-(--anchor-width) max-w-md min-w-80 flex-col"
      >
        <div className={popoverListHeader}>
          <ComboboxInput
            showTrigger={false}
            className="w-full"
            aria-label="Search reasons for SOS"
            aria-keyshortcuts={STAR_SHORTCUT_ARIA}
            placeholder="Select when to give, e.g. pain"
            onKeyDown={(event) => {
              if (!isStarShortcut(event)) return;
              event.preventDefault();
              event.stopPropagation();
              const activeOptionId = event.currentTarget.getAttribute(
                "aria-activedescendant"
              );
              const item = activeOptionId
                ? document.getElementById(activeOptionId)?.dataset
                    .favoriteOption
                : undefined;
              if (item) toggleFavorite(item);
            }}
          />
        </div>
        <ComboboxEmpty>No reasons found.</ComboboxEmpty>
        <ComboboxList className={cn(popoverList, "min-h-0 flex-1")}>
          {(group: { value: string; items: string[] }) => (
            <ComboboxGroup
              key={group.value}
              items={group.items}
              className={popoverListGroup}
            >
              <ComboboxLabel className={popoverListLabel}>
                {group.value}
              </ComboboxLabel>
              <ComboboxCollection>
                {(item: string) => {
                  const isFavorite = favorites.includes(item);
                  return (
                    <div key={item} className="relative flex items-center">
                      <ComboboxItem
                        showIndicator={false}
                        value={item}
                        data-favorite-option={item}
                        className={cn(
                          popoverListItem,
                          popoverListItemWithAction,
                          "flex-1"
                        )}
                      >
                        <span className="min-w-0 flex-1 wrap-anywhere">
                          {item}
                        </span>
                      </ComboboxItem>
                      <StarButton
                        name={item}
                        starred={isFavorite}
                        onToggle={() => toggleFavorite(item)}
                      />
                    </div>
                  );
                }}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
        <PickerKeyHints />
      </ComboboxContent>
    </Combobox>
  );
}

/** The star at a picker row's end: stars the option, focus stays in the search. */
function StarButton({
  name,
  starred,
  onToggle,
}: {
  name: string;
  starred: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={`${starred ? "Unstar" : "Star"}: ${name}`}
      aria-pressed={starred}
      className={popoverListAction}
      onPointerDown={(event) => event.preventDefault()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
    >
      <Star
        aria-hidden="true"
        className={cn(starred && "fill-current text-amber-500")}
      />
    </Button>
  );
}

/**
 * Under a medicine: each SOS dose's reason, then its note. Out of the active
 * row a set reason and a note read as text; an empty note shows only in the
 * active row (or one just left by a click, until the click ends).
 */
function NoteRow({ medication }: { medication: MedicationRequest }) {
  const {
    updateNote,
    updateDose,
    activeId,
    heldNoteId,
    setActiveId,
    prnReasonPicks,
  } = useMedicationGrid();
  const [focusOnMount, setFocusOnMount] = React.useState(false);
  const [openReasonFor, setOpenReasonFor] = React.useState<string | null>(null);
  const isActive = activeId === medication.id;
  const several = medication.doses.length > 1;
  const prnDoses = medication.doses
    .map((dose, index) => ({ dose, index }))
    .filter(({ dose }) => dose.schedule === PRN_SCHEDULE);
  const showNote =
    !!medication.note || isActive || heldNoteId === medication.id;

  const focusAtEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  if (!prnDoses.length && !showNote) return null;

  return (
    <div
      data-medication-row-id={medication.id}
      className={cn(
        "flex flex-col gap-2 px-2 py-2",
        // The active row's outline is drawn inside its edge.
        isActive && "pe-3 pb-3"
      )}
    >
      {prnDoses.map(({ dose, index }) => {
        const label = `Reason for SOS${several ? ` · Dose ${index + 1}` : ""}`;
        const fieldId = `${dose.id}-prn-reason`;
        if (dose.prnReason && !isActive && openReasonFor !== dose.id) {
          return (
            <button
              key={dose.id}
              type="button"
              data-medication-note-preview
              className="focus-visible:ring-ring/50 flex w-full cursor-pointer rounded-sm px-1 text-left text-sm outline-none focus-visible:ring-3"
              onClick={() => {
                setOpenReasonFor(dose.id);
                setActiveId(medication.id);
              }}
            >
              <span>
                <span className="font-medium">{label}:</span> {dose.prnReason}
              </span>
              <span className="sr-only">
                , edit reason for SOS, {medication.medicine}
              </span>
            </button>
          );
        }
        return (
          <Field key={dose.id} className="gap-1.5">
            <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
            <ReasonCombobox
              id={fieldId}
              value={dose.prnReason}
              label={`${label}, ${medication.medicine}`}
              picks={prnReasonPicks}
              defaultOpen={openReasonFor === dose.id}
              onChange={(prnReason) => {
                setOpenReasonFor(null);
                updateDose(medication.id, dose.id, { prnReason });
              }}
            />
          </Field>
        );
      })}
      {showNote &&
        (medication.note && !isActive ? (
          <button
            type="button"
            data-medication-note-preview
            className="focus-visible:ring-ring/50 flex w-full cursor-text items-center gap-2 rounded-sm px-1 text-left text-sm whitespace-normal outline-none focus-visible:ring-3"
            onClick={() => {
              setFocusOnMount(true);
              setActiveId(medication.id);
            }}
          >
            <span className="flex-1">
              <span className="font-medium">Note:</span> {medication.note}
            </span>
            <span className="sr-only">, edit note, {medication.medicine}</span>
          </button>
        ) : (
          <Field className="gap-1.5">
            <FieldLabel htmlFor={`${medication.id}-note`}>Note</FieldLabel>
            <Textarea
              id={`${medication.id}-note`}
              rows={1}
              className="bg-background max-h-56 min-h-10 resize-none"
              aria-label={`Note, ${medication.medicine}`}
              placeholder="Add note"
              value={medication.note}
              ref={focusOnMount ? focusAtEnd : undefined}
              onFocus={() => setActiveId(medication.id)}
              onBlur={() => setFocusOnMount(false)}
              onChange={(e) => updateNote(medication.id, e.target.value)}
            />
          </Field>
        ))}
    </div>
  );
}

function RequiredHeader({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}{" "}
      <span className="text-destructive" aria-hidden="true">
        *
      </span>
    </>
  );
}

const columns: ColumnDef<MedicationRequest>[] = [
  {
    id: "sl",
    header: "Sl.",
    cell: ({ row }) => `${row.index + 1}.`,
    meta: {
      // Below a 72rem table it folds away (the number moves before the name),
      // but stays a column, so the table keeps its shape.
      className:
        "w-10 text-center @max-6xl:invisible @max-6xl:w-0 @max-6xl:border-r-0! @max-6xl:p-0 @max-4xl:hidden",
      spanExpandedRow: true,
    },
  },
  {
    id: "medicine",
    accessorKey: "medicine",
    header: "Medicine",
    cell: ({ row }) => <MedicineCell row={row} />,
    meta: {
      className:
        "relative whitespace-normal font-medium @6xl:w-1/5 @max-4xl:col-span-2",
      spanExpandedRow: true,
    },
  },
  {
    id: "dosage",
    header: () => <RequiredHeader>Dose</RequiredHeader>,
    cell: ({ row }) => <DosageCell row={row} />,
    meta: { className: "w-48 @max-4xl:w-auto" },
  },
  {
    id: "schedule",
    header: () => <RequiredHeader>Frequency</RequiredHeader>,
    cell: ({ row }) => <ScheduleCell row={row} />,
    meta: { className: "w-40 whitespace-nowrap @6xl:w-44 @max-4xl:w-auto" },
  },
  {
    id: "duration",
    header: "Duration",
    cell: ({ row }) => <DurationCell row={row} />,
    meta: { className: "w-44 whitespace-nowrap @6xl:w-60 @max-4xl:w-auto" },
  },
  {
    id: "instructions",
    header: "Instructions",
    cell: ({ row }) => <InstructionsCell row={row} />,
    meta: { className: "w-36 @6xl:w-auto @max-4xl:w-auto" },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActionsCell row={row} />,
    meta: { className: "w-26 @max-4xl:col-span-2 @max-4xl:w-auto" },
  },
];

const gridClassName = cn(
  "@container tabular-nums [&_table]:table-fixed",
  "[&_tbody_td[rowspan]]:cursor-pointer",
  // A medicine with nothing under it (no note, no SOS) has no second row.
  "[&_tr:has(>td[colspan]:empty)]:hidden",
  // Active record: tint and outline the row together with its note.
  "[&_tbody:has([data-row-active])]:bg-primary-50 dark:[&_tbody:has([data-row-active])]:bg-primary-950/40",
  "[&_tbody:has([data-row-active])]:outline-primary [&_tbody:has([data-row-active])]:outline-2 [&_tbody:has([data-row-active])]:-outline-offset-3",
  "[&_tbody:has([data-row-active])_tr:hover]:bg-transparent",
  // The requester row below closes the table.
  "[&>div]:rounded-b-none",
  // Below a 56rem table each medicine stacks into a bordered card: its
  // fields in two columns, each named, the note across both.
  "@max-4xl:[&>div]:overflow-visible @max-4xl:[&>div]:border-0",
  "@max-4xl:[&_thead]:hidden @max-4xl:[&_table]:block @max-4xl:[&_tbody]:mb-3 @max-4xl:[&_tbody]:block @max-4xl:[&_tbody]:rounded-md @max-4xl:[&_tbody]:border",
  "@max-4xl:[&_tr]:grid @max-4xl:[&_tr]:grid-cols-2 @max-4xl:[&_tr]:border-0",
  "@max-4xl:[&_td]:block @max-4xl:[&_td]:border-0! @max-4xl:[&_td[colspan]]:col-span-2"
);

const SOURCE_BADGE_VARIANTS: Record<
  MedicationSource,
  "success" | "info" | "warning" | "neutral"
> = {
  Personal: "success",
  Formulary: "info",
  Org: "warning",
  Catalog: "neutral",
};

function MedicationPicker({
  onSelect,
  defaultOpen = false,
  hasMedications = false,
  listedMedicines,
  starredMedicines,
}: {
  onSelect: (medicine: string) => void;
  defaultOpen?: boolean;
  hasMedications?: boolean;
  /** Medicines already in the list, marked "In list". */
  listedMedicines: Set<string>;
  starredMedicines: StarredMedicines;
}) {
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const sourceFiltersRef = React.useRef<HTMLDivElement>(null);
  const typeFiltersId = React.useId();
  const primaryModifier = getPrimaryShortcutModifier();
  const preservePopupForFilterActionRef = React.useRef(false);
  const [open, setOpen] = React.useState(defaultOpen);
  const [inputFocused, setInputFocused] = React.useState(false);
  const [typeFiltersOpen, setTypeFiltersOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [selectedProductTypes, setSelectedProductTypes] = React.useState<
    Set<MedicationProductType>
  >(() => new Set());
  const [selectedProductCategories, setSelectedProductCategories] =
    React.useState<Set<string>>(() => new Set());
  const [categoryProductType, setCategoryProductType] =
    React.useState<MedicationProductType | null>(null);
  const [selectedSources, setSelectedSources] = React.useState<
    Set<(typeof MEDICATION_SOURCES)[number]>
  >(() => new Set(["All"]));
  const { starred } = starredMedicines;
  const [favoriteAnnouncement, setFavoriteAnnouncement] = React.useState("");

  const focusFirstTypeFilterOption = () => {
    requestAnimationFrame(() => {
      const input = fieldRef.current?.querySelector<HTMLInputElement>("input");
      if (!input) return;

      input.focus();
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          bubbles: true,
          cancelable: true,
        })
      );
    });
  };

  const showTypeFilters = () => {
    if (typeFiltersOpen) return;
    if (!open) setOpen(true);
    const activeProductType =
      categoryProductType && selectedProductTypes.has(categoryProductType)
        ? categoryProductType
        : (MEDICATION_PRODUCT_TYPES.find((productType) =>
            selectedProductTypes.has(productType)
          ) ?? null);
    setCategoryProductType(activeProductType);
    setTypeFiltersOpen(true);
    setSearch("/");
    requestAnimationFrame(() =>
      fieldRef.current?.querySelector<HTMLInputElement>("input")?.focus()
    );
  };

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !window.matchMedia("(min-width: 64rem)").matches ||
        !(primaryModifier === "Meta" ? event.metaKey : event.ctrlKey) ||
        !event.shiftKey ||
        event.altKey ||
        event.key.toLowerCase() !== "m"
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select")) &&
        !target.closest("[data-medication-row-id]")
      ) {
        return;
      }

      event.preventDefault();
      fieldRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      setOpen(true);
      setCategoryProductType(null);
      setTypeFiltersOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [primaryModifier]);

  const matching = React.useMemo(() => {
    const query = typeFiltersOpen ? "" : search.trim().toLowerCase();
    return MEDICATION_PICKER_ITEMS.filter(
      (item) =>
        (selectedSources.has("All") || selectedSources.has(item.source)) &&
        (!selectedProductTypes.size ||
          selectedProductTypes.has(item.productType)) &&
        (!selectedProductCategories.size ||
          selectedProductCategories.has(
            productCategoryKey(item.productType, item.category)
          )) &&
        (!query ||
          `${item.title} ${item.detail ?? ""} ${item.medicine}`
            .toLowerCase()
            .includes(query))
    );
  }, [
    search,
    selectedProductCategories,
    selectedProductTypes,
    selectedSources,
    typeFiltersOpen,
  ]);

  // The catalog's matches, for when the chosen sources have none.
  const catalogMatches = React.useMemo(() => {
    const query = typeFiltersOpen ? "" : search.trim().toLowerCase();
    if (!query) return [];
    return MEDICATION_PICKER_ITEMS.filter(
      (item) =>
        item.source === "Catalog" &&
        `${item.title} ${item.detail ?? ""} ${item.medicine}`
          .toLowerCase()
          .includes(query)
    );
  }, [search, typeFiltersOpen]);
  const offerCatalogSearch =
    !typeFiltersOpen &&
    !!search.trim() &&
    !selectedSources.has("All") &&
    !selectedSources.has("Catalog") &&
    matching.length > 0 &&
    catalogMatches.length > 0;

  const openProductCategories = (productType: MedicationProductType) => {
    setSelectedProductTypes(new Set([productType]));
    setSelectedProductCategories(
      (current) =>
        new Set(
          [...current].filter((key) => key.startsWith(`${productType}::`))
        )
    );
    setCategoryProductType(productType);
  };

  const selectProductCategory = (
    productType: MedicationProductType,
    category: string
  ) => {
    const key = productCategoryKey(productType, category);
    setSelectedProductCategories(new Set([key]));
    setTypeFiltersOpen(false);
  };

  const removeLatestProductCategory = (productType: MedicationProductType) => {
    setSelectedProductCategories((current) => {
      const prefix = `${productType}::`;
      const latestCategory = [...current]
        .filter((key) => key.startsWith(prefix))
        .at(-1);
      if (!latestCategory) return current;

      const next = new Set(current);
      next.delete(latestCategory);
      return next;
    });
  };

  const removeProductTypeFilter = (productType: MedicationProductType) => {
    setSelectedProductTypes((current) => {
      const next = new Set(current);
      next.delete(productType);
      return next;
    });
    setSelectedProductCategories(
      (current) =>
        new Set(
          [...current].filter((key) => !key.startsWith(`${productType}::`))
        )
    );
    setCategoryProductType((current) =>
      current === productType ? null : current
    );
    if (typeFiltersOpen && search.startsWith("/")) {
      setSearch("/");
    }
  };

  const removeProductCategoryFilter = (
    productType: MedicationProductType,
    category: string
  ) => {
    setSelectedProductCategories((current) => {
      const next = new Set(current);
      next.delete(productCategoryKey(productType, category));
      return next;
    });
    setOpen(true);
    setCategoryProductType(productType);
    setTypeFiltersOpen(true);
    setSearch("/");
  };

  const handleBadgeDeleteKeyDown = (
    event: React.KeyboardEvent<HTMLSpanElement>
  ) => {
    if (
      (event.key !== "Backspace" && event.key !== "Delete") ||
      !(event.target instanceof HTMLButtonElement)
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget
      .querySelector<HTMLButtonElement>('button[aria-label="Remove"]')
      ?.click();
  };

  const backToProductTypes = () => {
    preservePopupForFilterActionRef.current = true;
    setOpen(true);
    if (categoryProductType) {
      removeLatestProductCategory(categoryProductType);
    }
    setCategoryProductType(null);
    setTypeFiltersOpen(true);
    setSearch("/");
  };

  const backToCategories = () => {
    if (
      !categoryProductType ||
      !selectedProductTypes.has(categoryProductType)
    ) {
      return;
    }
    preservePopupForFilterActionRef.current = true;
    setOpen(true);
    setSelectedProductCategories(new Set());
    setSearch("/");
    setTypeFiltersOpen(true);
  };

  const productGroups = React.useMemo(() => {
    if (!selectedSources.has("All")) {
      const groups = [...selectedSources]
        .map((source) => ({
          value: source,
          items: matching
            .filter((item) => item.source === source)
            .map((item) => item.medicine),
        }))
        .filter((group) => group.items.length > 0);
      if (groups.length || selectedSources.has("Catalog")) return groups;
      // Nothing in the chosen sources: the catalog's matches follow.
      return [
        {
          value: "No products match · from catalog",
          items: catalogMatches.map((item) => item.medicine),
        },
      ].filter((group) => group.items.length > 0);
    }

    if (selectedProductTypes.size || selectedProductCategories.size) {
      return [
        {
          value: "Products",
          items: matching.map((item) => item.medicine),
        },
      ];
    }

    // Starred and recently used first, then every product (all of them
    // with nothing typed, as a search already finds every category's).
    const featured = matching.filter((item) => starred.has(item.medicine));
    const featuredIds = new Set(featured.map((item) => item.medicine));
    const frequent = matching.filter(
      (item) => item.frequent && !featuredIds.has(item.medicine)
    );
    const includedIds = new Set([
      ...featuredIds,
      ...frequent.map((item) => item.medicine),
    ]);
    const remaining = matching.filter(
      (item) => !includedIds.has(item.medicine)
    );

    return [
      featured.length && {
        value: "Your starred list",
        items: featured.map((item) => item.medicine),
      },
      frequent.length && {
        value: "Recently used",
        items: frequent.map((item) => item.medicine),
      },
      remaining.length && {
        value: search.trim() ? "Products" : "All products",
        items: remaining.map((item) => item.medicine),
      },
    ].filter((group): group is { value: string; items: string[] } => !!group);
  }, [
    catalogMatches,
    matching,
    search,
    selectedProductCategories,
    selectedProductTypes,
    selectedSources,
    starred,
  ]);

  const groups = React.useMemo(() => {
    const typeFilterSearch = search.trim().replace(/^\/+/, "").toLowerCase();

    if (typeFiltersOpen && !categoryProductType) {
      return [
        {
          value: PRODUCT_TYPE_FILTER_GROUP,
          items: MEDICATION_PRODUCT_TYPES.filter((productType) =>
            productType.toLowerCase().includes(typeFilterSearch)
          ).map((productType) => `${FILTER_TYPE_PREFIX}${productType}`),
        },
      ];
    }

    const filterGroups: { value: string; items: string[] }[] = [];
    if (typeFiltersOpen && categoryProductType) {
      filterGroups.push({
        value: PRODUCT_CATEGORY_FILTER_GROUP,
        items: [
          ...MEDICATION_PRODUCT_CATEGORIES.filter(
            (entry) =>
              entry.productType === categoryProductType &&
              entry.category.toLowerCase().includes(typeFilterSearch)
          ).map(
            ({ productType, category }) =>
              `${FILTER_CATEGORY_PREFIX}${productCategoryKey(productType, category)}`
          ),
        ],
      });
    }
    return [...filterGroups, ...productGroups];
  }, [categoryProductType, productGroups, search, typeFiltersOpen]);

  const activeFilterGroup = categoryProductType
    ? PRODUCT_CATEGORY_FILTER_GROUP
    : PRODUCT_TYPE_FILTER_GROUP;
  const hasMatchingFilterOptions = groups.some(
    (group) => group.value === activeFilterGroup && group.items.length > 0
  );

  const toggleSource = (source: (typeof MEDICATION_SOURCES)[number]) => {
    setSelectedSources((current) => {
      if (source === "All") return new Set(["All"]);
      if (current.has("All")) return new Set([source]);

      const next = new Set(current);
      if (next.has(source)) next.delete(source);
      else next.add(source);
      return next.size ? next : new Set(["All"]);
    });
  };

  const focusSourceFilters = () => {
    setOpen(true);
    requestAnimationFrame(() =>
      sourceFiltersRef.current
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus()
    );
  };

  const focusFirstProductOption = () => {
    const productGroupIndex = groups.findIndex(
      (group) =>
        group.value !== PRODUCT_TYPE_FILTER_GROUP &&
        group.value !== PRODUCT_CATEGORY_FILTER_GROUP
    );
    if (productGroupIndex < 0 || !groups[productGroupIndex]?.items.length)
      return;

    const precedingOptionCount = groups
      .slice(0, productGroupIndex)
      .reduce((count, group) => count + group.items.length, 0);
    const input = fieldRef.current?.querySelector<HTMLInputElement>("input");
    if (!input) return;

    input.focus();
    Array.from({ length: precedingOptionCount + 1 }).forEach(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          bubbles: true,
          cancelable: true,
        })
      );
    });
  };

  const handlePickerSelection = (value: string | null) => {
    if (!value) return;

    const productType = MEDICATION_PRODUCT_TYPES.find(
      (option) => value === `${FILTER_TYPE_PREFIX}${option}`
    );
    if (productType) {
      preservePopupForFilterActionRef.current = true;
      setOpen(true);
      setTypeFiltersOpen(true);
      setSearch("/");
      openProductCategories(productType);
      return;
    }

    if (value.startsWith(FILTER_CATEGORY_PREFIX)) {
      const key = value.slice(FILTER_CATEGORY_PREFIX.length);
      const category = MEDICATION_PRODUCT_CATEGORIES.find(
        (entry) => productCategoryKey(entry.productType, entry.category) === key
      );
      if (category) {
        preservePopupForFilterActionRef.current = true;
        setOpen(true);
        setSearch("");
        selectProductCategory(category.productType, category.category);
      }
      return;
    }

    if (!PICKER_ITEM_BY_MEDICINE.has(value)) return;
    onSelect(value);
    setSearch("");
  };

  const hasActiveFilters =
    search.length > 0 ||
    selectedProductTypes.size > 0 ||
    selectedProductCategories.size > 0;

  const clearAllFilters = () => {
    setSearch("");
    setSelectedProductTypes(new Set());
    setSelectedProductCategories(new Set());
    setSelectedSources(new Set(["All"]));
    setCategoryProductType(null);
    setTypeFiltersOpen(false);
  };

  const toggleStar = (medicine: string) => {
    const item = PICKER_ITEM_BY_MEDICINE.get(medicine);
    if (!item) return;
    const willBeStarred = !starred.has(medicine);
    starredMedicines.toggle(medicine);
    setFavoriteAnnouncement(
      `${willBeStarred ? "Added" : "Removed"} ${item.title} ${willBeStarred ? "to" : "from"} your starred list`
    );
  };

  const renderPickerOption = (group: { value: string }, option: string) => {
    if (group.value === PRODUCT_TYPE_FILTER_GROUP) {
      const productType = MEDICATION_PRODUCT_TYPES.find(
        (entry) => option === `${FILTER_TYPE_PREFIX}${entry}`
      );
      if (!productType) return null;
      const selected = selectedProductTypes.has(productType);
      const ProductTypeIcon = MEDICATION_PRODUCT_TYPE_ICONS[productType];
      return (
        <ComboboxItem
          key={option}
          value={option}
          aria-label={`${productType}${selected ? ", selected" : ""}`}
          className="h-11 gap-3 px-3 py-2 md:h-10"
        >
          <ProductTypeIcon
            aria-hidden="true"
            className="text-muted-foreground"
          />
          <span className="min-w-0 flex-1 truncate">{productType}</span>
          {selected && <Check aria-hidden="true" />}
          <ChevronRight aria-hidden="true" className="text-muted-foreground" />
        </ComboboxItem>
      );
    }

    if (group.value === PRODUCT_CATEGORY_FILTER_GROUP) {
      const key = option.slice(FILTER_CATEGORY_PREFIX.length);
      const category = MEDICATION_PRODUCT_CATEGORIES.find(
        (entry) => productCategoryKey(entry.productType, entry.category) === key
      );
      if (!category) return null;
      const selected = selectedProductCategories.has(key);
      return (
        <ComboboxItem
          key={option}
          value={option}
          aria-label={`${category.category}${selected ? ", selected" : ""}`}
          className="h-11 gap-3 px-3 py-2 md:h-10"
        >
          <Folder aria-hidden="true" className="text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{category.category}</span>
          {selected && <Check aria-hidden="true" />}
        </ComboboxItem>
      );
    }

    const item = PICKER_ITEM_BY_MEDICINE.get(option);
    if (!item) return null;
    const isStarred = starred.has(item.medicine);
    const ProductIcon = MEDICATION_FORM_ICONS[item.form];
    const inList = listedMedicines.has(item.medicine);
    return (
      <div key={item.medicine} className="relative flex items-center">
        <ComboboxItem
          showIndicator={false}
          value={item.medicine}
          data-medicine={item.medicine}
          className={cn(
            popoverListItem,
            popoverListItemWithAction,
            "flex-1 gap-3"
          )}
        >
          <ProductIcon
            aria-hidden="true"
            className="text-muted-foreground size-4 shrink-0"
          />
          <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
            <span className="w-full text-sm font-medium wrap-anywhere">
              {item.title}
            </span>
            {(item.detail ?? item.medicine) && (
              <span className="text-muted-foreground w-full text-xs wrap-anywhere">
                {item.detail ?? item.medicine}
              </span>
            )}
          </span>
          {/* Badges at the row's end, before the star. */}
          <span className="flex shrink-0 items-center gap-1">
            {inList && (
              <Badge variant="neutral" size="sm">
                In list
              </Badge>
            )}
            <Badge variant={SOURCE_BADGE_VARIANTS[item.source]} size="sm">
              {item.source}
            </Badge>
          </span>
        </ComboboxItem>
        <StarButton
          name={item.title}
          starred={isStarred}
          onToggle={() => toggleStar(item.medicine)}
        />
      </div>
    );
  };

  return (
    <Combobox
      items={groups}
      openOnInputClick
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && details.reason === "focus-out") {
          const target = document.activeElement;
          const popup = sourceFiltersRef.current?.closest(
            '[data-slot="combobox-content"]'
          );
          if (
            target &&
            (fieldRef.current?.contains(target) || popup?.contains(target))
          ) {
            return;
          }
        }
        if (!nextOpen && preservePopupForFilterActionRef.current) {
          preservePopupForFilterActionRef.current = false;
          return;
        }
        setOpen(nextOpen);
        if (!nextOpen) setTypeFiltersOpen(false);
      }}
      value={null}
      inputValue={search}
      filter={null}
      autoHighlight
      onInputValueChange={(value) => {
        if (
          value.startsWith(FILTER_TYPE_PREFIX) ||
          value.startsWith(FILTER_CATEGORY_PREFIX)
        ) {
          return;
        }
        setSearch(value);
      }}
      onValueChange={handlePickerSelection}
    >
      <div
        ref={fieldRef}
        className="w-full"
        onFocusCapture={(event) => {
          setInputFocused(true);
          if (!(event.target instanceof HTMLInputElement)) return;
          setOpen(true);
        }}
        onBlurCapture={(event) => {
          const nextTarget = event.relatedTarget;
          if (
            !(nextTarget instanceof Node) ||
            !event.currentTarget.contains(nextTarget)
          ) {
            setInputFocused(false);
          }
        }}
        onClickCapture={(event) => {
          if (!(event.target instanceof HTMLInputElement)) return;
          setOpen(true);
          if (typeFiltersOpen) setTypeFiltersOpen(false);
        }}
      >
        <ComboboxInput
          aria-label="Search medications to add"
          aria-keyshortcuts={`${primaryModifier}+Shift+M ${STAR_SHORTCUT_ARIA}`}
          placeholder={
            !hasMedications
              ? "Add Medication"
              : !open
                ? "Add another medication"
                : selectedProductCategories.size
                  ? `Search in ${MEDICATION_PRODUCT_CATEGORIES.filter(
                      ({ productType, category }) =>
                        selectedProductCategories.has(
                          productCategoryKey(productType, category)
                        )
                    )
                      .map(({ category }) => category)
                      .join(", ")}`
                  : selectedProductTypes.size
                    ? `Search in ${[...selectedProductTypes].join(", ")}`
                    : "Search medication or type / to filter by product type"
          }
          className={cn(
            "bg-muted-background/20 border-primary has-[[data-slot=input-group-control]:focus-visible]:border-primary has-[[data-slot=input-group-control]:focus-visible]:ring-primary/30 w-full shadow-sm",
            selectedProductTypes.size > 0 && "max-sm:h-auto max-sm:flex-wrap"
          )}
          inputClassName="placeholder:text-muted-foreground"
          showTrigger={false}
          onKeyDown={(event) => {
            // Ctrl+D / ⌘D stars the highlighted medicine.
            if (isStarShortcut(event)) {
              event.preventDefault();
              const activeOptionId = event.currentTarget.getAttribute(
                "aria-activedescendant"
              );
              const medicine = activeOptionId
                ? document.getElementById(activeOptionId)?.dataset.medicine
                : undefined;
              if (medicine) {
                event.preventDefault();
                event.stopPropagation();
                toggleStar(medicine);
                return;
              }
            }
            if (event.key === "Tab" && !event.shiftKey && hasActiveFilters) {
              const clearButton =
                fieldRef.current?.querySelector<HTMLButtonElement>(
                  'button[aria-label="Clear all filters"]'
                );
              if (clearButton) {
                event.preventDefault();
                setTimeout(() => clearButton.focus());
                return;
              }
            }
            if (event.key === "Tab" && event.shiftKey && open) {
              event.preventDefault();
              fieldRef.current
                ?.querySelector<HTMLButtonElement>(
                  'button[aria-label="Filter by type"]'
                )
                ?.focus();
              return;
            }
            if (
              event.key === "Escape" &&
              typeFiltersOpen &&
              categoryProductType
            ) {
              event.preventDefault();
              event.stopPropagation();
              backToProductTypes();
              return;
            }
            if (
              (event.key === "Backspace" || event.key === "Delete") &&
              typeFiltersOpen &&
              event.currentTarget.value === "/"
            ) {
              event.preventDefault();
              event.stopPropagation();

              const lastCategory = MEDICATION_PRODUCT_CATEGORIES.filter(
                ({ productType, category }) =>
                  selectedProductCategories.has(
                    productCategoryKey(productType, category)
                  )
              ).at(-1);
              if (lastCategory) {
                removeProductCategoryFilter(
                  lastCategory.productType,
                  lastCategory.category
                );
                return;
              }

              const selectedProductType = MEDICATION_PRODUCT_TYPES.find(
                (productType) => selectedProductTypes.has(productType)
              );
              if (selectedProductType) {
                removeProductTypeFilter(selectedProductType);
                return;
              }

              setSearch("");
              setCategoryProductType(null);
              setTypeFiltersOpen(false);
              setOpen(true);
              return;
            }
            if (
              (event.key === "Backspace" || event.key === "Delete") &&
              event.currentTarget.value === ""
            ) {
              const lastCategory = MEDICATION_PRODUCT_CATEGORIES.filter(
                ({ productType, category }) =>
                  selectedProductCategories.has(
                    productCategoryKey(productType, category)
                  )
              ).at(-1);
              if (lastCategory) {
                event.preventDefault();
                event.stopPropagation();
                removeProductCategoryFilter(
                  lastCategory.productType,
                  lastCategory.category
                );
                return;
              }

              const lastProductType = MEDICATION_PRODUCT_TYPES.filter(
                (productType) => selectedProductTypes.has(productType)
              ).at(-1);
              if (lastProductType) {
                event.preventDefault();
                event.stopPropagation();
                removeProductTypeFilter(lastProductType);
                return;
              }
            }
            if (
              event.key === "/" &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.altKey &&
              !typeFiltersOpen
            ) {
              event.preventDefault();
              showTypeFilters();
            }
          }}
        >
          <InputGroupAddon
            align="inline-start"
            className={cn(
              "text-primary gap-1.5",
              selectedProductTypes.size > 0 && "max-sm:basis-full"
            )}
          >
            {selectedProductTypes.size ? (
              <Search aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            {MEDICATION_PRODUCT_TYPES.filter((productType) =>
              selectedProductTypes.has(productType)
            ).map((productType) => (
              <Badge
                key={productType}
                variant="purple"
                onKeyDown={handleBadgeDeleteKeyDown}
                onClose={(event) => {
                  event.stopPropagation();
                  removeProductTypeFilter(productType);
                }}
                className="max-w-full"
              >
                <span className="truncate">{productType}</span>
              </Badge>
            ))}
            {MEDICATION_PRODUCT_CATEGORIES.filter(({ productType, category }) =>
              selectedProductCategories.has(
                productCategoryKey(productType, category)
              )
            ).map(({ productType, category }) => (
              <Badge
                key={productCategoryKey(productType, category)}
                variant="success"
                onKeyDown={handleBadgeDeleteKeyDown}
                onClose={(event) => {
                  event.stopPropagation();
                  removeProductCategoryFilter(productType, category);
                }}
                className="max-w-full"
              >
                <span className="truncate">{category}</span>
              </Badge>
            ))}
          </InputGroupAddon>
          <InputGroupAddon
            align="inline-end"
            className="gap-1 pr-0.5 has-[>button]:mr-0 has-[>kbd]:mr-0"
          >
            <KbdGroup
              aria-hidden="true"
              className={cn(
                "hidden lg:inline-flex",
                (open || inputFocused) && "invisible"
              )}
            >
              <Kbd>{primaryModifier === "Meta" ? "⌘" : "Ctrl"}</Kbd>
              <Kbd>Shift</Kbd>
              <Kbd>M</Kbd>
            </KbdGroup>
            {hasActiveFilters && (
              <InputGroupButton
                variant="ghost"
                size="xs"
                aria-label="Clear all filters"
                className="gap-1"
                onPointerDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  clearAllFilters();
                  fieldRef.current
                    ?.querySelector<HTMLInputElement>("input")
                    ?.focus();
                }}
              >
                <X aria-hidden="true" />
                Clear
              </InputGroupButton>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <InputGroupButton
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Filter by type"
                  aria-expanded={typeFiltersOpen}
                  aria-controls={typeFiltersId}
                  onKeyDown={(event) => {
                    if (event.key !== "Tab" || event.shiftKey) {
                      return;
                    }
                    event.preventDefault();
                    if (typeFiltersOpen) focusFirstTypeFilterOption();
                    else focusSourceFilters();
                  }}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={(event) => {
                    event.stopPropagation();
                    showTypeFilters();
                  }}
                >
                  <ListFilter aria-hidden="true" />
                </InputGroupButton>
              </TooltipTrigger>
              <TooltipContent>Filter by type</TooltipContent>
            </Tooltip>
          </InputGroupAddon>
        </ComboboxInput>
      </div>
      <ComboboxContent
        anchor={fieldRef}
        data-chips={false}
        collisionAvoidance={{
          side: "flip",
          align: "shift",
          fallbackAxisSide: "end",
        }}
        collisionBoundary={
          typeof document === "undefined" ? undefined : document.documentElement
        }
        className="flex max-h-[min(34rem,calc(100dvh-5rem))] w-(--anchor-width) max-w-2xl min-w-96 flex-col shadow-lg data-closed:animate-none data-closed:duration-0 data-open:animate-none data-open:duration-0 data-[chips=true]:min-w-96"
      >
        {!typeFiltersOpen &&
          categoryProductType &&
          selectedProductTypes.has(categoryProductType) && (
            <div className="bg-popover sticky top-0 z-10 flex items-center gap-1.5 border-b px-2 py-2 text-xs font-medium">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Back to categories"
                onPointerDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  backToCategories();
                }}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span>Filter {categoryProductType} by category</span>
            </div>
          )}
        {!typeFiltersOpen &&
          selectedProductTypes.size === 0 &&
          selectedProductCategories.size === 0 && (
            <div
              ref={sourceFiltersRef}
              role="group"
              aria-label="Filter medicines by source"
              className="flex flex-wrap gap-2 border-b p-2"
            >
              {MEDICATION_SOURCES.map((source) => {
                const selected = selectedSources.has(source);
                return (
                  <Toggle
                    key={source}
                    type="button"
                    variant="outline"
                    pressed={selected}
                    aria-label={source}
                    onPressedChange={() => toggleSource(source)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Tab" &&
                        event.shiftKey &&
                        source === MEDICATION_SOURCES[0]
                      ) {
                        event.preventDefault();
                        fieldRef.current
                          ?.querySelector<HTMLButtonElement>(
                            'button[aria-label="Filter by type"]'
                          )
                          ?.focus();
                        return;
                      }
                      if (event.key !== "ArrowDown") return;
                      event.preventDefault();
                      focusFirstProductOption();
                    }}
                    className="gap-2 px-4"
                  >
                    {selected && <Check aria-hidden="true" />}
                    {source}
                  </Toggle>
                );
              })}
            </div>
          )}
        {typeFiltersOpen && categoryProductType && (
          <div className="bg-popover sticky top-0 z-10 flex items-center gap-1.5 border-b px-2 py-2 text-xs font-medium">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Back to product types"
              onPointerDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                backToProductTypes();
              }}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span>Filter {categoryProductType} by category</span>
          </div>
        )}
        <ComboboxList
          showScrollbar
          className={cn(popoverList, "max-h-96 min-h-0 flex-1")}
        >
          {(group, groupIndex) => (
            <ComboboxGroup
              key={group.value}
              id={
                group.value === PRODUCT_TYPE_FILTER_GROUP ||
                group.value === PRODUCT_CATEGORY_FILTER_GROUP
                  ? typeFiltersId
                  : undefined
              }
              items={group.items}
            >
              {group.value !== PRODUCT_CATEGORY_FILTER_GROUP && (
                <ComboboxLabel className="px-2 py-2 text-xs font-medium">
                  {group.value === PRODUCT_TYPE_FILTER_GROUP
                    ? "Filter by product type"
                    : group.value}
                </ComboboxLabel>
              )}
              <ComboboxCollection>
                {(option: string) => renderPickerOption(group, option)}
              </ComboboxCollection>
              {groupIndex < groups.length - 1 && <ComboboxSeparator />}
            </ComboboxGroup>
          )}
        </ComboboxList>
        {typeFiltersOpen && !hasMatchingFilterOptions && (
          <div
            className="text-muted-foreground border-t px-3 py-3 text-sm"
            role="status"
          >
            {categoryProductType
              ? "No categories match your search."
              : "No product types match your search."}
          </div>
        )}
        {offerCatalogSearch && (
          <Button
            type="button"
            variant="ghost"
            className="text-primary mx-1 mb-1 justify-start"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => setSelectedSources(new Set(["Catalog"]))}
          >
            <Search data-icon="inline-start" />
            Search catalog for “{search.trim()}”
          </Button>
        )}
        {!typeFiltersOpen && matching.length === 0 && !productGroups.length && (
          <div
            className="text-muted-foreground border-t px-3 py-3 text-sm"
            role="status"
          >
            No medicines match your search.
          </div>
        )}
        {!typeFiltersOpen && <PickerKeyHints />}
        <div className="sr-only" role="status" aria-live="polite">
          {favoriteAnnouncement}
        </div>
      </ComboboxContent>
    </Combobox>
  );
}

function VaccinationRequestExample() {
  const [vaccinations, setVaccinations] = React.useState<VaccinationRequest[]>(
    () => [
      {
        id: uid(),
        vaccine: "Influenza vaccine (inactivated)",
        dose: "Dose 1 of 1",
        doseAmount: "0.5 mL",
        route: "Intramuscular",
        site: "Left deltoid",
        plannedDate: "",
        indication: "Seasonal influenza prevention",
      },
    ]
  );

  const updateVaccination = (
    vaccinationId: string,
    patch: Partial<VaccinationRequest>
  ) =>
    setVaccinations((current) =>
      current.map((vaccination) =>
        vaccination.id === vaccinationId
          ? { ...vaccination, ...patch }
          : vaccination
      )
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vaccination / immunisation request</CardTitle>
        <CardDescription>
          Specify the vaccine, dose series, amount, route, site, and planned
          date.
        </CardDescription>
        <CardAction>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setVaccinations((current) => [
                ...current,
                {
                  id: uid(),
                  vaccine: "",
                  dose: "Dose 1 of 1",
                  doseAmount: "",
                  route: "Intramuscular",
                  site: "",
                  plannedDate: "",
                  indication: "",
                },
              ])
            }
          >
            <Plus data-icon="inline-start" />
            Add vaccine
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="divide-border divide-y border-y">
          {vaccinations.map((vaccination, index) => {
            const idPrefix = `vaccination-${vaccination.id}`;
            return (
              <div
                key={vaccination.id}
                className="grid min-w-0 gap-3 py-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-vaccine`}>
                    Vaccine
                  </FieldLabel>
                  <Select
                    value={vaccination.vaccine}
                    onValueChange={(value) =>
                      value &&
                      updateVaccination(vaccination.id, { vaccine: value })
                    }
                  >
                    <SelectTrigger
                      id={`${idPrefix}-vaccine`}
                      className="bg-background w-full min-w-0"
                      aria-label={`Vaccine for request ${index + 1}`}
                    >
                      <SelectValue
                        className="min-w-0 truncate"
                        placeholder="Select vaccine"
                      />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {VACCINES.map((vaccine) => (
                        <SelectItem key={vaccine} value={vaccine}>
                          {vaccine}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-dose`}>
                    Dose / series
                  </FieldLabel>
                  <Select
                    value={vaccination.dose}
                    onValueChange={(value) =>
                      value &&
                      updateVaccination(vaccination.id, { dose: value })
                    }
                  >
                    <SelectTrigger
                      id={`${idPrefix}-dose`}
                      className="bg-background w-full"
                      aria-label={`Dose series for request ${index + 1}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {VACCINE_DOSES.map((dose) => (
                        <SelectItem key={dose} value={dose}>
                          {dose}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-amount`}>
                    Dose amount
                  </FieldLabel>
                  <Input
                    id={`${idPrefix}-amount`}
                    value={vaccination.doseAmount}
                    placeholder="e.g. 0.5 mL"
                    aria-label={`Vaccine dose amount for request ${index + 1}`}
                    onChange={(event) =>
                      updateVaccination(vaccination.id, {
                        doseAmount: event.target.value,
                      })
                    }
                  />
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-route`}>Route</FieldLabel>
                  <Select
                    value={vaccination.route}
                    onValueChange={(value) =>
                      value &&
                      updateVaccination(vaccination.id, { route: value })
                    }
                  >
                    <SelectTrigger
                      id={`${idPrefix}-route`}
                      className="bg-background w-full"
                      aria-label={`Administration route for request ${index + 1}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {VACCINE_ROUTES.map((route) => (
                        <SelectItem key={route} value={route}>
                          {route}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-site`}>
                    Administration site
                  </FieldLabel>
                  <Select
                    value={vaccination.site}
                    onValueChange={(value) =>
                      updateVaccination(vaccination.id, { site: value ?? "" })
                    }
                  >
                    <SelectTrigger
                      id={`${idPrefix}-site`}
                      className="bg-background w-full"
                      aria-label={`Administration site for request ${index + 1}`}
                    >
                      <SelectValue placeholder="Select site" />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      {VACCINE_SITES.map((site) => (
                        <SelectItem key={site} value={site}>
                          {site}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-date`}>
                    Planned date
                  </FieldLabel>
                  <Input
                    id={`${idPrefix}-date`}
                    type="date"
                    value={vaccination.plannedDate}
                    aria-label={`Planned vaccination date for request ${index + 1}`}
                    onChange={(event) =>
                      updateVaccination(vaccination.id, {
                        plannedDate: event.target.value,
                      })
                    }
                  />
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${idPrefix}-indication`}>
                    Indication
                  </FieldLabel>
                  <Input
                    id={`${idPrefix}-indication`}
                    value={vaccination.indication}
                    placeholder="Reason for vaccination"
                    aria-label={`Vaccination indication for request ${index + 1}`}
                    onChange={(event) =>
                      updateVaccination(vaccination.id, {
                        indication: event.target.value,
                      })
                    }
                  />
                </Field>
                <div className="flex items-end justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove vaccine request ${index + 1}`}
                    disabled={vaccinations.length === 1}
                    onClick={() =>
                      setVaccinations((current) =>
                        current.filter((item) => item.id !== vaccination.id)
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Desktop grid ─────────────────────────────────────────────────────────────

/** Desktop: the keyboard-first prescription grid. */
function MedicationRequestGrid({ state }: { state: MedicationRequestState }) {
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
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [duplicateNotice, setDuplicateNotice] =
    React.useState<DuplicateMedicationNotice | null>(null);
  const duplicateNoticeToken = duplicateNotice?.token;
  const [doseRowHeights, setDoseRowHeights] = React.useState<
    Record<string, number>
  >({});
  const [focusDose, setFocusDose] = React.useState<{ id: string } | null>(null);
  const [durationFocusDoseId, focusDuration] = React.useState<string | null>(
    null
  );
  const gridRef = React.useRef<HTMLDivElement>(null);
  const [optionsTarget, setOptionsTarget] =
    React.useState<MedicationOptionsTarget | null>(null);
  const optionsTriggerRef = React.useRef<HTMLButtonElement>(null);
  const [removeId, setRemoveId] = React.useState<string | null>(null);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const [noteOpen, setNoteOpen] = React.useState(false);
  const noteRef = React.useRef<HTMLTextAreaElement>(null);
  // A row left by a click keeps its empty note until the click ends, so the
  // rows below don't move under the pointer.
  const [heldNoteId, setHeldNoteId] = React.useState<string | null>(null);
  const pointerDownRef = React.useRef(false);
  const [typingElsewhere, setTypingElsewhere] = React.useState(false);
  React.useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const update = () => {
      const el = document.activeElement;
      setTypingElsewhere(
        coarse.matches &&
          el instanceof HTMLElement &&
          (el.isContentEditable ||
            el instanceof HTMLTextAreaElement ||
            (el instanceof HTMLInputElement && el.type !== "checkbox")) &&
          !pickerRef.current?.contains(el)
      );
    };
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  const activeIdRef = React.useRef(activeId);
  React.useLayoutEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  const activate = React.useCallback((medId: string | null) => {
    const previous = activeIdRef.current;
    if (pointerDownRef.current && previous && previous !== medId) {
      setHeldNoteId(previous);
    }
    setActiveId(medId);
  }, []);

  const updateMedication = React.useCallback(
    (medId: string, update: (m: MedicationRequest) => MedicationRequest) =>
      setMedications((prev) =>
        prev.map((m) => (m.id === medId ? update(m) : m))
      ),
    [setMedications]
  );

  const setDoseRowHeight = React.useCallback(
    (doseId: string, height: number | null) => {
      setDoseRowHeights((previous) => {
        if (height === null) {
          if (!(doseId in previous)) return previous;
          const next = { ...previous };
          delete next[doseId];
          return next;
        }
        if (previous[doseId] === height) return previous;
        return { ...previous, [doseId]: height };
      });
    },
    []
  );

  const actions = React.useMemo<MedicationGridActions>(
    () => ({
      openOptions: (medicationId, doseId, trigger) => {
        optionsTriggerRef.current = trigger;
        setOptionsTarget({ medicationId, doseId });
        setActiveId(medicationId);
      },
      doseRowHeights,
      setDoseRowHeight,
      updateDose: (medId, doseId, patch) =>
        updateMedication(medId, (m) => ({
          ...m,
          doses: m.doses.map((d) => (d.id === doseId ? { ...d, ...patch } : d)),
        })),
      addDose: (medId) => {
        // Built inside the update so it copies the latest last dose.
        const { id } = createDose();
        setFocusDose({ id });
        updateMedication(medId, (m) => ({
          ...m,
          doses: [...m.doses, { ...nextDose(m.doses.at(-1)), id }],
        }));
      },
      removeDose: (medId, doseId) => {
        // The options sheet stays open: on the line before, when its own goes.
        setOptionsTarget((target) => {
          if (target?.doseId !== doseId) return target;
          const doses = medications.find((m) => m.id === medId)?.doses ?? [];
          const at = doses.findIndex((d) => d.id === doseId);
          const next = doses[at - 1] ?? doses[at + 1];
          return next ? { medicationId: medId, doseId: next.id } : null;
        });
        updateMedication(medId, (m) => ({
          ...m,
          doses: m.doses.filter((d) => d.id !== doseId),
        }));
      },
      removeMedication: (medId) =>
        setMedications((prev) => prev.filter((m) => m.id !== medId)),
      confirmRemoveMedication: setRemoveId,
      updateNote: (medId, note) =>
        updateMedication(medId, (m) => ({ ...m, note })),
      activeId,
      heldNoteId,
      duplicateNotice,
      setActiveId: activate,
      instructionPicks,
      prnReasonPicks,
      durationFocusDoseId,
      focusDuration,
      optionsDoseId: optionsTarget?.doseId ?? null,
    }),
    [
      updateMedication,
      setMedications,
      medications,
      activate,
      heldNoteId,
      activeId,
      duplicateNotice,
      doseRowHeights,
      setDoseRowHeight,
      instructionPicks,
      prnReasonPicks,
      durationFocusDoseId,
      optionsTarget?.doseId,
    ]
  );

  // Clear the active row when focus or a click lands outside the grid and its popups.
  React.useEffect(() => {
    const handleOutside = (event: Event) => {
      const target = event.target as Element | null;
      if (
        !target ||
        gridRef.current?.contains(target) ||
        target.closest('[data-slot$="-content"]')
      ) {
        return;
      }
      // An outside press that only dismisses a grid popup returns focus to its trigger.
      if (
        event.type === "pointerdown" &&
        gridRef.current?.querySelector('[aria-haspopup][aria-expanded="true"]')
      ) {
        return;
      }
      activate(null);
    };
    const pointerDown = () => {
      pointerDownRef.current = true;
    };
    const pointerUp = () => {
      pointerDownRef.current = false;
      setTimeout(() => setHeldNoteId(null));
    };
    // Capture on window so this runs before popups react to the outside press.
    window.addEventListener("pointerdown", pointerDown, true);
    window.addEventListener("pointerdown", handleOutside, true);
    window.addEventListener("pointerup", pointerUp, true);
    window.addEventListener("pointercancel", pointerUp, true);
    document.addEventListener("focusin", handleOutside);
    return () => {
      window.removeEventListener("pointerdown", pointerDown, true);
      window.removeEventListener("pointerdown", handleOutside, true);
      window.removeEventListener("pointerup", pointerUp, true);
      window.removeEventListener("pointercancel", pointerUp, true);
      document.removeEventListener("focusin", handleOutside);
    };
  }, [activate]);

  const addMedicines = (
    entries: { medicine: string; dose?: Partial<DoseLine> }[],
    again = false
  ) => {
    const existing =
      !again &&
      medications.find(
        (medication) => medication.medicine === entries[0]?.medicine
      );
    if (existing) {
      setActiveId(existing.id);
      setFocusDose({ id: existing.doses[0].id });
      setDuplicateNotice({
        medicationId: existing.id,
        token: uid(),
        visible: true,
      });
      toast.info("Already in the list. Opened it.", {
        id: `medication-duplicate-${existing.id}`,
        action: {
          label: "Add again",
          // A separate order of the same medicine, added to the list as it
          // is then.
          onClick: () => addMedicines(entries, true),
        },
      });
      return;
    }
    const created = entries.map(({ medicine, dose }) => {
      const medication = createMedication(medicine);
      return dose
        ? { ...medication, doses: [{ ...medication.doses[0], ...dose }] }
        : medication;
    });
    setMedications((prev) => [...prev, ...created]);
    setActiveId(created[0].id);
    setFocusDose({ id: created[0].doses[0].id });
  };

  React.useEffect(() => {
    if (!duplicateNoticeToken) return;
    const fadeTimer = setTimeout(() => {
      setDuplicateNotice((notice) =>
        notice?.token === duplicateNoticeToken
          ? { ...notice, visible: false }
          : notice
      );
    }, 3500);
    const removeTimer = setTimeout(() => {
      setDuplicateNotice((notice) =>
        notice?.token === duplicateNoticeToken ? null : notice
      );
    }, 3650);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [duplicateNoticeToken]);

  // Wait a frame so closing menus/comboboxes don't steal focus back.
  React.useEffect(() => {
    if (!focusDose) return;
    let settleFrame = 0;
    const frame = requestAnimationFrame(() => {
      settleFrame = requestAnimationFrame(() => {
        const input = document.getElementById(`${focusDose.id}-dosage`);
        if (!input) return;
        input.focus();
        scrollMedicationDoseIntoView(focusDose.id);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(settleFrame);
    };
  }, [focusDose]);

  const activeRequester = REQUESTERS.find((r) => r.value === requester);
  const removing = medications.find((m) => m.id === removeId);

  const focusPicker = () =>
    pickerRef.current?.querySelector<HTMLInputElement>("input")?.focus();

  /**
   * Alt+↑/↓: the same field, and dose line, of the medicine above or below.
   * Alt+Backspace (outside a text field) removes the medicine, after asking.
   * Esc leaves the row for the add field.
   */
  const handleGridKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const tbody = target.closest("tbody");
    const grid = gridRef.current;
    // Keys from popups (portaled, but bubbling through React) aren't the grid's.
    if (!tbody || !grid || !grid.contains(target)) return false;
    const medicationId = tbody.querySelector<HTMLElement>(
      "[data-medication-row-id]"
    )?.dataset.medicationRowId;
    const editable =
      target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement && target.type !== "checkbox");
    if (
      event.altKey &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      const bodies = Array.from(grid.querySelectorAll("tbody"));
      const next =
        bodies[bodies.indexOf(tbody) + (event.key === "ArrowUp" ? -1 : 1)];
      event.preventDefault();
      if (!next) return true;
      const cell = target.closest("td");
      const inNote = !!cell?.hasAttribute("colspan");
      const line = target.closest("[data-dose-row-id]");
      const lineIndex = line
        ? Array.prototype.indexOf.call(line.parentElement?.children, line)
        : 0;
      const nextId = next.querySelector<HTMLElement>("[data-medication-row-id]")
        ?.dataset.medicationRowId;
      if (nextId) activate(nextId);
      // Wait for the row to become active, as its note shows only then.
      requestAnimationFrame(() => {
        const nextCell = inNote
          ? next.querySelector("td[colspan]")
          : (next.rows[0]?.cells[cell?.cellIndex ?? 0] ?? null);
        const lines = nextCell?.querySelectorAll("[data-dose-row-id]");
        const scope =
          (lines?.length
            ? lines[Math.min(lineIndex, lines.length - 1)]
            : nextCell) ?? next;
        const control =
          scope.querySelector<HTMLElement>(
            'textarea, input:not([type="hidden"]), button, [role="combobox"]'
          ) ?? next.querySelector<HTMLElement>('input:not([type="hidden"])');
        control?.focus();
      });
      return true;
    }
    if (event.altKey && event.key === "Backspace" && !editable) {
      event.preventDefault();
      if (medicationId) setRemoveId(medicationId);
      return true;
    }
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      target.getAttribute("aria-expanded") !== "true"
    ) {
      event.preventDefault();
      activate(null);
      focusPicker();
      return true;
    }
    return false;
  };

  const showNote = () => {
    setNoteOpen(true);
    requestAnimationFrame(() => {
      noteRef.current?.focus();
      noteRef.current?.scrollIntoView({ block: "nearest" });
    });
  };
  const noteButtonLabel = noteOpen
    ? "Hide prescription note"
    : requestNote
      ? "Show prescription note"
      : "Add prescription note";

  return (
    <MedicationGridContext.Provider value={actions}>
      <Card className="overflow-visible">
        <CardHeader>
          <CardTitle>
            Advice medicine{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </CardTitle>
          <CardDescription>
            {medications.length}{" "}
            {medications.length === 1 ? "medicine" : "medicines"} in this
            request
          </CardDescription>
          <CardAction className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              aria-label="Medication history"
            >
              <History data-icon="inline-start" />
              <span className="hidden sm:inline">Medication history</span>
            </Button>
            <Button type="button" variant="outline" aria-label="Templates">
              <ClipboardList data-icon="inline-start" />
              <span className="hidden sm:inline">Templates</span>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {medications.length === 0 ? (
            <Empty className="border p-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Pill aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No medicines added</EmptyTitle>
                <EmptyDescription>
                  Search below to add a medicine, or start from a template or
                  medication history.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div
                ref={gridRef}
                onFocusCapture={(event) => {
                  if (!(event.target instanceof Element)) return;
                  if (event.target.closest("[data-medication-note-preview]")) {
                    return;
                  }
                  const medicationId = event.target.closest<HTMLElement>(
                    "[data-medication-row-id]"
                  )?.dataset.medicationRowId;
                  if (medicationId) activate(medicationId);
                }}
                // Before the fields' own handlers, which take arrows and Esc.
                onKeyDownCapture={(event) => {
                  if (handleGridKeys(event)) event.stopPropagation();
                }}
                onKeyDown={(event) => {
                  if (
                    event.key !== "Tab" ||
                    event.altKey ||
                    event.ctrlKey ||
                    event.metaKey ||
                    !gridRef.current?.contains(event.target as Node)
                  ) {
                    return;
                  }
                  const order = gridTabOrder(gridRef.current);
                  const index = order.indexOf(event.target as HTMLElement);
                  if (index === -1) return;
                  const next = order[index + (event.shiftKey ? -1 : 1)];
                  if (next) {
                    event.preventDefault();
                    next.focus();
                    return;
                  }
                  // At either end, hand off from the DOM edge so the browser leaves the grid naturally.
                  const domOrder = focusableIn(gridRef.current);
                  domOrder[event.shiftKey ? 0 : domOrder.length - 1]?.focus();
                }}
                onClick={(event) => {
                  const target = event.target as Element;
                  const cell = target.closest("td");
                  if (!cell || !event.currentTarget.contains(cell)) return;
                  const medicationRow = cell?.closest("tbody");
                  const medicationId =
                    medicationRow?.querySelector<HTMLElement>(
                      "[data-medication-row-id]"
                    )?.dataset.medicationRowId;
                  if (medicationId) activate(medicationId);
                  if (cell?.hasAttribute("rowspan")) {
                    medicationRow
                      ?.querySelector<HTMLInputElement>("input")
                      ?.focus();
                    return;
                  }
                  if (
                    target.closest(
                      'input, button, textarea, select, a, [role="combobox"], [contenteditable="true"]'
                    )
                  ) {
                    return;
                  }
                  const doseCell = target.closest("[data-dose-row-id]") ?? cell;
                  const control = doseCell.querySelector<HTMLElement>(
                    'input:not([type="hidden"]), button, textarea, select'
                  );
                  control?.focus();
                  control?.click();
                }}
              >
                <DataTable
                  columns={columns}
                  data={medications}
                  hideToolbar
                  cellBorder
                  dense={false}
                  defaultExpanded={true}
                  className={gridClassName}
                  renderExpandedRow={(row) => (
                    <NoteRow key={row.original.id} medication={row.original} />
                  )}
                />
              </div>

              {/* The table's last row: the prescription note on the left,
                  the requester for every entry on the right. */}
              <div className="bg-soft-background -mt-4 flex flex-wrap items-center justify-between gap-2 rounded-b-md border border-t-0 p-2 @max-4xl:mt-0 @max-4xl:rounded-md @max-4xl:border-t">
                <Button
                  type="button"
                  variant="tertiary"
                  size="sm"
                  aria-expanded={noteOpen}
                  aria-controls="medication-request-note-field"
                  className="relative"
                  onClick={() => (noteOpen ? setNoteOpen(false) : showNote())}
                >
                  <NotebookPen data-icon="inline-start" />
                  {noteButtonLabel}
                  {!noteOpen && requestNote && (
                    <>
                      <Indicator
                        tone="primary"
                        size="sm"
                        className="absolute end-1 top-1"
                      />
                      <span className="sr-only">Note added</span>
                    </>
                  )}
                </Button>
                <div className="flex min-w-0 items-center gap-1">
                  <Label
                    htmlFor="medication-requester"
                    className="text-muted-foreground font-normal"
                  >
                    Requester for all entries:
                  </Label>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          id="medication-requester"
                          type="button"
                          variant="tertiary"
                          size="sm"
                          className="min-w-0"
                          aria-label={`Requester for all entries: ${activeRequester?.name ?? "Select requester"}`}
                        />
                      }
                    >
                      {activeRequester ? (
                        <>
                          <Avatar size="sm">
                            <AvatarFallback color={activeRequester.avatarColor}>
                              {activeRequester.initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate font-medium">
                            {activeRequester.name}
                          </span>
                        </>
                      ) : (
                        "Select requester"
                      )}
                      <ChevronDown
                        aria-hidden="true"
                        className="text-muted-foreground"
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuRadioGroup
                        value={requester}
                        onValueChange={(value: string) => setRequester(value)}
                      >
                        {REQUESTERS.map((person) => (
                          <DropdownMenuRadioItem
                            key={person.value}
                            value={person.value}
                            closeOnClick
                          >
                            <Avatar size="sm">
                              <AvatarFallback color={person.avatarColor}>
                                {person.initials}
                              </AvatarFallback>
                            </Avatar>
                            {person.name}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              {noteOpen && (
                <Field id="medication-request-note-field">
                  <FieldLabel htmlFor="medication-request-note">
                    Prescription note
                  </FieldLabel>
                  <Textarea
                    ref={noteRef}
                    id="medication-request-note"
                    rows={3}
                    className="bg-background max-h-80 scroll-mb-24"
                    placeholder="Add any notes for this prescription..."
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                  />
                </Field>
              )}
            </>
          )}
          <div
            ref={pickerRef}
            data-slot="medication-picker-sticky"
            className={cn(
              "-mx-6 mt-auto px-6",
              // Sticky once there's a list to scroll past, but not while a
              // field elsewhere has a touch keyboard up.
              medications.length > 0 &&
                !typingElsewhere &&
                "bg-card/95 sticky bottom-0 z-30 border-t py-3 backdrop-blur"
            )}
          >
            {/* Remount when the list empties so the suggestions open again. */}
            <MedicationPicker
              key={medications.length === 0 ? "empty" : "filled"}
              defaultOpen={medications.length === 0}
              hasMedications={medications.length > 0}
              listedMedicines={new Set(medications.map((m) => m.medicine))}
              starredMedicines={starredMedicines}
              onSelect={(medicine) => addMedicines([{ medicine }])}
            />
          </div>
        </CardContent>
      </Card>
      <RemoveMedicationDialog
        medication={removing}
        onCancel={() => setRemoveId(null)}
        onConfirm={(medicationId) => {
          setRemoveId(null);
          setOptionsTarget((target) =>
            target?.medicationId === medicationId ? null : target
          );
          setMedications((prev) => prev.filter((m) => m.id !== medicationId));
          requestAnimationFrame(focusPicker);
        }}
      />
      <MedicationOptionsSheet
        medications={medications}
        target={optionsTarget}
        onTargetChange={setOptionsTarget}
        defaultRequester={requester}
        onUpdate={(medicationId, patch) =>
          updateMedication(medicationId, (medication) => ({
            ...medication,
            ...patch,
          }))
        }
        returnFocusRef={optionsTriggerRef}
      />
    </MedicationGridContext.Provider>
  );
}

// ─── Template ─────────────────────────────────────────────────────────────────

export function MedicationRequestTemplate() {
  const isMobile = useIsMobile();
  const state = useMedicationRequestState();

  return (
    <TooltipProvider delay={150}>
      <div className="flex flex-col gap-12">
        {isMobile ? (
          <MedicationRequestMobile
            state={state}
            onBack={() => toast("Would return to the encounter overview")}
            onSave={() => new Promise((resolve) => setTimeout(resolve, 600))}
          />
        ) : (
          <MedicationRequestGrid state={state} />
        )}

        <section className="hidden flex-col gap-4 md:flex">
          <div className="space-y-1">
            <SectionTitle>Mobile preview</SectionTitle>
            <p className="text-muted-foreground max-w-prose text-sm">
              Below 768px the template switches to this layout on its own. It
              shares state with the grid above. In this preview, drawers open
              from the bottom of the window.
            </p>
          </div>
          <div className="border-foreground/80 mx-auto h-[780px] w-[390px] overflow-hidden rounded-[2.75rem] border-[10px] shadow-xl">
            <MedicationRequestMobile
              state={state}
              className="h-full"
              onBack={() => toast("Would return to the encounter overview")}
              onSave={() => new Promise((resolve) => setTimeout(resolve, 600))}
            />
          </div>
        </section>

        <VaccinationRequestExample />
      </div>
    </TooltipProvider>
  );
}
