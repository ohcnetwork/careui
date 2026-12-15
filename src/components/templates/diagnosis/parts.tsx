import { ArrowRight, History, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Indicator } from "@/components/ui/indicator";
import { cn } from "@/lib/utils";

import {
  type DiagnosisHistoryEntry,
  historyStatusText,
  splitMatch,
  STATUS_BY_VALUE,
} from "./model";

/** Bolds the part of `text` that matches the search. */
export function Highlight({
  text,
  query,
  prefixOnly = false,
}: {
  text: string;
  query: string;
  prefixOnly?: boolean;
}) {
  const parts = splitMatch(text, query, prefixOnly);
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts.before}
      <mark className="text-foreground bg-transparent font-bold">
        {parts.match}
      </mark>
      {parts.after}
    </>
  );
}

/** Past diagnoses with an Add button, or "Already added" once added. */
export function HistoryList({
  history,
  listedCodes,
  onAdd,
  touch = false,
}: {
  history: DiagnosisHistoryEntry[];
  listedCodes: Set<string>;
  onAdd: (entry: DiagnosisHistoryEntry) => void;
  touch?: boolean;
}) {
  if (!history.length) {
    return (
      <Empty className="p-6">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <History aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No past diagnoses</EmptyTitle>
          <EmptyDescription>
            Diagnoses from earlier encounters appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ItemGroup className="gap-2">
      {history.map((entry) => {
        const inList = listedCodes.has(entry.code.code);
        const status = entry.clinicalStatus
          ? STATUS_BY_VALUE.get(entry.clinicalStatus)
          : undefined;
        return (
          <Item
            key={entry.id}
            role="listitem"
            variant="outline"
            size="sm"
            className="flex-nowrap"
          >
            <ItemContent className="min-w-0">
              <ItemTitle className={cn("font-semibold", touch && "text-base")}>
                {entry.code.display}
              </ItemTitle>
              <ItemDescription className={cn(touch && "text-sm")}>
                <span className="font-mono text-xs">{entry.code.code}</span>
                {" · "}
                <span className="font-medium">
                  {status && (
                    <Indicator
                      variant="outlined"
                      tone={status.indicatorTone}
                      className="me-1 align-middle"
                    />
                  )}
                  {historyStatusText(entry)}
                </span>
              </ItemDescription>
              <ItemDescription className="text-xs">
                {entry.encounterLabel}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              {inList ? (
                <Badge variant="neutral" size={touch ? "md" : "sm"}>
                  Already added
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size={touch ? "default" : "sm"}
                  aria-label={`Add ${entry.code.display}`}
                  onClick={() => onAdd(entry)}
                >
                  <Plus aria-hidden="true" />
                  Add
                </Button>
              )}
            </ItemActions>
          </Item>
        );
      })}
    </ItemGroup>
  );
}

/** The arrow between two dates; read as "to". */
export function DateArrow({ className }: { className?: string }) {
  return (
    <>
      <ArrowRight
        aria-hidden="true"
        className={cn(
          "text-muted-foreground inline size-3.5 shrink-0",
          className
        )}
      />
      <span className="sr-only"> to </span>
    </>
  );
}

/** "Onset → end" with an icon arrow, read as "Onset to end". */
export function DatesLabel() {
  return (
    <span className="inline-flex items-center gap-1">
      Onset
      <DateArrow className="text-current" />
      end
    </span>
  );
}
