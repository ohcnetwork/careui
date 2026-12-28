import { useNavigation } from "@/contexts/navigation-context";
import { getComponentIds } from "@/lib/component-registry";
import {
  ATOMIC_LEVEL_DESCRIPTIONS,
  ATOMIC_LEVEL_LABELS,
  ATOMIC_LEVEL_ORDER,
  SCRIBE_COMPONENT_IDS,
  groupComponentIdsByLevel,
} from "@/lib/component-categories";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  PageTitle,
  Lead,
  SectionTitle,
  Muted,
} from "@/components/ui/typography";

// Component metadata for display
const componentMetadata: Record<
  string,
  { name: string; description: string; examples?: number }
> = {
  accordion: {
    name: "Accordion",
    description:
      "A vertically stacked set of interactive headings that reveal content.",
    examples: 1,
  },
  alert: {
    name: "Alert",
    description: "Displays a callout for user attention.",
    examples: 2,
  },
  "alert-dialog": {
    name: "Alert Dialog",
    description:
      "A modal dialog that interrupts the user with important content.",
    examples: 1,
  },
  "aspect-ratio": {
    name: "Aspect Ratio",
    description: "Displays content within a desired ratio.",
    examples: 1,
  },
  avatar: {
    name: "Avatar",
    description: "An image element with a fallback for representing the user.",
    examples: 3,
  },
  badge: {
    name: "Badge",
    description: "Displays a badge or a component that looks like a badge.",
    examples: 4,
  },
  breadcrumb: {
    name: "Breadcrumb",
    description:
      "Displays the path to the current resource using a hierarchy of links.",
    examples: 3,
  },
  button: {
    name: "Button",
    description: "Displays a button or a component that looks like a button.",
    examples: 7,
  },
  "button-group": {
    name: "Button Group",
    description: "A set of buttons grouped together.",
    examples: 2,
  },
  calendar: {
    name: "Calendar",
    description: "A date picker component with a calendar view.",
    examples: 2,
  },
  "date-picker": {
    name: "Date Picker",
    description: "A date picker with single, range, and input variants.",
    examples: 3,
  },
  "tree-select": {
    name: "Tree Select",
    description:
      "Search and select one or several options from a hierarchy, such as departments or locations.",
    examples: 3,
  },
  card: {
    name: "Card",
    description: "Displays a card with header, content, and footer.",
    examples: 3,
  },
  carousel: {
    name: "Carousel",
    description: "A carousel with motion and swipe built using Embla.",
    examples: 4,
  },
  chart: {
    name: "Chart",
    description: "Beautiful and customizable charts built using Recharts.",
    examples: 1,
  },
  checkbox: {
    name: "Checkbox",
    description:
      "A control that allows the user to toggle between checked and unchecked.",
    examples: 2,
  },
  collapsible: {
    name: "Collapsible",
    description: "An interactive component which expands/collapses a panel.",
    examples: 1,
  },
  command: {
    name: "Command",
    description: "Fast, composable, unstyled command menu for React.",
    examples: 2,
  },
  "context-menu": {
    name: "Context Menu",
    description: "Displays a menu to the user triggered by right-click.",
    examples: 1,
  },
  dialog: {
    name: "Dialog",
    description:
      "A window overlaid on either the primary window or another dialog.",
    examples: 2,
  },
  drawer: {
    name: "Drawer",
    description: "A drawer component for React, built on top of Vaul.",
    examples: 2,
  },
  "dropdown-menu": {
    name: "Dropdown Menu",
    description: "Displays a menu to the user triggered by a button.",
    examples: 3,
  },
  empty: {
    name: "Empty",
    description: "Displays an empty state when no data is available.",
    examples: 1,
  },
  field: {
    name: "Field",
    description:
      "A form field component with label, description, and error message support.",
    examples: 3,
  },
  input: {
    name: "Input",
    description:
      "A text input component for forms and user data entry with built-in styling and accessibility features.",
    examples: 2,
  },
  "hover-card": {
    name: "Hover Card",
    description:
      "For sighted users to preview content available behind a link.",
    examples: 1,
  },
  "input-group": {
    name: "Input Group",
    description: "Groups input fields with prefix and suffix elements.",
    examples: 3,
  },
  "tag-selector": {
    name: "Tag Selector",
    description:
      "Select multiple tags from a searchable dropdown and show them as badges.",
    examples: 0,
  },
  "input-otp": {
    name: "Input OTP",
    description:
      "Accessible one-time password component with copy paste functionality.",
    examples: 5,
  },
  item: {
    name: "Item",
    description: "A reusable item component for lists and menus.",
    examples: 1,
  },
  kbd: {
    name: "Kbd",
    description: "Displays keyboard shortcuts in a styled format.",
    examples: 2,
  },
  label: {
    name: "Label",
    description: "Renders an accessible label associated with controls.",
    examples: 1,
  },
  menubar: {
    name: "Menubar",
    description: "A visually persistent menu common in desktop applications.",
    examples: 1,
  },
  "navigation-menu": {
    name: "Navigation Menu",
    description: "A collection of links for navigating websites.",
    examples: 1,
  },
  pagination: {
    name: "Pagination",
    description: "Pagination with page navigation, next and previous links.",
    examples: 1,
  },
  popover: {
    name: "Popover",
    description: "Displays rich content in a portal, triggered by a button.",
    examples: 1,
  },
  progress: {
    name: "Progress",
    description:
      "Displays an indicator showing the completion progress of a task.",
    examples: 1,
  },
  questionnaire: {
    name: "Questionnaire",
    description:
      "A multi-step questionnaire with single-choice, multiple-choice, freeform, and skippable questions.",
    examples: 2,
  },
  "radio-group": {
    name: "Radio Group",
    description: "A set of checkable buttons where only one can be checked.",
    examples: 2,
  },
  resizable: {
    name: "Resizable",
    description:
      "Accessible resizable panel groups and layouts with keyboard support.",
    examples: 1,
  },
  "scroll-area": {
    name: "Scroll Area",
    description:
      "Augments native scroll functionality for custom, cross-browser styling.",
    examples: 1,
  },
  select: {
    name: "Select",
    description: "Displays a list of options for the user to pick from.",
    examples: 2,
  },
  separator: {
    name: "Separator",
    description: "Visually or semantically separates content.",
    examples: 1,
  },
  sheet: {
    name: "Sheet",
    description:
      "Extends the Dialog component to display content that complements the main content.",
    examples: 4,
  },
  sidebar: {
    name: "Sidebar",
    description: "A composable, themeable and customizable sidebar component.",
    examples: 1,
  },
  skeleton: {
    name: "Skeleton",
    description: "Use to show a placeholder while content is loading.",
    examples: 1,
  },
  slider: {
    name: "Slider",
    description:
      "An input where the user selects a value from within a given range.",
    examples: 1,
  },
  sonner: {
    name: "Sonner",
    description: "An opinionated toast component for React.",
    examples: 1,
  },
  spinner: {
    name: "Spinner",
    description: "A loading indicator component.",
    examples: 1,
  },
  "unicode-spinner": {
    name: "Unicode Spinner",
    description:
      "Braille-based Unicode spinner with multiple animation presets and zero dependencies.",
    examples: 1,
  },
  "pixel-spinner": {
    name: "Pixel Spinner",
    description:
      "Dot-matrix spinner rendered as a CSS 8×8 grid of discrete rounded dots.",
    examples: 1,
  },
  "matrix-spinner": {
    name: "Matrix Spinner",
    description:
      "SVG diamond-lattice matrix spinner with 50 named animation presets.",
    examples: 1,
  },
  switch: {
    name: "Switch",
    description:
      "A control that allows the user to toggle between checked and unchecked.",
    examples: 2,
  },
  table: {
    name: "Table",
    description: "A responsive table component.",
    examples: 1,
  },
  tabs: {
    name: "Tabs",
    description: "A set of layered sections of content—known as tab panels.",
    examples: 1,
  },
  textarea: {
    name: "Textarea",
    description:
      "Displays a form textarea or a component that looks like a textarea.",
    examples: 2,
  },
  toast: {
    name: "Toast",
    description: "A succinct message displayed temporarily to the user.",
    examples: 3,
  },
  toggle: {
    name: "Toggle",
    description: "A two-state button that can be either on or off.",
    examples: 4,
  },
  "toggle-group": {
    name: "Toggle Group",
    description: "A set of two-state buttons that can be toggled on or off.",
    examples: 3,
  },
  tooltip: {
    name: "Tooltip",
    description: "A popup that displays information related to an element.",
    examples: 1,
  },
  "tv-display": {
    name: "TV Display",
    description:
      "Composable digital signage layout for TVs (queue boards, room rosters).",
    examples: 1,
  },
  "shiny-button": {
    name: "Shiny Button",
    description: "Animated call-to-action with a rotating gradient border.",
    examples: 3,
  },
  "voice-waveform": {
    name: "Voice Waveform",
    description: "Animated equalizer for listening and recording states.",
    examples: 3,
  },
  "keyboard-shortcut": {
    name: "Keyboard Shortcut",
    description: "Key combinations rendered as joined keycaps.",
    examples: 2,
  },
  "stacked-grid": {
    name: "Stacked Grid",
    description: "Masonry-style layout with container-driven columns.",
    examples: 1,
  },
  "scribe-status-badge": {
    name: "Scribe Status Badge",
    description: "Badge for the lifecycle of an AI scribe job.",
    examples: 2,
  },
  "scribe-button": {
    name: "Scribe Button",
    description: "Voice-capture action button across the recording flow.",
    examples: 2,
  },
  "scribe-intro": {
    name: "Scribe Intro",
    description: "First-run card introducing the scribe.",
    examples: 1,
  },
  typography: {
    name: "Typography",
    description:
      "App-shell heading components (h1–h6) tuned for clinical UI density.",
    examples: 1,
  },
};

