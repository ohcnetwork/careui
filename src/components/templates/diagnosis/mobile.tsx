import * as React from "react";
import {
  Ban,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  History,
  Lock,
  MoreHorizontal,
  Plus,
  Star,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandGroup,
  CommandInput,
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
import { Indicator } from "@/components/ui/indicator";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Label } from "@/components/ui/label";
import {
  drawerList,
  drawerListGroup,
  drawerListHeader,
  popoverListHeader,
  popoverListLabel,
} from "@/components/ui/popover-list-styles";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { endDateChoice, onsetChoice } from "./choices";
import { DatePresetList, OptionList } from "./date-pickers";
import { DateRangePanel } from "./date-range-panel";
import {
  type ClinicalStatus,
  type Coding,
  type DiagnosisEntry,
  type DiagnosisHistoryEntry,
  type DiagnosisProps,
  describeEntry,
  END_DATE_QUESTION,
  endDateSummary,
  findIssues,
  formatLongDate,
  formatRelative,
  formatShortDate,
  historyStatusText,
  lastedText,
  isEndedStatus,
  isEnteredInError,
  matchesQuery,
  matchesWords,
  onsetPresets,
  SEVERITY_OPTIONS,
  type Severity,
  shortSiteLabel,
  STATUS_BY_VALUE,
  STATUS_OPTIONS,
  VERIFICATION_BY_VALUE,
  type VerificationStatus,
  verificationOptionsFor,
} from "./model";
import { DateArrow, DatesLabel, Highlight, HistoryList } from "./parts";
import {
  type DiagnosisController,
  type Favourites,
  useDiagnosisSearch,
} from "./use-diagnosis";

/** Search list groups, as the desktop popover's: a border between groups,
 *  the heading in the popover-list label style. */
const SEARCH_GROUP_CLASS =
  "-mx-1 border-t px-1 py-1 first:border-t-0 **:[[cmdk-group-heading]]:flex **:[[cmdk-group-heading]]:min-h-8 **:[[cmdk-group-heading]]:items-center **:[[cmdk-group-heading]]:text-soft-foreground";

type DrawerState =
  | { kind: "status"; id: string; step: "list" }
  | {
      kind: "status";
      id: string;
      step: "end";
      status: ClinicalStatus;
      /** Where Back goes: the status list, or the dates chooser. */
      from: "status" | "dates";
    }
  | { kind: "dates"; id: string }
  | { kind: "onset"; id: string; from?: "dates" }
  | {
      /** "Other date": the full picker, in place of the quick picks. */
      kind: "calendar";
      id: string;
      edge: "onset" | "end";
      /** The ended status being set, when there's an end date to pick. */
      status?: ClinicalStatus;
      back: DrawerState;
    }
  | { kind: "verification"; id: string }
  | { kind: "site"; id: string }
  | { kind: "history" };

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

// ─── List row (text only) ────────────────────────────────────────────────────

