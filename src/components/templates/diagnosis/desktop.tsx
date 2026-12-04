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
  ComboboxSeparator,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { DataTable } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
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
  VERIFICATION_OPTIONS,
  type VerificationStatus,
} from "./model";
import { DateArrow, DatesLabel, Highlight, HistoryList } from "./parts";
import {
  type DiagnosisController,
  type Favourites,
  altKeyLabel,
  isTypingTarget,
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
      className="text-muted-foreground mb-1 hidden text-xs font-medium @max-[62rem]:block"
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
    <div
      className="flex min-w-0 flex-col gap-0.5"
      data-diagnosis-row-id={entry.id}
      data-row-active={activeId === entry.id ? true : undefined}
    >
      <p
        className={cn(
          "font-semibold [overflow-wrap:anywhere]",
          eie && "text-muted-foreground line-through"
        )}
      >
        <span className="text-muted-foreground mr-1.5 hidden font-normal tabular-nums @max-[62rem]:inline">
          {row.index + 1}.
        </span>
        {entry.code.display}
      </p>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-muted-foreground text-sm font-normal">
          {entry.code.code}
        </span>
        {entry.existing && (
          <Badge variant="neutral" size="sm">
            Existing
          </Badge>
        )}
        {eie && (
          <Badge variant="destructive" size="sm">
            Entered in error
          </Badge>
        )}
      </span>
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
                className="text-muted-foreground hidden size-3.5 shrink-0 @min-[70rem]:block"
              />
            ) : (
              <CalendarDays
                aria-hidden="true"
                className="text-muted-foreground hidden size-4 shrink-0 @min-[70rem]:block"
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
                <Indicator
                  variant="outlined"
                  tone={shown.indicatorTone}
                  className="hidden @min-[70rem]:inline-block"
                />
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
          {(["Ongoing", "Ended — asks for the end date"] as const).map(
            (group, index) => (
              <React.Fragment key={group}>
                {index > 0 && <SelectSeparator />}
                <SelectGroup>
                  <SelectLabel>{group}</SelectLabel>
                  {STATUS_OPTIONS.filter(
                    (option) => option.ended === (index === 1)
                  ).map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      label={option.label}
                      className="items-start"
                    >
                      <Indicator
                        variant="outlined"
                        tone={option.indicatorTone}
                        className="mt-1.5"
                      />
                      <span className="flex flex-col">
                        <span>{option.label}</span>
                        <span className="text-muted-foreground text-xs">
                          {option.meaning}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </React.Fragment>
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
          {SEVERITY_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

function VerificationSelect({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl } = useGrid();
  const current = VERIFICATION_BY_VALUE.get(entry.verificationStatus);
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
              VERIFICATION_OPTIONS,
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
          {VERIFICATION_OPTIONS.map((option) => (
            <React.Fragment key={option.value}>
              {option.destructive && <SelectSeparator />}
              <SelectItem
                value={option.value}
                label={option.label}
                className={cn(
                  option.destructive &&
                    "text-destructive focus:text-destructive"
                )}
              >
                <span className="flex flex-col">
                  <span>{option.label}</span>
                  <span
                    className={cn(
                      "text-xs",
                      option.destructive
                        ? "text-destructive"
                        : "text-muted-foreground"
                    )}
                  >
                    {option.meaning}
                  </span>
                </span>
              </SelectItem>
            </React.Fragment>
          ))}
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
                Add site
              </span>
            )}
          </span>
        </ComboboxTrigger>
        <ComboboxContent
          sideOffset={2}
          className="flex w-(--anchor-width) min-w-80 flex-col"
        >
          <ComboboxInput
            showTrigger={false}
            className="h-12! rounded-sm bg-transparent! md:h-10!"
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
          <ComboboxEmpty>No body sites found.</ComboboxEmpty>
          <ComboboxList showScrollbar className="min-h-0 flex-1">
            {(group: { value: string; items: string[] }, index: number) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxLabel className="px-2 py-2 text-xs font-medium">
                  {group.value}
                </ComboboxLabel>
                <ComboboxCollection>
                  {(code: string) => (
                    <ComboboxItem
                      key={code}
                      value={code}
                      data-site-code={code}
                      className="min-h-10 whitespace-normal"
                    >
                      {byCode.get(code)?.display ?? code}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
                {index < groups.length - 1 && <ComboboxSeparator />}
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

function RowActions({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl } = useGrid();
  const eie = isEnteredInError(entry);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          id={`${entry.id}-actions`}
          data-col="actions"
          aria-label={`Actions for ${entry.code.display}`}
          className="no-underline"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {entry.existing && !eie && (
          <DropdownMenuItem
            onClick={() => ctrl.setVerification(entry.id, "entered-in-error")}
          >
            <Ban aria-hidden="true" />
            Mark as entered in error
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => ctrl.remove(entry.id)}
        >
          <Trash2 aria-hidden="true" />
          {entry.existing ? "Remove from this encounter" : "Remove diagnosis"}
          <DropdownMenuShortcut>⌥⌫</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Active rows get a note field; others show "Note: …" only when there is one. */
function NoteRow({ entry }: { entry: DiagnosisEntry }) {
  const { ctrl, activeId, setActiveId } = useGrid();
  const [focusOnMount, setFocusOnMount] = React.useState(false);
  const isActive = activeId === entry.id;

  const focusAtEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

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
      className: "w-12 text-center text-muted-foreground @max-[62rem]:hidden",
      spanExpandedRow: true,
    },
  },
  {
    id: "diagnosis",
    header: "Diagnosis",
    cell: ({ row }) => <NameCell row={row} />,
    meta: {
      className:
        "w-[22%] whitespace-normal @max-[62rem]:col-span-full @max-[62rem]:pr-12",
      spanExpandedRow: true,
    },
  },
  {
    id: "site",
    header: "Body site",
    cell: ({ row }) => <BodySitePicker entry={row.original} />,
    meta: { className: "@max-[62rem]:col-span-full" },
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusPicker entry={row.original} />,
    meta: { className: "w-[14%]" },
  },
  {
    id: "dates",
    header: () => <DatesHeading />,
    cell: ({ row }) => <DatesPicker entry={row.original} />,
    meta: { className: "w-[15%]" },
  },
  {
    id: "severity",
    header: "Severity",
    cell: ({ row }) => <SeveritySelect entry={row.original} />,
    meta: { className: "w-[11%]" },
  },
  {
    id: "verification",
    header: "Verification",
    cell: ({ row }) => <VerificationSelect entry={row.original} />,
    meta: { className: "w-[13%]" },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActions entry={row.original} />,
    meta: {
      className:
        "w-14 text-center @max-[62rem]:absolute @max-[62rem]:top-2 @max-[62rem]:right-2",
    },
  },
];

const gridClassName = cn(
  "@container tabular-nums [&_table]:table-fixed",
  "[&_tbody_td]:align-top [&_tbody_td[rowspan]]:cursor-pointer",
  "[&_tbody:not(:last-child)]:border-b",
  // Rows without a note and not in focus have no second line.
  // Active record: tint and outline the row together with its note.
  "[&_tbody:has([data-row-active])]:bg-primary-50 dark:[&_tbody:has([data-row-active])]:bg-primary-950/40",
  "[&_tbody:has([data-row-active])]:outline-primary [&_tbody:has([data-row-active])]:outline-2 [&_tbody:has([data-row-active])]:-outline-offset-3",
  "[&_tbody:has([data-row-active])_tr:hover]:bg-transparent",
  // Narrow containers stack each diagnosis into a block instead of scrolling.
  "@max-[62rem]:[&_thead]:hidden @max-[62rem]:[&_table]:block",
  "@max-[62rem]:[&_[data-slot=table-container]]:overflow-visible @max-[62rem]:[&_[data-slot=table-container]]:border-0",
  "@max-[62rem]:[&_tbody]:relative @max-[62rem]:[&_tbody]:mb-3 @max-[62rem]:[&_tbody]:block @max-[62rem]:[&_tbody]:rounded-lg @max-[62rem]:[&_tbody]:border",
  "@max-[62rem]:[&_tr]:border-0 @max-[62rem]:[&_tr:hover]:bg-transparent",
  "@max-[62rem]:[&_tbody>tr:first-child]:grid @max-[62rem]:[&_tbody>tr:first-child]:grid-cols-2 @max-[62rem]:[&_tbody>tr:first-child]:gap-x-3 @max-[62rem]:[&_tbody>tr:first-child]:gap-y-3 @max-[62rem]:[&_tbody>tr:first-child]:p-3",
  "@max-[62rem]:[&_tbody>tr:nth-child(2)]:block @max-[62rem]:[&_tbody>tr:nth-child(2)]:px-1 @max-[62rem]:[&_tbody>tr:nth-child(2)]:pb-1",
  "@max-[62rem]:[&_td]:block @max-[62rem]:[&_td]:w-auto @max-[62rem]:[&_td]:border-0! @max-[62rem]:[&_td]:p-0",
  "@max-[62rem]:[&_tbody>tr:first-child>td:first-child]:hidden"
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
  const listed = React.useMemo(
    () => new Set(entries.map((entry) => entry.code.code)),
    [entries]
  );

  // Starred diagnoses lead, as in Medication Request's search.
  const starredList = favourites.list;
  const groups = React.useMemo(() => {
    const starred = starredList.filter((c) => matchesQuery(c, search));
    const starredCodes = new Set(starred.map((c) => c.code));
    return [
      { value: "Favourites", items: starred },
      search
        ? {
            value: "All diagnoses",
            items: results.filter((c) => !starredCodes.has(c.code)),
          }
        : {
            value: "Recently used",
            items: recent.filter((c) => !starredCodes.has(c.code)),
          },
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
          aria-keyshortcuts={`${modifier === "⌘" ? "Meta" : "Control"}+Shift+D Shift+Enter Alt+F`}
          placeholder={
            entries.length ? "Add another diagnosis" : "Search diagnosis to add"
          }
          className="bg-muted-background/20 border-primary has-[[data-slot=input-group-control]:focus-visible]:border-primary has-[[data-slot=input-group-control]:focus-visible]:ring-primary/30 w-full shadow-sm"
          inputClassName="placeholder:text-muted-foreground"
          showTrigger={false}
          onKeyDown={(event: BaseUIKeyboardEvent<HTMLInputElement>) => {
            // ⌥F / Alt+F stars the highlighted diagnosis.
            if (
              event.altKey &&
              !event.metaKey &&
              !event.ctrlKey &&
              event.code === "KeyF"
            ) {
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
          showScrollbar
          className="max-h-[min(26rem,calc(100dvh-12rem))] overflow-y-auto p-2"
        >
          {(group: { value: string; items: string[] }, index: number) => (
            <ComboboxGroup key={group.value} items={group.items}>
              <ComboboxLabel className="px-2 py-2 text-xs font-medium">
                {group.value}
              </ComboboxLabel>
              <ComboboxCollection>
                {(code: string) => {
                  const coding = byCode.get(code);
                  if (!coding) return null;
                  const starred = favourites.has(code);
                  const inList = listed.has(code);
                  return (
                    <div key={code} className="relative flex items-center">
                      <ComboboxItem
                        value={code}
                        data-code={code}
                        showIndicator={false}
                        className={cn(
                          "min-h-12 flex-1 gap-3 py-1.5 pl-3",
                          inList ? "pr-36" : "pr-12"
                        )}
                      >
                        <Stethoscope
                          aria-hidden="true"
                          className="text-muted-foreground size-4 shrink-0"
                        />
                        <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                          <span className="w-full truncate text-sm font-medium">
                            <Highlight text={coding.display} query={search} />
                          </span>
                          <span className="text-muted-foreground w-full truncate font-mono text-xs">
                            <Highlight text={code} query={search} prefixOnly />
                          </span>
                        </span>
                      </ComboboxItem>
                      {inList && (
                        <Badge
                          variant="neutral"
                          size="sm"
                          className="pointer-events-none absolute end-10"
                        >
                          Already added
                        </Badge>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`${starred ? "Remove" : "Add"} ${coding.display} ${starred ? "from" : "to"} favourites`}
                        aria-pressed={starred}
                        className="absolute end-1"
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
              {index < comboGroups.length - 1 && <ComboboxSeparator />}
            </ComboboxGroup>
          )}
        </ComboboxList>
        {(search
          ? !loading && results.length === 0
          : comboGroups.length === 0) && (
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
        <div className="text-muted-foreground hidden border-t px-3 py-2 text-xs lg:block">
          <Kbd>Enter</Kbd> adds and opens its body site · <Kbd>Shift</Kbd>{" "}
          <Kbd>Enter</Kbd> adds and keeps searching · <Kbd>{altKeyLabel()}</Kbd>{" "}
          <Kbd>F</Kbd> stars
        </div>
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
      setActiveId(null);
    };
    window.addEventListener("pointerdown", handleOutside, true);
    document.addEventListener("focusin", handleOutside);
    return () => {
      window.removeEventListener("pointerdown", handleOutside, true);
      document.removeEventListener("focusin", handleOutside);
    };
  }, []);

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

  const handleAdd = (coding: Coding, keepSearching: boolean) => {
    const { id } = controller.add(coding);
    if (keepSearching) return;
    setActiveId(id);
    // Body site is the field most worth setting, so its picker opens right away.
    setFocusTarget({ id, col: "site", open: true });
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
              size="sm"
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
                if (id) setActiveId(id);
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
                  controller.remove(id);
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
                if (id) setActiveId(id);
                if (cell.hasAttribute("rowspan")) {
                  if (id) setFocusTarget({ id, col: "site" });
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
          <div className="bg-card/95 sticky bottom-0 z-30 -mx-6 mt-auto border-t px-6 py-3 backdrop-blur">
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
