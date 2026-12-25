import createClient from "openapi-fetch";
import type { paths } from "@yellow-trip/contract/public";
import * as S from "@yellow-trip/contract/schemas";
import { mockRequest } from "./mock";

const client = createClient<paths>({
  baseUrl: "https://mock.yellowtrip.example",
  fetch: mockRequest,
});
async function parse<T>(
  call: Promise<{ data?: unknown; error?: unknown }>,
  schema: { parse: (v: unknown) => T },
) {
  const { data, error } = await call;
  if (error) throw new Error(S.ApiError.parse(error).message);
  return schema.parse(data);
}
let token: string | undefined;
export function setToken(value?: string) {
  token = value;
}
client.use({
  onRequest({ request }) {
    if (token && !request.url.includes("/auth/"))
      request.headers.set("Authorization", "Bearer " + token);
  },
});
export const api = {
  code: (body: S.Account) =>
    parse(
      client.POST("/api/v1/auth/code", { body: S.Destination.parse(body) }),
      S.Challenge,
    ),
  verify: (challengeId: string, code: string) =>
    parse(
      client.POST("/api/v1/auth/verify", {
        body: S.VerifyCode.parse({ challengeId, code }),
      }),
      S.Verification,
    ),
  register: (ticket: string, nickname: string, avatar: number | null) =>
    parse(
      client.POST("/api/v1/auth/register", {
        body: S.Registration.parse({ ticket, nickname, avatar }),
      }),
      S.Session,
    ),
  regions: () => parse(client.GET("/api/v1/regions"), S.Regions),
  config: (regionId: string) =>
    parse(
      client.GET("/api/v1/home/config", { params: { query: { regionId } } }),
      S.HomeConfig,
    ),
  feed: (query: S.Query) =>
    parse(
      client.GET("/api/v1/feed", {
        params: { query: S.FeedQuery.parse(query) },
      }),
      S.Feed,
    ),
  search: async (regionId: string, q: string, cursor?: string) => {
    const r = await parse(
      client.GET("/api/v1/search", {
        params: { query: { regionId, q, cursor, kind: "post", limit: "4" } },
      }),
      S.Search,
    );
    return {
      ...r,
      items: r.items.flatMap((item) =>
        item.kind === "post" ? [item.post] : [],
      ),
    };
  },
  detail: (postId: string) =>
    parse(
      client.GET("/api/v1/posts/{postId}", { params: { path: { postId } } }),
      S.PostDetail,
    ),
  comments: (postId: string, sort: "hot" | "latest", cursor?: string) =>
    parse(
      client.GET("/api/v1/posts/{postId}/comments", {
        params: { path: { postId }, query: { sort, cursor } },
      }),
      S.Comments,
    ),
  replies: (rootId: string, cursor?: string) =>
    parse(
      client.GET("/api/v1/comments/{rootId}/replies", {
        params: { path: { rootId }, query: { cursor, limit: "3" } },
      }),
      S.Comments,
    ),
  send: (postId: string, content: string, key: string, replyToId?: string) =>
    parse(
      client.POST("/api/v1/posts/{postId}/comments", {
        params: { path: { postId }, header: { "Idempotency-Key": key } },
        body: S.NewComment.parse({ content, replyToId }),
      }),
      S.Posted,
    ),
  react: (postId: string, type: "like" | "save", active: boolean) =>
    parse(
      client.PUT(`/api/v1/posts/{postId}/${type}`, {
        params: { path: { postId } },
        body: { active },
      }),
      S.Reaction,
    ),
  likeComment: (commentId: string, active: boolean) =>
    parse(
      client.PUT("/api/v1/comments/{commentId}/like", {
        params: { path: { commentId } },
        body: { active },
      }),
      S.Reaction,
    ),
  follow: (userId: string, active: boolean) =>
    parse(
      client.PUT("/api/v1/users/{userId}/follow", {
        params: { path: { userId } },
        body: { active },
      }),
      S.Relation,
    ),
  unread: () => parse(client.GET("/api/v1/me/messages/unread-count"), S.Unread),
  saved: () =>
    parse(
      client.GET("/api/v1/me/saved", { params: { query: { limit: "50" } } }),
      S.Feed,
    ),
  messages: () =>
    parse(
      client.GET("/api/v1/me/messages", { params: { query: { limit: "50" } } }),
      S.Messages,
    ),
  read: () => parse(client.PUT("/api/v1/me/messages/read-all"), S.Unread),
};
