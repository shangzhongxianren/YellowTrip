import { ChatResult, type Conversation } from "@yellow-trip/contract/schemas";

export function unreadTotal(
  interactions: number,
  threads: readonly Conversation[] = [],
) {
  return threads.reduce((sum, t) => sum + t.unread, interactions);
}

// A notification can outlive the account that registered this device.
// Resolve its target only through the active account's protected chat endpoint.
export async function resolveChatNotification(
  data: Record<string, unknown> | undefined,
  load: (id: string) => Promise<{ threads: Conversation[] }>,
) {
  if (data?.kind !== "chat") return;
  const parsed = ChatResult.safeParse({ id: data.chatId });
  if (!parsed.success) return;
  const id = parsed.data.id;
  const result = await load(id).catch(() => undefined);
  return result?.threads.some((t) => t.id === id) ? id : undefined;
}
