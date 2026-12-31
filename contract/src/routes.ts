import { createRoute, z } from "@hono/zod-openapi";
import * as s from "./schemas";
const json = <T extends z.ZodType>(schema: T) => ({
  content: { "application/json": { schema } },
  description: "JSON",
});
const ok = <T extends z.ZodType>(schema: T) => ({
  200: json(schema),
  default: json(s.ApiError),
});
const post = z.object({ postId: s.Id });
const toggle = { ...json(s.Toggle), required: true };
export const routes = [
  createRoute({
    method: "get",
    path: "/api/v1/shops/{shopId}/reviews",
    request: { params: s.StoreKey, query: s.Paging },
    responses: ok(s.ItemComments),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/shops/{shopId}/reviews",
    request: {
      params: s.StoreKey,
      body: { ...json(s.ShopReview), required: true },
    },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/shops/{shopId}/favorite",
    request: {
      params: s.StoreKey,
      body: { ...json(s.SaveStore), required: true },
    },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/store-favorites",
    request: { query: s.Paging },
    responses: ok(s.SavedStores),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/review-images",
    request: {
      body: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: z.object({
              file: z.string().openapi({ format: "binary" }),
            }),
          },
        },
      },
    },
    responses: ok(s.Upload),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/shops/{shopId}/items/{itemId}/comments",
    request: { params: s.StoreItem, query: s.ItemQuery },
    responses: ok(s.ItemComments),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/shops/{shopId}/items/{itemId}/comments",
    request: {
      params: s.StoreItem,
      query: s.ItemScope,
      body: { ...json(s.AddItemComment), required: true },
    },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/store-binding",
    request: { body: { ...json(s.StoreBinding), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/profile",
    request: { body: { ...json(s.EditProfile), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/store",
    request: { query: s.StoreKey },
    responses: ok(s.StoreDesign),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/store",
    request: { body: { ...json(s.StoreDesign), required: true } },
    responses: ok(s.StoreDesign),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/translate-product",
    request: { body: { ...json(s.TranslateProduct), required: true } },
    responses: ok(s.ProductCopy),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/people/{userId}",
    request: { params: z.object({ userId: s.Id }), query: s.PeopleQuery },
    responses: ok(s.PersonPage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/mentions",
    request: { query: s.MentionQuery },
    responses: ok(s.Connections),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/people/{userId}/connections",
    request: { params: z.object({ userId: s.Id }), query: s.ConnectionQuery },
    responses: ok(s.Connections),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/shops/{shopId}",
    request: { params: s.StoreKey, query: s.SavedQuery },
    responses: ok(s.StorePage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/shops/{shopId}/products/{productId}",
    request: {
      params: s.StoreKey.extend({ productId: s.Id }),
      query: z.object({ locale: s.Language.optional() }),
    },
    responses: ok(s.ProductDetail),
  }),

  createRoute({
    method: "get",
    path: "/api/v1/home/launch-ad",
    responses: ok(s.LaunchPlacement),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/home/mine-ad",
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/mine-ad",
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/mine-ad",
    request: { body: { ...json(s.MineAd), required: true } },
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/home/home-banner",
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/home-banner",
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/home-banner",
    request: { body: { ...json(s.HomeBannerInput), required: true } },
    responses: ok(s.MinePlacement),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/playback",
    request: { body: { ...json(s.PlaybackInput), required: true } },
    responses: ok(s.Playback),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/midroll",
    responses: ok(s.Midroll),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/midroll",
    request: { body: { ...json(s.Midroll), required: true } },
    responses: ok(s.Midroll),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/video",
    request: { query: z.object({ url: z.string() }) },
    responses: ok(s.VideoStatus),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/video",
    request: {
      body: { ...json(z.object({ url: z.string() })), required: true },
    },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/launch-ad",
    responses: ok(s.LaunchPlacement),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/launch-ad",
    request: { body: { ...json(s.LaunchAd), required: true } },
    responses: ok(s.LaunchPlacement),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/navigation",
    responses: ok(s.Navigation),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/navigation",
    request: { body: { ...json(s.NavigationItem), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "delete",
    path: "/api/v1/admin/navigation",
    request: { query: s.NavigationKey },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/languages",
    responses: ok(s.Languages),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/languages",
    request: { body: { ...json(s.LanguageKey), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "delete",
    path: "/api/v1/admin/languages",
    request: { query: s.LanguageKey },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/translate-place",
    request: { body: { ...json(s.PlaceTranslation), required: true } },
    responses: ok(s.TranslatedName),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/translations",
    request: { query: s.ArticleKey },
    responses: ok(s.Translations),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/translations",
    request: { body: { ...json(s.TranslationKey), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/translations",
    request: { body: { ...json(s.TranslationEdit), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/regions",
    responses: ok(s.Places),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/regions",
    request: { body: { ...json(s.Place), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "delete",
    path: "/api/v1/admin/regions",
    request: { query: s.PlaceKey },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/users",
    request: { query: s.UserSearch },
    responses: ok(s.UserPage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/activity",
    request: { query: s.ActivityQuery },
    responses: ok(s.ActivityPage),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/moderation",
    request: { body: { ...json(s.Moderation), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/staff",
    responses: ok(s.StaffList),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/staff",
    request: { body: { ...json(s.StaffInput), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/staff",
    request: { body: { ...json(s.StaffInput), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/data",
    responses: ok(s.AdminData),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/regions",
    request: { body: { ...json(s.Place), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/shops",
    request: { body: { ...json(s.ShopInput), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/admin/articles",
    request: { body: { ...json(s.ArticleInput), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/credits",
    request: { body: { ...json(s.Credit), required: true } },
    responses: ok(s.Receipt),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/campaigns",
    request: { body: { ...json(s.CampaignInput), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/video-part",
    request: {
      body: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: z.object({
              file: z.string().openapi({ format: "binary" }),
              id: z.string().optional(),
              index: z.string(),
              total: z.string(),
              poster: z.string().openapi({ format: "binary" }).optional(),
              watermark: z.string().max(32).optional(),
            }),
          },
        },
      },
    },
    responses: ok(s.VideoPart),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/media",
    request: {
      body: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: z.object({
              file: z.string().openapi({ format: "binary" }),
              watermark: z.string().max(32).optional(),
              poster: z.string().openapi({ format: "binary" }).optional(),
            }),
          },
        },
      },
    },
    responses: ok(s.Upload),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/posts/{postId}/view",
    request: { params: post, body: { ...json(s.EventProof), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/posts/{postId}/impression",
    request: { params: post, body: { ...json(s.EventProof), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/google",
    request: { body: { ...json(s.GoogleStart), required: true } },
    responses: ok(s.GoogleUrl),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/google/exchange",
    request: { body: { ...json(s.GoogleExchange), required: true } },
    responses: ok(s.Verification),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/renew",
    responses: ok(s.Renewal),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/auth/me",
    responses: ok(s.Identity),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/logout",
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/auth/password-account",
    responses: ok(s.PasswordAccount),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/password-login",
    request: { body: { ...json(s.PasswordLogin), required: true } },
    responses: ok(s.Verification),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/password-confirm",
    request: { body: { ...json(s.PasswordConfirmation), required: true } },
    responses: ok(s.Verification),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/code",
    request: { body: { ...json(s.Destination), required: true } },
    responses: ok(s.Challenge),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/verify",
    request: { body: { ...json(s.VerifyCode), required: true } },
    responses: ok(s.Verification),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/auth/register",
    request: { body: { ...json(s.Registration), required: true } },
    responses: ok(s.Session),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/map/shops",
    request: { query: s.MapQuery },
    responses: ok(s.MapPage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/regions",
    request: { query: s.Coordinates },
    responses: ok(s.Regions),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/home/services",
    request: { query: s.ServicesQuery },
    responses: ok(s.ServicesPage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/home/config",
    request: { query: s.HomeQuery },
    responses: ok(s.HomeConfig),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/guides",
    request: { query: s.GuideQuery },
    responses: ok(s.GuidePage),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/feed",
    request: { query: s.FeedQuery },
    responses: ok(s.Feed),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/search",
    request: { query: s.SearchQuery },
    responses: ok(s.Search),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/posts/{postId}",
    request: { params: post, query: s.DetailQuery },
    responses: ok(s.PostDetail),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/posts/{postId}/comments",
    request: {
      params: post,
      query: s.Paging.extend({ sort: z.enum(["hot", "latest"]).optional() }),
    },
    responses: ok(s.Comments),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/comments/{rootId}/replies",
    description:
      "按点赞数降序、回复 ID 升序排序后分页。首屏和后续页均传 limit=3，下一页传上页返回的 nextCursor。",
    request: { params: z.object({ rootId: s.Id }), query: s.Paging },
    responses: ok(s.Comments),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/posts/{postId}/comments",
    request: {
      params: post,
      headers: z.object({ "Idempotency-Key": s.Id }),
      body: { ...json(s.NewComment), required: true },
    },
    responses: { 201: json(s.Posted), default: json(s.ApiError) },
  }),
  ...(["like", "save"] as const).map((action) =>
    createRoute({
      method: "put",
      path: `/api/v1/posts/{postId}/${action}`,
      request: { params: post, body: toggle },
      responses: ok(s.Reaction),
    }),
  ),
  createRoute({
    method: "delete",
    path: "/api/v1/comments/{commentId}/thread",
    request: { params: z.object({ commentId: s.Id }) },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "delete",
    path: "/api/v1/comments/{commentId}",
    request: { params: z.object({ commentId: s.Id }) },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/comments/{commentId}/like",
    request: { params: z.object({ commentId: s.Id }), body: toggle },
    responses: ok(s.Reaction),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/users/{userId}/follow",
    request: { params: z.object({ userId: s.Id }), body: toggle },
    responses: ok(s.Relation),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/chats",
    request: { query: s.ChatQuery },
    responses: ok(s.Chats),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/me/chats",
    request: { body: { ...json(s.ChatAction), required: true } },
    responses: ok(s.ChatResult),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/admin/chats",
    request: { query: s.ChatQuery },
    responses: ok(s.Chats),
  }),
  createRoute({
    method: "post",
    path: "/api/v1/admin/chats",
    request: { body: { ...json(s.ChatAction), required: true } },
    responses: ok(s.ChatResult),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/settings",
    responses: ok(s.AccountSettings),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/me/profile",
    request: { body: { ...json(s.EditProfile), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/me/comment-notifications",
    request: { body: { ...json(s.Toggle), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/messages/unread-count",
    responses: ok(s.Unread),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/saved",
    request: { query: s.SavedQuery },
    responses: ok(s.Feed),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/messages",
    request: { query: s.Paging.extend(s.InboxFilter.shape) },
    responses: ok(s.Messages),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/me/push-device",
    request: { body: { ...json(s.PushDevice), required: true } },
    responses: ok(s.Success),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/me/messages/read-all",
    request: { query: s.InboxFilter.extend({ messageId: s.Id.optional() }) },
    responses: ok(s.Unread),
  }),
];
