/*
 * Ctrl+D (⌘D on a Mac) stars the highlighted option of a picker's list: the
 * browser's own key for starring a page. Not Alt+F, which opens the browser's
 * menu on Windows and Linux.
 */

const isApple =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

/** The shortcut, for `aria-keyshortcuts`. */
export const STAR_SHORTCUT_ARIA = isApple ? "Meta+D" : "Control+D";

/** The keys, as a hint shows them. */
export const STAR_SHORTCUT_KEYS = isApple ? ["⌘", "D"] : ["Ctrl", "D"];

/** Whether a key press is the star shortcut. */
export function isStarShortcut(event: {
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}) {
  if (event.code !== "KeyD" || event.altKey || event.shiftKey) return false;
  return isApple
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
}
