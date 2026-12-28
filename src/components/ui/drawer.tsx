/**
 * @name drawer
 * @description A drawer component for React, built on top of Base UI.
 * @dependencies @base-ui/react lucide-react button
 * @type registry:ui
 */
import * as React from "react";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Direction compat shim (vaul "bottom"/"top" → Base UI "down"/"up")
// ---------------------------------------------------------------------------
function mapDirection(dir: string): "up" | "down" | "left" | "right" {
  const map: Record<string, "up" | "down" | "left" | "right"> = {
    bottom: "down",
    top: "up",
    left: "left",
    right: "right",
  };
  return (map[dir] ?? dir) as "up" | "down" | "left" | "right";
}

// ---------------------------------------------------------------------------
// asChild → render shim (vaul/Radix pattern → Base UI render prop)
// ---------------------------------------------------------------------------
type RenderProp =
  | React.ReactElement
  | ((props: unknown, state: unknown) => React.ReactElement)
  | undefined;

function resolveAsChild(
  asChild: boolean | undefined,
  children: React.ReactNode,
  render: RenderProp
): { render: RenderProp; children: React.ReactNode } {
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<{
      children?: React.ReactNode;
      [key: string]: unknown;
    }>;
    // Destructure children OUT of props so the render element never has
    // a children key — Base UI merges render.props on top of elementProps,
    // so an explicit `children: undefined` key would erase the trigger text.
    const { children: extractedChildren, ...restProps } = child.props;
    return {
      render: React.createElement(child.type as React.ElementType, restProps),
      children: extractedChildren,
    };
  }
  return { render, children };
}

// ---------------------------------------------------------------------------
// DrawerContext — upstream shape + local size addition
// ---------------------------------------------------------------------------
type DrawerContextProps = {
  hasSnapPoints: boolean;
  modal: DrawerPrimitive.Root.Props["modal"];
  showSwipeHandle: boolean;
  swipeDirection: NonNullable<DrawerPrimitive.Root.Props["swipeDirection"]>;
  repositionInputs: boolean;
};

const DrawerContext = React.createContext<DrawerContextProps | null>(null);

function useDrawer() {
  const context = React.useContext(DrawerContext);
  if (!context) throw new Error("useDrawer must be used within a Drawer.");
  return context;
}

// ---------------------------------------------------------------------------
// Size — used by DrawerContent to constrain the inner content wrapper
// ---------------------------------------------------------------------------
const drawerContainerClasses = {
  md: "mx-auto w-full max-w-lg",
  lg: "mx-auto w-full max-w-2xl",
  full: "",
} as const;

type DrawerSize = keyof typeof drawerContainerClasses;

// Height presets for bottom drawers. Pick by task, not by pixels:
// auto = short content, fixed = search/picker, child = drawer on a drawer,
// full = main work surface. fixed and child grow by --drawer-keyboard-inset so
// the field and results stay above the on-screen keyboard.
const drawerHeightClasses = {
  auto: "",
  fixed:
    "data-[swipe-axis=y]:h-[calc(80dvh+var(--drawer-keyboard-inset,0px))] data-[swipe-axis=y]:max-h-[min(calc(36rem+var(--drawer-keyboard-inset,0px)),calc(100dvh-env(safe-area-inset-top,0px)-1rem))]",
  child:
    "data-[swipe-axis=y]:h-[calc(70dvh+var(--drawer-keyboard-inset,0px))] data-[swipe-axis=y]:max-h-[min(calc(32rem+var(--drawer-keyboard-inset,0px)),calc(100dvh-env(safe-area-inset-top,0px)-1rem))]",
  // A full-height work surface: up to 1rem below the safe area, the most the
  // other heights allow, instead of the default 6rem of page above it. The
  // content's room is the panel less the 0.75rem swipe handle.
  full: "data-[swipe-axis=y]:h-[calc(100dvh-env(safe-area-inset-top,0px)-1rem)] data-[swipe-axis=y]:max-h-[calc(100dvh-env(safe-area-inset-top,0px)-1rem)] [--drawer-content-top-room:1.75rem]",
} as const;

