import { Chats, type ChatHistory } from "@yellow-trip/contract/schemas";

// Never put image bytes or socket tickets in the persisted snapshot.
const limit = 200;
export function encodeHistory(history: ChatHistory) {
  return JSON.stringify({
    threads: history.threads,
    lines: history.lines.slice(-limit),
    more: history.more || history.lines.length > limit,
  });
}
export function decodeHistory(raw: string | undefined, id?: string) {
  if (!raw) return;
  try {
    const result = Chats.parse(JSON.parse(raw));
    if (
      result.imageData ||
      result.ticket ||
      result.after ||
      result.lines.length > limit
    )
      return;
    if (
      id
        ? result.threads.length !== 1 || result.threads[0].id !== id
        : result.lines.length > 0
    )
      return;
    return result;
  } catch {
    // A damaged or obsolete entry should behave like a cold cache.
    return;
  }
}
