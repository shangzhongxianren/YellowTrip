"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MapQuery = exports.HomeQuery = exports.Translations = exports.TranslationEdit = exports.ArticleText = exports.TranslationKey = exports.TranslatedName = exports.PlaceTranslation = exports.ArticleKey = exports.Languages = exports.LanguageKey = exports.SavedQuery = exports.Language = exports.Paging = exports.Comments = exports.Feed = exports.Page = exports.Comment = exports.MAX_REVIEW_IMAGES = exports.PostDetail = exports.ContentBlock = exports.Merchant = exports.PostCard = exports.Topics = exports.Topic = exports.Video = exports.Picture = exports.Author = exports.HomeConfig = exports.Navigation = exports.MinePlacement = exports.HomeBannerInput = exports.HomeSlides = exports.MineAd = exports.LaunchPlacement = exports.LaunchAd = exports.VideoStatus = exports.Midroll = exports.Playback = exports.PlaybackInput = exports.NavigationKey = exports.NavigationItem = exports.ServiceTabs = exports.ServiceTab = exports.ServiceIcon = exports.Shortcut = exports.Section = exports.Regions = exports.Region = exports.Id = void 0;
exports.ItemComment = exports.ItemQuery = exports.ItemScope = exports.StoreItem = exports.StoreKey = exports.ShopSection = exports.ProductInput = exports.ProductDetail = exports.ServicesPage = exports.ServiceShop = exports.ServicesQuery = exports.ProductSummary = exports.TranslateProduct = exports.ProductCopy = exports.AccountSettings = exports.EditProfile = exports.Identity = exports.Verification = exports.Session = exports.Registration = exports.Profile = exports.PasswordAccount = exports.PasswordConfirmation = exports.PasswordLogin = exports.NewPassword = exports.VerifyCode = exports.Renewal = exports.LoginClient = exports.Challenge = exports.Destination = exports.ApiError = exports.Messages = exports.Interaction = exports.PushDevice = exports.Unread = exports.InboxFilter = exports.InboxGroup = exports.Relation = exports.Reaction = exports.Toggle = exports.Posted = exports.NewComment = exports.Search = exports.SearchQuery = exports.GuidePage = exports.GuideArticle = exports.GuideQuery = exports.FeedQuery = exports.MapPage = exports.MapShop = void 0;
exports.ChatThread = exports.ChatAction = exports.ChatQuery = exports.prependHistory = exports.syncChat = exports.watchChats = exports.channelPath = exports.Metric = exports.Campaign = exports.CampaignInput = exports.Receipt = exports.Credit = exports.ArticleRow = exports.ArticleInput = exports.VideoPart = exports.Upload = exports.ShopRow = exports.ShopInput = exports.ActivityPage = exports.ActivityQuery = exports.Moderation = exports.UserPage = exports.AppUser = exports.StoreBinding = exports.UserSearch = exports.PlaceKey = exports.Places = exports.Place = exports.Area = exports.City = exports.Country = exports.Coordinates = exports.DetailQuery = exports.Success = exports.GoogleExchange = exports.GoogleUrl = exports.GoogleStart = exports.StorePage = exports.Connections = exports.ConnectionQuery = exports.MentionQuery = exports.PersonPage = exports.PeopleQuery = exports.ActivityEntry = exports.StoreDesign = exports.SavedStores = exports.SaveStore = exports.ShopReview = exports.AddItemComment = exports.ItemComments = void 0;
exports.errors = exports.EventProof = exports.AdminData = exports.StaffList = exports.StaffMember = exports.StaffInput = exports.StaffRole = exports.ChatResult = exports.Chats = exports.ChatLine = void 0;
exports.serviceIcon = serviceIcon;
exports.bannerPreset = bannerPreset;
exports.imageTone = imageTone;
exports.businessError = businessError;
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
    cityId: exports.Id.optional(),
    countryId: exports.Id.optional(),
    popular: zod_1.z.boolean().optional(),
});
exports.Regions = zod_1.z.object({
    items: zod_1.z.array(exports.Region),
    locatedId: exports.Id.nullable().optional(),
});
const layout = zod_1.z.enum(["waterfall", "card", "services"]).optional();
const iconStyle = zod_1.z.enum(["plain", "round", "tile"]).optional();
const serviceCategory = zod_1.z.string().trim().min(1).max(80).nullish();
exports.Section = zod_1.z.object({
    layout,
    serviceCategory,
    id: exports.Id,
    title: zod_1.z.string().trim().min(1).max(16),
    position: Count.max(999),
});
exports.Shortcut = exports.Section.extend({
    iconStyle,
    page: Count.min(1).max(20),
    position: Count.min(1).max(15),
    iconKey: zod_1.z.enum([
        "food",
        "fun",
        "hotel",
        "coast",
        "cafe",
        "trips",
        "night",
        "gallery",
        "massage",
        "ride",
        "mountain",
        "plane",
        "pin",
    ]),
    iconUrl: url.nullable(),
    channelId: exports.Id.nullable(),
    category: zod_1.z.string().trim().min(1).max(80).nullable(),
});
exports.ServiceIcon = zod_1.z.enum([
    "foot",
    "hands",
    "flower",
    "leaf",
    "sun",
    "sparkles",
    "heart",
    "coffee",
    "scissors",
    "hotel",
    "food",
]);
exports.ServiceTab = zod_1.z.object({
    title: zod_1.z
        .string()
        .trim()
        .min(1)
        .max(10)
        .refine((v) => v !== "推荐"),
    source: zod_1.z.string().trim().min(1).max(40),
    icon: exports.ServiceIcon,
});
exports.ServiceTabs = zod_1.z
    .array(exports.ServiceTab)
    .max(30)
    .refine((rows) => new Set(rows.map((x) => x.source)).size === rows.length &&
    new Set(rows.map((x) => x.title)).size === rows.length);