type DrawerHeight = keyof typeof drawerHeightClasses;

// iOS needs focus during the opening tap, before Base UI's deferred focus.
const DRAWER_AUTOFOCUS_SELECTOR =
  '[data-autofocus], [data-slot="command-input"], input[role="combobox"]';

function focusDrawerSearchInput(popup: HTMLElement | null) {
  if (!popup) return;
  const active = popup.ownerDocument.activeElement;
  if (active && active !== popup && popup.contains(active)) return;
  popup
    .querySelector<HTMLElement>(DRAWER_AUTOFOCUS_SELECTOR)
    ?.focus({ preventScroll: true });
}

const DrawerContentSizeContext = React.createContext<DrawerSize>("full");

// Only drawer-on-drawer nesting should suppress the additional backdrop.
const InsideDrawerContext = React.createContext(false);

function useDrawerContentSize() {
  return React.useContext(DrawerContentSizeContext);
}

// ---------------------------------------------------------------------------
// Drawer (Root)
// ---------------------------------------------------------------------------
function Drawer({
  modal = true,
  showSwipeHandle = false,
  snapPoints,
  swipeDirection = "down",
  direction, // backwards compat with vaul
  repositionInputs = true,
  ...props
}: DrawerPrimitive.Root.Props & {
  showSwipeHandle?: boolean;
  /** @deprecated Use swipeDirection. */
  direction?: string;
  repositionInputs?: boolean;
}) {
  const resolvedDirection = direction
    ? mapDirection(direction)
    : swipeDirection;
  const hasSnapPoints = snapPoints != null && snapPoints.length > 0;
  const contextValue = React.useMemo(
    () => ({
      hasSnapPoints,
      modal,
      showSwipeHandle,
      swipeDirection: resolvedDirection,
      repositionInputs,
    }),
    [hasSnapPoints, modal, showSwipeHandle, resolvedDirection, repositionInputs]
  );

  return (
    <DrawerContext.Provider value={contextValue}>
      <DrawerPrimitive.Root
        data-slot="drawer"
        modal={modal}
        snapPoints={snapPoints}
        swipeDirection={resolvedDirection}
        {...props}
      />
    </DrawerContext.Provider>
  );
}

// Kept for backwards compat — Base UI handles nesting automatically.
const DrawerNestedRoot = Drawer;

// ---------------------------------------------------------------------------
// DrawerTrigger
// ---------------------------------------------------------------------------
function DrawerTrigger({
  asChild,
  render,
  children,
  ...props
}: Omit<DrawerPrimitive.Trigger.Props, "render"> & {
  asChild?: boolean;
  render?: RenderProp;
}) {
  const resolved = resolveAsChild(asChild, children, render);
  return (
    <DrawerPrimitive.Trigger
      data-slot="drawer-trigger"
      render={resolved.render}
      {...props}
    >
      {resolved.children}
    </DrawerPrimitive.Trigger>
  );
}

