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
    path: "/api/v1/regions",
    responses: ok(s.Regions),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/home/config",
    request: { query: z.object({ regionId: s.Id }) },
    responses: ok(s.HomeConfig),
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
    request: { params: post },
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
    path: "/api/v1/me/messages/unread-count",
    responses: ok(s.Unread),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/saved",
    request: { query: s.Paging },
    responses: ok(s.Feed),
  }),
  createRoute({
    method: "get",
    path: "/api/v1/me/messages",
    request: { query: s.Paging },
    responses: ok(s.Messages),
  }),
  createRoute({
    method: "put",
    path: "/api/v1/me/messages/read-all",
    responses: ok(s.Unread),
  }),
];
