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

export type Snapshot = {
  rooms?: Conversation[];
  counts?: {
    comments?: number;
    latestComment?: {
      created: string;
      id: string;
      postId: string;
      reply: boolean;
    };
  };
};
export type Notice = {
  key: string;
  title: string;
  text: string;
  chat?: string;
  post?: string;
  cover?: string | null;
};
// Compare authenticated snapshots, never raw push events. FCM and WebSocket can
// announce the same change and an initial load can contain older unread rows.
export function nextNotice(
  prev: Snapshot,
  next: Snapshot,
  current: string | undefined,
  since: number,
): Notice | undefined {
  if (prev.rooms && next.rooms && prev.rooms !== next.rooms) {
    const old = new Map(prev.rooms.map((t) => [t.id, t.unread]));
    const t = next.rooms.find(
      (t) =>
        t.id !== current &&
        t.unread > (old.get(t.id) ?? 0) &&
        Date.parse(t.updated) >= since,
    );
    if (t)
      return {
        key: t.updated,
        chat: t.id,
        title: t.shop,
        text: t.preview,
        cover: t.cover,
      };
  }
  const comment = next.counts?.latestComment;
  if (
    prev.counts &&
    comment &&
    prev.counts.latestComment?.id !== comment.id &&
    Date.parse(comment.created) >= since &&
    (next.counts?.comments ?? 0) > (prev.counts.comments ?? 0)
  )
    return {
      key: comment.id,
      post: comment.postId,
      title: comment.reply ? "收到新回复" : "收到新评论",
      text: comment.reply ? "有人回复了你的评论" : "有人评论了你的文章",
    };
}