// ---------------------------------------------------------------------------
// DrawerPortal
// ---------------------------------------------------------------------------
function DrawerPortal({ ...props }: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

// ---------------------------------------------------------------------------
// DrawerClose
// ---------------------------------------------------------------------------
function DrawerClose({
  asChild,
  render,
  children,
  ...props
}: Omit<DrawerPrimitive.Close.Props, "render"> & {
  asChild?: boolean;
  render?: RenderProp;
}) {
  const resolved = resolveAsChild(asChild, children, render);
  return (
    <DrawerPrimitive.Close
      data-slot="drawer-close"
      render={resolved.render}
      {...props}
    >
      {resolved.children}
    </DrawerPrimitive.Close>
  );
}

// ---------------------------------------------------------------------------
// DrawerOverlay (Backdrop) — upstream: animated opacity tied to swipe progress
// ---------------------------------------------------------------------------
function DrawerOverlay({
  className,
  ...props
}: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      className={cn(
        "fixed inset-0 z-60 min-h-dvh bg-black/30 select-none",
        "opacity-[max(var(--drawer-overlay-min-opacity,0),calc(1-var(--drawer-swipe-progress)))]",
        "transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)]",
        "data-ending-style:pointer-events-none data-ending-style:opacity-0",
        "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
        "data-snap-points:[--drawer-overlay-min-opacity:0.5]",
        "data-starting-style:opacity-0 data-swiping:duration-0",
        "motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-ending-style:duration-150 motion-reduce:data-starting-style:duration-150",
        "supports-backdrop-filter:backdrop-blur-sm",
        // Stay viewport-anchored on scrolled iOS pages while covering Safari chrome.
        "supports-[-webkit-touch-callout:none]:-inset-y-24",
        className
      )}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// DrawerSwipeHandle — from upstream
// ---------------------------------------------------------------------------
function DrawerSwipeHandle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-swipe-handle"
      aria-hidden="true"
      className={cn(
        "relative z-10 flex shrink-0 cursor-grab transition-opacity duration-200",
        "group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100",
        "group-data-[swipe-axis=x]/drawer-popup:h-full group-data-[swipe-axis=x]/drawer-popup:w-3 group-data-[swipe-axis=x]/drawer-popup:items-center",
        "group-data-[swipe-axis=y]/drawer-popup:h-3 group-data-[swipe-axis=y]/drawer-popup:w-full group-data-[swipe-axis=y]/drawer-popup:justify-center",
        "group-data-[swipe-direction=down]/drawer-popup:items-end",
        "group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=left]/drawer-popup:justify-start",
        "group-data-[swipe-direction=right]/drawer-popup:justify-end",
        "group-data-[swipe-direction=up]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:items-start",
        "after:bg-strong-background after:block after:shrink-0 after:rounded-full",
        "group-data-[swipe-axis=x]/drawer-popup:after:h-25 group-data-[swipe-axis=x]/drawer-popup:after:w-1.5",
        "group-data-[swipe-axis=y]/drawer-popup:after:h-1.5 group-data-[swipe-axis=y]/drawer-popup:after:w-25",
        "active:cursor-grabbing",
        className
      )}
      {...props}
    />
  );
}

/** Text entry: where the on-screen keyboard opens. */
function isTextField(element: Element) {
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) {
    return !/^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/.test(
      element.type
    );
  }
  return element instanceof HTMLElement && element.isContentEditable;
}

/**
 * The caret's line in editable text (a rich-text editor), which is what the
 * user types into: revealing the top of a long note instead would scroll away
 * from it, and the editor would scroll back. Undefined for other fields.
 */
function caretBox(field: Element) {
  if (!(field instanceof HTMLElement) || !field.isContentEditable) return;
  const selection = field.ownerDocument.getSelection();
  if (!selection?.rangeCount || !field.contains(selection.anchorNode)) return;
  const box = selection.getRangeAt(0).getBoundingClientRect();
  if (box.height > 0) return box;
  // A caret on an empty line has no box: use its line's.
  const anchor = selection.anchorNode;
  const line = anchor instanceof Element ? anchor : anchor?.parentElement;
  return line && field.contains(line)
    ? line.getBoundingClientRect()
    : undefined;
}

// Room kept between a revealed field and the edge of its scroll area.
const REVEAL_MARGIN = 12;
// How long the page and the drawer stay still before a field is revealed.
const REVEAL_SETTLE_MS = 120;
// How long after the page resizes the drawer's own resizing still follows it.
const KEYBOARD_RESIZE_MS = 1000;

/**
 * Keeps the focused field in view when the browser resizes the page for the
 * on-screen keyboard (Android Chrome with `interactive-widget=resizes-content`,
 * newer Chrome on iOS). Base UI's keyboard provider handles a keyboard that
 * overlays the page; when the page shrinks instead it sees no overlap, and the
 * shrunken drawer can leave the field below its scroll area. This scrolls only
 * that scroll area, never the locked page.
 */
