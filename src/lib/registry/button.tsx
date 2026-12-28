import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadialSpinner, Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type ComponentDoc } from "@/lib/types";
import {
  BadgeCheck,
  CheckIcon,
  ChevronRight,
  Download,
  EllipsisVertical,
  Eye,
  FilterX,
  Mail,
  Pencil,
  Plus,
  Printer,
  RefreshCwIcon,
  Trash2,
  Users,
  X,
} from "lucide-react";

type AsyncButtonState = "idle" | "loading" | "success" | "error";

const BTN_SPRING = { type: "spring" as const, duration: 0.3, bounce: 0 };
const BTN_FADE_UP = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
  transition: { ...BTN_SPRING, exit: { duration: 0 } },
};
const BTN_FADE_DOWN = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 6 },
  transition: BTN_SPRING,
};
const BTN_SNAP_IN = {
  initial: { opacity: 1, y: 0 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: BTN_SPRING,
};

type AsyncButtonProps = Omit<React.ComponentProps<typeof Button>, "onClick"> & {
  onClick: () => Promise<void>;
  idleContent: React.ReactNode;
  successContent?: React.ReactNode;
  errorContent?: React.ReactNode;
  disableOnSuccess?: boolean;
};

function AsyncButton({
  onClick,
  idleContent,
  successContent,
  errorContent,
  disableOnSuccess = true,
  variant: variantProp = "default",
  ...props
}: AsyncButtonProps) {
  const [state, setState] = React.useState<AsyncButtonState>("idle");
  const isLoading = state === "loading";
  const isSuccess = state === "success";
  const isError = state === "error";

  async function handleClick() {
    if (isLoading) return;
    setState("loading");
    try {
      await onClick();
      setState("success");
    } catch {
      setState("error");
    }
  }

  const variant = isError ? "destructive" : variantProp;

  return React.createElement(
    Button,
    {
      ...props,
      variant,
      disabled: (disableOnSuccess && isSuccess) || props.disabled,
      onClick: handleClick,
      className:
        "overflow-hidden" +
        (isLoading ? " pointer-events-none" : "") +
        (props.className ? " " + props.className : ""),
    },
    React.createElement(
      "span",
      {
        className:
          "grid *:col-start-1 *:row-start-1 *:flex *:items-center *:justify-center *:gap-1.5",
      },
      // Invisible sizers for every state → width = max(idle, success, error)
      React.createElement(
        "span",
        { className: "invisible", "aria-hidden": "true" },
        idleContent
      ),
      successContent
        ? React.createElement(
            "span",
            { className: "invisible", "aria-hidden": "true" },
            successContent
          )
        : null,
      errorContent
        ? React.createElement(
            "span",
            { className: "invisible", "aria-hidden": "true" },
            errorContent
          )
        : null,
      React.createElement(
        AnimatePresence,
        { mode: "popLayout", initial: false },
        isLoading
          ? React.createElement(
              motion.span,
              { key: "loading", ...BTN_SNAP_IN },
              React.createElement(RadialSpinner, {
                ["data-icon"]: "inline-start",
                className: "text-inherit",
              } as any)
            )
          : isSuccess && successContent
            ? React.createElement(
                motion.span,
                { key: "success", ...BTN_FADE_DOWN },
                successContent
              )
            : isError && errorContent
              ? React.createElement(
                  motion.span,
                  { key: "error", ...BTN_FADE_DOWN },
                  errorContent
                )
              : React.createElement(
                  motion.span,
                  { key: "idle", ...BTN_FADE_UP },
                  idleContent
                )
      )
    )
  );
}

function AsyncButtonDemo() {
  const [resetKey, setResetKey] = React.useState(0);

  const saveAction = () => new Promise<void>((r) => setTimeout(r, 1500));
  const failAction = () =>
    new Promise<void>((_, reject) =>
      setTimeout(() => reject(new Error("fail")), 1500)
    );

  return React.createElement(
    "div",
    { className: "flex flex-col items-center gap-6" },
    React.createElement(
      "div",
      {
        key: resetKey,
        className: "flex flex-wrap gap-12 justify-center items-end",
      },
      // Success demo
      React.createElement(
        "div",
        { className: "flex flex-col items-center gap-3" },
        React.createElement(AsyncButton, {
          onClick: saveAction,
          idleContent: React.createElement(
            React.Fragment,
            null,
            React.createElement(CheckIcon, {
              ["data-icon"]: "inline-start",
            } as any),
            "Save Changes"
          ),
          successContent: React.createElement(
            React.Fragment,
            null,
            React.createElement(BadgeCheck, {
              ["data-icon"]: "inline-start",
            } as any),
            "Saved"
          ),
        }),
        React.createElement(
          "span",
          { className: "text-xs text-muted-foreground" },
          "→ success"
        )
      ),
      // Error demo
      React.createElement(
        "div",
        { className: "flex flex-col items-center gap-3" },
        React.createElement(AsyncButton, {
          onClick: failAction,
          disableOnSuccess: false,
          idleContent: React.createElement(
            React.Fragment,
            null,
            React.createElement(CheckIcon, {
              ["data-icon"]: "inline-start",
            } as any),
            "Update Changes"
          ),
          errorContent: React.createElement(
            React.Fragment,
            null,
            React.createElement(RefreshCwIcon, {
              ["data-icon"]: "inline-start",
            } as any),
            "Retry"
          ),
        }),
        React.createElement(
          "span",
          { className: "text-xs text-muted-foreground" },
          "→ error / retry"
        )
      )
    ),
    React.createElement(
      "button",
      {
        className:
          "text-xs text-muted-foreground underline underline-offset-2 cursor-pointer",
        onClick: () => setResetKey((k) => k + 1),
      },
      "Reset"
    )
  );
}

// Stands in for a router link (e.g. TanStack Router's <Link>) that takes `to`
// and builds the href itself.
function RouterLinkDemo({
  to,
  ...props
}: { to: string } & React.ComponentProps<"a">) {
  return React.createElement("a", { ...props, href: to });
}

// ---------------------------------------------------------------------------
// Usage guideline previews
// ---------------------------------------------------------------------------

const noop = () => {};

/** An icon-only ghost button with an aria-label and a Tooltip with the same text. */
function GuideIconAction({
  label,
  icon,
}: {
  label: string;
  icon: React.ReactNode;
}) {
  return React.createElement(
    Tooltip,
    {},
    React.createElement(
      TooltipTrigger,
      { asChild: true },
      React.createElement(
        Button,
        {
          variant: "ghost",
          size: "icon-sm",
          "aria-label": label,
          onClick: noop,
        },
        icon
      )
    ),
    React.createElement(TooltipContent, {}, label)
  );
}

/** A ghost ⋮ button that opens a menu, with an aria-label and a matching Tooltip. */
function GuideMoreMenu({ label, items }: { label: string; items: string[] }) {
  return React.createElement(
    DropdownMenu,
    {},
    React.createElement(
      Tooltip,
      {},
      React.createElement(
        TooltipTrigger,
        {
          render: React.createElement(DropdownMenuTrigger, {
            render: React.createElement(Button, {
              variant: "ghost",
              size: "icon-sm",
              "aria-label": label,
            }),
          }),
        },
        React.createElement(EllipsisVertical, {})
      ),
      React.createElement(TooltipContent, {}, label)
    ),
    React.createElement(
      DropdownMenuContent,
      { align: "end" },
      ...items.map((item) =>
        React.createElement(
          DropdownMenuItem,
          { key: item, onClick: noop },
          item
        )
      )
    )
  );
}

/** A labelled cell in the hierarchy preview. */
function GuideVariantCell({
  variant,
  role,
  children,
}: {
  variant: string;
  role: string;
  children?: React.ReactNode;
}) {
  return React.createElement(
    "div",
    { className: "flex flex-col items-center gap-2 text-center" },
    children,
    React.createElement(
      "p",
      { className: "text-xs text-muted-foreground" },
      React.createElement(
        "code",
        { className: "font-mono text-foreground" },
        variant
      ),
      React.createElement("br", {}),
      role
    )
  );
}

function GuideHierarchyPreview() {
  return React.createElement(
    TooltipProvider,
    {},
    React.createElement(
      "div",
      {
        className:
          "grid w-full grid-cols-2 items-end gap-x-4 gap-y-6 sm:grid-cols-4",
      },
      React.createElement(
        GuideVariantCell,
        { variant: "default", role: "Primary" },
        React.createElement(Button, { onClick: noop }, "Save vitals")
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "secondary", role: "Secondary (brand)" },
        React.createElement(
          Button,
          { variant: "secondary", onClick: noop },
          "Save draft"
        )
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "outline", role: "Secondary (neutral)" },
        React.createElement(
          Button,
          { variant: "outline", onClick: noop },
          "Cancel"
        )
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "tertiary", role: "Low emphasis" },
        React.createElement(
          Button,
          { variant: "tertiary", onClick: noop },
          "Clear filters"
        )
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "ghost", role: "Quiet / icon" },
        React.createElement(GuideIconAction, {
          label: "Print summary",
          icon: React.createElement(Printer, {}),
        })
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "link", role: "Navigation" },
        React.createElement(
          "a",
          { href: "#card", className: buttonVariants({ variant: "link" }) },
          "Open Card docs"
        )
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "destructive", role: "Destructive trigger" },
        React.createElement(
          Button,
          { variant: "destructive", onClick: noop },
          "Delete encounter"
        )
      ),
      React.createElement(
        GuideVariantCell,
        { variant: "destructive-solid", role: "Destructive confirm" },
        React.createElement(
          Button,
          { variant: "destructive-solid", onClick: noop },
          "Delete encounter"
        )
      )
    )
  );
}

