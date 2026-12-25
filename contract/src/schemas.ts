import { z } from "zod";
export const Id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const Count = z.number().int().nonnegative();
const url = z.url({ protocol: /^https$/ });
const Name = z.string().min(1);
export const Region = z.object({
  id: Id,
  name: Name,
  country: Name.optional(),
  city: Name.optional(),
});
export const Regions = z.object({ items: z.array(Region) });
export const HomeConfig = z.object({
  regionId: Id,
  searchHint: z.string(),
  version: Count,
  channels: z.array(z.object({ id: Id, title: Name })),
  shortcuts: z.array(
    z.object({
      id: Id,
      label: Name,
      iconKey: Name,
      target: z.object({ kind: z.enum(["category", "channel"]), targetId: Id }),
    }),
  ),
});
export const Author = z.object({
  id: Id,
  nickname: Name,
  avatarUrl: url.nullable(),
  cityName: Name.nullable(),
  badge: Name.nullable(),
});
export const Picture = z.object({
  id: Id,
  kind: z.literal("image"),
  url,
  width: Count.positive(),
  height: Count.positive(),
});
export const Video = Picture.extend({
  kind: z.literal("video"),
  durationMs: Count.positive(),
  poster: Picture,
});
const viewer = z.object({ liked: z.boolean() });
export const PostCard = z.object({
  id: Id,
  title: Name,
  cover: Picture,
  author: Author,
  placeName: z.string().nullable(),
  distanceM: Count.nullable(),
  likeCount: Count,
  viewer,
});
export const Merchant = z.object({
  id: Id,
  name: Name,
  image: Picture,
  category: Name,
  address: Name,
  rating: z.number().min(0).max(5).nullable(),
  distanceM: Count.nullable(),
  pricePerPerson: z
    .object({ amountMinor: Count, currency: z.string().regex(/^[A-Z]{3}$/) })
    .nullable(),
});
export const PostDetail = PostCard.extend({
  regionId: Id.optional(),
  googleMapsUrl: url.optional(),
  media: z.array(z.discriminatedUnion("kind", [Picture, Video])).min(1),
  body: z.string(),
  publishedAt: z.iso.datetime({ offset: true }),
  publishRegion: z.string().nullable(),
  authorRating: z.number().min(1).max(5).nullable(),
  merchant: Merchant.nullable(),
  shareUrl: url,
  saveCount: Count,
  commentCount: Count,
  viewer: viewer.extend({
    saved: z.boolean(),
    isFollowing: z.boolean(),
    isBlocked: z.boolean(),
    canComment: z.boolean(),
  }),
});
export const Comment = z.object({
  id: Id,
  postId: Id,
  author: Author,
  content: Name,
  createdAt: z.iso.datetime(),
  rootId: Id.nullable(),
  replyTo: z.object({ commentId: Id, userId: Id, nickname: Name }).nullable(),
  replyCount: Count,
  likeCount: Count,
  viewer: viewer.extend({ canReply: z.boolean() }),
});
export const Page = <T extends z.ZodType>(schema: T) =>
  z.object({
    items: z.array(schema),
    nextCursor: z.string().min(1).nullable(),
  });
export const Feed = Page(PostCard),
  Comments = Page(Comment);
export const Paging = z.object({
  cursor: z.string().min(1).optional(),
  limit: z
    .string()
    .regex(/^(?:[1-9]|[1-4][0-9]|50)$/)
    .optional(),
});
const coord = (max: number) =>
  z
    .string()
    .regex(/^-?\d+(\.\d+)?$/)
    .refine((s) => Math.abs(Number(s)) <= max)
    .optional();
export const FeedQuery = Paging.extend({
  regionId: Id,
  mode: z.enum(["following", "city", "nearby", "channel"]),
  categoryId: Id.optional(),
  channelId: Id.optional(),
  lat: coord(90),
  lng: coord(180),
}).refine(
  (q) =>
    (q.mode === "channel") === !!q.channelId &&
    !!q.lat === !!q.lng &&
    (q.mode !== "nearby" || !!q.lat),
);
export const SearchQuery = Paging.extend({
  regionId: Id,
  q: z.string().trim().min(1).max(80),
  kind: z.enum(["post", "merchant", "place"]).optional(),
});
export const Search = Page(
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("post"), post: PostCard }),
    z.object({ kind: z.literal("merchant"), merchant: Merchant }),
    z.object({
      kind: z.literal("place"),
      place: z.object({ id: Id, name: Name, address: Name }),
    }),
  ]),
);
export const NewComment = z.strictObject({
  content: z.string().trim().min(1).max(1000),
  replyToId: Id.optional(),
});
export const Posted = z.object({
  comment: Comment,
  commentCount: Count,
  rootReplyCount: Count.nullable(),
});
export const Toggle = z.strictObject({ active: z.boolean() });
export const Reaction = Toggle.extend({ count: Count });
export const Relation = z.object({
  isFollowing: z.boolean(),
  isBlocked: z.boolean(),
});
export const Unread = z.object({ unreadCount: Count });
export const Messages = Page(
  z.object({ id: Id, text: Name, author: Author, unread: z.boolean() }),
);
export const ApiError = z.object({
  code: Name,
  message: Name,
  requestId: Name,
});
export const Destination = z.discriminatedUnion("channel", [
  z.object({
    channel: z.literal("sms"),
    address: z.string().regex(/^\+[1-9]\d{6,14}$/),
  }),
  z.object({ channel: z.literal("email"), address: z.email() }),
]);
export const Challenge = z.object({
  challengeId: Id,
  retryAfter: z.number().int().positive(),
});
export const VerifyCode = z.object({
  challengeId: Id,
  code: z.string().regex(/^\d{6}$/),
});
export const Profile = z.object({
  nickname: z.string().trim().min(1).max(20),
  avatar: z.number().int().min(0).max(8).nullable(),
});
export const Registration = Profile.extend({ ticket: Id });
export const Session = Profile.extend({
  userId: Id,
  token: z.string().min(1),
  expiresAt: z.number().int().positive(),
});
export const Verification = z.union([Session, z.object({ ticket: Id })]);
export type Account = z.infer<typeof Destination>;
export type AuthSession = z.infer<typeof Session>;
export type Card = z.infer<typeof PostCard>;
export type Detail = z.infer<typeof PostDetail>;
export type Reply = z.infer<typeof Comment>;
export type ImageData = z.infer<typeof Picture>;
export type Query = z.infer<typeof FeedQuery>;
