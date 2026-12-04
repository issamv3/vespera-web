export const PROGRESS_START_EVENT = 'vespera:progress-start';
export const PROGRESS_DONE_EVENT = 'vespera:progress-done';

export function startTopProgress(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PROGRESS_START_EVENT));
  }
}

export function finishTopProgress(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PROGRESS_DONE_EVENT));
  }
}