const componentsByLevel = groupComponentIdsByLevel(getComponentIds());

const overviewSections = [
  ...ATOMIC_LEVEL_ORDER.map((level) => ({
    key: level,
    label: ATOMIC_LEVEL_LABELS[level],
    description: ATOMIC_LEVEL_DESCRIPTIONS[level],
    componentIds: componentsByLevel[level],
  })),
  {
    key: "scribe",
    label: "Scribe",
    description:
      "Voice and AI-scribe components: capture buttons, status badges, waveforms and the supporting layout pieces.",
    componentIds: SCRIBE_COMPONENT_IDS,
  },
];

export function ComponentsOverview() {
  const { setActiveComponent } = useNavigation();

  const handleComponentClick = (componentId: string) => {
    setActiveComponent(componentId);
  };

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="space-y-8 p-4 md:p-12">
        {/* Header */}
        <div className="space-y-4">
          <PageTitle>Components</PageTitle>
          <Lead className="max-w-3xl">
            Beautiful UI components built with Tailwind CSS and React. An
            open-source collection of copy-and-paste components for quickly
            building care application UIs, organized by{" "}
            <a
              href="https://atomicdesign.bradfrost.com/chapter-2/"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Atomic Design
            </a>{" "}
            level — atoms, then molecules, then organisms.
          </Lead>
        </div>

        {/* Components grid, grouped by Atomic Design level */}
        {overviewSections.map(({ key, label, description, componentIds }) => {
          if (componentIds.length === 0) return null;

          return (
            <section key={key} className="space-y-4">
              <div className="space-y-1">
                <SectionTitle>{label}</SectionTitle>
                <Muted>{description}</Muted>
              </div>
              <div className="bg-soft-background grid grid-cols-1 gap-6 rounded-xl p-4 md:grid-cols-2 lg:grid-cols-3">
                {componentIds.map((id) => {
                  const metadata = componentMetadata[id] || {
                    name: id,
                    description: "Component description",
                    examples: 0,
                  };

                  return (
                    <Card
                      key={id}
                      className="group hover:shadow-primary/20 hover:border-primary/70 cursor-pointer justify-between shadow-md transition-all hover:shadow-lg"
                      onClick={() => handleComponentClick(id)}
                    >
                      <CardHeader className="pb-4">
                        {/* Placeholder thumbnail banner */}
                        <div className="from-primary/10 to-primary/5 mb-4 flex h-32 items-center justify-center rounded-lg border bg-linear-to-br">
                          <div className="text-primary/20 text-4xl font-bold">
                            {metadata.name.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <CardTitle className="flex items-center justify-between">
                            {metadata.name}
                          </CardTitle>
                          <CardDescription className="line-clamp-2">
                            {metadata.description}
                          </CardDescription>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="text-muted-foreground flex items-center justify-between text-sm">
                          <span>
                            {metadata.examples || 0} variant
                            {metadata.examples !== 1 ? "s" : ""}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className=""
                            onClick={(e) => {
                              e.stopPropagation();
                              handleComponentClick(id);
                            }}
                          >
                            View docs
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Footer message */}
        <div className="py-8 text-center">
          <p className="text-muted-foreground">
            More components coming soon. Follow our development on{" "}
            <a href="#" className="text-primary hover:underline">
              GitHub
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