function useRevealFocusedField(popup: HTMLElement | null, enabled: boolean) {
  React.useEffect(() => {
    const win = popup?.ownerDocument.defaultView;
    if (!popup || !enabled || !win) return;
    const viewport = win.visualViewport;
    let timer = 0;
    let pageResizedAt = -Infinity;
    // Once, after the keyboard and the drawer have settled: Android opens the
    // keyboard in steps and the drawer's height follows over a few frames,
    // and scrolling at each would shake the field up and down.
    const reveal = () => {
      win.clearTimeout(timer);
      timer = win.setTimeout(() => {
        const field = popup.ownerDocument.activeElement;
        if (!field || !popup.contains(field) || !isTextField(field)) return;
        // A keyboard overlaying the page is the keyboard provider's.
        if (viewport && win.innerHeight - viewport.height > 64) return;
        let scroller = field.parentElement;
        while (
          scroller &&
          popup.contains(scroller) &&
          !(
            /(auto|scroll)/.test(getComputedStyle(scroller).overflowY) &&
            scroller.scrollHeight > scroller.clientHeight
          )
        ) {
          scroller = scroller.parentElement;
        }
        if (!scroller || !popup.contains(scroller)) return;
        const area = scroller.getBoundingClientRect();
        const top = Math.max(area.top, viewport?.offsetTop ?? 0);
        const bottom = Math.min(
          area.bottom,
          viewport ? viewport.offsetTop + viewport.height : win.innerHeight
        );
        const box = caretBox(field) ?? field.getBoundingClientRect();
        if (box.bottom > bottom) {
          // A field taller than the room shows its top.
          scroller.scrollTop += Math.min(
            box.bottom - bottom + REVEAL_MARGIN,
            box.top - top - REVEAL_MARGIN
          );
        } else if (box.top < top) {
          scroller.scrollTop -= top - box.top + REVEAL_MARGIN;
        }
      }, REVEAL_SETTLE_MS);
    };
    const onPageResize = () => {
      pageResizedAt = win.performance.now();
      reveal();
    };
    viewport?.addEventListener("resize", onPageResize);
    win.addEventListener("resize", onPageResize);
    // The drawer settles to the smaller page after the resize (its height
    // follows the viewport), moving the field again: wait for that too, or
    // the field ends under the footer. Only then: a drawer resizing for its
    // own content leaves the scroll where the user put it.
    const observer = new ResizeObserver(() => {
      if (win.performance.now() - pageResizedAt < KEYBOARD_RESIZE_MS) {
        reveal();
      }
    });
    observer.observe(popup);
    return () => {
      win.clearTimeout(timer);
      observer.disconnect();
      viewport?.removeEventListener("resize", onPageResize);
      win.removeEventListener("resize", onPageResize);
    };
  }, [popup, enabled]);
}

