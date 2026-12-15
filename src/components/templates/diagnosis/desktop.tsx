import * as React from "react";
import type { ColumnDef, Row } from "@tanstack/react-table";
import {
  Ban,
  CalendarDays,
  History,
  Lock,
  MoreHorizontal,
  Plus,
  Star,
  Stethoscope,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { DataTable } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { InputGroupAddon } from "@/components/ui/input-group";
import { FilterFooter } from "@/components/ui/filters";
import { Indicator } from "@/components/ui/indicator";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  popoverList,
  popoverListAction,
  popoverListGroup,
  popoverListHeader,
  popoverListItem,
  popoverListItemWithAction,
  popoverListLabel,
  popoverListRowHeight,
} from "@/components/ui/popover-list-styles";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { endDateChoice, onsetChoice } from "./choices";
import { DatePresetCommand } from "./date-pickers";
import {
  type ClinicalStatus,
  type Coding,
  type DiagnosisEntry,
  type DiagnosisProps,
  END_DATE_QUESTION,
  findIssues,
  formatLongDate,
  formatShortDate,
  lastedText,
  isEndedStatus,
  isEnteredInError,
  matchesQuery,
  matchesWords,
  SEVERITY_OPTIONS,
  type Severity,
  shortSiteLabel,
  STATUS_BY_VALUE,
  STATUS_OPTIONS,
  VERIFICATION_BY_VALUE,
  type VerificationStatus,
  verificationOptionsFor,
} from "./model";
import {
  isStarShortcut,
  STAR_SHORTCUT_ARIA,
  STAR_SHORTCUT_KEYS,
} from "../star-shortcut";
import { DateArrow, DatesLabel, Highlight, HistoryList } from "./parts";
import {
  type DiagnosisController,
  type Favourites,
  isTypingTarget,
  useHoldTallest,
  useTypingElsewhere,
  primaryModifierLabel,
  useDiagnosisSearch,
} from "./use-diagnosis";

// ─── Grid context ────────────────────────────────────────────────────────────

interface GridContextValue {
  ctrl: DiagnosisController;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  issues: Map<string, string>;
  bodySiteOptions: Coding[];
  /** An ended status waiting for its end date. */
  pendingEnd: PendingEnd | null;
  requestEnd: (id: string, status: ClinicalStatus) => void;
  clearPendingEnd: () => void;
}

interface PendingEnd {
  id: string;
  status: ClinicalStatus;
  token: number;
}

const GridContext = React.createContext<GridContextValue | null>(null);

function useGrid() {
  const ctx = React.useContext(GridContext);
  if (!ctx) throw new Error("useGrid must be used within DiagnosisTable");
  return ctx;
}

interface CellProps {
  row: Row<DiagnosisEntry>;
}

type BaseUIKeyboardEvent<T = Element> = React.KeyboardEvent<T> & {
  preventBaseUIHandler?: () => void;
};

/** Matches Medication Request's field triggers. */
const fieldTriggerClassName =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 bg-background dark:bg-input/30 dark:hover:bg-input/50 flex h-12 w-full min-w-0 items-center gap-1.5 rounded-md border py-2 pr-2.5 pl-3 text-left text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 md:h-10 md:pr-2 md:pl-2.5 aria-disabled:cursor-default aria-disabled:bg-muted/50 aria-disabled:text-muted-foreground aria-disabled:shadow-none";

const selectTriggerClassName =
  "bg-background w-full min-w-0 *:data-[slot=select-value]:min-w-0";

function isLetterKey(event: React.KeyboardEvent) {
  return (
    event.key.length === 1 &&
    /[a-z]/i.test(event.key) &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  );
}

/** The next option starting with the letter, cycling from the current one. */
function nextByLetter<T extends { value: string; label: string }>(
  options: T[],
  current: string | undefined,
  key: string
) {
  const matches = options.filter((option) =>
    option.label.toLowerCase().startsWith(key.toLowerCase())
  );
  if (!matches.length) return null;
  const index = matches.findIndex((option) => option.value === current);
  return matches[(index + 1) % matches.length];
}

/** Small label above a field, shown only in the stacked layout. */
/** "Onset → end", read as "Onset to end". */
function DatesHeading() {
  return <DatesLabel />;
}

function StackedLabel({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="text-muted-foreground mb-1 hidden text-xs font-medium @max-4xl:block"
    >
      {children}
    </span>
  );
}

// ─── Cells ───────────────────────────────────────────────────────────────────

function NameCell({ row }: CellProps) {
  const { activeId } = useGrid();
  const entry = row.original;
  const eie = isEnteredInError(entry);
  return (
    // Takes focus on a click (not Tab), so the next Tab reaches the body
    // site. The row's outline shows the focus.
    <div
      id={`${entry.id}-row-head`}
      tabIndex={-1}
      data-row-head
      className="flex min-w-0 flex-col items-start gap-1 outline-none"
      data-diagnosis-row-id={entry.id}
      data-row-active={activeId === entry.id ? true : undefined}
    >
      <p
        className={cn(
          "py-1 font-semibold [overflow-wrap:anywhere]",
          eie && "text-muted-foreground line-through"
        )}
      >
        {/* Below a 72rem table the number moves in front of the name. */}
        <span className="text-muted-foreground me-1.5 hidden font-normal tabular-nums @max-6xl:inline">
          {row.index + 1}.
        </span>
        {entry.code.display}
      </p>
      {eie && (
        <Badge variant="destructive" size="sm">
          Entered in error
        </Badge>
      )}
    </div>
  );
}

type DateField = "onset" | "end";

const segmentClassName =
  "data-pressed:border-primary data-pressed:bg-primary-50 dark:data-pressed:bg-primary-950/40 h-auto min-w-0 flex-1 flex-col items-start gap-0 px-2.5 py-1.5 text-left";

/**
 * The "Onset → end" cell. Ongoing diagnoses show the onset; ended ones show
 * the range and how long it lasted. Choosing an ended status in the column
 * before opens this picker on its end date, so the status only applies once a
 * date is picked. Onset stays locked for existing diagnoses; the end date
 * doesn't, since an existing diagnosis can resolve in this encounter.
 */
