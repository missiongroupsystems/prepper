'use client';

import { useEffect } from 'react';

const TOAST_SELECTOR = '[data-sonner-toast]';
const CLOSE_SELECTOR = '[data-close-button]';
// A press on one of these inside a toast is its own action, not a dismiss.
const OWN_ACTION_SELECTOR = 'button, a, input, select, textarea';

/**
 * A press anywhere on a toast dismisses it (Dani, 25 Nov 2026: one had to be
 * waited out). Sonner offers only the small close button, so a press on the
 * toast body presses that button: the same dismiss, with Sonner's own exit.
 * Exported for the test; the Toaster mounts it through `useToastClickDismiss`.
 */
export function dismissToastOnPress(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const toastEl = target.closest(TOAST_SELECTOR);
  if (!toastEl || target.closest(OWN_ACTION_SELECTOR)) return;
  toastEl.querySelector<HTMLButtonElement>(CLOSE_SELECTOR)?.click();
}

export function useToastClickDismiss(): void {
  useEffect(() => {
    document.addEventListener('click', dismissToastOnPress);
    return () => document.removeEventListener('click', dismissToastOnPress);
  }, []);
}