// ---------------------------------------------------------------------------
// DrawerContent — upstream Viewport + Popup + Content structure
// Local additions: size prop, showSwipeHandle from context
// ---------------------------------------------------------------------------
function DrawerContent({
  className,
  children,
  size = "full",
  height = "auto",
  overlayClassName,
  initialFocus,
  ref,
  ...props
}: DrawerPrimitive.Popup.Props & {
  size?: DrawerSize;
  height?: DrawerHeight;
  overlayClassName?: string;
}) {
  const {
    hasSnapPoints,
    modal,
    showSwipeHandle,
    swipeDirection,
    repositionInputs,
  } = useDrawer();
  const insideDrawer = React.useContext(InsideDrawerContext);
  const [popupElement, setPopupElement] = React.useState<HTMLDivElement | null>(
    null
  );
  useRevealFocusedField(popupElement, repositionInputs);
  const setPopupRef = React.useCallback(
    (popup: HTMLDivElement | null) => {
      setPopupElement(popup);
      if (initialFocus === undefined) focusDrawerSearchInput(popup);
      if (typeof ref === "function") return ref(popup);
      if (ref) ref.current = popup;
    },
    [initialFocus, ref]
  );
  const KeyboardProvider = repositionInputs
    ? DrawerPrimitive.VirtualKeyboardProvider
    : React.Fragment;
  const swipeAxis =
    swipeDirection === "down" || swipeDirection === "up" ? "y" : "x";

  return (
    <DrawerPortal>
      {modal === true && (
        <DrawerOverlay
          forceRender={!insideDrawer}
          className={overlayClassName}
          data-snap-points={hasSnapPoints ? "" : undefined}
        />
      )}
      <KeyboardProvider>
        <DrawerPrimitive.Viewport
          data-slot="drawer-viewport"
          data-modal={modal}
          className="pointer-events-none fixed inset-0 z-70 select-none data-[modal=true]:pointer-events-auto"
        >
          <DrawerPrimitive.Popup
            ref={setPopupRef}
            initialFocus={initialFocus}
            data-slot="drawer-popup"
            data-swipe-axis={swipeAxis}
            data-snap-points={hasSnapPoints ? "" : undefined}
            className={cn(
              // Base
              "group/drawer-popup pointer-events-auto fixed z-50 m-(--drawer-inset,0px) flex",
              "h-(--drawer-content-height) max-h-(--drawer-content-max-height,none) min-h-0 w-(--drawer-content-width,auto)",
              "transform-[translate3d(var(--translate-x,0px),var(--translate-y,0px),0)_scale(var(--stack-scale))]",
              "border-popover bg-popover flex-col border",
              "data-[swipe-direction=down]:rounded-t-[min(var(--radius-xl),24px)] data-[swipe-direction=down]:rounded-b-none",
              "data-[swipe-direction=up]:rounded-t-none data-[swipe-direction=up]:rounded-b-[min(var(--radius-xl),24px)]",
              "data-[swipe-direction=left]:rounded-l-none data-[swipe-direction=left]:rounded-r-[min(var(--radius-xl),24px)]",
              "data-[swipe-direction=right]:rounded-l-[min(var(--radius-xl),24px)] data-[swipe-direction=right]:rounded-r-none",
              "text-popover-foreground text-sm shadow-xl outline-none select-none",
              "transition-[transform,height,opacity,filter] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
              "[--drawer-inset:0px]",
              "[--drawer-stacked-shadow:0_-20px_25px_-5px_rgb(0_0_0/0.1),0_-8px_10px_-6px_rgb(0_0_0/0.1)]",
              "[interpolate-size:allow-keywords]",
              "dark:border-border data-[swipe-direction=down]:data-nested-drawer-open:shadow-(--drawer-stacked-shadow)",
              // Nested
              "data-nested-drawer-open:overflow-hidden data-nested-drawer-open:brightness-95",
              // Bleed: the surface carries on past its edge, so iOS Safari's
              // translucent bottom bar and overscroll show the drawer, not the page.
              "after:pointer-events-none after:absolute after:bg-(--drawer-bleed-background,var(--color-popover))",
              "data-[swipe-axis=x]:after:inset-y-0 data-[swipe-axis=x]:after:w-(--bleed)",
              "data-[swipe-axis=y]:after:inset-x-0 data-[swipe-axis=y]:after:h-(--bleed)",
              "data-[swipe-direction=down]:after:top-full data-[swipe-direction=left]:after:right-full",
              "data-[swipe-direction=right]:after:left-full data-[swipe-direction=up]:after:bottom-full",
              // Sizing
              "[--drawer-content-height:var(--drawer-height,auto)]",
              "data-[swipe-axis=x]:[--drawer-content-width:75%] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)]",
              "data-[swipe-axis=y]:data-snap-points:[--drawer-content-height:100dvh]",
              "data-[swipe-axis=x]:sm:[--drawer-content-width:24rem]",
              // Stack
              // As tall as the backdrop's iOS extension (-inset-y-24).
              "[--bleed:6rem] [--peek:1rem]",
              "[--stack-height:var(--drawer-frontmost-height,var(--drawer-height,0px))]",
              "[--stack-peek-offset:max(0px,calc((var(--nested-drawers)-var(--stack-progress))*var(--peek)))]",
              "[--stack-progress:clamp(0,var(--drawer-swipe-progress),1)]",
              "[--stack-scale-base:max(0,calc(1-(var(--nested-drawers)*var(--stack-step))))]",
              "[--stack-scale:clamp(0,calc(var(--stack-scale-base)+(var(--stack-step)*var(--stack-progress))),1)]",
              "[--stack-shrink:calc(1-var(--stack-scale))] [--stack-step:0.05]",
              // Transitions
              "data-ending-style:transform-(--closed-transform) data-ending-style:opacity-[0.9999]",
              "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
              "data-nested-drawer-swiping:duration-0",
              "data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
              "data-starting-style:transform-(--closed-transform) data-swiping:duration-0",
              "data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
              "motion-reduce:transition-opacity motion-reduce:duration-150",
              "motion-reduce:data-starting-style:transform-none motion-reduce:data-starting-style:opacity-0 motion-reduce:data-starting-style:duration-150",
              "motion-reduce:data-ending-style:transform-none motion-reduce:data-ending-style:opacity-0 motion-reduce:data-ending-style:duration-150",
              // Axis: y
              "data-[swipe-axis=y]:inset-x-0 data-[swipe-axis=y]:data-nested-drawer-open:h-(--stack-height)",
              // Axis: x
              "data-[swipe-axis=x]:inset-y-0 data-[swipe-axis=x]:flex-row",
              // Direction: down
              "data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:origin-bottom",
              "data-[swipe-direction=down]:[--closed-transform:translate3d(0,calc(100%+var(--drawer-inset,0px)+2px),0)]",
              "data-[swipe-direction=down]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)-var(--stack-peek-offset)-(var(--stack-shrink)*var(--stack-height)))]",
              // Direction: up
              "data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:origin-top",
              "data-[swipe-direction=up]:[--closed-transform:translate3d(0,calc(-100%-var(--drawer-inset,0px)-2px),0)]",
              "data-[swipe-direction=up]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)+var(--stack-peek-offset)+(var(--stack-shrink)*var(--stack-height)))]",
              // Direction: left
              "data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:origin-left",
              "data-[swipe-direction=left]:[--closed-transform:translate3d(calc(-100%-var(--drawer-inset,0px)-2px),0,0)]",
              "data-[swipe-direction=left]:[--translate-x:calc(var(--drawer-swipe-movement-x)+var(--stack-peek-offset)+(var(--stack-shrink)*100%))]",
              // Direction: right
              "data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:origin-right",
              "data-[swipe-direction=right]:[--closed-transform:translate3d(calc(100%+var(--drawer-inset,0px)+2px),0,0)]",
              "data-[swipe-direction=right]:[--translate-x:calc(var(--drawer-swipe-movement-x)-var(--stack-peek-offset)-(var(--stack-shrink)*100%))]",
              drawerHeightClasses[height],
              className
            )}
            {...props}
          >
            {showSwipeHandle && <DrawerSwipeHandle />}
            <InsideDrawerContext.Provider value={true}>
              <DrawerContentSizeContext.Provider value={size}>
                <DrawerPrimitive.Content
                  data-slot="drawer-content"
                  className={cn(
                    "flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit]",
                    "group-data-[swipe-axis=y]/drawer-popup:max-h-[calc(100dvh-var(--drawer-keyboard-inset,0px)-env(safe-area-inset-top,0px)-var(--drawer-content-top-room,3rem))]",
                    // Max-height follows the keyboard without a transition: the
                    // keyboard provider measures right after setting the inset,
                    // and a half-grown layout reads as overlap it pads for.
                    "transition-opacity duration-300 ease-[cubic-bezier(0.45,1.005,0,1.005)] select-text",
                    "group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100",
                    "group-data-swiping/drawer-popup:select-none"
                  )}
                >
                  {children}
                </DrawerPrimitive.Content>
              </DrawerContentSizeContext.Provider>
            </InsideDrawerContext.Provider>
            {swipeDirection === "down" && (
              // Reserve keyboard space inside the surface so its bottom edge
              // stays fixed. Not animated, for the same reason as max-height.
              <div
                aria-hidden="true"
                data-slot="drawer-keyboard-spacer"
                className="h-(--drawer-keyboard-inset,0px) shrink-0"
              />
            )}
          </DrawerPrimitive.Popup>
        </DrawerPrimitive.Viewport>
      </KeyboardProvider>
    </DrawerPortal>
  );
}