function DatesPicker({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl, issues, pendingEnd, clearPendingEnd } = useGrid();
  const [open, setOpen] = React.useState(false);
  const [field, setField] = React.useState<DateField>("onset");
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);

  const eie = isEnteredInError(entry);
  const pending = pendingEnd?.id === entry.id ? pendingEnd : null;
  const pendingToken = pending?.token;
  const endStatus =
    pending?.status ??
    (!eie && isEndedStatus(entry.clinicalStatus)
      ? entry.clinicalStatus
      : undefined);
  const endDate =
    endStatus && endStatus === entry.clinicalStatus
      ? entry.abatementDate
      : undefined;
  const editable = !entry.existing || !!endStatus;
  const issue = issues.get(entry.id);
  const errorId = `${entry.id}-dates-error`;
  const name = entry.code.display;
  const onsetLong = formatLongDate(entry.onsetDate);
  const lasted = endDate ? lastedText(entry.onsetDate, endDate) : undefined;

  // A status change in the column before asks for the end date here.
  React.useEffect(() => {
    if (!pendingToken) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const trigger = triggerRef.current;
        if (trigger && trigger.getAttribute("aria-expanded") !== "true") {
          trigger.click();
        }
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [pendingToken]);

  // A click elsewhere keeps focus where it landed; otherwise focus returns.
  const close = (focus: "dates" | "status" | null) => {
    returnFocusRef.current =
      focus === "status"
        ? document.getElementById(`${entry.id}-status`)
        : focus === "dates"
          ? triggerRef.current
          : null;
    if (pending) clearPendingEnd();
    setOpen(false);
  };

  const description = [
    `Onset ${onsetLong}`,
    entry.existing ? "recorded in an earlier encounter" : "",
    endStatus
      ? endDate
        ? `${END_DATE_QUESTION[endStatus].toLowerCase()} ${formatLongDate(endDate)}${lasted ? `, ${lasted.toLowerCase()}` : ""}`
        : "end date not set"
      : "",
  ]
    .filter(Boolean)
    .join(", ");

  const summary = (
    <span className="truncate">
      {endStatus ? (
        <>
          {formatShortDate(entry.onsetDate)}
          <DateArrow className="mx-1 align-middle" />
          {endDate ? (
            formatShortDate(endDate)
          ) : (
            <span className="text-placeholder-foreground">end?</span>
          )}
        </>
      ) : (
        onsetLong
      )}
    </span>
  );

  const subline = (issue || lasted) && (
    <p
      id={issue ? errorId : undefined}
      className={cn(
        "mt-1 px-1 text-xs whitespace-normal",
        issue ? "text-destructive" : "text-muted-foreground"
      )}
    >
      {issue ?? lasted}
    </p>
  );

  if (!editable) {
    return (
      <>
        <StackedLabel>
          <DatesHeading />
        </StackedLabel>
        {/* Nothing to change until the status ends, so it's text, not a field.
            No id: row navigation falls back to a focusable column. */}
        <p className="text-muted-foreground flex h-10 min-w-0 items-center gap-2 px-1 text-sm">
          <Lock aria-hidden="true" className="size-3.5 shrink-0" />
          {summary}
          <span className="sr-only">, recorded in an earlier encounter</span>
        </p>
      </>
    );
  }

  return (
    <>
      <StackedLabel>
        <DatesHeading />
      </StackedLabel>
      <Popover
        open={open}
        onOpenChange={(next, details) => {
          if (next) {
            setField(endStatus ? "end" : "onset");
            setOpen(true);
          } else if (details.reason === "outside-press") {
            close(null);
          } else {
            // Backing out of a status change returns to the status.
            close(pending ? "status" : "dates");
          }
        }}
      >
        <PopoverTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            id={`${entry.id}-dates`}
            data-col="dates"
            aria-label={`Dates for ${name}: ${description}`}
            aria-invalid={issue ? true : undefined}
            aria-describedby={issue ? errorId : undefined}
            className={cn(
              fieldTriggerClassName,
              "aria-invalid:border-destructive aria-invalid:ring-destructive/20"
            )}
          >
            {entry.existing ? (
              <Lock
                aria-hidden="true"
                className="text-muted-foreground hidden size-3.5 shrink-0 @6xl:block"
              />
            ) : (
              <CalendarDays
                aria-hidden="true"
                className="text-muted-foreground hidden size-4 shrink-0 @6xl:block"
              />
            )}
            {summary}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-80 p-0"
          finalFocus={() => returnFocusRef.current ?? false}
        >
          {open && endStatus && (
            <div className="border-b p-2">
              <ToggleGroup
                aria-label="Date to change"
                variant="outline"
                spacing={1}
                className="w-full"
                value={[field]}
                onValueChange={(next) =>
                  next[0] && setField(next[0] as DateField)
                }
              >
                <ToggleGroupItem
                  value="onset"
                  disabled={entry.existing}
                  className={segmentClassName}
                >
                  <span className="text-muted-foreground flex items-center gap-1 text-xs">
                    Onset
                    {entry.existing && (
                      <Lock aria-label="locked" className="size-3" />
                    )}
                  </span>
                  <span className="text-sm font-medium">
                    {formatShortDate(entry.onsetDate)}
                  </span>
                </ToggleGroupItem>
                <ToggleGroupItem value="end" className={segmentClassName}>
                  <span className="text-muted-foreground text-xs">
                    {END_DATE_QUESTION[endStatus]}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      !endDate && "text-placeholder-foreground"
                    )}
                  >
                    {endDate ? formatShortDate(endDate) : "Pick a date"}
                  </span>
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          )}
          {open &&
            (field === "end" && endStatus ? (
              <DatePresetCommand
                key="end"
                hideHeader
                {...endDateChoice(
                  entry,
                  endStatus,
                  ctrl.rememberedEndDate(entry.id)
                )}
                onPick={(value) => {
                  ctrl.setStatus(entry.id, endStatus, value);
                  close("dates");
                }}
              />
            ) : (
              <DatePresetCommand
                key="onset"
                hideHeader={!!endStatus}
                {...onsetChoice(entry)}
                onPick={(value) => {
                  ctrl.setOnset(entry.id, value);
                  ctrl.announce(`Onset ${formatLongDate(value)}`);
                  // A status change still needs its end date.
                  if (pending) setField("end");
                  else close("dates");
                }}
              />
            ))}
        </PopoverContent>
      </Popover>
      {subline}
    </>
  );
}

/**
 * Status select. Choosing an ended status hands over to the "Onset → end"
 * picker next to it; the status applies only once an end date is picked.
 */