function serviceIcon(source) {
    if (/足/.test(source))
        return "foot";
    if (/推拿/.test(source))
        return "hands";
    if (/肩/.test(source))
        return "leaf";
    if (/头/.test(source))
        return "sun";
    if (/SPA/i.test(source))
        return "flower";
    return "sparkles";
}
exports.NavigationItem = zod_1.z.discriminatedUnion("kind", [
    exports.Section.extend({
        kind: zod_1.z.literal("channel"),
        serviceTabs: exports.ServiceTabs.nullish(),
    }),
    exports.Shortcut.extend({
        kind: zod_1.z.literal("shortcut"),
        serviceTabs: exports.ServiceTabs.nullish(),
    }),
]);
exports.NavigationKey = zod_1.z.object({
    kind: zod_1.z.enum(["channel", "shortcut"]),
    id: exports.Id,
});
exports.PlaybackInput = zod_1.z.object({ url, launch: zod_1.z.boolean() });
exports.Playback = zod_1.z.object({
    path: zod_1.z.string().startsWith("/api/v1/hls/"),
    at: zod_1.z.number().nonnegative(),
    length: zod_1.z.number().nonnegative(),
});
exports.Midroll = zod_1.z.object({
    enabled: zod_1.z.boolean(),
    seconds: zod_1.z.number().int().min(2).max(600),
    urls: zod_1.z.array(url).max(30),
});
exports.VideoStatus = zod_1.z.object({
    previewPath: zod_1.z.string().optional(),
    attempts: Count.optional(),
    failure: zod_1.z.enum(["container", "source", "encode", "storage"]).nullish(),
    status: zod_1.z.enum(["queued", "processing", "ready", "failed"]),
    watermark: zod_1.z.string(),
    progress: zod_1.z
        .object({
        percent: zod_1.z.number().int().min(0).max(100),
        stage: zod_1.z.literal("source").optional(),
        edges: zod_1.z.array(zod_1.z.number().int().positive()).max(3).optional(),
        edge: zod_1.z.number().int().positive().optional(),
        step: zod_1.z.number().int().positive().optional(),
        total: zod_1.z.number().int().positive().optional(),
    })
        .nullish(),
    qualities: zod_1.z.array(zod_1.z.number().int().positive()).nullish(),
});
exports.LaunchAd = zod_1.z.object({
    enabled: zod_1.z.boolean(),
    kind: zod_1.z.enum(["image", "video"]),
    mediaUrl: url,
    shopId: exports.Id,
    seconds: zod_1.z.number().int().min(1).max(15),
});
exports.LaunchPlacement = zod_1.z.object({ ad: exports.LaunchAd.nullable() });
function bannerPreset(slot) {
    return {
        shopId: slot === "home" ? "sea" : "coffee",
        mediaUrl: "https://yellow-trip-admin-dev.pages.dev/banner-" + slot + "-v1.jpg",
    };
}
exports.MineAd = exports.LaunchAd.pick({
    enabled: true,
    mediaUrl: true,
    shopId: true,
});
function imageTone(rgb) {
    const mean = (rgb[0] + rgb[1] + rgb[2]) / 3;
    // Keep the brand hue dark enough for white text.
    return ("#" +
        rgb
            .map((v) => Math.min(91, Math.max(20, Math.round(20 + mean * 0.24 + (v - mean) * 1.25))).toString(16))
            .join(""));
}
const coverTone = zod_1.z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .refine((color) => [1, 3, 5].every((n) => parseInt(color.slice(n, n + 2), 16) <= 91))
    .nullish();
exports.HomeSlides = zod_1.z
    .array(exports.MineAd)
    .max(10)
    .refine((ads) => new Set(ads.map((x) => x.mediaUrl)).size === ads.length);
