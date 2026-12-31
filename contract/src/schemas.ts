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
  cityId: Id.optional(),
  countryId: Id.optional(),
  popular: z.boolean().optional(),
});
export const Regions = z.object({
  items: z.array(Region),
  locatedId: Id.nullable().optional(),
});
const layout = z.enum(["waterfall", "card", "services"]).optional();
const iconStyle = z.enum(["plain", "round", "tile"]).optional();
const serviceCategory = z.string().trim().min(1).max(80).nullish();
export const Section = z.object({
  layout,
  serviceCategory,
  id: Id,
  title: z.string().trim().min(1).max(16),
  position: Count.max(999),
});
export const Shortcut = Section.extend({
  iconStyle,
  page: Count.min(1).max(20),
  position: Count.min(1).max(15),
  iconKey: z.enum([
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
  channelId: Id.nullable(),
  category: z.string().trim().min(1).max(80).nullable(),
});
export const ServiceIcon = z.enum([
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
export const ServiceTab = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .refine((v) => v !== "推荐"),
  source: z.string().trim().min(1).max(40),
  icon: ServiceIcon,
});
export type ServiceLabel = z.infer<typeof ServiceTab>;
export const ServiceTabs = z
  .array(ServiceTab)
  .max(30)
  .refine(
    (rows) =>
      new Set(rows.map((x) => x.source)).size === rows.length &&
      new Set(rows.map((x) => x.title)).size === rows.length,
  );
export function serviceIcon(source: string): ServiceLabel["icon"] {
  if (/足/.test(source)) return "foot";
  if (/推拿/.test(source)) return "hands";
  if (/肩/.test(source)) return "leaf";
  if (/头/.test(source)) return "sun";
  if (/SPA/i.test(source)) return "flower";
  return "sparkles";
}
export const NavigationItem = z.discriminatedUnion("kind", [
  Section.extend({
    kind: z.literal("channel"),
    serviceTabs: ServiceTabs.nullish(),
  }),
  Shortcut.extend({
    kind: z.literal("shortcut"),
    serviceTabs: ServiceTabs.nullish(),
  }),
]);
export const NavigationKey = z.object({
  kind: z.enum(["channel", "shortcut"]),
  id: Id,
});
export const PlaybackInput = z.object({ url, launch: z.boolean() });
export const Playback = z.object({
  path: z.string().startsWith("/api/v1/hls/"),
  at: z.number().nonnegative(),
  length: z.number().nonnegative(),
});
export const Midroll = z.object({
  enabled: z.boolean(),
  seconds: z.number().int().min(2).max(600),
  urls: z.array(url).max(30),
});
export const VideoStatus = z.object({
  previewPath: z.string().optional(),
  attempts: Count.optional(),
  failure: z.enum(["container", "source", "encode", "storage"]).nullish(),
  status: z.enum(["queued", "processing", "ready", "failed"]),
  watermark: z.string(),
  progress: z
    .object({
      percent: z.number().int().min(0).max(100),
      stage: z.literal("source").optional(),
      edges: z.array(z.number().int().positive()).max(3).optional(),
      edge: z.number().int().positive().optional(),
      step: z.number().int().positive().optional(),
      total: z.number().int().positive().optional(),
    })
    .nullish(),
  qualities: z.array(z.number().int().positive()).nullish(),
});
export const LaunchAd = z.object({
  enabled: z.boolean(),
  kind: z.enum(["image", "video"]),
  mediaUrl: url,
  shopId: Id,
  seconds: z.number().int().min(1).max(15),
});
export type SplashAd = z.infer<typeof LaunchAd>;
export const LaunchPlacement = z.object({ ad: LaunchAd.nullable() });
export function bannerPreset(slot: "home" | "mine") {
  return {
    shopId: slot === "home" ? "sea" : "coffee",
    mediaUrl:
      "https://yellow-trip-admin-dev.pages.dev/banner-" + slot + "-v1.jpg",
  };
}
export const MineAd = LaunchAd.pick({
  enabled: true,
  mediaUrl: true,
  shopId: true,
});
export type MineBanner = z.infer<typeof MineAd>;
export function imageTone(rgb: number[]) {
  const mean = (rgb[0] + rgb[1] + rgb[2]) / 3;
  // Keep the brand hue dark enough for white text.
  return (
    "#" +
    rgb
      .map((v) =>
        Math.min(
          91,
          Math.max(20, Math.round(20 + mean * 0.24 + (v - mean) * 1.25)),
        ).toString(16),
      )
      .join("")
  );
}
const coverTone = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i)
  .refine((color) =>
    [1, 3, 5].every((n) => parseInt(color.slice(n, n + 2), 16) <= 91),
  )
  .nullish();
export const HomeSlides = z
  .array(MineAd)
  .max(10)
  .refine((ads) => new Set(ads.map((x) => x.mediaUrl)).size === ads.length);
export const HomeBannerInput = z.union([z.object({ ads: HomeSlides }), MineAd]);
const BannerSlide = MineAd.extend({ coverTone });
export type Slide = z.infer<typeof BannerSlide>;
export const MinePlacement = z.object({
  ad: BannerSlide.nullable(),
  ads: z.array(BannerSlide).max(10).optional(),
});
export const Navigation = z.object({
  channels: z.array(Section),
  shortcuts: z.array(Shortcut),
});
export type NavItem = z.infer<typeof NavigationItem>;
export const HomeConfig = z.object({
  regionId: Id,
  searchHint: z.string(),
  version: Count,
  channels: z.array(z.object({ id: Id, title: Name, layout, serviceCategory })),
  shortcuts: z.array(
    z.object({
      id: Id,
      label: Name,
      layout,
      iconStyle,
      serviceCategory,
      iconKey: Name,
      iconUrl: url.nullable().optional(),
      page: Count.optional(),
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
export const Topic = z
  .string()
  .min(1)
  .max(24)
  .regex(/^[\p{L}\p{M}\p{N}_-]+$/u);
export const Topics = z.array(Topic).max(8);
export const PostCard = z.object({
  video: z.boolean().optional(),
  topics: Topics.optional(),
  preview: z
    .object({
      intro: z.string().max(512),
      mediaCount: Count,
      videoUrl: url.optional(),
      durationMs: Count.positive().optional(),
    })
    .optional(),
  channelId: Id.optional(),
  id: Id,
  title: Name,
  cover: Picture,
  author: Author,
  placeName: z.string().nullable(),
  locationLabel: Name.optional(),
  outsideNearby: z.boolean().optional(),
  distanceM: Count.nullable(),
  promoted: z.boolean().optional(),
  impressionId: Id.optional(),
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
export const ContentBlock = z.object({
  posterUrl: url.optional(),
  type: z.enum(["text", "image", "video"]),
  value: z.string().max(12000),
  width: Count.positive().max(30000).optional(),
  height: Count.positive().max(30000).optional(),
  durationMs: Count.positive().optional(),
});
export const PostDetail = PostCard.extend({
  viewId: Id.optional(),
  related: z.array(PostCard).max(6).optional(),
  regionId: Id.optional(),
  googleMapsUrl: url.optional(),
  media: z.array(z.discriminatedUnion("kind", [Picture, Video])).min(1),
  body: z.string(),
  blocks: z.array(ContentBlock).max(60).optional(),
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
export const MAX_REVIEW_IMAGES = 6;
const reviewImages = z.array(url).max(MAX_REVIEW_IMAGES);
const mentions = z.array(z.object({ id: Id, nickname: Name })).max(10);
const attachments = {
  images: reviewImages.optional(),
  mentionIds: z.array(Id).max(10).optional(),
};
export const Comment = z.object({
  images: reviewImages.optional(),
  mentions: mentions.optional(),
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
  Comments = Page(
    Comment.extend({ topReplies: z.array(Comment).max(3).optional() }),
  );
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
export const Language = z
  .string()
  .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8}){0,3}$/);
export const SavedQuery = Paging.extend({ locale: Language.optional() });
export const LanguageKey = z.object({ code: Language });
export const Languages = z.array(LanguageKey);
export const ArticleKey = z.object({ postId: Id });
export const PlaceTranslation = LanguageKey.extend({
  name: z.string().trim().min(1).max(80),
});
export const TranslatedName = z.object({
  name: z.string().trim().min(1).max(80),
});
export const TranslationKey = ArticleKey.extend({
  code: Language,
  version: z.uuid(),
  revision: z.uuid().nullable(),
});
export const ArticleText = z.object({
  title: z.string().trim().min(1).max(160),
  place: z.string().max(180),
  texts: z.array(z.string().max(12000)).max(60),
});
export const TranslationEdit = TranslationKey.extend({ content: ArticleText });
export const Translations = z.object({
  version: z.uuid(),
  source: ArticleText,
  items: z.array(
    LanguageKey.extend({
      revision: z.uuid().nullable(),
      status: z.enum([
        "empty",
        "queued",
        "failed",
        "manual",
        "translated",
        "stale",
      ]),
      content: ArticleText.nullable(),
    }),
  ),
});
export type LocalizedText = z.infer<typeof ArticleText>;
export type TranslationRequest = z.infer<typeof TranslationKey>;
export const HomeQuery = z.object({
  regionId: Id,
  locale: Language.optional(),
});
export const MapQuery = z
  .object({
    regionId: Id,
    lat: coord(90),
    lng: coord(180),
  })
  .refine((q) => !!q.lat === !!q.lng);
export const MapShop = z.object({
  coverTone,
  id: Id,
  name: Name,
  category: Name,
  address: z.string(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  distanceM: Count.nullable(),
  rating: z.number().min(0).max(5).nullable(),
  reviews: Count,
  hours: z.string(),
  images: z.array(url).max(3),
});
export type MapItem = z.infer<typeof MapShop>;
export const MapPage = z.object({
  browserKey: z
    .string()
    .regex(/^[A-Za-z0-9_-]{20,160}$/)
    .optional(),
  items: z.array(MapShop).max(60),
});
export const FeedQuery = Paging.extend({
  surface: z.literal("video").optional(),
  locale: Language.optional(),
  regionId: Id.optional(),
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
export const GuideQuery = Paging.extend({
  regionId: Id.optional(),
  locale: Language.optional(),
  q: Name.max(80).optional(),
});
export const GuideArticle = z.object({
  post: PostCard,
  merchant: Merchant.pick({
    id: true,
    name: true,
    address: true,
    rating: true,
  }),
});
export type GuideEntry = z.infer<typeof GuideArticle>;
export const GuidePage = Page(GuideArticle);
export const SearchQuery = Paging.extend({
  locale: Language.optional(),
  lat: coord(90),
  lng: coord(180),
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
  ...attachments,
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
export const InboxGroup = z.enum(["likes", "comments", "fans"]);
export type InboxCategory = z.infer<typeof InboxGroup>;
export const InboxFilter = z.object({ group: InboxGroup.optional() });
export const Unread = z.object({
  unreadCount: Count,
  likes: Count.optional(),
  comments: Count.optional(),
  fans: Count.optional(),
  latestComment: z
    .object({ id: Id, postId: Id, created: z.string(), reply: z.boolean() })
    .optional(),
});
export const PushDevice = z.object({
  token: z
    .string()
    .min(32)
    .max(512)
    .regex(/^[A-Za-z0-9_:-]+$/),
  expiresAt: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});
export const Interaction = z.enum([
  "post_like",
  "post_comment",
  "comment_like",
  "comment_reply",
]);
export const Messages = Page(
  z.object({
    group: InboxGroup.optional(),
    created: z.string().optional(),
    id: Id,
    text: Name,
    author: Author,
    unread: z.boolean(),
    kind: Interaction.optional(),
    postId: Id.optional(),
    commentId: Id.optional(),
  }),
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
export const LoginClient = z.enum(["app", "admin"]);
export type LoginSide = z.infer<typeof LoginClient>;
export const Renewal = z.object({ expiresAt: z.number().int().positive() });
export const VerifyCode = z.object({
  client: LoginClient.optional(),
  challengeId: Id,
  code: z.string().regex(/^\d{6}$/),
});
export const NewPassword = z
  .string()
  .min(8)
  .max(72)
  .refine(
    (value) =>
      value.trim().length > 0 && new TextEncoder().encode(value).length <= 72,
  );
export const PasswordLogin = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});
export const PasswordConfirmation = VerifyCode.pick({
  challengeId: true,
  code: true,
}).extend({
  password: NewPassword,
  purpose: z.enum(["signup", "reset", "change"]),
});
export type PasswordPurpose = z.infer<typeof PasswordConfirmation>["purpose"];
export const PasswordAccount = z.object({ email: z.email().nullable() });
export const Profile = z.object({
  nickname: z.string().trim().min(1).max(20),
  avatar: z.number().int().min(0).max(8).nullable(),
});
export const Registration = Profile.extend({
  client: z.literal("app").optional(),
  ticket: Id,
  registrationToken: Name,
});
export const Session = Profile.extend({
  googleLogin: z.boolean().optional(),
  userId: Id,
  token: z.string().min(1),
  expiresAt: z.number().int().positive(),
});
export const Verification = z.union([
  Session,
  z.object({ ticket: Id, registrationToken: Name }),
]);
export const Identity = Profile.extend({
  userId: Id,
  admin: z.boolean(),
  avatarUrl: url.nullable().optional(),
});
export const EditProfile = z.strictObject({
  nickname: Profile.shape.nickname,
  avatarUrl: url.nullable(),
});
export const AccountSettings = EditProfile.extend({
  commentNotifications: z.boolean(),
});
const titleText = z.string().trim().min(1).max(100);
export const ProductCopy = z.object({
  name: titleText,
  category: z.string().trim().min(1).max(40),
  summary: z.string().trim().max(240),
  blocks: z
    .array(
      z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("image"), url }),
        z.object({
          kind: z.enum(["heading", "paragraph", "quote", "bullet"]),
          text: z.string().trim().min(1).max(2000),
          bold: z.boolean(),
          italic: z.boolean(),
        }),
      ]),
    )
    .max(40),
});
export const TranslateProduct = z.object({
  code: Language,
  source: ProductCopy,
});
export const ProductSummary = z.object({
  id: Id,
  cover: url.nullable(),
  priceMinor: Count.max(999999999),
  currency: z.enum(["CNY", "USD", "THB", "HKD", "EUR", "SGD", "MYR"]),
  ...ProductCopy.omit({ blocks: true }).shape,
});
export const ServicesQuery = Paging.extend({
  category: Name.max(80),
  regionId: Id.optional(),
  area: Id.optional(),
  service: Name.max(40).optional(),
  q: Name.max(80).optional(),
  sort: z.enum(["rating", "price", "new"]).optional(),
  budget: z.enum(["100", "200"]).optional(),
});
export type ServiceFilter = z.infer<typeof ServicesQuery>;
export const ServiceShop = z.object({
  coverTone,
  id: Id,
  name: Name,
  area: Name,
  address: z.string(),
  cover: url.nullable(),
  intro: z.string(),
  hours: z.string(),
  rating: z.number().nullable(),
  reviews: Count,
  products: z.array(ProductSummary),
});
export type Venue = z.infer<typeof ServiceShop>;
export const ServicesPage = Page(ServiceShop).extend({
  serviceTabs: ServiceTabs.nullish(),
  categories: z.array(Name),
  areas: z.array(z.object({ id: Id, name: Name })),
});
export const ProductDetail = ProductSummary.extend({
  blocks: ProductCopy.shape.blocks,
  shopId: Id,
  shopName: Name,
});
export const ProductInput = ProductSummary.pick({
  id: true,
  cover: true,
  priceMinor: true,
  currency: true,
}).extend({
  active: z.boolean(),
  source: ProductCopy,
  translations: z.record(Language, ProductCopy),
});
export const ShopSection = z.object({
  id: Id,
  kind: z.enum(["team", "food", "gallery", "feature"]),
  title: titleText,
  items: z
    .array(
      z.object({
        id: Id,
        name: titleText,
        description: z.string().trim().max(300),
        image: url.nullable(),
        tag: z.string().trim().max(24),
        layout: z.enum(["detail", "article"]).optional(),
        blocks: ProductCopy.shape.blocks.optional(),
      }),
    )
    .min(1)
    .max(24),
});
export const StoreKey = z.object({ shopId: Id });
export const StoreItem = StoreKey.extend({ itemId: Id });
export const ItemScope = z.object({ sectionId: Id.optional() });
export const ItemQuery = Paging.extend(ItemScope.shape);
const stars = z.number().int().min(1).max(5);
export const ItemComment = z.object({
  mentions: mentions.optional(),
  score: stars.nullable().optional(),
  images: reviewImages.optional(),
  productName: z.string().nullable().optional(),
  id: Id,
  author: Author,
  content: z.string(),
  createdAt: z.string(),
});
export const ItemComments = Page(ItemComment).extend({
  rating: z.number().nullable().optional(),
  total: Count.optional(),
  saved: z.boolean().optional(),
});
export const AddItemComment = NewComment.pick({ content: true }).extend({
  score: stars.optional(),
  ...attachments,
  anonymous: z.boolean().optional(),
});
export const ShopReview = AddItemComment.extend({ score: stars });
export const SaveStore = Toggle.extend({ productId: Id.optional() });
export const SavedStores = Page(
  StoreKey.extend({
    coverTone,
    productId: Id.nullable(),
    name: Name,
    shopName: Name,
    cover: url.nullable(),
  }),
);
export type Review = z.infer<typeof ItemComment>;
export type ReviewInput = z.infer<typeof ShopReview>;
export type ReviewTarget = {
  shopId: string;
  itemId?: string;
  sectionId?: string;
};
export const StoreDesign = StoreKey.extend({
  coverTone,
  name: z.string().trim().min(1).max(80),
  address: z.string().trim().max(250),
  category: z.string().trim().min(1).max(80),
  revision: Count,
  cover: url.nullable(),
  intro: z.string().trim().max(300),
  hours: z.string().trim().max(80),
  products: z.array(ProductInput).max(100),
  sections: z.array(ShopSection).max(20),
});
export const ActivityEntry = z.object({
  post: PostCard,
  comment: Comment.optional(),
});
export const PeopleQuery = SavedQuery.extend({
  tab: z.enum(["posts", "likes", "comments"]),
});
export const PersonPage = Page(ActivityEntry).extend({
  author: Author,
  cover: url.nullable(),
  fans: Count,
  following: Count,
  likes: Count,
  comments: Count,
  isFollowing: z.boolean(),
});
export const MentionQuery = Paging.extend({
  q: z.string().trim().min(1).max(20),
});
export const ConnectionQuery = Paging.extend({
  tab: z.enum(["fans", "following"]),
});
export const Connections = Page(Author);
export const StorePage = Page(ActivityEntry).extend({
  coverTone,
  shopId: Id,
  name: Name,
  address: z.string(),
  category: Name,
  maps: url,
  cover: url.nullable(),
  intro: z.string(),
  hours: z.string(),
  rating: z.number().nullable(),
  comments: Count,
  posts: z.array(PostCard),
  products: z.array(ProductSummary),
  sections: StoreDesign.shape.sections,
});
export type Design = z.infer<typeof StoreDesign>;
export type Product = z.infer<typeof ProductInput>;
export type Copy = z.infer<typeof ProductCopy>;
export type SectionBlock = z.infer<typeof ShopSection>;
export type Person = z.infer<typeof PersonPage>;
export type Store = z.infer<typeof StorePage>;
export type Activity = z.infer<typeof ActivityEntry>;
export type Goods = z.infer<typeof ProductDetail>;

export const GoogleStart = z.object({
  client: z.enum(["admin", "app"]),
  challenge: z.string().regex(/^[a-zA-Z0-9_-]{43}$/),
});
export const GoogleUrl = z.object({ url });
export const GoogleExchange = z.object({
  client: LoginClient.optional(),
  code: z.string().min(1).max(512),
  verifier: z.string().regex(/^[a-zA-Z0-9._~-]{43,128}$/),
});
export const Success = z.object({ ok: z.literal(true) });
export type Account = z.infer<typeof Destination>;
export type AuthSession = z.infer<typeof Session>;
export type Card = z.infer<typeof PostCard>;
export type Detail = z.infer<typeof PostDetail>;
export type Reply = z.infer<typeof Comment>;
export type ImageData = z.infer<typeof Picture>;
export type Query = z.infer<typeof FeedQuery>;

export const DetailQuery = z
  .object({
    lat: coord(90),
    lng: coord(180),
    locale: Language.optional(),
    channelId: Id.optional(),
  })
  .refine((q) => !!q.lat === !!q.lng);
export const Coordinates = z
  .object({ lat: coord(90), lng: coord(180), locale: Language.optional() })
  .refine((q) => !!q.lat === !!q.lng);
const ShortName = z.string().trim().min(1).max(80);
const NamedPlace = z.object({
  id: Id,
  name: ShortName,
  translations: z.record(Language, ShortName),
  languages: z.array(Language).max(32),
});
export const Country = NamedPlace.extend({ kind: z.literal("country") });
export const City = NamedPlace.extend({
  kind: z.literal("city"),
  countryId: Id,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusKm: z.number().min(1).max(500),
});
export const Area = NamedPlace.extend({ kind: z.literal("area"), cityId: Id });
export const Place = z.discriminatedUnion("kind", [Country, City, Area]);
export const Places = z.array(
  z.discriminatedUnion("kind", [
    Country,
    City.extend({
      lat: City.shape.lat.nullable(),
      lng: City.shape.lng.nullable(),
    }),
    Area,
  ]),
);
export type PlaceEntry = z.infer<typeof Place>;
export const PlaceKey = z.object({
  kind: z.enum(["country", "city", "area"]),
  id: Id,
});
const PageNumber = z
  .string()
  .regex(/^[1-9][0-9]{0,5}$/)
  .optional();
export const UserSearch = z.object({
  q: z.string().trim().max(254).optional(),
  page: PageNumber,
});
export const StoreBinding = z.strictObject({
  userId: z.uuid(),
  shopId: Id.nullable(),
});
export const AppUser = z.object({
  shopId: Id.nullable().optional(),
  userId: z.uuid(),
  nickname: Name,
  email: z.string(),
  createdAt: Name,
  muted: z.boolean(),
  enabled: z.boolean(),
});
export const UserPage = z.object({ items: z.array(AppUser), total: Count });
export const Moderation = z.strictObject({
  userId: z.uuid(),
  action: z.enum(["mute", "unmute", "ban", "unban"]),
});
export const ActivityQuery = z.object({
  userId: z.uuid(),
  kind: z.enum(["likes", "saves", "articles", "comments"]),
  page: PageNumber,
});
export const ActivityPage = z.object({
  items: z.array(
    z.object({
      id: Id,
      postId: Id,
      title: Name,
      content: z.string(),
      at: Name.nullable(),
    }),
  ),
  total: Count,
});
export type UserRecord = z.infer<typeof AppUser>;
export type Activities = z.infer<typeof ActivityQuery>;
export const ShopInput = z.object({
  id: Id,
  name: ShortName,
  category: ShortName,
  address: z.string().trim().max(250),
  region: Id,
  active: z.boolean(),
});
export const ShopRow = ShopInput.extend({
  balanceMinor: Count,
  lockedMinor: Count,
});
export const Upload = z.object({
  url,
  durationMs: Count.optional(),
});
export const VideoPart = z.object({ id: z.uuid(), media: Upload.optional() });
export const ArticleInput = z.object({
  topics: Topics.optional(),
  channelId: Id.nullable().optional(),
  categoryId: Id.nullable().optional(),
  recommended: z.boolean().optional(),
  authorRating: z.number().min(1).max(5).nullable().optional(),
  id: Id,
  title: z.string().trim().min(1).max(160),
  regionId: Id,
  shopId: Id.nullable(),
  place: z.string().trim().max(180),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  googleMapsUrl: z.string().max(2048),
  video: z.boolean(),
  blocks: z.array(ContentBlock).max(60),
  weight: Count.max(1000),
  publish: z.boolean(),
});
export const ArticleRow = ArticleInput.extend({
  publishPending: z.boolean().optional(),
  authorAvatarUrl: url.nullable().optional(),
  publishedAt: z.string().nullable(),
  updatedAt: z.string(),
  score: z.number(),
  scoreParts: z
    .object({
      distance: z.number(),
      quality: z.number(),
      fresh: z.number(),
      interest: z.number(),
      editorial: z.number(),
      paid: z.number(),
    })
    .optional(),
  likes: Count,
  views: Count,
  author: Name,
  comments: Count,
  saves: Count,
});
export const Credit = z.object({
  shopId: Id,
  ref: z.string().trim().toUpperCase().min(4).max(80),
  amountMinor: Count.min(10000).max(1000000).multipleOf(100),
  memo: z.string().trim().max(500),
});
export const Receipt = Credit.extend({
  id: Id,
  afterMinor: Count,
  createdAt: Name,
});
export const CampaignInput = z.object({
  targetCityId: Id.optional(),
  id: Id,
  postId: Id,
  shopId: Id,
  tier: z.enum(["basic", "priority", "premium"]),
  mode: z.enum(["time", "impression"]),
  quantity: Count.positive(),
});
export const Campaign = CampaignInput.extend({
  unitMinor: Count,
  remaining: Count,
  lockedMinor: Count,
  status: Name,
});
export const Metric = z.object({
  date: Name,
  active: Count,
  views: Count,
  posts: Count,
  comments: Count,
});
export { channelPath, watchChats } from "./chat-events";
export { syncChat, prependHistory } from "./chat-history";
export const ChatQuery = z.object({
  after: z.uuid().optional(),
  image: z.uuid().optional(),
  listen: z.literal("1").optional(),
  id: z.uuid().optional(),
  before: z.uuid().optional(),
});
export const ChatAction = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("image"),
    id: z.uuid(),
    key: z.uuid(),
    jpeg: z.string().min(8).max(2800000),
  }),
  z.strictObject({ type: z.literal("open"), shopId: Id }),
  z.strictObject({ type: z.literal("read"), id: z.uuid(), through: z.uuid() }),
  z.strictObject({
    type: z.literal("text"),
    id: z.uuid(),
    key: z.uuid(),
    text: z.string().trim().min(1).max(1000),
  }),
  z.strictObject({
    type: z.literal("product"),
    id: z.uuid(),
    key: z.uuid(),
    productId: Id,
  }),
]);
export const ChatThread = z.object({
  cover: z.string().nullish(),
  id: z.uuid(),
  shopId: Id,
  shop: z.string(),
  customer: z.string(),
  avatar: z.string().nullable(),
  preview: z.string(),
  updated: z.string(),
  unread: Count,
});
export const ChatLine = z.object({
  hasImage: z.boolean().optional(),
  id: z.uuid(),
  staff: z.boolean(),
  text: z.string(),
  product: ProductSummary.nullable(),
  created: z.string(),
});
export const Chats = z.object({
  after: z.uuid().optional(),
  imageData: z.string().optional(),
  ticket: z.uuid().optional(),
  threads: z.array(ChatThread),
  lines: z.array(ChatLine),
  more: z.boolean(),
});
export type ChatHistory = z.infer<typeof Chats>;
export type ChatCommand = z.infer<typeof ChatAction>;
export type Conversation = z.infer<typeof ChatThread>;
export const ChatResult = z.object({ id: z.uuid() });
export const StaffRole = z.enum([
  "super_admin",
  "admin",
  "reviewer",
  "support",
  "merchant",
]);
export const StaffInput = z.strictObject({
  email: z.email().max(254).toLowerCase(),
  name: z.string().trim().min(1).max(20),
  role: StaffRole,
  shopId: Id.nullish(),
  enabled: z.boolean(),
});
export const StaffMember = StaffInput.extend({
  role: StaffRole,
  claimed: z.boolean(),
  subjectIsSelf: z.boolean().optional(),
});
export const StaffList = z.array(StaffMember);
export type Staff = z.infer<typeof StaffMember>;
export const AdminData = z.object({
  identity: Identity.optional(),
  operator: z.object({
    name: Name,
    role: StaffRole,
    shopId: Id.optional(),
  }),
  shops: z.array(ShopRow),
  articles: z.array(ArticleRow),
  users: z.array(Identity),
  receipts: z.array(Receipt),
  campaigns: z.array(Campaign),
  metrics: z.array(Metric),
});
export type AdminSnapshot = z.infer<typeof AdminData>;
export type ArticleDraft = z.infer<typeof ArticleInput>;
export type Promotion = z.infer<typeof CampaignInput>;
export const EventProof = z.object({ proof: Id });

// Error codes are shared; only the first (English) string travels over HTTP.
export const errors = {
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
} as const;
export type ErrorCode = keyof typeof errors;
export function businessError(
  code: string,
  locale = Intl.DateTimeFormat().resolvedOptions().locale,
) {
  const entry = Object.prototype.hasOwnProperty.call(errors, code)
    ? errors[code as ErrorCode]
    : errors.UNAVAILABLE;
  return entry[/^zh(?:-|$)/i.test(locale) ? 1 : 0];
}
