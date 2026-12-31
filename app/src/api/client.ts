import createClient from "openapi-fetch";
import type { paths } from "@yellow-trip/contract/public";
import * as S from "@yellow-trip/contract/schemas";
import { mockRequest } from "./mock";

declare const process: { env: Record<string, string | undefined> };
// Match the active UI catalog. The device's date locale may differ from the app language.
export const regionLocale = "zh-Hans";
export const apiOrigin =
  process.env.EXPO_PUBLIC_API_ORIGIN ||
  "https://yellow-trip-api-dev.seasplayoffical.workers.dev";
const client = createClient<paths>({
  baseUrl: apiOrigin,
  ...(process.env.EXPO_PUBLIC_MOCK_API === "1" ? { fetch: mockRequest } : {}),
});
async function parse<T>(
  call: Promise<{ data?: unknown; error?: unknown }>,
  schema: { parse: (v: unknown) => T },
) {
  const { data, error } = await call.catch(() => {
    throw Error(S.businessError("NETWORK"));
  });
  if (error) {
    const info = S.ApiError.safeParse(error).data;
    throw Object.assign(
      Error(
        process.env.EXPO_PUBLIC_MOCK_API === "1" && info
          ? info.message
          : S.businessError(info?.code ?? "UNAVAILABLE"),
      ),
      { code: info?.code },
    );
  }
  return schema.parse(data);
}
let token: string | undefined;
let unauthorized: (() => void) | undefined;
export function setToken(value?: string, onUnauthorized?: () => void) {
  token = value;
  unauthorized = onUnauthorized;
}
client.use({
  onResponse({ request, response }) {
    if (
      response.status === 401 &&
      token &&
      request.headers.get("Authorization") === "Bearer " + token
    )
      unauthorized?.();
  },
  onRequest({ request }) {
    if (
      token &&
      !request.url.endsWith("/home/home-banner") &&
      !request.url.endsWith("/home/mine-ad") &&
      !request.url.endsWith("/home/launch-ad") &&
      !/\/auth\/(code|verify|register|google|password-login)/.test(request.url)
    )
      request.headers.set("Authorization", "Bearer " + token);
  },
});
export const api = {
  playback: (url: string, launch: boolean, signal: AbortSignal) =>
    parse(
      client.POST("/api/v1/playback", { body: { url, launch }, signal }),
      S.Playback,
    ),
  mineAd: (signal: AbortSignal) =>
    parse(client.GET("/api/v1/home/mine-ad", { signal }), S.MinePlacement),
  homeBanner: (signal: AbortSignal) =>
    parse(client.GET("/api/v1/home/home-banner", { signal }), S.MinePlacement),
  launchAd: (signal: AbortSignal) =>
    parse(client.GET("/api/v1/home/launch-ad", { signal }), S.LaunchPlacement),
  chatTicket: async () =>
    process.env.EXPO_PUBLIC_MOCK_API === "1"
      ? undefined
      : (
          await parse(
            client.GET("/api/v1/me/chats", {
              params: { query: { listen: "1" } },
            }),
            S.Chats,
          )
        ).ticket,
  chats: (
    id?: string,
    before?: string,
    image?: string,
    after?: string,
    signal?: AbortSignal,
  ) =>
    parse(
      client.GET("/api/v1/me/chats", {
        signal,
        params: { query: { id, before, image, after } },
      }),
      S.Chats,
    ),
  chat: (body: S.ChatCommand) =>
    parse(client.POST("/api/v1/me/chats", { body }), S.ChatResult),
  settings: () => parse(client.GET("/api/v1/me/settings"), S.AccountSettings),
  editProfile: (body: typeof S.EditProfile._output) =>
    parse(client.PUT("/api/v1/me/profile", { body }), S.Success),
  commentNotifications: (active: boolean) =>
    parse(
      client.PUT("/api/v1/me/comment-notifications", { body: { active } }),
      S.Success,
    ),
  uploadReview: (form: FormData) =>
    parse(
      client.POST("/api/v1/review-images", {
        body: { file: "" },
        bodySerializer: () => form,
      }),
      S.Upload,
    ),
  favorites: (cursor?: string) =>
    parse(
      client.GET("/api/v1/me/store-favorites", {
        params: { query: { cursor } },
      }),
      S.SavedStores,
    ),
  favorite: (shopId: string, productId: string | undefined, active: boolean) =>
    parse(
      client.PUT("/api/v1/shops/{shopId}/favorite", {
        params: { path: { shopId } },
        body: { productId, active },
      }),
      S.Success,
    ),
  reviews: ({ shopId, itemId, sectionId }: S.ReviewTarget, cursor?: string) =>
    itemId
      ? api.itemComments(shopId, itemId, sectionId, cursor)
      : parse(
          client.GET("/api/v1/shops/{shopId}/reviews", {
            params: { path: { shopId }, query: { cursor } },
          }),
          S.ItemComments,
        ),
  review: (
    { shopId, itemId, sectionId }: S.ReviewTarget,
    body: S.ReviewInput,
  ) =>
    itemId
      ? parse(
          client.POST("/api/v1/shops/{shopId}/items/{itemId}/comments", {
            params: { path: { shopId, itemId }, query: { sectionId } },
            body,
          }),
          S.Success,
        )
      : parse(
          client.POST("/api/v1/shops/{shopId}/reviews", {
            params: { path: { shopId } },
            body,
          }),
          S.Success,
        ),
  person: (
    userId: string,
    tab: "posts" | "likes" | "comments",
    cursor?: string,
  ) =>
    parse(
      client.GET("/api/v1/people/{userId}", {
        params: {
          path: { userId },
          query: { tab, cursor, locale: regionLocale },
        },
      }),
      S.PersonPage,
    ),
  mentions: (q: string, cursor?: string) =>
    parse(
      client.GET("/api/v1/mentions", { params: { query: { q, cursor } } }),
      S.Connections,
    ),
  connections: (userId: string, tab: "fans" | "following", cursor?: string) =>
    parse(
      client.GET("/api/v1/people/{userId}/connections", {
        params: { path: { userId }, query: { tab, cursor } },
      }),
      S.Connections,
    ),
  shop: (shopId: string, cursor?: string) =>
    parse(
      client.GET("/api/v1/shops/{shopId}", {
        params: { path: { shopId }, query: { cursor, locale: regionLocale } },
      }),
      S.StorePage,
    ),
  itemComments: (
    shopId: string,
    itemId: string,
    sectionId?: string,
    cursor?: string,
  ) =>
    parse(
      client.GET("/api/v1/shops/{shopId}/items/{itemId}/comments", {
        params: { path: { shopId, itemId }, query: { sectionId, cursor } },
      }),
      S.ItemComments,
    ),
  addItemComment: (
    shopId: string,
    itemId: string,
    sectionId: string | undefined,
    content: string,
  ) =>
    parse(
      client.POST("/api/v1/shops/{shopId}/items/{itemId}/comments", {
        params: { path: { shopId, itemId }, query: { sectionId } },
        body: { content },
      }),
      S.Success,
    ),
  product: (shopId: string, productId: string) =>
    parse(
      client.GET("/api/v1/shops/{shopId}/products/{productId}", {
        params: {
          path: { shopId, productId },
          query: { locale: regionLocale },
        },
      }),
      S.ProductDetail,
    ),
  renew: () => parse(client.POST("/api/v1/auth/renew"), S.Renewal),
  me: () => parse(client.GET("/api/v1/auth/me"), S.Identity),
  logout: (access: string) =>
    parse(
      client.POST("/api/v1/auth/logout", {
        headers: { Authorization: "Bearer " + access },
      }),
      S.Success,
    ),
  google: (challenge: string) =>
    parse(
      client.POST("/api/v1/auth/google", {
        body: { client: "app", challenge },
      }),
      S.GoogleUrl,
    ),
  exchange: (code: string, verifier: string) =>
    parse(
      client.POST("/api/v1/auth/google/exchange", {
        body: { client: "app", code, verifier },
      }),
      S.Verification,
    ),
  passwordAccount: () =>
    parse(client.GET("/api/v1/auth/password-account"), S.PasswordAccount),
  passwordLogin: (email: string, password: string) =>
    parse(
      client.POST("/api/v1/auth/password-login", { body: { email, password } }),
      S.Verification,
    ),
  confirmPassword: (
    challengeId: string,
    code: string,
    purpose: S.PasswordPurpose,
    password: string,
  ) =>
    parse(
      client.POST("/api/v1/auth/password-confirm", {
        body: { challengeId, code, purpose, password },
      }),
      S.Verification,
    ),
  code: (body: S.Account) =>
    parse(
      client.POST("/api/v1/auth/code", { body: S.Destination.parse(body) }),
      S.Challenge,
    ),
  verify: (challengeId: string, code: string) =>
    parse(
      client.POST("/api/v1/auth/verify", {
        body: S.VerifyCode.parse({ client: "app", challengeId, code }),
      }),
      S.Verification,
    ),
  register: (
    ticket: string,
    nickname: string,
    avatar: number | null,
    registrationToken: string,
  ) =>
    parse(
      client.POST("/api/v1/auth/register", {
        body: S.Registration.parse({
          client: "app",
          ticket,
          nickname,
          avatar,
          registrationToken,
        }),
      }),
      S.Session,
    ),
  mapShops: (regionId: string, point?: { lat: string; lng: string }) =>
    parse(
      client.GET("/api/v1/map/shops", {
        params: { query: { regionId, ...point } },
      }),
      S.MapPage,
    ),
  regions: (point?: { lat: string; lng: string }) =>
    parse(
      client.GET("/api/v1/regions", {
        params: { query: { locale: regionLocale, ...point } },
      }),
      S.Regions,
    ),
  services: (query: S.ServiceFilter, signal: AbortSignal) =>
    parse(
      client.GET("/api/v1/home/services", { params: { query }, signal }),
      S.ServicesPage,
    ),
  config: (regionId: string) =>
    parse(
      client.GET("/api/v1/home/config", {
        params: { query: { regionId, locale: regionLocale } },
      }),
      S.HomeConfig,
    ),
  guides: (
    regionId?: string,
    q?: string,
    cursor?: string,
    signal?: AbortSignal,
  ) =>
    parse(
      client.GET("/api/v1/guides", {
        params: {
          query: { regionId, locale: regionLocale, q, cursor, limit: "12" },
        },
        signal,
      }),
      S.GuidePage,
    ),
  feed: (query: S.Query) =>
    parse(
      client.GET("/api/v1/feed", {
        params: {
          query: S.FeedQuery.parse({ ...query, locale: regionLocale }),
        },
      }),
      S.Feed,
    ),
  search: async (
    regionId: string,
    q: string,
    cursor?: string,
    point?: { lat: string; lng: string },
  ) => {
    const r = await parse(
      client.GET("/api/v1/search", {
        params: {
          query: {
            regionId,
            q,
            cursor,
            locale: regionLocale,
            ...point,
            kind: "post",
            limit: "4",
          },
        },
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
  view: (postId: string, proof: string) =>
    parse(
      client.POST("/api/v1/posts/{postId}/view", {
        params: { path: { postId } },
        body: { proof },
      }),
      S.Success,
    ),
  impression: (postId: string, proof: string) =>
    parse(
      client.POST("/api/v1/posts/{postId}/impression", {
        params: { path: { postId } },
        body: { proof },
      }),
      S.Success,
    ),
  detail: (
    postId: string,
    point?: { lat: string; lng: string },
    channelId?: string,
  ) =>
    parse(
      client.GET("/api/v1/posts/{postId}", {
        params: {
          path: { postId },
          query: { locale: regionLocale, ...point, channelId },
        },
      }),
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
  send: (
    postId: string,
    content: string,
    key: string,
    replyToId?: string,
    images?: string[],
    mentionIds?: string[],
  ) =>
    parse(
      client.POST("/api/v1/posts/{postId}/comments", {
        params: { path: { postId }, header: { "Idempotency-Key": key } },
        body: S.NewComment.parse({ content, replyToId, images, mentionIds }),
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
  deleteThread: (commentId: string) =>
    parse(
      client.DELETE("/api/v1/comments/{commentId}/thread", {
        params: { path: { commentId } },
      }),
      S.Success,
    ),
  deleteComment: (commentId: string) =>
    parse(
      client.DELETE("/api/v1/comments/{commentId}", {
        params: { path: { commentId } },
      }),
      S.Success,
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
  saved: (cursor?: string) =>
    parse(
      client.GET("/api/v1/me/saved", {
        params: { query: { cursor, limit: "50", locale: regionLocale } },
      }),
      S.Feed,
    ),
  messages: (group?: S.InboxCategory, cursor?: string) =>
    parse(
      client.GET("/api/v1/me/messages", {
        params: { query: { limit: "50", group, cursor } },
      }),
      S.Messages,
    ),
  pushDevice: (token: string, expiresAt: number) =>
    parse(
      client.PUT("/api/v1/me/push-device", { body: { token, expiresAt } }),
      S.Success,
    ),
  read: (group?: S.InboxCategory, messageId?: string) =>
    parse(
      client.PUT("/api/v1/me/messages/read-all", {
        params: { query: { group, messageId } },
      }),
      S.Unread,
    ),
};
