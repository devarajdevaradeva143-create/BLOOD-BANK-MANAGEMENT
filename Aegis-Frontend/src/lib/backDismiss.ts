import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/**
 * Shared plumbing for the Android hardware back key.
 *
 * Overlays (modals, mobile drawers, fullscreen views) render `data-back-dismiss=""`
 * on their root element and register their close handler with `useBackDismiss`,
 * so the back key can dismiss them before router history is touched.
 */

export const BACK_DISMISS_ATTR = 'data-back-dismiss';
export const BACK_DISMISS_EVENT = 'app:back-dismiss';

/**
 * Registers `onClose` for the back key while `active` is true.
 * Returns a ref to attach to the element carrying `data-back-dismiss`.
 */
export function useBackDismiss(active: boolean, onClose: () => void): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const node = active ? ref.current : null;
    if (!node) return;
    const handler = () => closeRef.current();
    node.addEventListener(BACK_DISMISS_EVENT, handler);
    return () => node.removeEventListener(BACK_DISMISS_EVENT, handler);
  }, [active]);

  return ref;
}

/** Closes the topmost registered overlay, if one is open. */
export function dismissTopOverlay(): boolean {
  const overlays = document.querySelectorAll<HTMLElement>(`[${BACK_DISMISS_ATTR}]`);
  const top = overlays[overlays.length - 1];
  if (!top) return false;
  top.dispatchEvent(new CustomEvent(BACK_DISMISS_EVENT));
  return true;
}