// ---------------------------------------------------------------------------
// DrawerHeader — upstream layout + local close button
// ---------------------------------------------------------------------------
function DrawerHeader({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<"div"> & { showCloseButton?: boolean }) {
  const size = useDrawerContentSize();

  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex shrink-0 flex-col gap-0.5 p-4",
        "text-left md:gap-1.5",
        drawerContainerClasses[size],
        className
      )}
      {...props}
    >
      <div className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-1 flex-col gap-0.5 md:gap-1.5">
          {children}
        </div>
        {showCloseButton && (
          <DrawerClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="-mt-1 -mr-1 shrink-0 md:hidden"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </Button>
          </DrawerClose>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Keyboard-safe presses (DrawerBody, DrawerFooter)
// ---------------------------------------------------------------------------
const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "radio",
  "range",
  "reset",
  "submit",
]);

function isTypingIn(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  if (element.isContentEditable || element instanceof HTMLTextAreaElement) {
    return true;
  }
  return (
    element instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(element.type)
  );
}

const PRESSABLE =
  "button, [role='button'], [role='option'], [role='checkbox'], label";

/**
 * Pressing a control while typing would move focus to it, which closes the
 * on-screen keyboard. The drawer is lifted above the keyboard, so it drops
 * as the keyboard closes and the press ends where the control no longer is:
 * the first tap only hides the keyboard. Keeping focus in the field until
 * the click lands makes one tap do both. Runs as the event bubbles, after the
 * control's own handlers; pressing another text field still moves focus.
 */
