import { queryOptions } from "@tanstack/react-query";
import { syncChat, type ChatHistory } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { decodeHistory, encodeHistory } from "../api/chatCache";
import { chatStorage } from "../auth/store";

function cached(uid: string | undefined, id?: string) {
  try {
    return decodeHistory(chatStorage(uid, id)?.read(), id);
  } catch {
    return undefined;
  }
}
export function persistChat(
  uid: string | undefined,
  id: string | undefined,
  value: ChatHistory,
) {
  try {
    chatStorage(uid, id)?.write(encodeHistory(value));
  } catch {
    /* Persistence is optional. Keep the in-memory query usable. */
  }
}
export function inboxOptions(uid?: string) {
  return queryOptions({
    queryKey: ["chats", uid],
    initialData: () => cached(uid),
    initialDataUpdatedAt: 0,
    queryFn: () => api.chats(),
    enabled: !!uid,
  });
}
export function roomOptions(uid: string | undefined, id: string) {
  const queryKey = ["chat", uid, id] as const;
  return queryOptions({
    queryKey,
    initialData: () => cached(uid, id),
    initialDataUpdatedAt: 0,
    staleTime: 0,
    queryFn: ({ client, signal }) =>
      syncChat(
        id,
        () => client.getQueryData<ChatHistory>(queryKey),
        (after) => api.chats(id, undefined, undefined, after, signal),
      ),
  });
}