function GuideDialogFooterPreview() {
  return React.createElement(
    Card,
    { className: "w-full max-w-md" },
    React.createElement(
      CardHeader,
      {},
      React.createElement(CardTitle, {}, "Edit allergy"),
      React.createElement(
        CardDescription,
        {},
        "Penicillin · Severe · Recorded 12 Mar"
      )
    ),
    React.createElement(
      CardFooter,
      { className: "justify-end gap-2" },
      React.createElement(
        Button,
        { variant: "outline", onClick: noop },
        "Cancel"
      ),
      React.createElement(Button, { onClick: noop }, "Save allergy")
    )
  );
}

function GuideFormFooterPreview() {
  return React.createElement(
    Card,
    { className: "w-full max-w-md" },
    React.createElement(
      CardHeader,
      {},
      React.createElement(CardTitle, {}, "Record vitals")
    ),
    React.createElement(
      CardContent,
      {},
      React.createElement(
        FieldGroup,
        {},
        React.createElement(
          Field,
          {},
          React.createElement(
            FieldLabel,
            { htmlFor: "button-guide-bp" },
            "Blood pressure"
          ),
          React.createElement(Input, {
            id: "button-guide-bp",
            placeholder: "120/80",
          })
        ),
        React.createElement(
          Field,
          {},
          React.createElement(
            FieldLabel,
            { htmlFor: "button-guide-pulse" },
            "Pulse"
          ),
          React.createElement(Input, {
            id: "button-guide-pulse",
            placeholder: "72",
          })
        )
      )
    ),
    React.createElement(
      CardFooter,
      { className: "gap-2" },
      React.createElement(Button, { onClick: noop }, "Save vitals"),
      React.createElement(
        Button,
        { variant: "outline", onClick: noop },
        "Cancel"
      )
    )
  );
}

function GuideDraftFormPreview() {
  return React.createElement(
    Card,
    { className: "w-full max-w-lg" },
    React.createElement(
      CardHeader,
      {},
      React.createElement(CardTitle, {}, "Refer to cardiology")
    ),
    React.createElement(
      CardContent,
      {},
      React.createElement(
        Field,
        {},
        React.createElement(
          FieldLabel,
          { htmlFor: "button-guide-reason" },
          "Reason for referral"
        ),
        React.createElement(Input, {
          id: "button-guide-reason",
          placeholder: "Chest pain on exertion",
        })
      )
    ),
    React.createElement(
      CardFooter,
      { className: "flex-wrap justify-end gap-2" },
      React.createElement(
        Button,
        { variant: "outline", onClick: noop },
        "Cancel"
      ),
      React.createElement(
        Button,
        { variant: "secondary", onClick: noop },
        "Save draft"
      ),
      React.createElement(Button, { onClick: noop }, "Submit referral")
    )
  );
}

function GuidePageHeaderPreview() {
  return React.createElement(
    "div",
    { className: "flex w-full flex-wrap items-center justify-between gap-4" },
    React.createElement(
      "p",
      { className: "text-lg font-semibold" },
      "Patients"
    ),
    React.createElement(
      "div",
      { className: "flex gap-2" },
      React.createElement(
        Button,
        { variant: "outline", onClick: noop },
        React.createElement(Download, { "data-icon": "inline-start" } as any),
        "Export list"
      ),
      React.createElement(
        Button,
        { onClick: noop },
        React.createElement(Plus, { "data-icon": "inline-start" } as any),
        "Add patient"
      )
    )
  );
}

const GUIDE_PATIENTS = [
  { name: "Asha Nair", ward: "Ward 3, bed 12" },
  { name: "Ravi Menon", ward: "Ward 5, bed 4" },
];

function GuideTableRowPreview() {
  return React.createElement(
    TooltipProvider,
    {},
    React.createElement(
      Table,
      {},
      React.createElement(
        TableHeader,
        {},
        React.createElement(
          TableRow,
          {},
          React.createElement(TableHead, {}, "Patient"),
          React.createElement(TableHead, {}, "Location"),
          React.createElement(TableHead, { className: "text-right" }, "Actions")
        )
      ),
      React.createElement(
        TableBody,
        {},
        ...GUIDE_PATIENTS.map((patient) =>
          React.createElement(
            TableRow,
            { key: patient.name },
            React.createElement(TableCell, {}, patient.name),
            React.createElement(TableCell, {}, patient.ward),
            React.createElement(
              TableCell,
              { className: "text-right" },
              React.createElement(
                "div",
                { className: "flex justify-end gap-1" },
                React.createElement(GuideIconAction, {
                  label: `View ${patient.name}`,
                  icon: React.createElement(Eye, {}),
                }),
                React.createElement(GuideIconAction, {
                  label: `Edit ${patient.name}`,
                  icon: React.createElement(Pencil, {}),
                })
              )
            )
          )
        )
      )
    )
  );
}

function GuideCardActionsPreview() {
  return React.createElement(
    TooltipProvider,
    {},
    React.createElement(
      Card,
      { className: "w-full max-w-md" },
      React.createElement(
        CardHeader,
        {},
        React.createElement(CardTitle, {}, "Vitals"),
        React.createElement(CardDescription, {}, "Last recorded 2 hours ago"),
        React.createElement(
          CardAction,
          { className: "flex gap-1" },
          React.createElement(
            Button,
            { variant: "secondary", onClick: noop },
            "Add vitals"
          ),
          React.createElement(GuideMoreMenu, {
            label: "More vitals actions",
            items: ["Edit vitals", "Print vitals"],
          })
        )
      ),
      React.createElement(
        CardContent,
        { className: "text-sm" },
        "BP 120/80 · Pulse 72 · SpO₂ 98%"
      )
    )
  );
}

function GuideEmptyStatePreview() {
  return React.createElement(
    Empty,
    {},
    React.createElement(
      EmptyHeader,
      {},
      React.createElement(
        EmptyMedia,
        { variant: "icon" },
        React.createElement(Users, {})
      ),
      React.createElement(EmptyTitle, {}, "No patients yet"),
      React.createElement(
        EmptyDescription,
        {},
        "Register a patient to start their record."
      )
    ),
    React.createElement(
      EmptyContent,
      {},
      React.createElement(
        Button,
        { onClick: noop },
        React.createElement(Plus, { "data-icon": "inline-start" } as any),
        "Register patient"
      )
    )
  );
}