function MobileRow({
  id,
  entry,
  index,
  issue,
  flash,
  onOpen,
}: {
  id: string;
  entry: DiagnosisEntry;
  index: number;
  issue?: string;
  flash: boolean;
  onOpen: () => void;
}) {
  const eie = isEnteredInError(entry);
  const status = entry.clinicalStatus
    ? STATUS_BY_VALUE.get(entry.clinicalStatus)
    : undefined;
  const end = endDateSummary(entry);
  const severity = SEVERITY_OPTIONS.find((o) => o.value === entry.severity);
  const verification = VERIFICATION_BY_VALUE.get(entry.verificationStatus);
  const meta = [
    entry.bodySites.map((site) => shortSiteLabel(site.display)).join(", "),
    entry.note?.trim() ? "Note" : "",
  ].filter(Boolean);
  const isNew = !entry.saved;

  return (
    <Item
      asChild
      className={cn(
        "flex-nowrap items-start gap-0 rounded-none border-0 py-4 pr-4 pl-0 text-left",
        "active:bg-muted/60",
        // Lights up at once, then fades back as the flash clears.
        flash
          ? "motion-safe:bg-primary-100 motion-safe:dark:bg-primary-400/15"
          : "transition-colors duration-1000"
      )}
    >
      <button
        type="button"
        id={id}
        aria-label={`${index + 1}. ${describeEntry(entry)}${isNew ? ". New" : ""}${issue ? `. ${issue}` : ""}. Open details`}
        onClick={onOpen}
      >
        <span className="text-muted-foreground w-11 shrink-0 text-center text-sm leading-5.5 tabular-nums">
          {index + 1}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-start gap-3">
            <span
              className={cn(
                "line-clamp-2 flex-1 text-base leading-5.5 font-semibold",
                eie && "text-muted-foreground line-through"
              )}
            >
              {entry.code.display}
            </span>
            <span
              className={cn(
                "shrink-0 text-right text-sm leading-5.5 font-semibold",
                eie && "text-destructive"
              )}
            >
              {!eie && status && (
                <Indicator
                  variant="outlined"
                  tone={status.indicatorTone}
                  className="me-1.5 align-middle"
                />
              )}
              {eie ? "Entered in error" : (status?.label ?? "No status")}
              {!eie && isEndedStatus(entry.clinicalStatus) && (
                <span
                  className={cn(
                    "block text-xs leading-4 font-normal",
                    issue ? "text-destructive" : "text-muted-foreground"
                  )}
                >
                  {end ? end.date : "No end date"}
                </span>
              )}
            </span>
          </span>
          {!eie && (
            <span className="text-muted-foreground text-sm">
              {/* Added in this encounter, not saved yet. Here rather than
                  after the name, which can be cut short. */}
              {isNew && (
                <Badge size="sm" className="me-1.5">
                  New
                </Badge>
              )}
              {[severity?.label, verification?.label]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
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
  subError,
  locked,
  disabled,
  ariaLabel,
  onClick,
}: {
  id: string;
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: string;
  subError?: boolean;
  locked?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      id={id}
      disabled={disabled}
      aria-disabled={locked || undefined}
      aria-haspopup={locked ? undefined : "dialog"}
      aria-label={ariaLabel}
      onClick={locked ? undefined : onClick}
      className="focus-visible:ring-ring/50 active:bg-muted/60 flex min-h-16 w-full items-center gap-3 border-t px-1 py-2 text-left outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="text-muted-foreground w-24 shrink-0 text-sm">
        {label}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-end text-right">
        <span className="text-base font-medium">{value}</span>
        {sub && (
          <span
            className={cn(
              "text-sm",
              subError ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {sub}
          </span>
        )}
      </span>
      {locked ? (
        <Lock aria-hidden="true" className="text-muted-foreground size-4" />
      ) : (
        <ChevronRight
          aria-hidden="true"
          className="text-muted-foreground size-5"
        />
      )}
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
      {description && (
        <DrawerDescription className="text-left">
          {description}
        </DrawerDescription>
      )}
    </DrawerHeader>
  );
}

// ─── Mobile layout ───────────────────────────────────────────────────────────

/** Mobile: a text-only list with search built in, a full-height card, and drawers. */
export function DiagnosisMobile({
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
    onSave,
    onBack,
    history = [],
    recent = [],
    required,
    bodySiteOptions,
    searchDiagnoses,
    className,
  } = props;
  const baseId = React.useId();
  const titleId = `${baseId}-card-title`;
  const subtitleId = `${baseId}-subtitle`;
  const rowId = (id: string) => `${baseId}-row-${id}`;
  const focusById = useFocusById();

  const [focusId, setFocusId] = React.useState<string | null>(null);
  const [swap, setSwap] = React.useState(0);
  // Which search field has taken over its area: the list's or the card's.
  const [searchIn, setSearchIn] = React.useState<"list" | "card" | null>(null);
  const [query, setQuery] = React.useState("");
  const [drawer, setDrawer] = React.useState<DrawerState | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [siteQuery, setSiteQuery] = React.useState("");
  // Rows to flash on the list: those the card changed or added.
  const [flashIds, setFlashIds] = React.useState<ReadonlySet<string>>(
    () => new Set()
  );
  // The list as it was when the card opened.
  const snapshotRef = React.useRef<DiagnosisEntry[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [savedValue, setSavedValue] = React.useState<DiagnosisEntry[] | null>(
    null
  );
  // The card is a real Drawer. focusId stays set until its exit animation ends.
  const [cardOpen, setCardOpen] = React.useState(false);
  const cardTitleRef = React.useRef<HTMLHeadingElement>(null);
  /** Element id to focus once the card drawer closes. */
  // Where focus goes when the card closes: a row id, or the list search.
  const cardReturnRef = React.useRef<string | null>(null);
  // cmdk replaces an input's id with its own, so the search is reached by ref.
  const listSearchRef = React.useRef<HTMLInputElement>(null);

  const issues = React.useMemo(() => findIssues(value), [value]);
  const focusedIndex = value.findIndex((entry) => entry.id === focusId);
  const focused = focusedIndex >= 0 ? value[focusedIndex] : undefined;
  const listed = React.useMemo(
    () => new Set(value.map((entry) => entry.code.code)),
    [value]
  );

  React.useEffect(() => {
    if (flashIds.size === 0) return;
    const timer = window.setTimeout(() => setFlashIds(new Set()), 1500);
    return () => window.clearTimeout(timer);
  }, [flashIds]);

  const openCard = (id: string) => {
    if (!cardOpen) snapshotRef.current = value;
    if (cardOpen && focusId && focusId !== id) {
      // Already open: swap to the other diagnosis in place.
      setSwap((n) => n + 1);
      focusById(titleId);
    }
    setFocusId(id);
    setCardOpen(true);
  };

  const closeCard = () => {
    if (searchIn === "card") {
      setSearchIn(null);
      setQuery("");
    }
    setCardOpen(false);
    // Flash what the card changed or added. With nothing changed, the row
    // that was open flashes, so the eye finds its place.
    const before = new Map(
      snapshotRef.current.map((entry) => [entry.id, entry])
    );
    const changed = value
      .filter((entry) => before.get(entry.id) !== entry)
      .map((entry) => entry.id);
    setFlashIds(new Set(changed.length ? changed : focusId ? [focusId] : []));
    if (focusId) cardReturnRef.current = rowId(focusId);
  };

  // Keep focus on an equivalent control after a remove or an undo.
  React.useEffect(
    () =>
      controller.listen({
        onRemove: (index) => {
          const next = value[index + 1] ?? value[index - 1];
          if (cardOpen && focusId && value[index]?.id === focusId) {
            if (next) {
              setSwap((n) => n + 1);
              setFocusId(next.id);
              focusById(titleId);
            } else {
              cardReturnRef.current = "search";
              setCardOpen(false);
            }
          } else if (next) {
            focusById(`${baseId}-row-${next.id}`);
          }
        },
        onRestore: (id) => {
          if (cardOpen) return;
          setFlashIds(new Set([id]));
          focusById(`${baseId}-row-${id}`);
        },
      }),
    [controller, value, focusId, cardOpen, focusById, titleId, baseId]
  );

  // ─── Search ─────────────────────────────────────────────────────────────
  const { results, loading } = useDiagnosisSearch(query, searchDiagnoses);
  const search = query.trim();
  const starredList = favourites.list;
  const groups = React.useMemo(() => {
    const historyCodes = new Set(history.map((h) => h.code.code));
    const favouriteCodes = new Set(starredList.map((c) => c.code));
    if (!search) {
      return {
        past: history.filter((h) => !listed.has(h.code.code)),
        sections: [
          {
            heading: "Starred",
            items: starredList.filter(
              (c) => !listed.has(c.code) && !historyCodes.has(c.code)
            ),
          },
          {
            heading: "Recently used",
            items: recent.filter(
              (c) =>
                !listed.has(c.code) &&
                !historyCodes.has(c.code) &&
                !favouriteCodes.has(c.code)
            ),
          },
        ],
      };
    }
    return {
      past: history.filter((h) => matchesQuery(h.code, search)),
      sections: [
        {
          heading: "Starred",
          items: starredList.filter(
            (c) => matchesQuery(c, search) && !historyCodes.has(c.code)
          ),
        },
        {
          heading: "Results",
          items: results.filter(
            (c) => !historyCodes.has(c.code) && !favouriteCodes.has(c.code)
          ),
        },
      ],
    };
  }, [search, history, starredList, recent, results, listed]);
  const resultCount =
    groups.past.length +
    groups.sections.reduce((sum, section) => sum + section.items.length, 0);

  const closeSearch = (blur: boolean) => {
    setSearchIn(null);
    setQuery("");
    if (blur && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const afterPick = (id: string, duplicate: boolean) => {
    closeSearch(true);
    openCard(id);
    if (duplicate) toast("Already in the list. Opened it.");
  };
  const pickCoding = (coding: Coding) => {
    const { id, duplicate } = controller.add(coding);
    afterPick(id, duplicate);
  };
  const pickHistory = (entry: DiagnosisHistoryEntry) => {
    const { id, duplicate } = controller.addFromHistory(entry);
    afterPick(id, duplicate);
  };

  // ─── Drawers ────────────────────────────────────────────────────────────
  const openDrawer = (next: DrawerState) => {
    if (next.kind === "site") {
      setSiteQuery("");
    }
    setDrawer(next);
    setDrawerOpen(true);
  };
  const closeDrawer = () => setDrawerOpen(false);

  // ─── Save ───────────────────────────────────────────────────────────────
  const count = value.length;
  const blockedReason =
    required && count === 0
      ? "Add at least one diagnosis"
      : issues.size > 0
        ? `Fix ${issues.size} end date${issues.size > 1 ? "s" : ""}`
        : null;
  const countText = `${count} diagnos${count === 1 ? "is" : "es"}`;
  const subtitle =
    required && count === 0
      ? "Required — add at least one"
      : issues.size > 0
        ? `${countText} · fix ${issues.size} end date${issues.size > 1 ? "s" : ""}`
        : `${countText} · ${savedValue === value ? "saved" : "not saved"}`;

  const save = async () => {
    if (!onSave || blockedReason || saving) return;
    setSaving(true);
    try {
      await onSave(value);
      setSavedValue(value);
      toast.success(`${countText} saved`);
    } catch {
      toast.error("Couldn’t save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────
  const drawerEntry =
    drawer && drawer.kind !== "history"
      ? value.find((e) => e.id === drawer.id)
      : undefined;

  const renderDrawer = () => {
    if (!drawer) return null;
    if (drawer.kind === "history") {
      return (
        <>
          <DrawerHead
            title="Diagnosis history"
            description="Adding one keeps its original onset, locked."
          />
          <DrawerBody className="pt-0">
            <HistoryList
              touch
              history={history}
              listedCodes={listed}
              onAdd={(entry) => controller.addFromHistory(entry)}
            />
          </DrawerBody>
        </>
      );
    }
    const entry = drawerEntry;
    if (!entry) return null;
    const name = entry.code.display;

    if (drawer.kind === "status" && drawer.step === "end") {
      const choice = endDateChoice(
        entry,
        drawer.status,
        controller.rememberedEndDate(entry.id)
      );
      return (
        <>
          <DrawerHead
            title={choice.title}
            description={choice.description}
            backLabel={
              drawer.from === "dates" ? "Back to dates" : "Back to status"
            }
            onBack={() =>
              setDrawer(
                drawer.from === "dates"
                  ? { kind: "dates", id: entry.id }
                  : { kind: "status", id: entry.id, step: "list" }
              )
            }
          />
          <DrawerBody className="pt-0">
            <DatePresetList
              {...choice}
              onPick={(date) => {
                controller.setStatus(entry.id, drawer.status, date);
                closeDrawer();
              }}
              onOther={() =>
                setDrawer({
                  kind: "calendar",
                  id: entry.id,
                  edge: "end",
                  status: drawer.status,
                  back: drawer,
                })
              }
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "status") {
      return (
        <>
          <DrawerHead title="Status" description={name} />
          <DrawerBody className={cn(drawerList, "pt-0")}>
            <OptionList
              grouped
              label="Status"
              value={entry.clinicalStatus}
              options={STATUS_OPTIONS.map((option, index) => ({
                value: option.value,
                label: (
                  <>
                    <Indicator variant="outlined" tone={option.indicatorTone} />
                    {option.label}
                  </>
                ),
                text: option.label,
                meaning: option.meaning,
                heading:
                  index === 0
                    ? "Ongoing"
                    : option.value === "inactive"
                      ? "Ended — next you’ll pick the date"
                      : undefined,
              }))}
              onSelect={(next) => {
                const status = next as ClinicalStatus;
                if (isEndedStatus(status)) {
                  setDrawer({
                    kind: "status",
                    id: entry.id,
                    step: "end",
                    status,
                    from: "status",
                  });
                } else {
                  controller.setStatus(entry.id, status);
                  closeDrawer();
                }
              }}
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "dates") {
      const endStatus = isEndedStatus(entry.clinicalStatus)
        ? (entry.clinicalStatus as ClinicalStatus)
        : undefined;
      const rows = [
        {
          key: "onset",
          title: "Onset",
          value: formatLongDate(entry.onsetDate),
          detail: entry.existing
            ? "Recorded in an earlier encounter"
            : formatRelative(entry.onsetDate),
          locked: entry.existing,
          open: () => setDrawer({ kind: "onset", id: entry.id, from: "dates" }),
        },
        ...(endStatus
          ? [
              {
                key: "end",
                title: END_DATE_QUESTION[endStatus],
                value: entry.abatementDate
                  ? formatLongDate(entry.abatementDate)
                  : "Not set",
                detail:
                  issues.get(entry.id) ??
                  (entry.abatementDate
                    ? (lastedText(entry.onsetDate, entry.abatementDate) ?? "")
                    : ""),
                locked: false,
                open: () =>
                  setDrawer({
                    kind: "status",
                    id: entry.id,
                    step: "end",
                    status: endStatus,
                    from: "dates",
                  }),
              },
            ]
          : []),
      ];
      return (
        <>
          <DrawerHead
            title={
              <>
                <DatesLabel />
              </>
            }
            description={name}
          />
          <DrawerBody className="flex flex-col gap-2 pt-0">
            {rows.map((row) => (
              <Item
                key={row.key}
                asChild
                variant="outline"
                className="min-h-16 text-left"
              >
                <button
                  type="button"
                  disabled={row.locked}
                  onClick={row.open}
                  className="disabled:opacity-60"
                >
                  <ItemMedia>
                    <CalendarDays aria-hidden="true" className="size-5" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemDescription className="text-sm">
                      {row.title}
                    </ItemDescription>
                    <ItemTitle className="text-base">{row.value}</ItemTitle>
                    {row.detail && (
                      <ItemDescription
                        className={cn(
                          "text-sm",
                          row.key === "end" &&
                            issues.has(entry.id) &&
                            "text-destructive"
                        )}
                      >
                        {row.detail}
                      </ItemDescription>
                    )}
                  </ItemContent>
                  {row.locked ? (
                    <Lock
                      aria-hidden="true"
                      className="text-muted-foreground size-4"
                    />
                  ) : (
                    <ChevronRight
                      aria-hidden="true"
                      className="text-muted-foreground size-5"
                    />
                  )}
                </button>
              </Item>
            ))}
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "calendar") {
      const status = drawer.status;
      const end = status
        ? entry.clinicalStatus === status
          ? entry.abatementDate
          : controller.rememberedEndDate(entry.id)
        : undefined;
      return (
        <>
          <DrawerHead
            title={status ? <DatesLabel /> : "Onset date"}
            description={name}
            backLabel="Back to quick picks"
            onBack={() => setDrawer(drawer.back)}
          />
          <DateRangePanel
            onset={entry.onsetDate}
            end={end}
            endLabel={status ? END_DATE_QUESTION[status] : undefined}
            onsetLocked={entry.existing}
            initialEdge={drawer.edge}
            onApply={(range) => {
              if (range.onset !== entry.onsetDate) {
                controller.setOnset(entry.id, range.onset);
              }
              if (status && range.end) {
                controller.setStatus(entry.id, status, range.end);
              } else {
                controller.announce(`Onset ${formatLongDate(range.onset)}`);
              }
              closeDrawer();
            }}
          />
        </>
      );
    }

    if (drawer.kind === "onset") {
      const choice = onsetChoice(entry);
      return (
        <>
          <DrawerHead
            title={choice.title}
            description={name}
            backLabel="Back to dates"
            onBack={
              drawer.from === "dates"
                ? () => setDrawer({ kind: "dates", id: entry.id })
                : undefined
            }
          />
          <DrawerBody className="pt-0">
            <DatePresetList
              {...choice}
              onPick={(date) => {
                controller.setOnset(entry.id, date);
                controller.announce(`Onset ${formatLongDate(date)}`);
                closeDrawer();
              }}
              onOther={() =>
                setDrawer({
                  kind: "calendar",
                  id: entry.id,
                  edge: "onset",
                  status: isEndedStatus(entry.clinicalStatus)
                    ? entry.clinicalStatus
                    : undefined,
                  back: drawer,
                })
              }
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "verification") {
      return (
        <>
          <DrawerHead title="Verification" description={name} />
          <DrawerBody className={cn(drawerList, "pt-0")}>
            <OptionList
              grouped
              label="Verification"
              value={entry.verificationStatus}
              options={verificationOptionsFor(entry).map((option) => ({
                value: option.value,
                label: option.label,
                meaning: option.meaning,
                destructive: option.destructive,
                separatorBefore: option.destructive,
              }))}
              onSelect={(next) => {
                controller.setVerification(
                  entry.id,
                  next as VerificationStatus
                );
                closeDrawer();
              }}
            />
          </DrawerBody>
        </>
      );
    }

    if (drawer.kind === "site") {
      const selected = entry.bodySites.map((site) => site.code);
      const search = siteQuery.trim().toLowerCase();
      const byCode = new Map(bodySiteOptions.map((site) => [site.code, site]));
      const matches = (site: Coding) => matchesWords(site.display, search);
      // A tick moves the site up into Selected straight away.
      const pinned = entry.bodySites
        .map((site) => byCode.get(site.code) ?? site)
        .filter(matches);
      const rest = bodySiteOptions.filter(
        (site) => !selected.includes(site.code) && matches(site)
      );
      const toggle = (site: Coding, checked: boolean) =>
        controller.update(entry.id, {
          bodySites: checked
            ? [...entry.bodySites, site]
            : entry.bodySites.filter((s) => s.code !== site.code),
        });
      const renderSites = (heading: string, sites: Coding[]) =>
        sites.length > 0 && (
          <div role="group" aria-label={heading} className={drawerListGroup}>
            <p aria-hidden="true" className={popoverListLabel}>
              {heading}
            </p>
            {sites.map((site) => (
              <Item
                key={site.code}
                asChild
                size="sm"
                className="active:bg-muted min-h-12 flex-nowrap px-2"
              >
                <label>
                  <Checkbox
                    checked={selected.includes(site.code)}
                    onCheckedChange={(checked) => toggle(site, !!checked)}
                  />
                  <span className="text-base">{site.display}</span>
                </label>
              </Item>
            ))}
          </div>
        );
      return (
        <>
          <DrawerHead title="Body site" description="Select all that apply" />
          <div className={popoverListHeader}>
            <Input
              type="search"
              className="h-12 text-base md:text-base"
              placeholder="Search body site"
              aria-label="Search body site"
              value={siteQuery}
              onChange={(event) => setSiteQuery(event.target.value)}
            />
          </div>
          <DrawerBody className={cn(drawerList, "py-0")}>
            {renderSites("Selected", pinned)}
            {renderSites(pinned.length ? "All sites" : "Sites", rest)}
            {!pinned.length && !rest.length && (
              <p className="text-muted-foreground py-6 text-center text-sm">
                No body sites match.
              </p>
            )}
          </DrawerBody>
          {/* Same order as the desktop footer: count, Done, Clear. Touch-sized. */}
          <DrawerFooter className="flex-row items-center gap-2 border-t">
            <span
              role="status"
              className="text-muted-foreground min-w-0 flex-1 truncate px-1 text-sm"
            >
              {selected.length} selected
            </span>
            <Button
              type="button"
              size="lg"
              className="order-last"
              onClick={closeDrawer}
            >
              Done
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              focusableWhenDisabled
              disabled={selected.length === 0}
              className="text-muted-foreground no-underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
              onClick={() => controller.update(entry.id, { bodySites: [] })}
            >
              Clear
            </Button>
          </DrawerFooter>
        </>
      );
    }

    return null;
  };

  // The date panel sizes to its content: six calendar weeks need more than the
  // fixed heights allow.
  const tallDrawer = drawer?.kind === "site" || drawer?.kind === "history";

  // One search per surface: pinned to the bottom, or taking over that surface.
  const renderSearch = (where: "list" | "card") => {
    const active = searchIn === where;
    return (
      <Command
        shouldFilter={false}
        loop
        label="Search diagnosis to add"
        className={cn(
          "z-30 rounded-none! px-3 pt-2",
          active
            ? "bg-card motion-safe:animate-in motion-safe:fade-in-0 absolute inset-0 motion-safe:duration-150"
            : "bg-background size-auto shrink-0 border-t pb-[calc(0.5rem+env(safe-area-inset-bottom))]",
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
        <div className="flex items-center gap-2">
          {/* The add field, as care_fe's: a primary border on the page's
              background. */}
          <div className="**:data-[slot=input-group]:border-primary **:data-[slot=input-group]:bg-background min-w-0 flex-1 **:data-[slot=command-input-wrapper]:px-0">
            <CommandInput
              ref={where === "list" ? listSearchRef : undefined}
              // The card's search opens from "Add another", ready to type.
              autoFocus={where === "card"}
              data-search={where}
              aria-label="Search diagnosis to add"
              placeholder={
                count ? "Add another diagnosis" : "Search diagnosis to add"
              }
              enterKeyHint="search"
              className="text-base md:text-base"
              value={query}
              onValueChange={(next) => {
                setQuery(next);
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
          </div>
          {active && (
            <Button
              type="button"
              variant="ghost"
              className="text-primary px-2 text-base font-semibold no-underline"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => closeSearch(true)}
            >
              Cancel
            </Button>
          )}
          {!active && where === "list" && history.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              aria-label="Diagnosis history"
              aria-haspopup="dialog"
              onClick={() => openDrawer({ kind: "history" })}
            >
              <History aria-hidden="true" data-icon="inline-start" />
              History
            </Button>
          )}
        </div>
        {active && (
          <CommandList className="-mx-1 max-h-none min-h-0 flex-1 px-1 pb-4">
            {groups.past.length > 0 && (
              <CommandGroup
                className={SEARCH_GROUP_CLASS}
                heading={
                  search ? "Past diagnoses" : "Past diagnoses for this patient"
                }
              >
                {groups.past.map((entry) => (
                  <SearchResult
                    key={`h-${entry.id}`}
                    value={`h:${entry.code.code}`}
                    coding={entry.code}
                    query={search}
                    sub={historyStatusText(entry)}
                    inList={listed.has(entry.code.code)}
                    onSelect={() => pickHistory(entry)}
                  />
                ))}
              </CommandGroup>
            )}
            {groups.sections.map(
              (section) =>
                section.items.length > 0 && (
                  <CommandGroup
                    key={section.heading}
                    heading={section.heading}
                    className={SEARCH_GROUP_CLASS}
                  >
                    {section.items.map((coding) => (
                      <SearchResult
                        key={coding.code}
                        value={`c:${coding.code}`}
                        coding={coding}
                        query={search}
                        inList={listed.has(coding.code)}
                        onSelect={() => pickCoding(coding)}
                        starred={favourites.has(coding.code)}
                        onToggleStar={() => favourites.toggle(coding)}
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
                {search
                  ? loading
                    ? "Searching…"
                    : "No matches. Try another name or ICD-10 code."
                  : "Type a diagnosis name or ICD-10 code."}
              </p>
            )}
          </CommandList>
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

  const renderCard = (entry: DiagnosisEntry, index: number) => {
    const eie = isEnteredInError(entry);
    const status = entry.clinicalStatus
      ? STATUS_BY_VALUE.get(entry.clinicalStatus)
      : undefined;
    const issue = issues.get(entry.id);
    const verification = VERIFICATION_BY_VALUE.get(entry.verificationStatus);
    const severityLabelId = `${baseId}-severity-${entry.id}`;
    const sites = entry.bodySites.map((site) => shortSiteLabel(site.display));
    const onset = formatLongDate(entry.onsetDate);
    const onsetPreset = entry.existing
      ? undefined
      : onsetPresets().find((preset) => preset.value === entry.onsetDate);
    const endStatus =
      !eie && isEndedStatus(entry.clinicalStatus)
        ? (entry.clinicalStatus as ClinicalStatus)
        : undefined;

    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          inert={searchIn === "card"}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="@container border-b px-2 pb-1">
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="me-auto min-w-0 shrink"
                onClick={closeCard}
              >
                <ChevronLeft aria-hidden="true" data-icon="inline-start" />
                <span className="truncate">All diagnoses</span>
              </Button>
              {/* On the narrowest phones the arrows stay; the count goes. */}
              <span className="text-muted-foreground px-1 text-sm whitespace-nowrap tabular-nums @max-xs:hidden">
                {index + 1} of {value.length}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="no-underline"
                aria-label="Previous diagnosis"
                disabled={index === 0}
                onClick={() => openCard(value[index - 1].id)}
              >
                <ChevronUp aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="no-underline"
                aria-label="Next diagnosis"
                disabled={index === value.length - 1}
                onClick={() => openCard(value[index + 1].id)}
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
                      id={`${baseId}-actions-${entry.id}`}
                      className="no-underline"
                      // A saved diagnosis already marked has nothing left to
                      // do here: Verification undoes the mark.
                      disabled={!!entry.saved && eie}
                      aria-label={`Actions for ${entry.code.display}`}
                    />
                  }
                >
                  <MoreHorizontal aria-hidden="true" />
                </DropdownMenuTrigger>
                {/* One action: a saved diagnosis is marked entered in error,
                    one added in this encounter is removed (its toast offers
                    Undo). */}
                <DropdownMenuContent align="end" className="w-auto min-w-48">
                  {entry.saved ? (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() =>
                        controller.setVerification(entry.id, "entered-in-error")
                      }
                    >
                      <Ban aria-hidden="true" />
                      Mark as entered in error
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => controller.remove(entry.id)}
                    >
                      <Trash2 aria-hidden="true" />
                      Remove diagnosis
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div
            key={`${entry.id}-${swap}`}
            className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6 motion-safe:duration-300"
          >
            <div className="mb-3 flex flex-col items-start gap-1.5">
              <h3
                ref={cardTitleRef}
                id={titleId}
                tabIndex={-1}
                className={cn(
                  "text-lg leading-snug font-bold outline-none",
                  eie && "text-muted-foreground line-through"
                )}
              >
                {entry.code.display}
              </h3>
              {eie && <Badge variant="destructive">Entered in error</Badge>}
            </div>

            <SettingRow
              id={`${baseId}-site-${entry.id}`}
              label="Body site"
              value={
                sites.length ? (
                  `${sites.slice(0, 2).join(", ")}${sites.length > 2 ? ` +${sites.length - 2}` : ""}`
                ) : (
                  <span className="text-placeholder-foreground font-normal">
                    Add body site
                  </span>
                )
              }
              ariaLabel={`Body site: ${entry.bodySites.map((site) => site.display).join(", ") || "none"}. Change`}
              onClick={() => openDrawer({ kind: "site", id: entry.id })}
            />
            <SettingRow
              id={`${baseId}-status-${entry.id}`}
              label="Status"
              disabled={eie}
              value={
                eie ? (
                  "—"
                ) : (
                  <span className="inline-flex items-center gap-2">
                    {status && (
                      <Indicator
                        variant="outlined"
                        tone={status.indicatorTone}
                      />
                    )}
                    {status?.label ?? "Select"}
                  </span>
                )
              }
              sub={eie ? "Cleared: entered in error" : undefined}
              onClick={() =>
                openDrawer({ kind: "status", id: entry.id, step: "list" })
              }
            />
            <SettingRow
              id={`${baseId}-dates-${entry.id}`}
              label={<DatesLabel />}
              value={
                endStatus ? (
                  <>
                    {formatShortDate(entry.onsetDate)}
                    <DateArrow className="mx-1 align-middle" />
                    {entry.abatementDate ? (
                      formatShortDate(entry.abatementDate)
                    ) : (
                      <span className="text-placeholder-foreground">end?</span>
                    )}
                  </>
                ) : onsetPreset ? (
                  // A quick pick reads as picked: "1 week ago · 1 Dec".
                  `${onsetPreset.label} · ${formatShortDate(entry.onsetDate)}`
                ) : (
                  onset
                )
              }
              sub={
                issue ??
                (endStatus
                  ? entry.abatementDate
                    ? lastedText(entry.onsetDate, entry.abatementDate)
                    : undefined
                  : entry.existing
                    ? "Recorded in an earlier encounter"
                    : onsetPreset
                      ? undefined
                      : formatRelative(entry.onsetDate))
              }
              subError={!!issue}
              locked={entry.existing && !endStatus}
              ariaLabel={[
                `Onset ${onset}`,
                entry.existing ? "recorded in an earlier encounter" : "",
                endStatus
                  ? entry.abatementDate
                    ? `${END_DATE_QUESTION[endStatus].toLowerCase()} ${formatLongDate(entry.abatementDate)}`
                    : "end date not set"
                  : "",
                issue ??
                  (entry.abatementDate
                    ? (lastedText(
                        entry.onsetDate,
                        entry.abatementDate
                      )?.toLowerCase() ?? "")
                    : ""),
                entry.existing && !endStatus ? "" : "Change",
              ]
                .filter(Boolean)
                .join(", ")}
              onClick={() =>
                openDrawer(
                  endStatus
                    ? { kind: "dates", id: entry.id }
                    : { kind: "onset", id: entry.id }
                )
              }
            />
            <div className="flex flex-col gap-2 border-t px-1 pt-3 pb-4">
              <span
                id={severityLabelId}
                className="text-muted-foreground text-sm"
              >
                Severity
              </span>
              {/* RadioGroup "Grid Layout", three across. The dot sits above
                  the label: beside it, "Moderate" needs ~102px per card and
                  a 360px phone gives 100. Stacked, it fits down to 320px. */}
              <RadioGroup
                aria-labelledby={severityLabelId}
                disabled={eie}
                className="grid-cols-3 gap-2"
                value={entry.severity ?? null}
                onValueChange={(next) =>
                  controller.setSeverity(entry.id, next as Severity)
                }
              >
                {SEVERITY_OPTIONS.map((option) => {
                  const optionId = `${severityLabelId}-${option.value}`;
                  return (
                    <FieldLabel key={option.value} htmlFor={optionId}>
                      <Field
                        orientation="horizontal"
                        data-disabled={eie}
                        className="flex-col items-start"
                      >
                        <RadioGroupItem value={option.value} id={optionId} />
                        {option.label}
                      </Field>
                    </FieldLabel>
                  );
                })}
              </RadioGroup>
            </div>
            <SettingRow
              id={`${baseId}-verification-${entry.id}`}
              label="Verification"
              value={
                <span
                  className={cn(
                    verification?.destructive && "text-destructive"
                  )}
                >
                  {verification?.label}
                </span>
              }
              onClick={() => openDrawer({ kind: "verification", id: entry.id })}
            />
            <div className="border-t px-1 pt-3">
              <Label
                htmlFor={`${baseId}-note-${entry.id}`}
                className="text-muted-foreground mb-1.5 text-sm font-normal"
              >
                Note
              </Label>
              <Textarea
                id={`${baseId}-note-${entry.id}`}
                className="min-h-21 text-base md:text-base"
                placeholder="Add note"
                value={entry.note ?? ""}
                onChange={(event) =>
                  controller.update(entry.id, {
                    note: event.target.value || undefined,
                  })
                }
              />
            </div>
          </div>
        </div>
        {/* Add another opens the card's search over the card; Done goes back
            to the list, where the rows this card changed flash. */}
        <div
          inert={searchIn === "card"}
          className="bg-background grid shrink-0 grid-cols-2 gap-2 border-t px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          <Button
            type="button"
            variant="outline"
            size="xl"
            onClick={() => setSearchIn("card")}
          >
            <Plus aria-hidden="true" data-icon="inline-start" />
            Add another
          </Button>
          <Button type="button" size="xl" onClick={closeCard}>
            Done
          </Button>
        </div>
        {searchIn === "card" && renderSearch("card")}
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
                  <Stethoscope aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No diagnoses yet</EmptyTitle>
                <EmptyDescription>
                  Search below to add one.
                  {required && " At least one is required."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div
                role="list"
                aria-label="Diagnoses"
                className="bg-card overflow-hidden rounded-2xl border shadow-xs"
              >
                {value.map((entry, index) => (
                  <div role="listitem" key={entry.id}>
                    {index > 0 && (
                      <Separator className="ms-11 data-horizontal:w-auto" />
                    )}
                    <MobileRow
                      id={rowId(entry.id)}
                      entry={entry}
                      index={index}
                      issue={issues.get(entry.id)}
                      flash={flashIds.has(entry.id)}
                      onOpen={() => openCard(entry.id)}
                    />
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground mt-2 px-1 text-sm">
                Tap a diagnosis to edit it.
              </p>
            </>
          )}
        </div>

        {renderSearch("list")}
      </div>

      {!cardOpen && pickerDrawer}

      {/* The focused diagnosis: a full-height Drawer over the whole screen. */}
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
      <div className="sr-only" role="status" aria-live="polite">
        {favourites.announcement}
      </div>
    </div>
  );
}

function SearchResult({
  value,
  coding,
  query,
  sub,
  inList,
  onSelect,
  starred,
  onToggleStar,
}: {
  value: string;
  coding: Coding;
  query: string;
  sub?: string;
  inList: boolean;
  onSelect: () => void;
  starred?: boolean;
  /** Shows a star button beside the result. */
  onToggleStar?: () => void;
}) {
  const item = (
    <CommandItem
      value={value}
      onSelect={onSelect}
      className={cn(
        "h-auto min-h-12 gap-2 rounded-sm px-2 py-1.5 md:h-auto [&>svg:last-child]:hidden",
        onToggleStar && "pe-13"
      )}
    >
      {/* Names only: the code adds noise here. */}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base">
          <Highlight text={coding.display} query={query} />
        </span>
        {sub && <span className="text-muted-foreground text-sm">{sub}</span>}
      </span>
      {inList && (
        <Badge variant="neutral" size="sm">
          Already added
        </Badge>
      )}
    </CommandItem>
  );
  if (!onToggleStar) return item;
  return (
    <div className="relative">
      {item}
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={`${starred ? "Remove" : "Add"} ${coding.display} ${starred ? "from" : "to"} favourites`}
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