exports.HomeBannerInput = zod_1.z.union([zod_1.z.object({ ads: exports.HomeSlides }), exports.MineAd]);
const BannerSlide = exports.MineAd.extend({ coverTone });
exports.MinePlacement = zod_1.z.object({
    ad: BannerSlide.nullable(),
    ads: zod_1.z.array(BannerSlide).max(10).optional(),
});
exports.Navigation = zod_1.z.object({
    channels: zod_1.z.array(exports.Section),
    shortcuts: zod_1.z.array(exports.Shortcut),
});
exports.HomeConfig = zod_1.z.object({
    regionId: exports.Id,
    searchHint: zod_1.z.string(),
    version: Count,
    channels: zod_1.z.array(zod_1.z.object({ id: exports.Id, title: Name, layout, serviceCategory })),
    shortcuts: zod_1.z.array(zod_1.z.object({
        id: exports.Id,
        label: Name,
        layout,
        iconStyle,
        serviceCategory,
        iconKey: Name,
        iconUrl: url.nullable().optional(),
        page: Count.optional(),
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
exports.Topic = zod_1.z
    .string()
    .min(1)
    .max(24)
    .regex(/^[\p{L}\p{M}\p{N}_-]+$/u);
exports.Topics = zod_1.z.array(exports.Topic).max(8);
exports.PostCard = zod_1.z.object({
    video: zod_1.z.boolean().optional(),
    topics: exports.Topics.optional(),
    preview: zod_1.z
        .object({
        intro: zod_1.z.string().max(512),
        mediaCount: Count,
        videoUrl: url.optional(),
        durationMs: Count.positive().optional(),
    })
        .optional(),
    channelId: exports.Id.optional(),
    id: exports.Id,
    title: Name,
    cover: exports.Picture,
    author: exports.Author,
    placeName: zod_1.z.string().nullable(),
    locationLabel: Name.optional(),
    outsideNearby: zod_1.z.boolean().optional(),
    distanceM: Count.nullable(),
    promoted: zod_1.z.boolean().optional(),
    impressionId: exports.Id.optional(),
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
exports.ContentBlock = zod_1.z.object({
    posterUrl: url.optional(),
    type: zod_1.z.enum(["text", "image", "video"]),
    value: zod_1.z.string().max(12000),
    width: Count.positive().max(30000).optional(),
    height: Count.positive().max(30000).optional(),
    durationMs: Count.positive().optional(),
});
exports.PostDetail = exports.PostCard.extend({
    viewId: exports.Id.optional(),
    related: zod_1.z.array(exports.PostCard).max(6).optional(),
    regionId: exports.Id.optional(),
    googleMapsUrl: url.optional(),
    media: zod_1.z.array(zod_1.z.discriminatedUnion("kind", [exports.Picture, exports.Video])).min(1),
    body: zod_1.z.string(),
    blocks: zod_1.z.array(exports.ContentBlock).max(60).optional(),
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
exports.MAX_REVIEW_IMAGES = 6;
const reviewImages = zod_1.z.array(url).max(exports.MAX_REVIEW_IMAGES);
const mentions = zod_1.z.array(zod_1.z.object({ id: exports.Id, nickname: Name })).max(10);
const attachments = {
    images: reviewImages.optional(),
    mentionIds: zod_1.z.array(exports.Id).max(10).optional(),
};
exports.Comment = zod_1.z.object({
    images: reviewImages.optional(),
    mentions: mentions.optional(),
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
exports.Feed = (0, exports.Page)(exports.PostCard), exports.Comments = (0, exports.Page)(exports.Comment.extend({ topReplies: zod_1.z.array(exports.Comment).max(3).optional() }));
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
exports.Language = zod_1.z
    .string()
    .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8}){0,3}$/);
exports.SavedQuery = exports.Paging.extend({ locale: exports.Language.optional() });
exports.LanguageKey = zod_1.z.object({ code: exports.Language });
exports.Languages = zod_1.z.array(exports.LanguageKey);
exports.ArticleKey = zod_1.z.object({ postId: exports.Id });
exports.PlaceTranslation = exports.LanguageKey.extend({
    name: zod_1.z.string().trim().min(1).max(80),
});
exports.TranslatedName = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(80),
});
exports.TranslationKey = exports.ArticleKey.extend({
    code: exports.Language,
    version: zod_1.z.uuid(),
    revision: zod_1.z.uuid().nullable(),
});
exports.ArticleText = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(160),
    place: zod_1.z.string().max(180),
    texts: zod_1.z.array(zod_1.z.string().max(12000)).max(60),
});
exports.TranslationEdit = exports.TranslationKey.extend({ content: exports.ArticleText });
exports.Translations = zod_1.z.object({
    version: zod_1.z.uuid(),
    source: exports.ArticleText,
    items: zod_1.z.array(exports.LanguageKey.extend({
        revision: zod_1.z.uuid().nullable(),
        status: zod_1.z.enum([
            "empty",
            "queued",
            "failed",
            "manual",
            "translated",
            "stale",
        ]),
        content: exports.ArticleText.nullable(),
    })),
});
exports.HomeQuery = zod_1.z.object({
    regionId: exports.Id,
    locale: exports.Language.optional(),
});
exports.MapQuery = zod_1.z
    .object({
    regionId: exports.Id,
    lat: coord(90),
    lng: coord(180),
})
    .refine((q) => !!q.lat === !!q.lng);
exports.MapShop = zod_1.z.object({
    coverTone,
    id: exports.Id,
    name: Name,
    category: Name,
    address: zod_1.z.string(),
    lat: zod_1.z.number().min(-90).max(90),
    lng: zod_1.z.number().min(-180).max(180),
    distanceM: Count.nullable(),
    rating: zod_1.z.number().min(0).max(5).nullable(),
    reviews: Count,
    hours: zod_1.z.string(),
    images: zod_1.z.array(url).max(3),
});
exports.MapPage = zod_1.z.object({
    browserKey: zod_1.z
        .string()
        .regex(/^[A-Za-z0-9_-]{20,160}$/)
        .optional(),
    items: zod_1.z.array(exports.MapShop).max(60),
});
exports.FeedQuery = exports.Paging.extend({
    surface: zod_1.z.literal("video").optional(),
    locale: exports.Language.optional(),
    regionId: exports.Id.optional(),
    mode: zod_1.z.enum(["following", "city", "nearby", "channel"]),
    categoryId: exports.Id.optional(),
    channelId: exports.Id.optional(),
    lat: coord(90),
    lng: coord(180),
}).refine((q) => (q.mode === "channel") === !!q.channelId &&
    !!q.lat === !!q.lng &&
    (q.mode !== "nearby" || !!q.lat));
exports.GuideQuery = exports.Paging.extend({
    regionId: exports.Id.optional(),
    locale: exports.Language.optional(),
    q: Name.max(80).optional(),
});
exports.GuideArticle = zod_1.z.object({
    post: exports.PostCard,
    merchant: exports.Merchant.pick({
        id: true,
        name: true,
        address: true,
        rating: true,
    }),
});
exports.GuidePage = (0, exports.Page)(exports.GuideArticle);
exports.SearchQuery = exports.Paging.extend({
    locale: exports.Language.optional(),
    lat: coord(90),
    lng: coord(180),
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
    ...attachments,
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
exports.InboxGroup = zod_1.z.enum(["likes", "comments", "fans"]);
exports.InboxFilter = zod_1.z.object({ group: exports.InboxGroup.optional() });
exports.Unread = zod_1.z.object({
    unreadCount: Count,
    likes: Count.optional(),
    comments: Count.optional(),
    fans: Count.optional(),
    latestComment: zod_1.z
        .object({ id: exports.Id, postId: exports.Id, created: zod_1.z.string(), reply: zod_1.z.boolean() })
        .optional(),
});
exports.PushDevice = zod_1.z.object({
    token: zod_1.z
        .string()
        .min(32)
        .max(512)
        .regex(/^[A-Za-z0-9_:-]+$/),
    expiresAt: zod_1.z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});
exports.Interaction = zod_1.z.enum([
    "post_like",
    "post_comment",
    "comment_like",
    "comment_reply",
]);
exports.Messages = (0, exports.Page)(zod_1.z.object({
    group: exports.InboxGroup.optional(),
    created: zod_1.z.string().optional(),
    id: exports.Id,
    text: Name,
    author: exports.Author,
    unread: zod_1.z.boolean(),
    kind: exports.Interaction.optional(),
    postId: exports.Id.optional(),
    commentId: exports.Id.optional(),
}));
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
exports.LoginClient = zod_1.z.enum(["app", "admin"]);
exports.Renewal = zod_1.z.object({ expiresAt: zod_1.z.number().int().positive() });
exports.VerifyCode = zod_1.z.object({
    client: exports.LoginClient.optional(),
    challengeId: exports.Id,
    code: zod_1.z.string().regex(/^\d{6}$/),
});
exports.NewPassword = zod_1.z
    .string()
    .min(8)
    .max(72)
    .refine((value) => value.trim().length > 0 && new TextEncoder().encode(value).length <= 72);
exports.PasswordLogin = zod_1.z.object({
    email: zod_1.z.email(),
    password: zod_1.z.string().min(1).max(128),
});
exports.PasswordConfirmation = exports.VerifyCode.pick({
    challengeId: true,
    code: true,
}).extend({
    password: exports.NewPassword,
    purpose: zod_1.z.enum(["signup", "reset", "change"]),
});
exports.PasswordAccount = zod_1.z.object({ email: zod_1.z.email().nullable() });
exports.Profile = zod_1.z.object({
    nickname: zod_1.z.string().trim().min(1).max(20),
    avatar: zod_1.z.number().int().min(0).max(8).nullable(),
});
exports.Registration = exports.Profile.extend({
    client: zod_1.z.literal("app").optional(),
    ticket: exports.Id,
    registrationToken: Name,
});
exports.Session = exports.Profile.extend({
    googleLogin: zod_1.z.boolean().optional(),
    userId: exports.Id,
    token: zod_1.z.string().min(1),
    expiresAt: zod_1.z.number().int().positive(),
});
exports.Verification = zod_1.z.union([
    exports.Session,
    zod_1.z.object({ ticket: exports.Id, registrationToken: Name }),
]);
exports.Identity = exports.Profile.extend({
    userId: exports.Id,
    admin: zod_1.z.boolean(),
    avatarUrl: url.nullable().optional(),
});
exports.EditProfile = zod_1.z.strictObject({
    nickname: exports.Profile.shape.nickname,
    avatarUrl: url.nullable(),
});
exports.AccountSettings = exports.EditProfile.extend({
    commentNotifications: zod_1.z.boolean(),
});
const titleText = zod_1.z.string().trim().min(1).max(100);
exports.ProductCopy = zod_1.z.object({
    name: titleText,
    category: zod_1.z.string().trim().min(1).max(40),
    summary: zod_1.z.string().trim().max(240),
    blocks: zod_1.z
        .array(zod_1.z.discriminatedUnion("kind", [
        zod_1.z.object({ kind: zod_1.z.literal("image"), url }),
        zod_1.z.object({
            kind: zod_1.z.enum(["heading", "paragraph", "quote", "bullet"]),
            text: zod_1.z.string().trim().min(1).max(2000),
            bold: zod_1.z.boolean(),
            italic: zod_1.z.boolean(),
        }),
    ]))
        .max(40),
});
exports.TranslateProduct = zod_1.z.object({
    code: exports.Language,
    source: exports.ProductCopy,
});
exports.ProductSummary = zod_1.z.object({
    id: exports.Id,
    cover: url.nullable(),
    priceMinor: Count.max(999999999),
    currency: zod_1.z.enum(["CNY", "USD", "THB", "HKD", "EUR", "SGD", "MYR"]),
    ...exports.ProductCopy.omit({ blocks: true }).shape,
});
exports.ServicesQuery = exports.Paging.extend({
    category: Name.max(80),
    regionId: exports.Id.optional(),
    area: exports.Id.optional(),
    service: Name.max(40).optional(),
    q: Name.max(80).optional(),
    sort: zod_1.z.enum(["rating", "price", "new"]).optional(),
    budget: zod_1.z.enum(["100", "200"]).optional(),
});
exports.ServiceShop = zod_1.z.object({
    coverTone,
    id: exports.Id,
    name: Name,
    area: Name,
    address: zod_1.z.string(),
    cover: url.nullable(),
    intro: zod_1.z.string(),
    hours: zod_1.z.string(),
    rating: zod_1.z.number().nullable(),
    reviews: Count,
    products: zod_1.z.array(exports.ProductSummary),
});
exports.ServicesPage = (0, exports.Page)(exports.ServiceShop).extend({
    serviceTabs: exports.ServiceTabs.nullish(),
    categories: zod_1.z.array(Name),
    areas: zod_1.z.array(zod_1.z.object({ id: exports.Id, name: Name })),
});
exports.ProductDetail = exports.ProductSummary.extend({
    blocks: exports.ProductCopy.shape.blocks,
    shopId: exports.Id,
    shopName: Name,
});
exports.ProductInput = exports.ProductSummary.pick({
    id: true,
    cover: true,
    priceMinor: true,
    currency: true,
}).extend({
    active: zod_1.z.boolean(),
    source: exports.ProductCopy,
    translations: zod_1.z.record(exports.Language, exports.ProductCopy),
});
exports.ShopSection = zod_1.z.object({
    id: exports.Id,
    kind: zod_1.z.enum(["team", "food", "gallery", "feature"]),
    title: titleText,
    items: zod_1.z
        .array(zod_1.z.object({
        id: exports.Id,
        name: titleText,
        description: zod_1.z.string().trim().max(300),
        image: url.nullable(),
        tag: zod_1.z.string().trim().max(24),
        layout: zod_1.z.enum(["detail", "article"]).optional(),
        blocks: exports.ProductCopy.shape.blocks.optional(),
    }))
        .min(1)
        .max(24),
});
exports.StoreKey = zod_1.z.object({ shopId: exports.Id });
exports.StoreItem = exports.StoreKey.extend({ itemId: exports.Id });
exports.ItemScope = zod_1.z.object({ sectionId: exports.Id.optional() });
exports.ItemQuery = exports.Paging.extend(exports.ItemScope.shape);
const stars = zod_1.z.number().int().min(1).max(5);
exports.ItemComment = zod_1.z.object({
    mentions: mentions.optional(),
    score: stars.nullable().optional(),
    images: reviewImages.optional(),
    productName: zod_1.z.string().nullable().optional(),
    id: exports.Id,
    author: exports.Author,
    content: zod_1.z.string(),
    createdAt: zod_1.z.string(),
});
exports.ItemComments = (0, exports.Page)(exports.ItemComment).extend({
    rating: zod_1.z.number().nullable().optional(),
    total: Count.optional(),
    saved: zod_1.z.boolean().optional(),
});
exports.AddItemComment = exports.NewComment.pick({ content: true }).extend({
    score: stars.optional(),
    ...attachments,
    anonymous: zod_1.z.boolean().optional(),
});
exports.ShopReview = exports.AddItemComment.extend({ score: stars });
exports.SaveStore = exports.Toggle.extend({ productId: exports.Id.optional() });
exports.SavedStores = (0, exports.Page)(exports.StoreKey.extend({
    coverTone,
    productId: exports.Id.nullable(),
    name: Name,
    shopName: Name,
    cover: url.nullable(),
}));
exports.StoreDesign = exports.StoreKey.extend({
    coverTone,
    name: zod_1.z.string().trim().min(1).max(80),
    address: zod_1.z.string().trim().max(250),
    category: zod_1.z.string().trim().min(1).max(80),
    revision: Count,
    cover: url.nullable(),
    intro: zod_1.z.string().trim().max(300),
    hours: zod_1.z.string().trim().max(80),
    products: zod_1.z.array(exports.ProductInput).max(100),
    sections: zod_1.z.array(exports.ShopSection).max(20),
});
exports.ActivityEntry = zod_1.z.object({
    post: exports.PostCard,
    comment: exports.Comment.optional(),
});
exports.PeopleQuery = exports.SavedQuery.extend({
    tab: zod_1.z.enum(["posts", "likes", "comments"]),
});
exports.PersonPage = (0, exports.Page)(exports.ActivityEntry).extend({
    author: exports.Author,
    cover: url.nullable(),
    fans: Count,
    following: Count,
    likes: Count,
    comments: Count,
    isFollowing: zod_1.z.boolean(),
});
exports.MentionQuery = exports.Paging.extend({
    q: zod_1.z.string().trim().min(1).max(20),
});
exports.ConnectionQuery = exports.Paging.extend({
    tab: zod_1.z.enum(["fans", "following"]),
});
exports.Connections = (0, exports.Page)(exports.Author);
exports.StorePage = (0, exports.Page)(exports.ActivityEntry).extend({
    coverTone,
    shopId: exports.Id,
    name: Name,
    address: zod_1.z.string(),
    category: Name,
    maps: url,
    cover: url.nullable(),
    intro: zod_1.z.string(),
    hours: zod_1.z.string(),
    rating: zod_1.z.number().nullable(),
    comments: Count,
    posts: zod_1.z.array(exports.PostCard),
    products: zod_1.z.array(exports.ProductSummary),
    sections: exports.StoreDesign.shape.sections,
});
exports.GoogleStart = zod_1.z.object({
    client: zod_1.z.enum(["admin", "app"]),
    challenge: zod_1.z.string().regex(/^[a-zA-Z0-9_-]{43}$/),
});
exports.GoogleUrl = zod_1.z.object({ url });
exports.GoogleExchange = zod_1.z.object({
    client: exports.LoginClient.optional(),
    code: zod_1.z.string().min(1).max(512),
    verifier: zod_1.z.string().regex(/^[a-zA-Z0-9._~-]{43,128}$/),
});
exports.Success = zod_1.z.object({ ok: zod_1.z.literal(true) });
exports.DetailQuery = zod_1.z
    .object({
    lat: coord(90),
    lng: coord(180),
    locale: exports.Language.optional(),
    channelId: exports.Id.optional(),
})
    .refine((q) => !!q.lat === !!q.lng);
exports.Coordinates = zod_1.z
    .object({ lat: coord(90), lng: coord(180), locale: exports.Language.optional() })
    .refine((q) => !!q.lat === !!q.lng);
const ShortName = zod_1.z.string().trim().min(1).max(80);
const NamedPlace = zod_1.z.object({
    id: exports.Id,
    name: ShortName,
    translations: zod_1.z.record(exports.Language, ShortName),
    languages: zod_1.z.array(exports.Language).max(32),
});
exports.Country = NamedPlace.extend({ kind: zod_1.z.literal("country") });
exports.City = NamedPlace.extend({
    kind: zod_1.z.literal("city"),
    countryId: exports.Id,
    lat: zod_1.z.number().min(-90).max(90),
    lng: zod_1.z.number().min(-180).max(180),
    radiusKm: zod_1.z.number().min(1).max(500),
});
exports.Area = NamedPlace.extend({ kind: zod_1.z.literal("area"), cityId: exports.Id });
exports.Place = zod_1.z.discriminatedUnion("kind", [exports.Country, exports.City, exports.Area]);
exports.Places = zod_1.z.array(zod_1.z.discriminatedUnion("kind", [
    exports.Country,
    exports.City.extend({
        lat: exports.City.shape.lat.nullable(),
        lng: exports.City.shape.lng.nullable(),
    }),
    exports.Area,
]));
exports.PlaceKey = zod_1.z.object({
    kind: zod_1.z.enum(["country", "city", "area"]),
    id: exports.Id,
});
const PageNumber = zod_1.z
    .string()
    .regex(/^[1-9][0-9]{0,5}$/)
    .optional();
exports.UserSearch = zod_1.z.object({
    q: zod_1.z.string().trim().max(254).optional(),
    page: PageNumber,
});
exports.StoreBinding = zod_1.z.strictObject({
    userId: zod_1.z.uuid(),
    shopId: exports.Id.nullable(),
});
exports.AppUser = zod_1.z.object({
    shopId: exports.Id.nullable().optional(),
    userId: zod_1.z.uuid(),
    nickname: Name,
    email: zod_1.z.string(),
    createdAt: Name,
    muted: zod_1.z.boolean(),
    enabled: zod_1.z.boolean(),
});
exports.UserPage = zod_1.z.object({ items: zod_1.z.array(exports.AppUser), total: Count });
exports.Moderation = zod_1.z.strictObject({
    userId: zod_1.z.uuid(),
    action: zod_1.z.enum(["mute", "unmute", "ban", "unban"]),
});
exports.ActivityQuery = zod_1.z.object({
    userId: zod_1.z.uuid(),
    kind: zod_1.z.enum(["likes", "saves", "articles", "comments"]),
    page: PageNumber,
});
exports.ActivityPage = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        id: exports.Id,
        postId: exports.Id,
        title: Name,
        content: zod_1.z.string(),
        at: Name.nullable(),
    })),
    total: Count,
});
exports.ShopInput = zod_1.z.object({
    id: exports.Id,
    name: ShortName,
    category: ShortName,
    address: zod_1.z.string().trim().max(250),
    region: exports.Id,
    active: zod_1.z.boolean(),
});
exports.ShopRow = exports.ShopInput.extend({
    balanceMinor: Count,
    lockedMinor: Count,
});
exports.Upload = zod_1.z.object({
    url,
    durationMs: Count.optional(),
});
exports.VideoPart = zod_1.z.object({ id: zod_1.z.uuid(), media: exports.Upload.optional() });
exports.ArticleInput = zod_1.z.object({
    topics: exports.Topics.optional(),
    channelId: exports.Id.nullable().optional(),
    categoryId: exports.Id.nullable().optional(),
    recommended: zod_1.z.boolean().optional(),
    authorRating: zod_1.z.number().min(1).max(5).nullable().optional(),
    id: exports.Id,
    title: zod_1.z.string().trim().min(1).max(160),
    regionId: exports.Id,
    shopId: exports.Id.nullable(),
    place: zod_1.z.string().trim().max(180),
    lat: zod_1.z.number().min(-90).max(90).nullable(),
    lng: zod_1.z.number().min(-180).max(180).nullable(),
    googleMapsUrl: zod_1.z.string().max(2048),
    video: zod_1.z.boolean(),
    blocks: zod_1.z.array(exports.ContentBlock).max(60),
    weight: Count.max(1000),
    publish: zod_1.z.boolean(),
});
exports.ArticleRow = exports.ArticleInput.extend({
    publishPending: zod_1.z.boolean().optional(),
    authorAvatarUrl: url.nullable().optional(),
    publishedAt: zod_1.z.string().nullable(),
    updatedAt: zod_1.z.string(),
    score: zod_1.z.number(),
    scoreParts: zod_1.z
        .object({
        distance: zod_1.z.number(),
        quality: zod_1.z.number(),
        fresh: zod_1.z.number(),
        interest: zod_1.z.number(),
        editorial: zod_1.z.number(),
        paid: zod_1.z.number(),
    })
        .optional(),
    likes: Count,
    views: Count,
    author: Name,
    comments: Count,
    saves: Count,
});
exports.Credit = zod_1.z.object({
    shopId: exports.Id,
    ref: zod_1.z.string().trim().toUpperCase().min(4).max(80),
    amountMinor: Count.min(10000).max(1000000).multipleOf(100),
    memo: zod_1.z.string().trim().max(500),
});
exports.Receipt = exports.Credit.extend({
    id: exports.Id,
    afterMinor: Count,
    createdAt: Name,
});
exports.CampaignInput = zod_1.z.object({
    targetCityId: exports.Id.optional(),
    id: exports.Id,
    postId: exports.Id,
    shopId: exports.Id,
    tier: zod_1.z.enum(["basic", "priority", "premium"]),
    mode: zod_1.z.enum(["time", "impression"]),
    quantity: Count.positive(),
});
exports.Campaign = exports.CampaignInput.extend({
    unitMinor: Count,
    remaining: Count,
    lockedMinor: Count,
    status: Name,
});
exports.Metric = zod_1.z.object({
    date: Name,
    active: Count,
    views: Count,
    posts: Count,
    comments: Count,
});
var chat_events_1 = require("./chat-events");
Object.defineProperty(exports, "channelPath", { enumerable: true, get: function () { return chat_events_1.channelPath; } });
Object.defineProperty(exports, "watchChats", { enumerable: true, get: function () { return chat_events_1.watchChats; } });
var chat_history_1 = require("./chat-history");
Object.defineProperty(exports, "syncChat", { enumerable: true, get: function () { return chat_history_1.syncChat; } });
Object.defineProperty(exports, "prependHistory", { enumerable: true, get: function () { return chat_history_1.prependHistory; } });
exports.ChatQuery = zod_1.z.object({
    after: zod_1.z.uuid().optional(),
    image: zod_1.z.uuid().optional(),
    listen: zod_1.z.literal("1").optional(),
    id: zod_1.z.uuid().optional(),
    before: zod_1.z.uuid().optional(),
});
exports.ChatAction = zod_1.z.discriminatedUnion("type", [
    zod_1.z.strictObject({
        type: zod_1.z.literal("image"),
        id: zod_1.z.uuid(),
        key: zod_1.z.uuid(),
        jpeg: zod_1.z.string().min(8).max(2800000),
    }),
    zod_1.z.strictObject({ type: zod_1.z.literal("open"), shopId: exports.Id }),
    zod_1.z.strictObject({ type: zod_1.z.literal("read"), id: zod_1.z.uuid(), through: zod_1.z.uuid() }),
    zod_1.z.strictObject({
        type: zod_1.z.literal("text"),
        id: zod_1.z.uuid(),
        key: zod_1.z.uuid(),
        text: zod_1.z.string().trim().min(1).max(1000),
    }),
    zod_1.z.strictObject({
        type: zod_1.z.literal("product"),
        id: zod_1.z.uuid(),
        key: zod_1.z.uuid(),
        productId: exports.Id,
    }),
]);
exports.ChatThread = zod_1.z.object({
    cover: zod_1.z.string().nullish(),
    id: zod_1.z.uuid(),
    shopId: exports.Id,
    shop: zod_1.z.string(),
    customer: zod_1.z.string(),
    avatar: zod_1.z.string().nullable(),
    preview: zod_1.z.string(),
    updated: zod_1.z.string(),
    unread: Count,
});
exports.ChatLine = zod_1.z.object({
    hasImage: zod_1.z.boolean().optional(),
    id: zod_1.z.uuid(),
    staff: zod_1.z.boolean(),
    text: zod_1.z.string(),
    product: exports.ProductSummary.nullable(),
    created: zod_1.z.string(),
});
exports.Chats = zod_1.z.object({
    after: zod_1.z.uuid().optional(),
    imageData: zod_1.z.string().optional(),
    ticket: zod_1.z.uuid().optional(),
    threads: zod_1.z.array(exports.ChatThread),
    lines: zod_1.z.array(exports.ChatLine),
    more: zod_1.z.boolean(),
});
exports.ChatResult = zod_1.z.object({ id: zod_1.z.uuid() });
exports.StaffRole = zod_1.z.enum([
    "super_admin",
    "admin",
    "reviewer",
    "support",
    "merchant",
]);
exports.StaffInput = zod_1.z.strictObject({
    email: zod_1.z.email().max(254).toLowerCase(),
    name: zod_1.z.string().trim().min(1).max(20),
    role: exports.StaffRole,
    shopId: exports.Id.nullish(),
    enabled: zod_1.z.boolean(),
});
exports.StaffMember = exports.StaffInput.extend({
    role: exports.StaffRole,
    claimed: zod_1.z.boolean(),
    subjectIsSelf: zod_1.z.boolean().optional(),
});
exports.StaffList = zod_1.z.array(exports.StaffMember);
exports.AdminData = zod_1.z.object({
    identity: exports.Identity.optional(),
    operator: zod_1.z.object({
        name: Name,
        role: exports.StaffRole,
        shopId: exports.Id.optional(),
    }),
    shops: zod_1.z.array(exports.ShopRow),
    articles: zod_1.z.array(exports.ArticleRow),
    users: zod_1.z.array(exports.Identity),
    receipts: zod_1.z.array(exports.Receipt),
    campaigns: zod_1.z.array(exports.Campaign),
    metrics: zod_1.z.array(exports.Metric),
});
exports.EventProof = zod_1.z.object({ proof: exports.Id });
// Error codes are shared; only the first (English) string travels over HTTP.
exports.errors = {
    MUTED: ["This account is muted.", "账号已禁言，暂时无法评论或回复"],
    BANNED: ["This account has been suspended.", "账号已被封禁"],
    PLACE_EXISTS: ["Place already exists.", "同一层级下已有同名地区，请检查名称"],
    PLACE_LINKED: [
        "Place has dependencies.",
        "请先移除关联的下级地区、商户或文章，再删除该地区",
    ],
    STORE_CONFLICT: [
        "Store changed. Reload before saving.",
        "店铺信息已更新或名称重复，请刷新后重试。",
    ],
    STAFF_CONFLICT: [
        "Staff email is already registered or protected.",
        "该邮箱已存在或受保护，请检查人员列表",
    ],
    EMAIL: ["Enter a valid email address.", "请输入有效邮箱"],
    CODE_REQUIRED: ["Enter the six-digit code.", "请输入六位验证码"],
    PHONE: ["Enter a valid phone number.", "请输入正确的手机号"],
    VAULT: [
        "Restart the app to securely save your session.",
        "无法安全保存登录状态，请重启后再试",
    ],
    LOCATION_DISABLED: ["Turn on location services.", "请先开启系统定位服务"],
    LOCATION_FAILED: [
        "Location unavailable. Try again later.",
        "暂时无法定位，请稍后重试",
    ],
    LOCATION_PERMISSION: [
        "Allow location access to see posts within 20 km.",
        "授权定位后可查看 20 公里内的内容",
    ],
    SHARE: ["Sharing failed. Try again later.", "分享失败，请稍后重试"],
    AMOUNT: [
        "Enter a whole amount between CNY 100 and 10,000.",
        "请输入 100 至 10,000 元的整数金额",
    ],
    RECEIPT: ["Enter a receipt number.", "请填写收款凭证号"],
    TITLE: ["Enter an article title.", "请填写文章标题"],
    ADD_VIDEO: ["Add a video.", "请添加视频"],
    ADD_IMAGE: ["Add an image.", "请添加图片"],
    READ_FILE: [
        "Cannot read this file. Choose another.",
        "无法读取媒体，请更换文件",
    ],
    DURATION: ["Cannot determine video length.", "无法读取视频时长"],
    EMPTY_MEDIA: [
        "Choose a file or remove the empty media block.",
        "请先选择文件或移除空的图片、视频区域",
    ],
    ONE_FILE: ["Choose one file at a time.", "请一次选择一个文件"],
    IMAGE_FILE: [
        "Drop images here. Insert videos in the article body.",
        "请拖入图片文件，视频可在正文中插入",
    ],
    VIDEO_FILE: ["Choose a video file.", "请选择视频文件"],
    TOO_LARGE: ["Files must be 50 MB or smaller.", "单个文件不能超过 50 MB"],
    REMOVE_VIDEO: [
        "Remove the video from the article body first.",
        "请先移除正文中的视频",
    ],
    REMOVE_IMAGES: [
        "Remove images before switching to video.",
        "请先移除图片，再切换为视频文章",
    ],
    ONE_VIDEO: ["Keep only one main video.", "请仅保留一段主视频"],
    UNAVAILABLE: [
        "Service temporarily unavailable. Please try again.",
        "服务暂不可用，请稍后再试",
    ],
    DATABASE: ["Database unavailable. Try again later.", "数据库暂不可用"],
    LANGUAGE_CONFLICT: [
        "Language already enabled, required, or in use.",
        "语言已启用、为必需语言或仍用于地区可见范围",
    ],
    TRANSLATION_CONFLICT: [
        "Content changed. Reload before editing.",
        "原文、译文或语言配置已变更，请刷新后重新操作",
    ],
    TRANSLATION_FAILED: [
        "Translation unavailable. Retry later.",
        "AI 翻译暂时不可用，请稍后重试或手动填写",
    ],
    NAV_LINK: [
        "Assign a section before disabling recommendations.",
        "关闭默认推荐前请关联专栏",
    ],
    NAV_CONFLICT: [
        "Check references, title, icon and position.",
        "请检查关联、名称、图标或页内位置是否冲突",
    ],
    INVALID_INPUT: ["Check the submitted fields.", "请检查输入内容"],
    NOT_FOUND: ["Content not found.", "内容不存在"],
    UNAUTHORIZED: ["Please sign in again.", "请重新登录"],
    FORBIDDEN: [
        "You do not have permission to access this resource.",
        "没有访问权限",
    ],
    FILTER: [
        "Invalid filter or expired cursor. Refresh and try again.",
        "筛选条件无效或分页已过期，请刷新",
    ],
    MEDIA: [
        "Use JPG, PNG, WebP or MP4. Maximum file size is 50 MB.",
        "请使用 JPG、PNG、WebP 或 MP4，单文件上限 50 MB",
    ],
    VIDEO_PENDING: ["Video is not ready", "请检查视频转码状态，失败后可重新转码"],
    STORAGE: ["Media upload failed. Please retry.", "媒体上传失败，请重试"],
    RATE_LIMIT: [
        "Too many requests. Try again later.",
        "请求过于频繁，请稍后再试",
    ],
    PASSWORD_LOGIN: ["Incorrect email or password.", "邮箱或密码错误，请重试"],
    PASSWORD_REJECTED: [
        "Choose a different password and request a new code.",
        "请换一个新密码并重新获取验证码",
    ],
    PASSWORD_GOOGLE: ["Sign in with Google.", "此账号请使用 Google 快速登录"],
    EMAIL_REGISTERED: [
        "Email already registered.",
        "该邮箱已注册，请返回登录或重置密码",
    ],
    EMAIL_UNREGISTERED: ["Register first.", "该邮箱尚未注册，请返回注册"],
    INVALID_CODE: [
        "The verification code is incorrect or expired.",
        "验证码无效或已过期",
    ],
    INVALID_TICKET: [
        "Registration expired. Verify your email again.",
        "注册凭证无效，请重新验证邮箱",
    ],
    AUTH_UNAVAILABLE: [
        "Authentication is temporarily unavailable.",
        "认证服务暂不可用",
    ],
    GOOGLE: ["Google sign-in failed. Try again.", "Google 登录失败，请重试"],
    EMAIL_ONLY: ["Only email verification is supported.", "目前仅支持邮箱验证码"],
    NICKNAME_TAKEN: [
        "This nickname is taken. Choose another.",
        "该昵称已被使用，请换一个",
    ],
    NICKNAME: ["Enter a nickname.", "请输入昵称"],
    COORDINATES: ["Provide both latitude and longitude.", "请同时填写经纬度"],
    MAP_URL: ["Invalid Google Maps URL.", "Google 地图链接无效"],
    MISSING_MEDIA: ["Add media of the selected type.", "请添加对应类型的媒体"],
    MEDIA_URL: ["Invalid media URL.", "媒体地址无效"],
    INVALID_VIDEO: ["Invalid video.", "无效的视频"],
    MISSING_UPLOAD: ["Upload your media first.", "媒体尚未上传"],
    SHOP_REGION: [
        "Merchant is inactive or outside this region.",
        "商户与地区不匹配或已停用",
    ],
    ACTIVE_SHOP: [
        "Cannot change merchants during a campaign.",
        "投放期间不能更换商户",
    ],
    SHOP_INACTIVE: ["Merchant not found or disabled.", "商户不存在或已停用"],
    DUPLICATE_RECEIPT: [
        "This receipt has already been used.",
        "收款凭证号已使用",
    ],
    DAILY_LIMIT: ["Daily credit limit exceeded.", "超过当日充值限额"],
    QUANTITY: ["Invalid campaign quantity.", "投放数量不在可选范围内"],
    CAMPAIGN_POST: [
        "Select a published article for this merchant.",
        "请选择该商户的已发布文章",
    ],
    DUPLICATE_CAMPAIGN: ["Campaign ID already used.", "投放编号已使用"],
    ACTIVE_CAMPAIGN: [
        "This article already has an active campaign.",
        "该文章已有有效投放",
    ],
    BALANCE: [
        "Merchant disabled or insufficient balance.",
        "商户停用或可用余额不足",
    ],
    DUPLICATE: ["A record with these details already exists.", "相同记录已存在"],
    NETWORK: ["Check your connection and try again.", "请检查网络后重试"],
    ADMIN_ONLY: [
        "This account does not have admin access.",
        "当前账号未获管理权限，请联系管理员",
    ],
};
function businessError(code, locale = Intl.DateTimeFormat().resolvedOptions().locale) {
    const entry = Object.prototype.hasOwnProperty.call(exports.errors, code)
        ? exports.errors[code]
        : exports.errors.UNAVAILABLE;
    return entry[/^zh(?:-|$)/i.test(locale) ? 1 : 0];
}