function GuideDestructivePreview() {
  return React.createElement(
    AlertDialog,
    {},
    React.createElement(
      AlertDialogTrigger,
      { asChild: true },
      React.createElement(
        Button,
        { variant: "destructive" },
        React.createElement(Trash2, { "data-icon": "inline-start" } as any),
        "Delete encounter"
      )
    ),
    React.createElement(
      AlertDialogContent,
      {},
      React.createElement(
        AlertDialogHeader,
        {},
        React.createElement(AlertDialogTitle, {}, "Delete this encounter?"),
        React.createElement(
          AlertDialogDescription,
          {},
          "This permanently deletes the encounter and its notes. You can't undo this."
        )
      ),
      React.createElement(
        AlertDialogFooter,
        {},
        React.createElement(AlertDialogCancel, {}, "Keep encounter"),
        React.createElement(
          AlertDialogAction,
          { variant: "destructive-solid", onClick: noop },
          "Delete encounter"
        )
      )
    )
  );
}

function GuideGhostPreview() {
  return React.createElement(
    TooltipProvider,
    {},
    React.createElement(
      "div",
      { className: "flex flex-wrap items-center gap-6" },
      React.createElement(
        "div",
        {
          role: "toolbar",
          "aria-label": "Patient list actions",
          className: "flex gap-1",
        },
        React.createElement(GuideIconAction, {
          label: "Refresh list",
          icon: React.createElement(RefreshCwIcon, {}),
        }),
        React.createElement(GuideIconAction, {
          label: "Print list",
          icon: React.createElement(Printer, {}),
        }),
        React.createElement(GuideIconAction, {
          label: "Download list",
          icon: React.createElement(Download, {}),
        })
      ),
      React.createElement(
        Button,
        { variant: "tertiary", onClick: noop },
        React.createElement(FilterX, { "data-icon": "inline-start" } as any),
        "Clear filters"
      )
    )
  );
}

function GuideLoadingPreview() {
  return React.createElement(
    Button,
    { disabled: true, focusableWhenDisabled: true },
    React.createElement(Spinner, { "data-icon": "inline-start" } as any),
    "Saving prescription"
  );
}

/**
 * One do/don't pair. The "don't" side is a picture of bad practice: hidden
 * from assistive technology and inert, so it can't be focused or clicked.
 * Its caption stays outside, so it is still read and seen.
 */
function GuideDoDont({
  doCaption,
  dontCaption,
  good,
  bad,
}: {
  doCaption: string;
  dontCaption: string;
  good: React.ReactNode;
  bad: React.ReactNode;
}) {
  const panel =
    "flex min-h-24 flex-wrap items-center justify-center gap-2 rounded-lg border border-border bg-background p-4";
  return React.createElement(
    "div",
    { className: "grid w-full gap-4 sm:grid-cols-2" },
    React.createElement(
      "figure",
      { className: "flex flex-col gap-2" },
      React.createElement("div", { className: panel }, good),
      React.createElement(
        "figcaption",
        { className: "flex items-start gap-2 text-sm" },
        React.createElement(
          Badge,
          { variant: "success" },
          React.createElement(CheckIcon, {}),
          "Do"
        ),
        doCaption
      )
    ),
    React.createElement(
      "figure",
      { className: "flex flex-col gap-2" },
      React.createElement(
        "div",
        { className: panel, "aria-hidden": true, inert: true },
        bad
      ),
      React.createElement(
        "figcaption",
        { className: "flex items-start gap-2 text-sm" },
        React.createElement(
          Badge,
          { variant: "destructive" },
          React.createElement(X, {}),
          "Don't"
        ),
        dontCaption
      )
    )
  );
}

function GuideDoDontPreview() {
  return React.createElement(
    TooltipProvider,
    {},
    React.createElement(
      "div",
      { className: "flex w-full flex-col gap-8" },
      React.createElement(GuideDoDont, {
        doCaption: "One primary per region.",
        dontCaption: "Two primaries compete for attention.",
        good: [
          React.createElement(
            Button,
            { key: "a", variant: "outline", onClick: noop },
            "Export list"
          ),
          React.createElement(
            Button,
            { key: "b", onClick: noop },
            "Add patient"
          ),
        ],
        bad: [
          React.createElement(Button, { key: "a" }, "Export list"),
          React.createElement(Button, { key: "b" }, "Add patient"),
        ],
      }),
      React.createElement(GuideDoDont, {
        doCaption: "Cancel is an outline button.",
        dontCaption: "Cancel is never the primary.",
        good: [
          React.createElement(
            Button,
            { key: "a", variant: "outline", onClick: noop },
            "Cancel"
          ),
          React.createElement(
            Button,
            { key: "b", onClick: noop },
            "Save allergy"
          ),
        ],
        bad: [
          React.createElement(Button, { key: "a" }, "Cancel"),
          React.createElement(
            Button,
            { key: "b", variant: "outline" },
            "Save allergy"
          ),
        ],
      }),
      React.createElement(GuideDoDont, {
        doCaption: "A minor text action is tertiary.",
        dontCaption: "Link is for navigation, never for an action.",
        good: React.createElement(
          Button,
          { variant: "tertiary", onClick: noop },
          "Clear filters"
        ),
        bad: React.createElement(Button, { variant: "link" }, "Clear filters"),
      }),
      React.createElement(GuideDoDont, {
        doCaption: "Destructive-solid confirms inside a dialog.",
        dontCaption: "Destructive-solid sits on a page with no confirm step.",
        good: React.createElement(
          "div",
          { className: "flex w-full flex-col gap-3" },
          React.createElement(
            "p",
            { className: "text-sm font-semibold" },
            "Delete this encounter?"
          ),
          React.createElement(
            "div",
            { className: "flex flex-wrap justify-end gap-2" },
            React.createElement(
              Button,
              { variant: "outline", onClick: noop },
              "Keep encounter"
            ),
            React.createElement(
              Button,
              { variant: "destructive-solid", onClick: noop },
              "Delete encounter"
            )
          )
        ),
        bad: [
          React.createElement(
            "p",
            { key: "a", className: "text-sm font-semibold" },
            "Encounter, 12 Mar"
          ),
          React.createElement(
            Button,
            { key: "b", variant: "destructive-solid" },
            "Delete encounter"
          ),
        ],
      }),
      React.createElement(GuideDoDont, {
        doCaption: "Icon-only ghost with a label and a tooltip.",
        dontCaption: "An underline makes a ghost button look like a link.",
        good: React.createElement(GuideIconAction, {
          label: "Print summary",
          icon: React.createElement(Printer, {}),
        }),
        bad: React.createElement(
          Button,
          { variant: "ghost", className: "underline underline-offset-4" },
          "Print summary"
        ),
      })
    )
  );
}

