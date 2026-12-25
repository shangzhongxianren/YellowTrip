"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Verification = exports.Session = exports.Registration = exports.Profile = exports.VerifyCode = exports.Challenge = exports.Destination = exports.ApiError = exports.Messages = exports.Unread = exports.Relation = exports.Reaction = exports.Toggle = exports.Posted = exports.NewComment = exports.Search = exports.SearchQuery = exports.FeedQuery = exports.Paging = exports.Comments = exports.Feed = exports.Page = exports.Comment = exports.PostDetail = exports.Merchant = exports.PostCard = exports.Video = exports.Picture = exports.Author = exports.HomeConfig = exports.Regions = exports.Region = exports.Id = void 0;
const zod_1 = require("zod");
exports.Id = zod_1.z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const Count = zod_1.z.number().int().nonnegative();
const url = zod_1.z.url({ protocol: /^https$/ });
const Name = zod_1.z.string().min(1);
exports.Region = zod_1.z.object({
    id: exports.Id,
    name: Name,
    country: Name.optional(),
    city: Name.optional(),
});
exports.Regions = zod_1.z.object({ items: zod_1.z.array(exports.Region) });
exports.HomeConfig = zod_1.z.object({
    regionId: exports.Id,
    searchHint: zod_1.z.string(),
    version: Count,
    channels: zod_1.z.array(zod_1.z.object({ id: exports.Id, title: Name })),
    shortcuts: zod_1.z.array(zod_1.z.object({
        id: exports.Id,
        label: Name,
        iconKey: Name,
        target: zod_1.z.object({ kind: zod_1.z.enum(["category", "channel"]), targetId: exports.Id }),
    })),
});
exports.Author = zod_1.z.object({
    id: exports.Id,
    nickname: Name,
    avatarUrl: url.nullable(),
    cityName: Name.nullable(),
    badge: Name.nullable(),
});
exports.Picture = zod_1.z.object({
    id: exports.Id,
    kind: zod_1.z.literal("image"),
    url,
    width: Count.positive(),
    height: Count.positive(),
});
exports.Video = exports.Picture.extend({
    kind: zod_1.z.literal("video"),
    durationMs: Count.positive(),
    poster: exports.Picture,
});
const viewer = zod_1.z.object({ liked: zod_1.z.boolean() });
exports.PostCard = zod_1.z.object({
    id: exports.Id,
    title: Name,
    cover: exports.Picture,
    author: exports.Author,
    placeName: zod_1.z.string().nullable(),
    distanceM: Count.nullable(),
    likeCount: Count,
    viewer,
});
exports.Merchant = zod_1.z.object({
    id: exports.Id,
    name: Name,
    image: exports.Picture,
    category: Name,
    address: Name,
    rating: zod_1.z.number().min(0).max(5).nullable(),
    distanceM: Count.nullable(),
    pricePerPerson: zod_1.z
        .object({ amountMinor: Count, currency: zod_1.z.string().regex(/^[A-Z]{3}$/) })
        .nullable(),
});
exports.PostDetail = exports.PostCard.extend({
    regionId: exports.Id.optional(),
    googleMapsUrl: url.optional(),
    media: zod_1.z.array(zod_1.z.discriminatedUnion("kind", [exports.Picture, exports.Video])).min(1),
    body: zod_1.z.string(),
    publishedAt: zod_1.z.iso.datetime({ offset: true }),
    publishRegion: zod_1.z.string().nullable(),
    authorRating: zod_1.z.number().min(1).max(5).nullable(),
    merchant: exports.Merchant.nullable(),
    shareUrl: url,
    saveCount: Count,
    commentCount: Count,
    viewer: viewer.extend({
        saved: zod_1.z.boolean(),
        isFollowing: zod_1.z.boolean(),
        isBlocked: zod_1.z.boolean(),
        canComment: zod_1.z.boolean(),
    }),
});
exports.Comment = zod_1.z.object({
    id: exports.Id,
    postId: exports.Id,
    author: exports.Author,
    content: Name,
    createdAt: zod_1.z.iso.datetime(),
    rootId: exports.Id.nullable(),
    replyTo: zod_1.z.object({ commentId: exports.Id, userId: exports.Id, nickname: Name }).nullable(),
    replyCount: Count,
    likeCount: Count,
    viewer: viewer.extend({ canReply: zod_1.z.boolean() }),
});
const Page = (schema) => zod_1.z.object({
    items: zod_1.z.array(schema),
    nextCursor: zod_1.z.string().min(1).nullable(),
});
exports.Page = Page;
exports.Feed = (0, exports.Page)(exports.PostCard), exports.Comments = (0, exports.Page)(exports.Comment);
exports.Paging = zod_1.z.object({
    cursor: zod_1.z.string().min(1).optional(),
    limit: zod_1.z
        .string()
        .regex(/^(?:[1-9]|[1-4][0-9]|50)$/)
        .optional(),
});
const coord = (max) => zod_1.z
    .string()
    .regex(/^-?\d+(\.\d+)?$/)
    .refine((s) => Math.abs(Number(s)) <= max)
    .optional();
