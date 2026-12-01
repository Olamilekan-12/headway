/** Small announcements ("Link copied", "Invite revoked"). A few lines of store, so any code can say something without a provider. */
export type Notice = { id: number; text: string; tone: "plain" | "good" | "alarm"; action?: { label: string; run: () => void } };

let list: Notice[] = [];
let next = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const snapshot = () => list;
export const NONE: Notice[] = [];

export function dismiss(id: number) {
  list = list.filter((n) => n.id !== id);
  emit();
}

/**
 * Show a message for a few seconds. Alarms stay a little longer, and a message with an action (like Undo)
 * stays longest, since someone has to read it and decide. At most four are on screen.
 */
export function announce(text: string, tone: Notice["tone"] = "plain", action?: Notice["action"]) {
  const id = ++next;
  list = [...list.slice(-3), { id, text, tone, action }];
  emit();
  setTimeout(() => dismiss(id), action ? 8000 : tone === "alarm" ? 7000 : 4000);
  return id;
}
