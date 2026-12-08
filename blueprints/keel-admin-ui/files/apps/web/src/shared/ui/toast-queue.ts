/** Queue rules of the Toast stack: pure functions, no timers. */
import type { ToastOptions } from "./types.ts";

export interface QueuedToast extends ToastOptions {
  id: number;
}

export const MAX_TOASTS = 3;
const DEFAULT_DURATION_MS = 5000;
const ACTION_DURATION_MS = 8000;

/**
 * Adds a toast and keeps at most three, dropping the oldest.
 * @param queue current toasts, oldest first
 * @param toast new toast
 * @returns the new queue
 */
export function enqueueToast(queue: readonly QueuedToast[], toast: QueuedToast): QueuedToast[] {
  return [...queue, toast].slice(-MAX_TOASTS);
}

/**
 * Removes a toast by id.
 * @param queue current toasts
 * @param id toast id
 * @returns the new queue
 */
export function dismissToast(queue: readonly QueuedToast[], id: number): QueuedToast[] {
  return queue.filter((toast) => toast.id !== id);
}

/**
 * How long a toast stays visible: 5s, 8s when it offers an action.
 * @param toast the toast
 * @returns milliseconds
 */
export function toastDuration(toast: ToastOptions): number {
  return toast.duration ?? (toast.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS);
}