export const buttonDoc: ComponentDoc = {
  id: "button",
  name: "Button",
  description:
    "Displays a button or a component that looks like a button. Choose a variant by how important the action is: see Usage guidelines.",
  installation: {
    cli: "npx shadcn@latest add button",
    manual:
      "Copy and paste the button component source code into your project.",
  },
  usage: `import { Button } from "@/components/ui/button"

export function ButtonDemo() {
  return <Button>Click me</Button>
}`,
  preview: {
    code: `<div className="flex gap-8 flex-wrap">
  <Button>Default</Button>
  <Button variant="secondary">Secondary</Button>
  <Button variant="tertiary">Tertiary</Button>
  <Button variant="outline">Outline</Button>
  <Button variant="ghost">Ghost</Button>
  <Button variant="link">Link</Button>
  <Button variant="destructive">Destructive</Button>
  <Button variant="destructive-solid">Destructive Solid</Button>
</div>`,
    component: React.createElement(
      "div",
      { className: "flex gap-8 flex-wrap" },
      React.createElement(Button, {}, "Default"),
      React.createElement(Button, { variant: "secondary" }, "Secondary"),
      React.createElement(Button, { variant: "tertiary" }, "Tertiary"),
      React.createElement(Button, { variant: "outline" }, "Outline"),
      React.createElement(Button, { variant: "ghost" }, "Ghost"),
      React.createElement(Button, { variant: "link" }, "Link"),
      React.createElement(Button, { variant: "destructive" }, "Destructive"),
      React.createElement(
        Button,
        { variant: "destructive-solid" },
        "Destructive Solid"
      )
    ),
  },
  examples: [
    {
      heading: "Usage guidelines",
      name: "Hierarchy",
      description:
        "Pick the variant by how important the action is, not by what it does. The main action is obvious. Supporting actions are clear but quiet. Minor actions can be found, but stay out of the way.",
      items: [
        {
          title: "default · Primary",
          description:
            "The one main action: Save, Submit referral, Admit patient, Sign and lock. At most 1 per region.",
        },
        {
          title: "secondary · Brand secondary",
          description:
            "An alternative that still moves the task forward, like Save draft next to Submit referral. 1–2 per region.",
        },
        {
          title: "outline · Neutral secondary",
          description:
            "The everyday supporting action: Cancel, Back, Edit, Filter, Export, Print. A few per region. If you need more than 3, move the rest into a ⋮ menu.",
        },
        {
          title: "tertiary · Low emphasis",
          description:
            "Minor actions that still look like a button: Clear filters, Show more, Add another row, Reset. Never the main action or a submit.",
        },
        {
          title: "ghost · Quiet / icon",
          description:
            "Icon-only or repeated actions in toolbars and rows: close, ⋮, row actions. Any number, each with an aria-label and a Tooltip.",
        },
        {
          title: "link · Navigation",
          description:
            "Goes to a page, record or URL: View patient, Open report, View all. Never saves, deletes, submits or opens a dialog.",
        },
        {
          title: "destructive · Destructive trigger",
          description:
            "Starts a destructive flow: opens a confirmation, or removes something that can be undone. 1 per region, kept apart from the primary.",
        },
        {
          title: "destructive-solid · Destructive confirm",
          description:
            "Only the final, irreversible step, inside an AlertDialog. 1 per dialog.",
        },
      ],
      code: `<Button>Save vitals</Button>
<Button variant="secondary">Save draft</Button>
<Button variant="outline">Cancel</Button>
<Button variant="tertiary">Clear filters</Button>
<Button variant="ghost" size="icon-sm" aria-label="Print summary">
  <Printer />
</Button>
<a href="/docs/card" className={buttonVariants({ variant: "link" })}>
  Open Card docs
</a>
<Button variant="destructive">Delete encounter</Button>
<Button variant="destructive-solid">Delete encounter</Button>`,
      preview: React.createElement(GuideHierarchyPreview, {}),
    },
    {
      name: "Choosing a variant",
      description: "Ask these questions in order and stop at the first match.",
      items: [
        {
          title: "1. Does it navigate without changing data?",
          description:
            "Use link, or a link styled with buttonVariants(). See Links vs buttons.",
        },
        {
          title:
            "2. Does it delete, discontinue, revoke or cancel something clinical or permanent?",
          description:
            "Use destructive when it opens a confirmation or the removal can be undone. Use destructive-solid for the final confirm inside an AlertDialog.",
        },
        {
          title: "3. Is it the main action of this region?",
          description: "Use default.",
        },
        {
          title:
            "4. Is it an alternative that also completes or advances the task?",
          description: "Use secondary.",
        },
        {
          title: "5. Is it an ordinary supporting action?",
          description: "Use outline.",
        },
        {
          title:
            "6. Is it a minor action that should still look like a button?",
          description: "Use tertiary.",
        },
        {
          title: "7. Is it icon-only, or repeated in every row or toolbar?",
          description: "Use ghost, with an aria-label.",
        },
        {
          title: "8. Unsure?",
          description: "Use outline.",
        },
      ],
    },
    {
      name: "One primary per region",
      description:
        "A region is a page header, a dialog, a form, a card or a sheet. In a dialog, sheet or wizard footer, the primary sits furthest right.",
      items: [
        {
          title: "One default per region",
          description:
            "Each region has at most one default button. Everything else is quieter.",
        },
        {
          title: "Cancel, Back and Close are never default",
          description:
            "They are escapes, not the main action. Use outline, never default or secondary.",
        },
        {
          title: "At most 3 visible actions",
          description:
            "Put the rest in a ⋮ menu (DropdownMenu). In a group, make the non-primary buttons all outline or all tertiary.",
        },
      ],
      code: `<DialogFooter>
  <Button variant="outline">Cancel</Button>
  <Button>Save allergy</Button>
</DialogFooter>`,
      preview: React.createElement(GuideDialogFooterPreview, {}),
    },
    {
      name: "Common patterns",
      description:
        "Copy these. Space buttons 8px apart (gap-2). On mobile, stack them full width with the primary on top.",
      items: [
        {
          title: "Form footer",
          description:
            "default Save · outline Cancel, left-aligned with the fields.",
        },
        {
          title: "Form with a draft",
          description:
            "outline Cancel · secondary Save draft · default Submit [thing].",
        },
        {
          title: "Dialog",
          description: "outline Cancel · default [Verb object].",
        },
        {
          title: "Destructive confirm",
          description:
            "outline Keep / Cancel · destructive-solid Delete [thing].",
        },
        {
          title: "Delete in a page or card",
          description: "destructive, which opens the confirm dialog.",
        },
        {
          title: "Page header",
          description: "outline Export / Print · default Add [thing].",
        },
        {
          title: "Table row",
          description: "ghost icons, or one ghost ⋮ menu.",
        },
        {
          title: "Card",
          description: "outline (or secondary) + ghost ⋮.",
        },
        {
          title: "Filters and toolbars",
          description: "tertiary text actions · ghost icon actions.",
        },
        {
          title: "Empty state",
          description: "default [the one action that fixes it].",
        },
      ],
    },
    {
      name: "Form footer",
      description:
        "At the end of a form in a page: default first, then outline Cancel, left-aligned with the fields.",
      code: `<form>
  <FieldGroup>{/* fields */}</FieldGroup>
  <div className="flex gap-2">
    <Button type="submit">Save vitals</Button>
    <Button variant="outline">Cancel</Button>
  </div>
</form>`,
      preview: React.createElement(GuideFormFooterPreview, {}),
    },
    {
      name: "Form with a draft",
      description:
        "Save draft is secondary: it advances the task, but it isn't the main action.",
      code: `<div className="flex justify-end gap-2">
  <Button variant="outline">Cancel</Button>
  <Button variant="secondary">Save draft</Button>
  <Button type="submit">Submit referral</Button>
</div>`,
      preview: React.createElement(GuideDraftFormPreview, {}),
    },
    {
      name: "Page header",
      description: "One primary per page header, on the right.",
      code: `<header className="flex items-center justify-between">
  <h1>Patients</h1>
  <div className="flex gap-2">
    <Button variant="outline">
      <Download data-icon="inline-start" />
      Export list
    </Button>
    <Button>
      <Plus data-icon="inline-start" />
      Add patient
    </Button>
  </div>
</header>`,
      preview: React.createElement(GuidePageHeaderPreview, {}),
    },
    {
      name: "Table row actions",
      description:
        "Ghost icon buttons, each with an aria-label and a Tooltip with the same text. No text buttons repeated on every row.",
      code: `<TableCell className="text-right">
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon-sm" aria-label={\`View \${patient.name}\`}>
        <Eye />
      </Button>
    </TooltipTrigger>
    <TooltipContent>View {patient.name}</TooltipContent>
  </Tooltip>
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon-sm" aria-label={\`Edit \${patient.name}\`}>
        <Pencil />
      </Button>
    </TooltipTrigger>
    <TooltipContent>Edit {patient.name}</TooltipContent>
  </Tooltip>
</TableCell>`,
      preview: React.createElement(GuideTableRowPreview, {}),
    },
    {
      name: "Card actions",
      description:
        "At most one secondary or outline button, plus a ghost ⋮ menu for the rest.",
      code: `<Card>
  <CardHeader>
    <CardTitle>Vitals</CardTitle>
    <CardDescription>Last recorded 2 hours ago</CardDescription>
    <CardAction className="flex gap-1">
      <Button variant="secondary">Add vitals</Button>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label="More vitals actions" />}
              />
            }
          >
            <EllipsisVertical />
          </TooltipTrigger>
          <TooltipContent>More vitals actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>Edit vitals</DropdownMenuItem>
          <DropdownMenuItem>Print vitals</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </CardAction>
  </CardHeader>
  <CardContent>BP 120/80 · Pulse 72 · SpO₂ 98%</CardContent>
</Card>`,
      preview: React.createElement(GuideCardActionsPreview, {}),
    },
    {
      name: "Empty state",
      description: "One default button: the one action that fixes it.",
      code: `<Empty>
  <EmptyHeader>
    <EmptyMedia variant="icon">
      <Users />
    </EmptyMedia>
    <EmptyTitle>No patients yet</EmptyTitle>
    <EmptyDescription>Register a patient to start their record.</EmptyDescription>
  </EmptyHeader>
  <EmptyContent>
    <Button>
      <Plus data-icon="inline-start" />
      Register patient
    </Button>
  </EmptyContent>
</Empty>`,
      preview: React.createElement(GuideEmptyStatePreview, {}),
    },
    {
      name: "Destructive actions",
      description:
        "A destructive button opens the confirmation. The final, irreversible step is destructive-solid, inside an AlertDialog.",
      items: [
        {
          title: "Match the friction to the risk",
          description:
            "Can be undone: act immediately and show an Undo toast. Permanent: a destructive button, then an AlertDialog, then destructive-solid. High clinical risk, like deleting a record or voiding a signed note: also make the user type the patient's or record's name to confirm.",
        },
        {
          title: "Say what is lost",
          description:
            "Label the confirm with exactly what is lost: Delete encounter, Discontinue medication. Never Confirm, Yes or OK.",
        },
        {
          title: "Never put default next to destructive-solid",
          description:
            "Pair destructive-solid with an outline Cancel or Keep [thing].",
        },
        {
          title: "Keep destructive apart from the primary",
          description:
            "Put it on the opposite side of the footer or in a Danger zone section, never next to Save.",
        },
      ],
      code: `<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive">
      <Trash2 data-icon="inline-start" />
      Delete encounter
    </Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete this encounter?</AlertDialogTitle>
      <AlertDialogDescription>
        This permanently deletes the encounter and its notes. You can't undo this.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Keep encounter</AlertDialogCancel>
      <AlertDialogAction variant="destructive-solid">
        Delete encounter
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>`,
      preview: React.createElement(GuideDestructivePreview, {}),
    },
    {
      name: "Links vs buttons",
      description:
        "Buttons do things, links go places. To make a link look like a button, style the link itself with buttonVariants().",
      items: [
        {
          title: "Buttons do things, links go places",
          description:
            "An action is a Button, which renders a native <button>. Navigation is a real link: an <a> or a router Link.",
        },
        {
          title: "Don't render links through <Button>",
          description:
            "Base UI's Button adds button semantics to whatever it renders. Put buttonVariants() on the link element instead.",
        },
        {
          title: "link is never an onClick action",
          description:
            "Anything that saves, deletes, submits or opens a dialog is a button, not a link.",
        },
        {
          title: "nativeButton={false}",
          description:
            "Only when you render a non-link element, for example a <div> with complex children, that still needs button behaviour.",
        },
      ],
      code: `import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@/components/ui/button"

// Navigation that looks like a button
<Link to="/patients/new" className={buttonVariants({ variant: "outline" })}>
  Register patient
</Link>

// Navigation that looks like a link
<Link to={\`/patients/\${id}\`} className={buttonVariants({ variant: "link" })}>
  View patient
</Link>

// A plain anchor works the same way
<a href="/reports/42" className={buttonVariants({ variant: "link" })}>
  Open report
</a>`,
    },
    {
      name: "Underlines",
      description: "An underline means navigation, so only link has one.",
      items: [
        {
          title: "Only link is underlined, always",
          description:
            "Link colour is about 2.6:1 against body text, under the 3:1 WCAG needs, so the underline is the cue that doesn't rely on colour (WCAG 1.4.1). On hover, the underline moves closer to the text.",
        },
        {
          title: "No other variant is underlined",
          description:
            "A ghost button shows it's a button through its icon, its context and its hover background. The other variants use their fill or border.",
        },
        {
          title: "Never add underline to a Button",
          description:
            "Don't add underline or decoration classes to any Button, and don't remove the underline from link.",
        },
      ],
    },
    {
      name: "Ghost buttons",
      description:
        "Ghost has no container until hover. Use it for icon-only actions and for actions repeated in toolbars and rows. A standalone text action is tertiary.",
      items: [
        {
          title: "How people recognise a ghost button",
          description:
            "Its icon, where it sits, the background on hover and press, the focus ring and the tooltip. Never an underline. Touch screens have no hover, so the icon and context must be enough at rest.",
        },
        {
          title: "Text-only ghost",
          description:
            "Give it an icon, or put it in a group of actions: a toolbar, a list of actions, or next to other buttons. Otherwise use tertiary or outline.",
        },
        {
          title: "Label every icon-only ghost",
          description:
            "Give it an aria-label and a Tooltip with the same text.",
        },
      ],
      code: `<div role="toolbar" aria-label="Patient list actions" className="flex gap-1">
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon-sm" aria-label="Refresh list">
        <RefreshCwIcon />
      </Button>
    </TooltipTrigger>
    <TooltipContent>Refresh list</TooltipContent>
  </Tooltip>
  {/* Print list, Download list */}
</div>

<Button variant="tertiary">
  <FilterX data-icon="inline-start" />
  Clear filters
</Button>`,
      preview: React.createElement(GuideGhostPreview, {}),
    },
    {
      name: "Surfaces",
      description: "Where a Button sits changes how well it stands out.",
      items: [
        {
          title: "On muted surfaces, prefer outline",
          description:
            "The tertiary fill and the ghost hover use the same muted grey as bg-muted surfaces, such as table headers, sidebars and muted panels, so they blend in there. Use outline on those surfaces.",
        },
      ],
    },
    {
      name: "Loading and disabled",
      description:
        "Keep the button where it is and keep focus on it. For a button that shows loading, success and error, see Button States below.",
      items: [
        {
          title: "Loading keeps the label",
          description:
            'Keep the label, add a Spinner with data-icon="inline-start", and set disabled plus focusableWhenDisabled, so focus stays on the button. Point aria-labelledby at the changing text, and keep the width the same.',
        },
        {
          title: "Avoid silently disabled submit buttons",
          description:
            "Keep the button enabled and show what's missing when it's clicked, with inline validation. Never leave a form's only submit button silently disabled.",
        },
        {
          title: "If a button must be disabled, say why",
          description:
            "Use focusableWhenDisabled, which sets aria-disabled, and show the reason next to the button or in a tooltip.",
        },
      ],
      code: `<Button disabled focusableWhenDisabled>
  <Spinner data-icon="inline-start" />
  Saving prescription
</Button>`,
      preview: React.createElement(GuideLoadingPreview, {}),
    },
    {
      name: "Accessibility checklist",
      description: "Check every Button against this list.",
      items: [
        {
          title: "Label icon-only buttons",
          description:
            "Every icon-only button has an aria-label, and a Tooltip with the same text.",
        },
        {
          title: "Verb + object labels",
          description:
            "Discontinue Amoxicillin, Discharge patient, Save prescription. Never Submit, OK or Yes on their own.",
        },
        {
          title: "Touch targets",
          description:
            "Keep the default size for primary actions: 48px on mobile and 40px on desktop, for bedside, tablet and gloved use. Use xs and sm only in dense desktop tables and toolbars.",
        },
        {
          title: "Never recolour a Button",
          description:
            "No bg-*, text-* or outline-* classes, and no green Approve or orange Warn buttons. Colour-blind and high-contrast themes only work when you use variants.",
        },
        {
          title: "Colour is never the only signal",
          description:
            "Every level has a cue that isn't colour: a fill, a border, an underline or an icon.",
        },
        {
          title: "Keep the focus ring",
          description: "Never remove or recolour it.",
        },
      ],
    },
    {
      name: "Do and don't",
      description:
        "The Don't examples are pictures of bad practice. They can't be focused or clicked.",
      code: `// Do: one primary per region
<Button variant="outline">Export list</Button>
<Button>Add patient</Button>

// Do: Cancel is an outline button
<Button variant="outline">Cancel</Button>
<Button>Save allergy</Button>

// Do: a minor text action is tertiary
<Button variant="tertiary">Clear filters</Button>

// Do: destructive-solid confirms inside an AlertDialog
<AlertDialogFooter>
  <AlertDialogCancel>Keep encounter</AlertDialogCancel>
  <AlertDialogAction variant="destructive-solid">Delete encounter</AlertDialogAction>
</AlertDialogFooter>

// Do: icon-only ghost with an aria-label and a Tooltip
<Tooltip>
  <TooltipTrigger asChild>
    <Button variant="ghost" size="icon-sm" aria-label="Print summary">
      <Printer />
    </Button>
  </TooltipTrigger>
  <TooltipContent>Print summary</TooltipContent>
</Tooltip>`,
      preview: React.createElement(GuideDoDontPreview, {}),
    },
    {
      heading: "Examples",
      name: "Sizes",
      description:
        "Icons use 16px for default and sm, 14px for xs, and 20px for lg and xl. Default buttons retain 48px mobile and 40px desktop touch targets.",
      code: `<div className="flex gap-2 items-center flex-wrap">
  <Button size="xs">Extra Small</Button>
  <Button size="sm">Small</Button>
  <Button>Default</Button>
  <Button size="lg">Large</Button>
  <Button size="xl">Extra Large</Button>
</div>`,
      preview: React.createElement(
        "div",
        { className: "flex gap-2 items-center flex-wrap" },
        React.createElement(Button, { size: "xs" }, "Extra Small"),
        React.createElement(Button, { size: "sm" }, "Small"),
        React.createElement(Button, {}, "Default"),
        React.createElement(Button, { size: "lg" }, "Large"),
        React.createElement(Button, { size: "xl" }, "Extra Large")
      ),
    },
    {
      name: "With Icons",
      description:
        "Buttons with icons on the left or right side. Default buttons preserve the icon's own stroke width. Explicit size-* classes on an icon override its default size.",
      code: `import { Mail, Plus } from "lucide-react"

<div className="flex gap-2 flex-wrap">
  <Button>
    <Mail data-icon="inline-start" />
    Login with Email
  </Button>
  <Button variant="secondary">
    <Plus data-icon="inline-start" />
    Add Item
  </Button>
  <Button variant="outline">
    Continue
    <ChevronRight data-icon="inline-end" />
  </Button>
</div>`,
      preview: React.createElement(
        "div",
        { className: "flex gap-2 flex-wrap" },
        React.createElement(
          Button,
          {},
          React.createElement(Mail, { ["data-icon"]: "inline-start" } as any),
          "Login with Email"
        ),
        React.createElement(
          Button,
          { variant: "secondary" },
          React.createElement(Plus, { ["data-icon"]: "inline-start" } as any),
          "Add Item"
        ),
        React.createElement(
          Button,
          { variant: "outline" },
          "Continue",
          React.createElement(ChevronRight, {
            ["data-icon"]: "inline-end",
          } as any)
        )
      ),
    },
    {
      name: "As Child",
      description:
        "Supported for existing code: asChild renders the child element with the button's styles. For new navigation, put buttonVariants() on the link element instead. See Links vs buttons.",
      code: `import Link from "next/link"
import { Button } from "@/components/ui/button"

export function ButtonAsChild() {
  return (
    <Button asChild>
      <Link href="/login">Login</Link>
    </Button>
  )
}`,
      preview: React.createElement(
        Button,
        { asChild: true },
        React.createElement("a", { href: "#" }, "Login")
      ),
    },
    {
      name: "As Router Link",
      description:
        'Supported for existing code: a child with an href or a to prop renders with role="link", and router links such as TanStack Router\'s <Link to> build the href themselves. For new navigation, put buttonVariants() on the router Link instead. See Links vs buttons.',
      code: `import { Link } from "@tanstack/react-router"
import { Button } from "@/components/ui/button"

export function ButtonAsRouterLink() {
  return (
    <Button asChild>
      <Link to="/login">Login</Link>
    </Button>
  )
}`,
      preview: React.createElement(
        Button,
        { asChild: true },
        React.createElement(RouterLinkDemo, { to: "#" }, "Login")
      ),
    },
    {
      name: "All Variants with Icons",
      description: "All button variants with icons across all sizes.",
      code: `import { Mail } from "lucide-react"

<div className="space-y-4">
  {/* Extra Small */}
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Extra Small (xs)</p>
    <div className="flex gap-2 flex-wrap">
      <Button size="xs">
        <Mail data-icon="inline-start" />
        Default
      </Button>
      <Button size="xs" variant="secondary">
        <Mail data-icon="inline-start" />
        Secondary
      </Button>
      <Button size="xs" variant="tertiary">
        <Mail data-icon="inline-start" />
        Tertiary
      </Button>
      <Button size="xs" variant="outline">
        <Mail data-icon="inline-start" />
        Outline
      </Button>
      <Button size="xs" variant="ghost">
        <Mail data-icon="inline-start" />
        Ghost
      </Button>
      <Button size="xs" variant="destructive">
        <Mail data-icon="inline-start" />
        Destructive
      </Button>
    </div>
  </div>

  {/* Small */}
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Small (sm)</p>
    <div className="flex gap-2 flex-wrap">
      <Button size="sm">
        <Mail data-icon="inline-start" />
        Default
      </Button>
      <Button size="sm" variant="secondary">
        <Mail data-icon="inline-start" />
        Secondary
      </Button>
      <Button size="sm" variant="tertiary">
        <Mail data-icon="inline-start" />
        Tertiary
      </Button>
      <Button size="sm" variant="outline">
        <Mail data-icon="inline-start" />
        Outline
      </Button>
      <Button size="sm" variant="ghost">
        <Mail data-icon="inline-start" />
        Ghost
      </Button>
      <Button size="sm" variant="destructive">
        <Mail data-icon="inline-start" />
        Destructive
      </Button>
    </div>
  </div>

  {/* Default */}
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Default</p>
    <div className="flex gap-2 flex-wrap">
      <Button>
        <Mail data-icon="inline-start" />
        Default
      </Button>
      <Button variant="secondary">
        <Mail data-icon="inline-start" />
        Secondary
      </Button>
      <Button variant="tertiary">
        <Mail data-icon="inline-start" />
        Tertiary
      </Button>
      <Button variant="outline">
        <Mail data-icon="inline-start" />
        Outline
      </Button>
      <Button variant="ghost">
        <Mail data-icon="inline-start" />
        Ghost
      </Button>
      <Button variant="destructive">
        <Mail data-icon="inline-start" />
        Destructive
      </Button>
    </div>
  </div>

  {/* Large */}
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Large (lg)</p>
    <div className="flex gap-2 flex-wrap">
      <Button size="lg">
        <Mail data-icon="inline-start" />
        Default
      </Button>
      <Button size="lg" variant="secondary">
        <Mail data-icon="inline-start" />
        Secondary
      </Button>
      <Button size="lg" variant="tertiary">
        <Mail data-icon="inline-start" />
        Tertiary
      </Button>
      <Button size="lg" variant="outline">
        <Mail data-icon="inline-start" />
        Outline
      </Button>
      <Button size="lg" variant="ghost">
        <Mail data-icon="inline-start" />
        Ghost
      </Button>
      <Button size="lg" variant="destructive">
        <Mail data-icon="inline-start" />
        Destructive
      </Button>
    </div>
  </div>

  {/* Extra Large */}
  <div className="space-y-2">
    <p className="text-xs font-medium text-muted-foreground">Extra Large (xl)</p>
    <div className="flex gap-2 flex-wrap">
      <Button size="xl">
        <Mail data-icon="inline-start" />
        Default
      </Button>
      <Button size="xl" variant="secondary">
        <Mail data-icon="inline-start" />
        Secondary
      </Button>
      <Button size="xl" variant="tertiary">
        <Mail data-icon="inline-start" />
        Tertiary
      </Button>
      <Button size="xl" variant="outline">
        <Mail data-icon="inline-start" />
        Outline
      </Button>
      <Button size="xl" variant="ghost">
        <Mail data-icon="inline-start" />
        Ghost
      </Button>
      <Button size="xl" variant="destructive">
        <Mail data-icon="inline-start" />
        Destructive
      </Button>
    </div>
  </div>
</div>`,
      preview: React.createElement(
        "div",
        { className: "space-y-4" },
        // Extra Small
        React.createElement(
          "div",
          { className: "space-y-2" },
          React.createElement(
            "p",
            { className: "text-xs font-medium text-muted-foreground" },
            "Extra Small (xs)"
          ),
          React.createElement(
            "div",
            { className: "flex gap-2 flex-wrap" },
            React.createElement(
              Button,
              { size: "xs" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Default"
            ),
            React.createElement(
              Button,
              { size: "xs", variant: "secondary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Secondary"
            ),
            React.createElement(
              Button,
              { size: "xs", variant: "tertiary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Tertiary"
            ),
            React.createElement(
              Button,
              { size: "xs", variant: "outline" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Outline"
            ),
            React.createElement(
              Button,
              { size: "xs", variant: "ghost" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Ghost"
            ),
            React.createElement(
              Button,
              { size: "xs", variant: "destructive" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Destructive"
            )
          )
        ),
        // Small
        React.createElement(
          "div",
          { className: "space-y-2" },
          React.createElement(
            "p",
            { className: "text-xs font-medium text-muted-foreground" },
            "Small (sm)"
          ),
          React.createElement(
            "div",
            { className: "flex gap-2 flex-wrap" },
            React.createElement(
              Button,
              { size: "sm" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Default"
            ),
            React.createElement(
              Button,
              { size: "sm", variant: "secondary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Secondary"
            ),
            React.createElement(
              Button,
              { size: "sm", variant: "tertiary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Tertiary"
            ),
            React.createElement(
              Button,
              { size: "sm", variant: "outline" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Outline"
            ),
            React.createElement(
              Button,
              { size: "sm", variant: "ghost" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Ghost"
            ),
            React.createElement(
              Button,
              { size: "sm", variant: "destructive" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Destructive"
            )
          )
        ),
        // Default
        React.createElement(
          "div",
          { className: "space-y-2" },
          React.createElement(
            "p",
            { className: "text-xs font-medium text-muted-foreground" },
            "Default"
          ),
          React.createElement(
            "div",
            { className: "flex gap-2 flex-wrap" },
            React.createElement(
              Button,
              {},
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Default"
            ),
            React.createElement(
              Button,
              { variant: "secondary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Secondary"
            ),
            React.createElement(
              Button,
              { variant: "tertiary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Tertiary"
            ),
            React.createElement(
              Button,
              { variant: "outline" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Outline"
            ),
            React.createElement(
              Button,
              { variant: "ghost" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Ghost"
            ),
            React.createElement(
              Button,
              { variant: "destructive" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Destructive"
            )
          )
        ),
        // Large
        React.createElement(
          "div",
          { className: "space-y-2" },
          React.createElement(
            "p",
            { className: "text-xs font-medium text-muted-foreground" },
            "Large (lg)"
          ),
          React.createElement(
            "div",
            { className: "flex gap-2 flex-wrap" },
            React.createElement(
              Button,
              { size: "lg" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Default"
            ),
            React.createElement(
              Button,
              { size: "lg", variant: "secondary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Secondary"
            ),
            React.createElement(
              Button,
              { size: "lg", variant: "tertiary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Tertiary"
            ),
            React.createElement(
              Button,
              { size: "lg", variant: "outline" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Outline"
            ),
            React.createElement(
              Button,
              { size: "lg", variant: "ghost" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Ghost"
            ),
            React.createElement(
              Button,
              { size: "lg", variant: "destructive" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Destructive"
            )
          )
        ),
        // Extra Large
        React.createElement(
          "div",
          { className: "space-y-2" },
          React.createElement(
            "p",
            { className: "text-xs font-medium text-muted-foreground" },
            "Extra Large (xl)"
          ),
          React.createElement(
            "div",
            { className: "flex gap-2 flex-wrap" },
            React.createElement(
              Button,
              { size: "xl" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Default"
            ),
            React.createElement(
              Button,
              { size: "xl", variant: "secondary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Secondary"
            ),
            React.createElement(
              Button,
              { size: "xl", variant: "tertiary" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Tertiary"
            ),
            React.createElement(
              Button,
              { size: "xl", variant: "outline" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Outline"
            ),
            React.createElement(
              Button,
              { size: "xl", variant: "ghost" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Ghost"
            ),
            React.createElement(
              Button,
              { size: "xl", variant: "destructive" },
              React.createElement(Mail, {
                ["data-icon"]: "inline-start",
              } as any),
              "Destructive"
            )
          )
        )
      ),
    },
    {
      name: "Spinner",
      description:
        'Render a <Spinner /> component inside the button to show a loading state. Remember to add the `data-icon="inline-start"` or `data-icon="inline-end"` attribute to the spinner for the correct spacing.',
      code: `import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function ButtonSpinner() {
  return (
    <div className="flex gap-2 flex-wrap">
      <Button disabled>
        <Spinner data-icon="inline-start" />
        Default
      </Button>
      <Button variant="secondary" disabled>
        <Spinner data-icon="inline-start" />
        Secondary
      </Button>
      <Button variant="tertiary" disabled>
        <Spinner data-icon="inline-start" />
        Tertiary
      </Button>
      <Button variant="outline" disabled>
        <Spinner data-icon="inline-start" />
        Outline
      </Button>
      <Button variant="ghost" disabled>
        <Spinner data-icon="inline-start" />
        Ghost
      </Button>
      <Button variant="destructive" disabled>
        <Spinner data-icon="inline-start" />
        Destructive
      </Button>
      <Button variant="destructive-solid" disabled>
        <Spinner data-icon="inline-start" />
        Destructive Solid
      </Button>
    </div>
  )
}`,
      preview: React.createElement(
        "div",
        { className: "flex gap-2 flex-wrap" },
        React.createElement(
          Button,
          { disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Default"
        ),
        React.createElement(
          Button,
          { variant: "secondary", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Secondary"
        ),
        React.createElement(
          Button,
          { variant: "tertiary", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Tertiary"
        ),
        React.createElement(
          Button,
          { variant: "outline", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Outline"
        ),
        React.createElement(
          Button,
          { variant: "ghost", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Ghost"
        ),
        React.createElement(
          Button,
          { variant: "destructive", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Destructive"
        ),
        React.createElement(
          Button,
          { variant: "destructive-solid", disabled: true },
          React.createElement(Spinner, {
            ["data-icon"]: "inline-start",
          } as any),
          "Destructive Solid"
        )
      ),
    },
    {
      name: "Icon Only",
      description:
        "Icons use 16px for icon and icon-sm, 14px for icon-xs, 20px for icon-lg, and 24px for icon-xl. Standard icon buttons retain 48px mobile and 40px desktop touch targets. Always include aria-label for accessibility.",
      code: `import { Trash2 } from "lucide-react"

<div className="flex gap-4 items-center flex-wrap">
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">xs / outline</span>
    <Button size="icon-xs" variant="outline" aria-label="Delete">
      <Trash2 />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">sm / secondary</span>
    <Button size="icon-sm" variant="secondary" aria-label="Delete">
      <Trash2 />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">default / default</span>
    <Button size="icon" aria-label="Delete">
      <Trash2 />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">lg / destructive</span>
    <Button size="icon-lg" variant="destructive" aria-label="Delete">
      <Trash2 />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">xl / ghost</span>
    <Button size="icon-xl" variant="ghost" aria-label="Delete">
      <Trash2 />
    </Button>
  </div>
</div>`,
      preview: React.createElement(
        "div",
        { className: "flex gap-4 items-center flex-wrap" },
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "xs / outline"
          ),
          React.createElement(
            Button,
            { size: "icon-xs", variant: "outline", "aria-label": "Delete" },
            React.createElement(Trash2)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "sm / secondary"
          ),
          React.createElement(
            Button,
            { size: "icon-sm", variant: "secondary", "aria-label": "Delete" },
            React.createElement(Trash2)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "default / default"
          ),
          React.createElement(
            Button,
            { size: "icon", "aria-label": "Delete" },
            React.createElement(Trash2)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "lg / destructive"
          ),
          React.createElement(
            Button,
            { size: "icon-lg", variant: "destructive", "aria-label": "Delete" },
            React.createElement(Trash2)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "xl / ghost"
          ),
          React.createElement(
            Button,
            { size: "icon-xl", variant: "ghost", "aria-label": "Delete" },
            React.createElement(Trash2)
          )
        )
      ),
    },
    {
      name: "Icon Only - Close",
      description:
        "Close button variations in different sizes and variants. Always include aria-label for accessibility.",
      code: `import { X } from "lucide-react"

<div className="flex gap-4 items-center flex-wrap">
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">xs / default</span>
    <Button size="icon-xs" aria-label="Close">
      <X />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">sm / secondary</span>
    <Button size="icon-sm" variant="secondary" aria-label="Close">
      <X />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">default / outline</span>
    <Button size="icon" variant="outline" aria-label="Close">
      <X />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">lg / ghost</span>
    <Button size="icon-lg" variant="ghost" aria-label="Close">
      <X />
    </Button>
  </div>
  <div className="flex flex-col items-center gap-2">
    <span className="text-xs text-muted-foreground">xl / destructive</span>
    <Button size="icon-xl" variant="destructive" aria-label="Close">
      <X />
    </Button>
  </div>
</div>`,
      preview: React.createElement(
        "div",
        { className: "flex gap-4 items-center flex-wrap" },
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "xs / default"
          ),
          React.createElement(
            Button,
            { size: "icon-xs", "aria-label": "Close" },
            React.createElement(X)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "sm / secondary"
          ),
          React.createElement(
            Button,
            { size: "icon-sm", variant: "secondary", "aria-label": "Close" },
            React.createElement(X)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "default / outline"
          ),
          React.createElement(
            Button,
            { size: "icon", variant: "outline", "aria-label": "Close" },
            React.createElement(X)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "lg / ghost"
          ),
          React.createElement(
            Button,
            { size: "icon-lg", variant: "ghost", "aria-label": "Close" },
            React.createElement(X)
          )
        ),
        React.createElement(
          "div",
          { className: "flex flex-col items-center gap-2" },
          React.createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            "xl / destructive"
          ),
          React.createElement(
            Button,
            { size: "icon-xl", variant: "destructive", "aria-label": "Close" },
            React.createElement(X)
          )
        )
      ),
    },
    {
      name: "Button States",
      description:
        "A generic AsyncButton that accepts a promise-returning onClick. Shows a RadialSpinner while loading, then animates to success or error content via AnimatePresence. Width stays stable using a CSS grid stack.",
      code: `import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { RadialSpinner } from "@/components/ui/spinner"

type AsyncButtonState = "idle" | "loading" | "success" | "error"

const SPRING = { type: "spring" as const, duration: 0.3, bounce: 0 }
const FADE_UP   = { initial: { opacity: 0, y:  6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { ...SPRING, exit: { duration: 0 } } }
const FADE_DOWN = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y:  6 }, transition: SPRING }
const SNAP_IN   = { initial: { opacity: 1, y:  0 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: SPRING }

type AsyncButtonProps = Omit<React.ComponentProps<typeof Button>, "onClick"> & {
  onClick: () => Promise<void>
  idleContent: React.ReactNode
  successContent?: React.ReactNode
  errorContent?: React.ReactNode
  disableOnSuccess?: boolean
}

function AsyncButton({
  onClick,
  idleContent,
  successContent,
  errorContent,
  disableOnSuccess = true,
  variant: variantProp = "default",
  ...props
}: AsyncButtonProps) {
  const [state, setState] = useState<AsyncButtonState>("idle")
  const isLoading = state === "loading"
  const isSuccess = state === "success"
  const isError   = state === "error"

  async function handleClick() {
    if (isLoading) return
    setState("loading")
    try {
      await onClick()
      setState("success")
    } catch {
      setState("error")
    }
  }

  const variant = isError ? "destructive" : variantProp

  return (
    <Button
      {...props}
      variant={variant}
      disabled={(disableOnSuccess && isSuccess) || props.disabled}
      onClick={handleClick}
      className={\`overflow-hidden\${isLoading ? " pointer-events-none" : ""}\${props.className ? " " + props.className : ""}\`}
    >
      {/* Grid stack: invisible sizer + animated content share one cell → stable width */}
      <span className="grid *:col-start-1 *:row-start-1 *:flex *:items-center *:justify-center *:gap-1.5">
        {/* Invisible sizers for every state → width = max(idle, success, error) */}
        <span className="invisible" aria-hidden="true">{idleContent}</span>
        {successContent && <span className="invisible" aria-hidden="true">{successContent}</span>}
        {errorContent && <span className="invisible" aria-hidden="true">{errorContent}</span>}
        <AnimatePresence mode="popLayout" initial={false}>
          {isLoading ? (
            <motion.span key="loading" {...SNAP_IN}>
              <RadialSpinner data-icon="inline-start" className="text-inherit" />
            </motion.span>
          ) : isSuccess && successContent ? (
            <motion.span key="success" {...FADE_DOWN}>{successContent}</motion.span>
          ) : isError && errorContent ? (
            <motion.span key="error" {...FADE_DOWN}>{errorContent}</motion.span>
          ) : (
            <motion.span key="idle" {...FADE_UP}>{idleContent}</motion.span>
          )}
        </AnimatePresence>
      </span>
    </Button>
  )
}

// Usage
function Demo() {
  return (
    <AsyncButton
      onClick={async () => {
        await fetch("/api/save", { method: "POST" })
      }}
      idleContent={<><SaveIcon data-icon="inline-start" /> Save</>}
      successContent={<><CheckIcon data-icon="inline-start" /> Saved</>}
      errorContent={<><RefreshCwIcon data-icon="inline-start" /> Retry</>}
    />
  )
}`,
      preview: React.createElement(AsyncButtonDemo, {}),
    },
  ],
  props: [
    {
      name: "variant",
      type: '"default" | "secondary" | "outline" | "tertiary" | "ghost" | "link" | "destructive" | "destructive-solid"',
      default: '"default"',
      description:
        "How important the action is: default is the one main action; secondary is a brand alternative that advances the task; outline is a neutral supporting action; tertiary is a minor action with a soft fill; ghost is an icon-only or repeated row or toolbar action; link is navigation only; destructive starts a destructive flow; destructive-solid is the final confirm inside an AlertDialog.",
    },
    {
      name: "size",
      type: '"default" | "xs" | "sm" | "lg" | "xl" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl"',
      default: '"default"',
      description:
        "Height and padding: default is 48px on mobile and 40px on desktop and suits primary actions, xs and sm are for dense desktop tables and toolbars only, and the icon sizes are square, for icon-only buttons.",
    },
    {
      name: "asChild",
      type: "boolean",
      default: "false",
      description:
        "Renders the child element with the button's props, and is supported for existing code, but new navigation should put buttonVariants() on the link element instead.",
    },
    {
      name: "render",
      type: "ReactElement | ((props, state) => ReactElement)",
      description:
        'Replaces the rendered element (Base UI), and a render target with an href or a to prop gets role="link".',
    },
    {
      name: "nativeButton",
      type: "boolean",
      default: "true, or false when rendering a non-button element",
      description:
        "Whether the rendered element is a native <button>; set it to false only when you render a non-link element, such as a <div>, that still needs button behaviour.",
    },
    {
      name: "disabled",
      type: "boolean",
      default: "false",
      description:
        "Disables the button, but prefer keeping it enabled and showing what's missing, and if you must disable it, explain why.",
    },
    {
      name: "focusableWhenDisabled",
      type: "boolean",
      default: "false",
      description:
        "Keeps a disabled button focusable and sets aria-disabled, so focus stays on it while it loads.",
    },
  ],
};
