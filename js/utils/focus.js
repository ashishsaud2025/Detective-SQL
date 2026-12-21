// Small keyboard-focus helpers shared by the modal overlays.
export function focusables(root) {
  return [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(node => !node.disabled && !node.hidden && node.getClientRects().length > 0);
}

/** Keep Tab / Shift+Tab cycling inside `root`. Call from the root's keydown handler. */
export function trapTab(event, root) {
  if (event.key !== 'Tab') return;
  const items = focusables(root);
  if (!items.length) {
    event.preventDefault();
    return;
  }
  const first = items[0], last = items[items.length - 1];
  if (!items.includes(document.activeElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