exports.FeedQuery = exports.Paging.extend({
    regionId: exports.Id,
    mode: zod_1.z.enum(["following", "city", "nearby", "channel"]),
    categoryId: exports.Id.optional(),
    channelId: exports.Id.optional(),
    lat: coord(90),
    lng: coord(180),
}).refine((q) => (q.mode === "channel") === !!q.channelId &&
    !!q.lat === !!q.lng &&
    (q.mode !== "nearby" || !!q.lat));
exports.SearchQuery = exports.Paging.extend({
    regionId: exports.Id,
    q: zod_1.z.string().trim().min(1).max(80),
    kind: zod_1.z.enum(["post", "merchant", "place"]).optional(),
});
exports.Search = (0, exports.Page)(zod_1.z.discriminatedUnion("kind", [
    zod_1.z.object({ kind: zod_1.z.literal("post"), post: exports.PostCard }),
    zod_1.z.object({ kind: zod_1.z.literal("merchant"), merchant: exports.Merchant }),
    zod_1.z.object({
        kind: zod_1.z.literal("place"),
        place: zod_1.z.object({ id: exports.Id, name: Name, address: Name }),
    }),
]));
exports.NewComment = zod_1.z.strictObject({
    content: zod_1.z.string().trim().min(1).max(1000),
    replyToId: exports.Id.optional(),
});
exports.Posted = zod_1.z.object({
    comment: exports.Comment,
    commentCount: Count,
    rootReplyCount: Count.nullable(),
});
exports.Toggle = zod_1.z.strictObject({ active: zod_1.z.boolean() });
exports.Reaction = exports.Toggle.extend({ count: Count });
exports.Relation = zod_1.z.object({
    isFollowing: zod_1.z.boolean(),
    isBlocked: zod_1.z.boolean(),
});
exports.Unread = zod_1.z.object({ unreadCount: Count });
exports.Messages = (0, exports.Page)(zod_1.z.object({ id: exports.Id, text: Name, author: exports.Author, unread: zod_1.z.boolean() }));
exports.ApiError = zod_1.z.object({
    code: Name,
    message: Name,
    requestId: Name,
});
exports.Destination = zod_1.z.discriminatedUnion("channel", [
    zod_1.z.object({
        channel: zod_1.z.literal("sms"),
        address: zod_1.z.string().regex(/^\+[1-9]\d{6,14}$/),
    }),
    zod_1.z.object({ channel: zod_1.z.literal("email"), address: zod_1.z.email() }),
]);
exports.Challenge = zod_1.z.object({
    challengeId: exports.Id,
    retryAfter: zod_1.z.number().int().positive(),
});
exports.VerifyCode = zod_1.z.object({
    challengeId: exports.Id,
    code: zod_1.z.string().regex(/^\d{6}$/),
});
exports.Profile = zod_1.z.object({
    nickname: zod_1.z.string().trim().min(1).max(20),
    avatar: zod_1.z.number().int().min(0).max(8).nullable(),
});
exports.Registration = exports.Profile.extend({ ticket: exports.Id });
exports.Session = exports.Profile.extend({
    userId: exports.Id,
    token: zod_1.z.string().min(1),
    expiresAt: zod_1.z.number().int().positive(),
});
exports.Verification = zod_1.z.union([exports.Session, zod_1.z.object({ ticket: exports.Id })]);