function keepFieldFocus(event: React.PointerEvent | React.MouseEvent) {
  const target = event.target as Element;
  if (
    !isTypingIn(target) &&
    target.closest(PRESSABLE) &&
    isTypingIn(document.activeElement)
  ) {
    event.preventDefault();
  }
}

/** Handlers that apply keepFieldFocus after any the caller passed. */
function withFieldFocus({
  onPointerDown,
  onMouseDown,
}: Pick<React.ComponentProps<"div">, "onPointerDown" | "onMouseDown">) {
  return {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event);
      keepFieldFocus(event);
    },
    // Touch browsers move focus on the compatibility mousedown.
    onMouseDown: (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseDown?.(event);
      keepFieldFocus(event);
    },
  };
}

// ---------------------------------------------------------------------------
// DrawerBody — local addition, not in upstream
// ---------------------------------------------------------------------------
function DrawerBody({
  className,
  onPointerDown,
  onMouseDown,
  ...props
}: React.ComponentProps<"div">) {
  const size = useDrawerContentSize();

  return (
    <div
      data-slot="drawer-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4",
        drawerContainerClasses[size],
        className
      )}
      {...withFieldFocus({ onPointerDown, onMouseDown })}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// DrawerFooter
// ---------------------------------------------------------------------------
function DrawerFooter({
  className,
  children,
  onPointerDown,
  onMouseDown,
  ...props
}: React.ComponentProps<"div">) {
  const size = useDrawerContentSize();

  return (
    <div
      data-slot="drawer-footer"
      className="bg-soft-background mt-auto w-full shrink-0 border-t"
      {...withFieldFocus({ onPointerDown, onMouseDown })}
      {...props}
    >
      <div
        className={cn(
          "flex flex-row-reverse gap-4 p-4",
          drawerContainerClasses[size],
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DrawerTitle
// ---------------------------------------------------------------------------
function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("text-foreground font-medium", className)}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// DrawerDescription
// ---------------------------------------------------------------------------
function DrawerDescription({
  className,
  ...props
}: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-muted-foreground text-sm text-balance", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerNestedRoot,
  DrawerPortal,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