function StatusPicker({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl, pendingEnd, requestEnd, clearPendingEnd } = useGrid();
  const eie = isEnteredInError(entry);
  // Letters typed on the closed select, shown before they apply.
  const [typed, setTyped] = React.useState<ClinicalStatus | null>(null);
  const timerRef = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const pending = pendingEnd?.id === entry.id ? pendingEnd.status : null;
  const shownValue = typed ?? pending ?? entry.clinicalStatus ?? null;
  const shown = shownValue ? STATUS_BY_VALUE.get(shownValue) : undefined;
  const name = entry.code.display;

  const choose = (status: ClinicalStatus) => {
    window.clearTimeout(timerRef.current);
    setTyped(null);
    if (isEndedStatus(status)) {
      requestEnd(entry.id, status);
      return;
    }
    if (pending) clearPendingEnd();
    ctrl.setStatus(entry.id, status);
  };

  return (
    <>
      <StackedLabel>Status</StackedLabel>
      <Select
        modal={false}
        value={shownValue}
        disabled={eie}
        onValueChange={(next) => next && choose(next as ClinicalStatus)}
      >
        <SelectTrigger
          id={`${entry.id}-status`}
          data-col="status"
          aria-label={`Status for ${name}`}
          className={selectTriggerClassName}
          onKeyDown={(event: BaseUIKeyboardEvent) => {
            if (!isLetterKey(event)) return;
            const next = nextByLetter(
              STATUS_OPTIONS,
              shownValue ?? undefined,
              event.key
            );
            if (!next) return;
            event.preventDefault();
            event.preventBaseUIHandler?.();
            // Letters cycle without opening; the pick applies after a short pause.
            setTyped(next.value);
            ctrl.announce(next.label);
            window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => choose(next.value), 700);
          }}
        >
          <SelectValue>
            {shown ? (
              <>
                <Indicator variant="outlined" tone={shown.indicatorTone} />
                <span className="truncate">{shown.label}</span>
              </>
            ) : (
              <span className="text-placeholder-foreground">
                {eie ? "—" : "Select"}
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className="w-auto min-w-72"
        >
          {/* Each group after the first starts with the group's border. */}
          {(["Ongoing", "Ended — asks for the end date"] as const).map(
            (group, index) => (
              <SelectGroup key={group}>
                <SelectLabel className={popoverListLabel}>{group}</SelectLabel>
                {STATUS_OPTIONS.filter(
                  (option) => option.ended === (index === 1)
                ).map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    label={option.label}
                    description={option.meaning}
                    className={popoverListRowHeight}
                  >
                    <Indicator
                      variant="outlined"
                      tone={option.indicatorTone}
                      className="self-center"
                    />
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            )
          )}
        </SelectContent>
      </Select>
    </>
  );
}

function SeveritySelect({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl } = useGrid();
  const eie = isEnteredInError(entry);
  const current = SEVERITY_OPTIONS.find((o) => o.value === entry.severity);
  return (
    <>
      <StackedLabel>Severity</StackedLabel>
      <Select
        modal={false}
        value={entry.severity ?? null}
        disabled={eie}
        onValueChange={(next) => {
          if (next) ctrl.setSeverity(entry.id, next as Severity);
        }}
      >
        <SelectTrigger
          id={`${entry.id}-severity`}
          data-col="severity"
          aria-label={`Severity for ${entry.code.display}`}
          className={selectTriggerClassName}
          onKeyDown={(event: BaseUIKeyboardEvent) => {
            if (!isLetterKey(event)) return;
            const next = nextByLetter(
              SEVERITY_OPTIONS,
              entry.severity,
              event.key
            );
            if (!next) return;
            event.preventDefault();
            event.preventBaseUIHandler?.();
            ctrl.setSeverity(entry.id, next.value);
          }}
        >
          <SelectValue>
            {current ? (
              <span className="truncate">{current.label}</span>
            ) : (
              <span className="text-placeholder-foreground truncate">
                {eie ? "—" : "Select"}
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className="w-auto min-w-40"
        >
          {/* The group insets the rows from the popup's edges. */}
          <SelectGroup>
            {SEVERITY_OPTIONS.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className={popoverListRowHeight}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </>
  );
}

function VerificationSelect({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl } = useGrid();
  const current = VERIFICATION_BY_VALUE.get(entry.verificationStatus);
  const options = verificationOptionsFor(entry);
  return (
    <>
      <StackedLabel>Verification</StackedLabel>
      <Select
        modal={false}
        value={entry.verificationStatus}
        onValueChange={(next) =>
          next && ctrl.setVerification(entry.id, next as VerificationStatus)
        }
      >
        <SelectTrigger
          id={`${entry.id}-verification`}
          data-col="verification"
          aria-label={`Verification for ${entry.code.display}`}
          className={selectTriggerClassName}
          onKeyDown={(event: BaseUIKeyboardEvent) => {
            if (!isLetterKey(event)) return;
            const next = nextByLetter(
              options,
              entry.verificationStatus,
              event.key
            );
            if (!next) return;
            event.preventDefault();
            event.preventBaseUIHandler?.();
            ctrl.setVerification(entry.id, next.value);
          }}
        >
          <SelectValue>
            <span
              className={cn(
                "truncate",
                current?.destructive && "text-destructive"
              )}
            >
              {current?.label}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className="w-auto min-w-64"
        >
          {/* Entered in error (a saved diagnosis only) is a group of its own,
              set apart by the group's border. */}
          {[false, true].map((destructive) => {
            const group = options.filter(
              (option) => !!option.destructive === destructive
            );
            if (!group.length) return null;
            return (
              <SelectGroup key={String(destructive)}>
                {group.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    label={option.label}
                    description={option.meaning}
                    className={cn(
                      popoverListRowHeight,
                      option.destructive &&
                        "text-destructive focus:text-destructive **:data-[slot=select-item-description]:text-destructive"
                    )}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            );
          })}
        </SelectContent>
      </Select>
    </>
  );
}

/** Multi-select of body sites. The trigger shows the first site and "+N". */
function BodySitePicker({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl, bodySiteOptions } = useGrid();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const byCode = React.useMemo(
    () => new Map(bodySiteOptions.map((site) => [site.code, site])),
    [bodySiteOptions]
  );
  const selected = entry.bodySites.map((site) => site.code);
  const search = query.trim().toLowerCase();
  const matches = (code: string) =>
    matchesWords(byCode.get(code)?.display ?? code, search);
  const groups = [
    // A pick moves up into Selected straight away, in the order picked.
    { value: "Selected", items: selected.filter(matches) },
    {
      value: "All sites",
      items: bodySiteOptions
        .map((site) => site.code)
        .filter((code) => !selected.includes(code) && matches(code)),
    },
  ].filter((group) => group.items.length > 0);
  const [first, ...rest] = entry.bodySites;
  const names = entry.bodySites.map((site) => site.display).join(", ");
  const listRef = React.useRef<HTMLDivElement>(null);
  useHoldTallest(listRef, open);

  // Tab moves from the search through the footer, then closes the picker and
  // focuses the field, as Esc does; Shift+Tab from the search goes straight
  // back to the field. Focus never leaves into the page behind the popup.
  const handleTab = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const stops = [
      event.currentTarget.querySelector<HTMLElement>("input"),
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        '[data-slot="filter-footer"] button'
      ),
    ].filter((stop): stop is HTMLElement => !!stop);
    const index = stops.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const next = stops[index + (event.shiftKey ? -1 : 1)];
    if (next) {
      next.focus();
      return;
    }
    setOpen(false);
    setQuery("");
    requestAnimationFrame(() =>
      document.getElementById(`${entry.id}-site`)?.focus()
    );
  };

  return (
    <>
      <StackedLabel>Body site</StackedLabel>
      <Combobox
        multiple
        items={groups}
        filter={null}
        autoHighlight={!!search}
        loopFocus={false}
        value={selected}
        onValueChange={(next: string[]) =>
          ctrl.update(entry.id, {
            bodySites: next
              .map(
                (code) =>
                  byCode.get(code) ??
                  entry.bodySites.find((site) => site.code === code)
              )
              .filter((site): site is Coding => !!site),
          })
        }
        inputValue={query}
        onInputValueChange={setQuery}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <ComboboxTrigger
          id={`${entry.id}-site`}
          data-col="site"
          className={cn(fieldTriggerClassName, "justify-between")}
          aria-label={`Body site for ${entry.code.display}: ${names || "none"}`}
        >
          <span className="flex min-w-0 flex-1 items-center gap-1.5">
            {first ? (
              <>
                <span className="truncate">
                  {shortSiteLabel(first.display)}
                </span>
                {rest.length > 0 && (
                  <Badge variant="neutral" size="sm" className="shrink-0">
                    +{rest.length}
                  </Badge>
                )}
              </>
            ) : (
              <span className="text-placeholder-foreground truncate">
                Add body site
              </span>
            )}
          </span>
        </ComboboxTrigger>
        <ComboboxContent
          sideOffset={2}
          className="flex w-(--anchor-width) min-w-80 flex-col"
          onKeyDown={handleTab}
        >
          <div className={popoverListHeader}>
            <ComboboxInput
              showTrigger={false}
              className="w-full rounded-sm"
              aria-label="Search body sites"
              placeholder="Search body site"
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                const input = event.currentTarget;
                const optionId = input.getAttribute("aria-activedescendant");
                const code = optionId
                  ? document.getElementById(optionId)?.dataset.siteCode
                  : undefined;
                if (!code || selected.includes(code)) return;
                // The pick moves up into Selected, one row above the highlight,
                // so step down once to land on the site that came after it.
                requestAnimationFrame(() =>
                  input.dispatchEvent(
                    new KeyboardEvent("keydown", {
                      key: "ArrowDown",
                      bubbles: true,
                      cancelable: true,
                    })
                  )
                );
              }}
            />
          </div>
          <ComboboxEmpty className="py-4">No body sites found.</ComboboxEmpty>
          <ComboboxList
            ref={listRef}
            showScrollbar
            className={cn(popoverList, "max-h-64 min-h-0 flex-1")}
          >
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
                  {(code: string) => (
                    <ComboboxItem
                      key={code}
                      value={code}
                      data-site-code={code}
                      className={cn(popoverListItem, "whitespace-normal")}
                    >
                      {byCode.get(code)?.display ?? code}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
          {/* Same footer as CareUI's filters and care_fe pickers. */}
          <FilterFooter
            multiple
            selectedCount={selected.length}
            onClear={() => ctrl.update(entry.id, { bodySites: [] })}
            onDone={() => setOpen(false)}
          />
        </ComboboxContent>
      </Combobox>
    </>
  );
}

/**
 * A row's one action, from its ⋯ menu or ⌥⌫: a saved diagnosis is marked
 * entered in error (Verification undoes it), a new one is removed.
 */
function runRowAction(ctrl: DiagnosisController, entry: DiagnosisEntry) {
  if (!entry.saved) {
    ctrl.remove(entry.id);
  } else if (!isEnteredInError(entry)) {
    ctrl.setVerification(entry.id, "entered-in-error");
  }
}

function RowActions({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl } = useGrid();
  const saved = !!entry.saved;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          id={`${entry.id}-actions`}
          data-col="actions"
          // A saved diagnosis already marked has nothing left to do here.
          disabled={saved && isEnteredInError(entry)}
          aria-label={`Actions for ${entry.code.display}`}
          className="no-underline"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-60">
        <DropdownMenuItem
          variant="destructive"
          onClick={() => runRowAction(ctrl, entry)}
        >
          {saved ? <Ban aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
          {saved ? "Mark as entered in error" : "Remove diagnosis"}
          <DropdownMenuShortcut>⌥⌫</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The active row's note is a field; other rows show "Note: …" when they have
 * one, and a row without a note has no second line until it's active.
 */
function NoteRow({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl, activeId, setActiveId } = useGrid();
  const [focusOnMount, setFocusOnMount] = React.useState(false);
  const isActive = activeId === entry.id;

  const focusAtEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  // Hidden by the grid (see gridClassName): no second line.
  if (!isActive && !entry.note) return <div data-note-empty />;

  if (!isActive && entry.note) {
    // Same box as the textarea, so activating a row doesn't shift the rows below.
    return (
      <div className="px-2 py-2">
        <button
          type="button"
          data-note-preview
          className="focus-visible:ring-ring/50 flex min-h-10 w-full cursor-text items-center gap-2 rounded-md border border-transparent px-2.5 py-2 text-left text-sm whitespace-normal outline-none focus-visible:ring-3"
          onClick={() => {
            setFocusOnMount(true);
            setActiveId(entry.id);
          }}
        >
          <span className="flex-1">
            <span className="font-medium">Note:</span> {entry.note}
          </span>
          <span className="sr-only">(edit note)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="px-2 py-2">
      <Textarea
        id={`${entry.id}-note`}
        data-col="note"
        rows={1}
        className="bg-background min-h-10 resize-none"
        aria-label={`Note for ${entry.code.display}`}
        placeholder="Add note"
        value={entry.note ?? ""}
        ref={focusOnMount ? focusAtEnd : undefined}
        onBlur={() => setFocusOnMount(false)}
        onChange={(event) =>
          ctrl.update(entry.id, { note: event.target.value || undefined })
        }
      />
    </div>
  );
}

const columns: ColumnDef<DiagnosisEntry>[] = [
  {
    id: "sl",
    header: "Sl.",
    cell: ({ row }) => `${row.index + 1}.`,
    meta: {
      // Below a 72rem table the number moves in front of the name.
      className: "w-10 text-center text-muted-foreground @max-6xl:hidden",
      spanExpandedRow: true,
    },
  },
  {
    id: "diagnosis",
    header: "Diagnosis",
    cell: ({ row }) => <NameCell row={row} />,
    meta: {
      // No width: the name takes the room the fixed columns leave.
      className: "whitespace-normal @max-4xl:col-span-full @max-4xl:pr-12",
      spanExpandedRow: true,
    },
  },
  {
    id: "site",
    header: "Body site",
    cell: ({ row }) => <BodySitePicker entry={row.original} />,
    meta: { className: "w-40 @6xl:w-44 @max-4xl:col-span-full" },
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusPicker entry={row.original} />,
    // Room for "Recurrence" beside its dot.
    meta: { className: "w-38" },
  },
  {
    id: "dates",
    header: () => <DatesHeading />,
    cell: ({ row }) => <DatesPicker entry={row.original} />,
    // "3 Dec → 5 Dec"; from 72rem the calendar icon too.
    meta: { className: "w-36 @6xl:w-44" },
  },
  {
    id: "severity",
    header: "Severity",
    cell: ({ row }) => <SeveritySelect entry={row.original} />,
    meta: { className: "w-30" },
  },
  {
    id: "verification",
    header: "Verification",
    cell: ({ row }) => <VerificationSelect entry={row.original} />,
    meta: { className: "w-32 @6xl:w-36" },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActions entry={row.original} />,
    meta: {
      className:
        "w-14 text-center @max-4xl:absolute @max-4xl:top-2 @max-4xl:right-2",
    },
  },
];

const gridClassName = cn(
  "@container tabular-nums [&_table]:table-fixed",
  "[&_tbody_td]:align-top [&_tbody_td[rowspan]]:cursor-pointer",
  "[&_tbody:not(:last-child)]:border-b",
  // Rows without a note and not in focus have no second line.
  "[&_tbody>tr:has([data-note-empty])]:hidden!",
  // Active record: tint and outline the row together with its note.
  "[&_tbody:has([data-row-active])]:bg-primary-50 dark:[&_tbody:has([data-row-active])]:bg-primary-950/40",
  "[&_tbody:has([data-row-active])]:outline-primary [&_tbody:has([data-row-active])]:outline-2 [&_tbody:has([data-row-active])]:-outline-offset-3",
  "[&_tbody:has([data-row-active])_tr:hover]:bg-transparent",
  // Narrow containers stack each diagnosis into a block instead of scrolling.
  "@max-4xl:[&_thead]:hidden @max-4xl:[&_table]:block",
  "@max-4xl:[&_[data-slot=table-container]]:overflow-visible @max-4xl:[&_[data-slot=table-container]]:border-0",
  "@max-4xl:[&_tbody]:relative @max-4xl:[&_tbody]:mb-3 @max-4xl:[&_tbody]:block @max-4xl:[&_tbody]:rounded-lg @max-4xl:[&_tbody]:border",
  "@max-4xl:[&_tr]:border-0 @max-4xl:[&_tr:hover]:bg-transparent",
  "@max-4xl:[&_tbody>tr:first-child]:grid @max-4xl:[&_tbody>tr:first-child]:grid-cols-2 @max-4xl:[&_tbody>tr:first-child]:gap-x-3 @max-4xl:[&_tbody>tr:first-child]:gap-y-3 @max-4xl:[&_tbody>tr:first-child]:p-3",
  "@max-4xl:[&_tbody>tr:nth-child(2)]:block @max-4xl:[&_tbody>tr:nth-child(2)]:px-1 @max-4xl:[&_tbody>tr:nth-child(2)]:pb-1",
  "@max-4xl:[&_td]:block @max-4xl:[&_td]:w-auto @max-4xl:[&_td]:border-0! @max-4xl:[&_td]:p-0",
  "@max-4xl:[&_tbody>tr:first-child>td:first-child]:hidden"
);

function rowIdOf(target: EventTarget | null) {
  if (!(target instanceof Element)) return undefined;
  return target
    .closest("tbody")
    ?.querySelector<HTMLElement>("[data-diagnosis-row-id]")?.dataset
    .diagnosisRowId;
}

// ─── Add another diagnosis ───────────────────────────────────────────────────

function DiagnosisSearch({
  entries,
  favourites,
  recent,
  searchDiagnoses,
  onAdd,
  inputRef,
  quietFocusRef,
}: {
  entries: DiagnosisEntry[];
  favourites: Favourites;
  recent: Coding[];
  searchDiagnoses: DiagnosisProps["searchDiagnoses"];
  onAdd: (coding: Coding, keepSearching: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** Set before focusing the input to skip opening the suggestions. */
  quietFocusRef: React.RefObject<boolean>;
}) {
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const { results, loading } = useDiagnosisSearch(query, searchDiagnoses);
  const search = query.trim();
  const modifier = primaryModifierLabel();
  // Marked "Already added": a diagnosis entered in error can be added again.
  const listed = React.useMemo(
    () =>
      new Set(
        entries
          .filter((entry) => !isEnteredInError(entry))
          .map((entry) => entry.code.code)
      ),
    [entries]
  );
  const listRef = React.useRef<HTMLDivElement>(null);
  useHoldTallest(listRef, open);

  // One list in groups: starred, recently used, then the results. A
  // diagnosis shows once, in the first group it belongs to. Recently used
  // stays above the results once three letters narrow it down.
  const starredList = favourites.list;
  const groups = React.useMemo(() => {
    const seen = new Set<string>();
    const unseen = (codings: Coding[]) =>
      codings.filter((c) => {
        if (seen.has(c.code)) return false;
        seen.add(c.code);
        return true;
      });
    const starred = unseen(starredList.filter((c) => matchesQuery(c, search)));
    const recents = unseen(
      search.length >= 3
        ? recent.filter((c) => matchesQuery(c, search))
        : search
          ? []
          : recent
    );
    return [
      { value: "Starred", items: starred },
      { value: "Recently used", items: recents },
      { value: "Results", items: search ? unseen(results) : [] },
    ].filter((group) => group.items.length > 0);
  }, [search, results, starredList, recent]);

  const byCode = new Map(
    groups.flatMap((group) => group.items).map((c) => [c.code, c])
  );
  const comboGroups = groups.map((group) => ({
    value: group.value,
    items: group.items.map((c) => c.code),
  }));

  const pick = (code: string, keepSearching: boolean) => {
    const coding = byCode.get(code);
    if (!coding) return;
    setQuery("");
    if (!keepSearching) setOpen(false);
    onAdd(coding, keepSearching);
  };

  return (
    <Combobox
      items={comboGroups}
      open={open}
      onOpenChange={setOpen}
      value={null}
      inputValue={query}
      filter={null}
      autoHighlight
      onInputValueChange={(next, details) => {
        if (
          details.reason !== "input-change" &&
          details.reason !== "input-clear"
        )
          return;
        setQuery(next);
        setOpen(true);
      }}
      onValueChange={(code) => code && pick(code as string, false)}
    >
      <div
        ref={fieldRef}
        className="w-full"
        onFocusCapture={(event) => {
          setFocused(true);
          if (!(event.target instanceof HTMLInputElement)) return;
          if (quietFocusRef.current) {
            quietFocusRef.current = false;
            return;
          }
          setOpen(true);
        }}
        onBlurCapture={(event) => {
          const next = event.relatedTarget;
          if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
            setFocused(false);
          }
        }}
      >
        <ComboboxInput
          ref={inputRef}
          aria-label="Search diagnoses to add"
          aria-keyshortcuts={`${modifier === "⌘" ? "Meta" : "Control"}+Shift+D Shift+Enter ${STAR_SHORTCUT_ARIA}`}
          placeholder={
            entries.length ? "Add another diagnosis" : "Search diagnosis to add"
          }
          // As care_fe's add field: a primary border and plus on the field's
          // background, and a primary focus ring.
          className="bg-background hover:bg-muted-background/50 border-primary has-[[data-slot=input-group-control]:focus-visible]:border-primary has-[[data-slot=input-group-control]:focus-visible]:ring-primary/30 w-full shadow-sm transition-colors"
          // Touch screens keep 16px: iOS Safari zooms into a smaller field on
          // focus, and an iPhone in landscape gets this desktop layout.
          inputClassName="placeholder:text-placeholder-foreground pointer-coarse:text-base!"
          showTrigger={false}
          onKeyDown={(event: BaseUIKeyboardEvent<HTMLInputElement>) => {
            // Ctrl+D / ⌘D stars the highlighted diagnosis.
            if (isStarShortcut(event)) {
              const optionId = event.currentTarget.getAttribute(
                "aria-activedescendant"
              );
              const code = optionId
                ? document.getElementById(optionId)?.dataset.code
                : undefined;
              const coding = code ? byCode.get(code) : undefined;
              event.preventDefault();
              if (coding) {
                event.preventBaseUIHandler?.();
                favourites.toggle(coding);
              }
              return;
            }
            if (
              event.key !== "Enter" ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey
            ) {
              return;
            }
            const optionId = event.currentTarget.getAttribute(
              "aria-activedescendant"
            );
            const highlighted = optionId
              ? document.getElementById(optionId)?.dataset.code
              : undefined;
            // Results can arrive after typing, before anything is highlighted:
            // Enter then takes the top result.
            const code = highlighted ?? comboGroups[0]?.items[0];
            if (!code || (!event.shiftKey && highlighted)) return;
            event.preventDefault();
            event.preventBaseUIHandler?.();
            pick(code, event.shiftKey);
          }}
        >
          <InputGroupAddon align="inline-start" className="text-primary">
            <Plus aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupAddon align="inline-end" className="gap-1 pr-2">
            <KbdGroup
              aria-hidden="true"
              className={cn(
                "hidden lg:inline-flex",
                (open || focused) && "invisible"
              )}
            >
              <Kbd>{modifier}</Kbd>
              <Kbd>Shift</Kbd>
              <Kbd>D</Kbd>
            </KbdGroup>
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
        className="max-h-[min(32rem,calc(100dvh-5rem))] w-(--anchor-width) max-w-xl min-w-0 overflow-y-auto shadow-lg data-closed:animate-none data-closed:duration-0 data-open:animate-none data-open:duration-0"
      >
        <ComboboxList
          ref={listRef}
          showScrollbar
          className={cn(popoverList, "max-h-[min(24rem,calc(100dvh-10rem))]")}
        >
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
                {(code: string) => {
                  const coding = byCode.get(code);
                  if (!coding) return null;
                  const starred = favourites.has(code);
                  const inList = listed.has(code);
                  // The star sits at the end of its row, inside the row's
                  // highlight. Names only: the code adds noise here.
                  return (
                    <div key={code} className="relative flex items-center">
                      <ComboboxItem
                        value={code}
                        data-code={code}
                        showIndicator={false}
                        className={cn(
                          popoverListItem,
                          popoverListItemWithAction,
                          "flex-1"
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate font-medium">
                          <Highlight text={coding.display} query={search} />
                        </span>
                        {inList && (
                          <Badge
                            variant="neutral"
                            size="sm"
                            className="shrink-0"
                          >
                            Already added
                          </Badge>
                        )}
                      </ComboboxItem>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`${starred ? "Remove" : "Add"} ${coding.display} ${starred ? "from" : "to"} favourites`}
                        aria-pressed={starred}
                        className={cn(
                          popoverListAction,
                          "text-muted-foreground hover:text-foreground"
                        )}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          favourites.toggle(coding);
                        }}
                      >
                        <Star
                          aria-hidden="true"
                          className={cn(
                            "size-4",
                            starred && "fill-current text-amber-500"
                          )}
                        />
                      </Button>
                    </div>
                  );
                }}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
        {comboGroups.length === 0 && !(search && loading) && (
          <div
            className="text-muted-foreground px-3 py-3 text-sm"
            role="status"
          >
            {search
              ? "No matches. Try another name or ICD-10 code."
              : "Type a diagnosis name or ICD-10 code."}
          </div>
        )}
        {search && loading && (
          <div
            className="text-muted-foreground px-3 py-3 text-sm"
            role="status"
          >
            Searching…
          </div>
        )}
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t px-3 py-2 text-xs">
          <Kbd>Enter</Kbd> adds
          <span aria-hidden="true">·</span>
          <KbdGroup>
            {STAR_SHORTCUT_KEYS.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </KbdGroup>{" "}
          stars
        </p>
        <div className="sr-only" role="status" aria-live="polite">
          {favourites.announcement}
        </div>
      </ComboboxContent>
    </Combobox>
  );
}

// ─── Desktop layout ──────────────────────────────────────────────────────────

/** Desktop: the Medication Request Data Table grid, keyboard-first. */
export function DiagnosisTable({
  props,
  controller,
  announcement,
  favourites,
}: {
  props: DiagnosisProps;
  controller: DiagnosisController;
  announcement: string;
  favourites: Favourites;
}) {
  const {
    value,
    history = [],
    recent = [],
    required,
    bodySiteOptions,
    searchDiagnoses,
    className,
  } = props;
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [pendingEnd, setPendingEnd] = React.useState<PendingEnd | null>(null);
  const [focusTarget, setFocusTarget] = React.useState<{
    id: string;
    col: string;
    /** Also open the field's popup. */
    open?: boolean;
  } | null>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const quietFocusRef = React.useRef(false);
  const lastColRef = React.useRef("site");
  const barRef = React.useRef<HTMLDivElement>(null);
  const typingElsewhere = useTypingElsewhere(barRef);
  // A row's note line shows only while it's active, so activating on
  // pointerdown would move the rows below before the click lands. Changes
  // made while a pointer is down wait for it to lift.
  const pointerDownRef = React.useRef(false);
  const pendingActiveRef = React.useRef<string | null | undefined>(undefined);
  const activate = React.useCallback((id: string | null) => {
    if (pointerDownRef.current) {
      pendingActiveRef.current = id;
      return;
    }
    setActiveId(id);
  }, []);
  React.useEffect(() => {
    let timer = 0;
    const handleDown = () => {
      pointerDownRef.current = true;
    };
    const handleUp = () => {
      pointerDownRef.current = false;
      // After the click that follows this pointerup.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const pending = pendingActiveRef.current;
        pendingActiveRef.current = undefined;
        if (pending !== undefined) setActiveId(pending);
      });
    };
    window.addEventListener("pointerdown", handleDown, true);
    window.addEventListener("pointerup", handleUp, true);
    window.addEventListener("pointercancel", handleUp, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", handleDown, true);
      window.removeEventListener("pointerup", handleUp, true);
      window.removeEventListener("pointercancel", handleUp, true);
    };
  }, []);
  const issues = React.useMemo(() => findIssues(value), [value]);
  const listedCodes = React.useMemo(
    () => new Set(value.map((entry) => entry.code.code)),
    [value]
  );

  const focusSearch = React.useCallback((open: boolean) => {
    quietFocusRef.current = !open;
    searchRef.current?.focus();
  }, []);

  // After a remove, focus the same column in the next row (or the search).
  React.useEffect(
    () =>
      controller.listen({
        onRemove: (index) => {
          setPendingEnd(null);
          const target = value[index + 1] ?? value[index - 1];
          if (!target) {
            focusSearch(false);
            return;
          }
          const col =
            lastColRef.current === "note" ? "actions" : lastColRef.current;
          setFocusTarget({ id: target.id, col });
        },
        onRestore: (id) => {
          setActiveId(id);
          setFocusTarget({ id, col: "site" });
        },
      }),
    [controller, value, focusSearch]
  );

  // Wait two frames so closing popups don't pull focus back.
  React.useEffect(() => {
    if (!focusTarget) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const el =
          document.getElementById(`${focusTarget.id}-${focusTarget.col}`) ??
          document.getElementById(`${focusTarget.id}-site`);
        el?.focus();
        el?.scrollIntoView({ block: "nearest" });
        if (focusTarget.open && el?.getAttribute("aria-expanded") === "false") {
          el.click();
        }
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [focusTarget]);

  // Clear the active row when focus or a click lands outside the grid and its popups.
  React.useEffect(() => {
    const handleOutside = (event: Event) => {
      const target = event.target as Element | null;
      if (
        !target ||
        gridRef.current?.contains(target) ||
        target.closest?.('[data-slot$="-content"]')
      ) {
        return;
      }
      if (
        event.type === "pointerdown" &&
        gridRef.current?.querySelector('[aria-haspopup][aria-expanded="true"]')
      ) {
        return;
      }
      // Focus that has moved on cancels a focus still waiting to land.
      if (event.type === "focusin") setFocusTarget(null);
      activate(null);
    };
    window.addEventListener("pointerdown", handleOutside, true);
    document.addEventListener("focusin", handleOutside);
    return () => {
      window.removeEventListener("pointerdown", handleOutside, true);
      document.removeEventListener("focusin", handleOutside);
    };
  }, [activate]);

  // ⌘⇧D / Ctrl⇧D or "/" focuses the search; ⌘Z undoes a remove.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      const inPopup =
        event.target instanceof Element &&
        !!event.target.closest(
          '[role="listbox"], [role="menu"], [role="dialog"]'
        );
      if (
        mod &&
        event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "d"
      ) {
        event.preventDefault();
        focusSearch(true);
        return;
      }
      if (
        event.key === "/" &&
        !mod &&
        !event.altKey &&
        !inPopup &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        focusSearch(true);
        return;
      }
      if (
        mod &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "z" &&
        !isTypingTarget(event.target) &&
        controller.canUndo()
      ) {
        event.preventDefault();
        controller.undoRemove();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [controller, focusSearch]);

  const requestEnd = React.useCallback(
    (id: string, status: ClinicalStatus) =>
      setPendingEnd((current) => ({
        id,
        status,
        token: (current?.token ?? 0) + 1,
      })),
    []
  );
  const clearPendingEnd = React.useCallback(() => setPendingEnd(null), []);

  // Enter adds and keeps the cursor in the search, so several diagnoses go
  // in one after another. The new row turns active and scrolls into view.
  const handleAdd = (coding: Coding, keepSearching: boolean) => {
    const { id } = controller.add(coding);
    if (keepSearching) return;
    setActiveId(id);
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document
          .getElementById(`${id}-row-head`)
          ?.scrollIntoView({ block: "nearest" })
      )
    );
  };

  const context = React.useMemo<GridContextValue>(
    () => ({
      ctrl: controller,
      activeId,
      setActiveId,
      issues,
      bodySiteOptions,
      pendingEnd,
      requestEnd,
      clearPendingEnd,
    }),
    [
      controller,
      activeId,
      issues,
      bodySiteOptions,
      pendingEnd,
      requestEnd,
      clearPendingEnd,
    ]
  );

  const count = value.length;

  return (
    <GridContext.Provider value={context}>
      <Card className={cn("overflow-visible", className)}>
        <CardHeader>
          <CardTitle>
            Diagnosis
            {required && (
              <>
                {" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
                <span className="sr-only">(required)</span>
              </>
            )}
          </CardTitle>
          <CardDescription>
            {count} {count === 1 ? "diagnosis" : "diagnoses"} in this encounter
            {issues.size > 0 && (
              <span className="text-destructive">
                {" "}
                · fix {issues.size} end date{issues.size > 1 ? "s" : ""}
              </span>
            )}
          </CardDescription>
          <CardAction className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              aria-label="Diagnosis history"
              onClick={() => setHistoryOpen(true)}
            >
              <History />
              <span className="hidden sm:inline">Diagnosis history</span>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {count === 0 ? (
            <Empty className="border p-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Stethoscope aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No diagnoses yet</EmptyTitle>
                <EmptyDescription>
                  Search to add one
                  {required ? ". At least one diagnosis is required." : "."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div
              ref={gridRef}
              onFocusCapture={(event) => {
                if (!(event.target instanceof Element)) return;
                const col =
                  event.target.closest<HTMLElement>("[data-col]")?.dataset.col;
                if (col) lastColRef.current = col;
                if (event.target.closest("[data-note-preview]")) return;
                const id = rowIdOf(event.target);
                if (id) activate(id);
              }}
              // Capture: Base UI selects open on Alt+Arrow before a bubbling handler runs.
              onKeyDownCapture={(event) => {
                if (!gridRef.current?.contains(event.target as Node)) return;
                const id = rowIdOf(event.target);
                if (!id) return;
                if (
                  event.altKey &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  (event.key === "ArrowUp" || event.key === "ArrowDown")
                ) {
                  event.preventDefault();
                  event.stopPropagation();
                  const index = value.findIndex((entry) => entry.id === id);
                  const target =
                    value[index + (event.key === "ArrowUp" ? -1 : 1)];
                  if (!target) return;
                  const col =
                    (event.target as Element).closest<HTMLElement>("[data-col]")
                      ?.dataset.col ?? "site";
                  setActiveId(target.id);
                  setFocusTarget({ id: target.id, col });
                  return;
                }
                if (
                  event.altKey &&
                  event.key === "Backspace" &&
                  !isTypingTarget(event.target)
                ) {
                  event.preventDefault();
                  event.stopPropagation();
                  // A held key would mark the next row too.
                  if (event.repeat) return;
                  const entry = value.find((item) => item.id === id);
                  if (entry) runRowAction(controller, entry);
                }
              }}
              onKeyDown={(event) => {
                if (!gridRef.current?.contains(event.target as Node)) return;
                if (event.key === "Escape" && !event.defaultPrevented) {
                  setActiveId(null);
                  focusSearch(false);
                }
              }}
              onClick={(event) => {
                const target = event.target as Element;
                const cell = target.closest("td");
                if (!cell || !event.currentTarget.contains(cell)) return;
                const id = rowIdOf(cell);
                if (id) activate(id);
                // The name cell has no control of its own: focus lands on
                // the row's head rather than jumping to a field.
                if (cell.hasAttribute("rowspan")) {
                  if (target.closest("button, a")) return;
                  cell.querySelector<HTMLElement>("[data-row-head]")?.focus({
                    preventScroll: true,
                  });
                  return;
                }
                if (
                  target.closest(
                    'input, button, textarea, select, a, [role="combobox"]'
                  )
                ) {
                  return;
                }
                cell
                  .querySelector<HTMLElement>("button, textarea, input")
                  ?.focus();
              }}
            >
              <DataTable
                columns={columns}
                data={value}
                hideToolbar
                cellBorder
                dense={false}
                defaultExpanded={true}
                className={gridClassName}
                renderExpandedRow={(row) => (
                  <div data-diagnosis-row-id={row.original.id}>
                    <NoteRow entry={row.original} />
                  </div>
                )}
              />
            </div>
          )}
          {/* Sticky so the add field stays in reach of a long list, except while
              a touch keyboard is up for another field: then it would cover it. */}
          <div
            ref={barRef}
            className={cn(
              "bg-card/95 z-30 -mx-6 mt-auto border-t px-6 py-3 backdrop-blur",
              !typingElsewhere && "sticky bottom-0"
            )}
          >
            <DiagnosisSearch
              entries={value}
              favourites={favourites}
              recent={recent}
              searchDiagnoses={searchDiagnoses}
              onAdd={handleAdd}
              inputRef={searchRef}
              quietFocusRef={quietFocusRef}
            />
          </div>
          <div className="sr-only" role="status" aria-live="polite">
            {announcement}
          </div>
        </CardContent>
      </Card>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="right" size="md" dismissible>
          <SheetHeader>
            <SheetTitle>Diagnosis history</SheetTitle>
            <SheetDescription>
              Past diagnoses for this patient. Adding one keeps its original
              onset, locked.
            </SheetDescription>
          </SheetHeader>
          <SheetBody>
            <HistoryList
              history={history}
              listedCodes={listedCodes}
              onAdd={(entry) => {
                const { id } = controller.addFromHistory(entry);
                setActiveId(id);
              }}
            />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </GridContext.Provider>
  );
}
