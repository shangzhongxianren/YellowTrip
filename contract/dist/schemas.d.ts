import { z } from "zod";
export declare const Id: z.ZodString;
export declare const Region: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    country: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
    cityId: z.ZodOptional<z.ZodString>;
    countryId: z.ZodOptional<z.ZodString>;
    popular: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const Regions: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        country: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
        cityId: z.ZodOptional<z.ZodString>;
        countryId: z.ZodOptional<z.ZodString>;
        popular: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
    locatedId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const Section: z.ZodObject<{
    layout: z.ZodOptional<z.ZodEnum<{
        waterfall: "waterfall";
        card: "card";
        services: "services";
    }>>;
    serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    title: z.ZodString;
    position: z.ZodNumber;
}, z.core.$strip>;
export declare const Shortcut: z.ZodObject<{
    layout: z.ZodOptional<z.ZodEnum<{
        waterfall: "waterfall";
        card: "card";
        services: "services";
    }>>;
    serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    title: z.ZodString;
    iconStyle: z.ZodOptional<z.ZodEnum<{
        plain: "plain";
        round: "round";
        tile: "tile";
    }>>;
    page: z.ZodNumber;
    position: z.ZodNumber;
    iconKey: z.ZodEnum<{
        food: "food";
        fun: "fun";
        hotel: "hotel";
        coast: "coast";
        cafe: "cafe";
        trips: "trips";
        night: "night";
        gallery: "gallery";
        massage: "massage";
        ride: "ride";
        mountain: "mountain";
        plane: "plane";
        pin: "pin";
    }>;
    iconUrl: z.ZodNullable<z.ZodURL>;
    channelId: z.ZodNullable<z.ZodString>;
    category: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const ServiceIcon: z.ZodEnum<{
    food: "food";
    hotel: "hotel";
    foot: "foot";
    hands: "hands";
    flower: "flower";
    leaf: "leaf";
    sun: "sun";
    sparkles: "sparkles";
    heart: "heart";
    coffee: "coffee";
    scissors: "scissors";
}>;
export declare const ServiceTab: z.ZodObject<{
    title: z.ZodString;
    source: z.ZodString;
    icon: z.ZodEnum<{
        food: "food";
        hotel: "hotel";
        foot: "foot";
        hands: "hands";
        flower: "flower";
        leaf: "leaf";
        sun: "sun";
        sparkles: "sparkles";
        heart: "heart";
        coffee: "coffee";
        scissors: "scissors";
    }>;
}, z.core.$strip>;
export type ServiceLabel = z.infer<typeof ServiceTab>;
export declare const ServiceTabs: z.ZodArray<z.ZodObject<{
    title: z.ZodString;
    source: z.ZodString;
    icon: z.ZodEnum<{
        food: "food";
        hotel: "hotel";
        foot: "foot";
        hands: "hands";
        flower: "flower";
        leaf: "leaf";
        sun: "sun";
        sparkles: "sparkles";
        heart: "heart";
        coffee: "coffee";
        scissors: "scissors";
    }>;
}, z.core.$strip>>;
export declare function serviceIcon(source: string): ServiceLabel["icon"];
export declare const NavigationItem: z.ZodDiscriminatedUnion<[z.ZodObject<{
    layout: z.ZodOptional<z.ZodEnum<{
        waterfall: "waterfall";
        card: "card";
        services: "services";
    }>>;
    serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    title: z.ZodString;
    position: z.ZodNumber;
    kind: z.ZodLiteral<"channel">;
    serviceTabs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        source: z.ZodString;
        icon: z.ZodEnum<{
            food: "food";
            hotel: "hotel";
            foot: "foot";
            hands: "hands";
            flower: "flower";
            leaf: "leaf";
            sun: "sun";
            sparkles: "sparkles";
            heart: "heart";
            coffee: "coffee";
            scissors: "scissors";
        }>;
    }, z.core.$strip>>>>;
}, z.core.$strip>, z.ZodObject<{
    layout: z.ZodOptional<z.ZodEnum<{
        waterfall: "waterfall";
        card: "card";
        services: "services";
    }>>;
    serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    title: z.ZodString;
    iconStyle: z.ZodOptional<z.ZodEnum<{
        plain: "plain";
        round: "round";
        tile: "tile";
    }>>;
    page: z.ZodNumber;
    position: z.ZodNumber;
    iconKey: z.ZodEnum<{
        food: "food";
        fun: "fun";
        hotel: "hotel";
        coast: "coast";
        cafe: "cafe";
        trips: "trips";
        night: "night";
        gallery: "gallery";
        massage: "massage";
        ride: "ride";
        mountain: "mountain";
        plane: "plane";
        pin: "pin";
    }>;
    iconUrl: z.ZodNullable<z.ZodURL>;
    channelId: z.ZodNullable<z.ZodString>;
    category: z.ZodNullable<z.ZodString>;
    kind: z.ZodLiteral<"shortcut">;
    serviceTabs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        source: z.ZodString;
        icon: z.ZodEnum<{
            food: "food";
            hotel: "hotel";
            foot: "foot";
            hands: "hands";
            flower: "flower";
            leaf: "leaf";
            sun: "sun";
            sparkles: "sparkles";
            heart: "heart";
            coffee: "coffee";
            scissors: "scissors";
        }>;
    }, z.core.$strip>>>>;
}, z.core.$strip>], "kind">;
export declare const NavigationKey: z.ZodObject<{
    kind: z.ZodEnum<{
        channel: "channel";
        shortcut: "shortcut";
    }>;
    id: z.ZodString;
}, z.core.$strip>;
export declare const PlaybackInput: z.ZodObject<{
    url: z.ZodURL;
    launch: z.ZodBoolean;
}, z.core.$strip>;
export declare const Playback: z.ZodObject<{
    path: z.ZodString;
    at: z.ZodNumber;
    length: z.ZodNumber;
}, z.core.$strip>;
export declare const Midroll: z.ZodObject<{
    enabled: z.ZodBoolean;
    seconds: z.ZodNumber;
    urls: z.ZodArray<z.ZodURL>;
}, z.core.$strip>;
export declare const VideoStatus: z.ZodObject<{
    previewPath: z.ZodOptional<z.ZodString>;
    attempts: z.ZodOptional<z.ZodNumber>;
    failure: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        source: "source";
        container: "container";
        encode: "encode";
        storage: "storage";
    }>>>;
    status: z.ZodEnum<{
        queued: "queued";
        processing: "processing";
        ready: "ready";
        failed: "failed";
    }>;
    watermark: z.ZodString;
    progress: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        percent: z.ZodNumber;
        stage: z.ZodOptional<z.ZodLiteral<"source">>;
        edges: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        edge: z.ZodOptional<z.ZodNumber>;
        step: z.ZodOptional<z.ZodNumber>;
        total: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
    qualities: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
}, z.core.$strip>;
export declare const LaunchAd: z.ZodObject<{
    enabled: z.ZodBoolean;
    kind: z.ZodEnum<{
        image: "image";
        video: "video";
    }>;
    mediaUrl: z.ZodURL;
    shopId: z.ZodString;
    seconds: z.ZodNumber;
}, z.core.$strip>;
export type SplashAd = z.infer<typeof LaunchAd>;
export declare const LaunchPlacement: z.ZodObject<{
    ad: z.ZodNullable<z.ZodObject<{
        enabled: z.ZodBoolean;
        kind: z.ZodEnum<{
            image: "image";
            video: "video";
        }>;
        mediaUrl: z.ZodURL;
        shopId: z.ZodString;
        seconds: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare function bannerPreset(slot: "home" | "mine"): {
    shopId: string;
    mediaUrl: string;
};
export declare const MineAd: z.ZodObject<{
    enabled: z.ZodBoolean;
    mediaUrl: z.ZodURL;
    shopId: z.ZodString;
}, z.core.$strip>;
export type MineBanner = z.infer<typeof MineAd>;
export declare function imageTone(rgb: number[]): string;
export declare const HomeSlides: z.ZodArray<z.ZodObject<{
    enabled: z.ZodBoolean;
    mediaUrl: z.ZodURL;
    shopId: z.ZodString;
}, z.core.$strip>>;
export declare const HomeBannerInput: z.ZodUnion<readonly [z.ZodObject<{
    ads: z.ZodArray<z.ZodObject<{
        enabled: z.ZodBoolean;
        mediaUrl: z.ZodURL;
        shopId: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>, z.ZodObject<{
    enabled: z.ZodBoolean;
    mediaUrl: z.ZodURL;
    shopId: z.ZodString;
}, z.core.$strip>]>;
declare const BannerSlide: z.ZodObject<{
    enabled: z.ZodBoolean;
    mediaUrl: z.ZodURL;
    shopId: z.ZodString;
    coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type Slide = z.infer<typeof BannerSlide>;
export declare const MinePlacement: z.ZodObject<{
    ad: z.ZodNullable<z.ZodObject<{
        enabled: z.ZodBoolean;
        mediaUrl: z.ZodURL;
        shopId: z.ZodString;
        coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    ads: z.ZodOptional<z.ZodArray<z.ZodObject<{
        enabled: z.ZodBoolean;
        mediaUrl: z.ZodURL;
        shopId: z.ZodString;
        coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const Navigation: z.ZodObject<{
    channels: z.ZodArray<z.ZodObject<{
        layout: z.ZodOptional<z.ZodEnum<{
            waterfall: "waterfall";
            card: "card";
            services: "services";
        }>>;
        serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodString;
        title: z.ZodString;
        position: z.ZodNumber;
    }, z.core.$strip>>;
    shortcuts: z.ZodArray<z.ZodObject<{
        layout: z.ZodOptional<z.ZodEnum<{
            waterfall: "waterfall";
            card: "card";
            services: "services";
        }>>;
        serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodString;
        title: z.ZodString;
        iconStyle: z.ZodOptional<z.ZodEnum<{
            plain: "plain";
            round: "round";
            tile: "tile";
        }>>;
        page: z.ZodNumber;
        position: z.ZodNumber;
        iconKey: z.ZodEnum<{
            food: "food";
            fun: "fun";
            hotel: "hotel";
            coast: "coast";
            cafe: "cafe";
            trips: "trips";
            night: "night";
            gallery: "gallery";
            massage: "massage";
            ride: "ride";
            mountain: "mountain";
            plane: "plane";
            pin: "pin";
        }>;
        iconUrl: z.ZodNullable<z.ZodURL>;
        channelId: z.ZodNullable<z.ZodString>;
        category: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type NavItem = z.infer<typeof NavigationItem>;
export declare const HomeConfig: z.ZodObject<{
    regionId: z.ZodString;
    searchHint: z.ZodString;
    version: z.ZodNumber;
    channels: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        layout: z.ZodOptional<z.ZodEnum<{
            waterfall: "waterfall";
            card: "card";
            services: "services";
        }>>;
        serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    shortcuts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        layout: z.ZodOptional<z.ZodEnum<{
            waterfall: "waterfall";
            card: "card";
            services: "services";
        }>>;
        iconStyle: z.ZodOptional<z.ZodEnum<{
            plain: "plain";
            round: "round";
            tile: "tile";
        }>>;
        serviceCategory: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        iconKey: z.ZodString;
        iconUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
        page: z.ZodOptional<z.ZodNumber>;
        target: z.ZodObject<{
            kind: z.ZodEnum<{
                category: "category";
                channel: "channel";
            }>;
            targetId: z.ZodString;
        }, z.core.$strip>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const Author: z.ZodObject<{
    id: z.ZodString;
    nickname: z.ZodString;
    avatarUrl: z.ZodNullable<z.ZodURL>;
    cityName: z.ZodNullable<z.ZodString>;
    badge: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const Picture: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodLiteral<"image">;
    url: z.ZodURL;
    width: z.ZodNumber;
    height: z.ZodNumber;
}, z.core.$strip>;
export declare const Video: z.ZodObject<{
    id: z.ZodString;
    url: z.ZodURL;
    width: z.ZodNumber;
    height: z.ZodNumber;
    kind: z.ZodLiteral<"video">;
    durationMs: z.ZodNumber;
    poster: z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const Topic: z.ZodString;
export declare const Topics: z.ZodArray<z.ZodString>;
export declare const PostCard: z.ZodObject<{
    video: z.ZodOptional<z.ZodBoolean>;
    topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
    preview: z.ZodOptional<z.ZodObject<{
        intro: z.ZodString;
        mediaCount: z.ZodNumber;
        videoUrl: z.ZodOptional<z.ZodURL>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    channelId: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    title: z.ZodString;
    cover: z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>;
    author: z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    placeName: z.ZodNullable<z.ZodString>;
    locationLabel: z.ZodOptional<z.ZodString>;
    outsideNearby: z.ZodOptional<z.ZodBoolean>;
    distanceM: z.ZodNullable<z.ZodNumber>;
    promoted: z.ZodOptional<z.ZodBoolean>;
    impressionId: z.ZodOptional<z.ZodString>;
    likeCount: z.ZodNumber;
    viewer: z.ZodObject<{
        liked: z.ZodBoolean;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const Merchant: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    image: z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>;
    category: z.ZodString;
    address: z.ZodString;
    rating: z.ZodNullable<z.ZodNumber>;
    distanceM: z.ZodNullable<z.ZodNumber>;
    pricePerPerson: z.ZodNullable<z.ZodObject<{
        amountMinor: z.ZodNumber;
        currency: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ContentBlock: z.ZodObject<{
    posterUrl: z.ZodOptional<z.ZodURL>;
    type: z.ZodEnum<{
        image: "image";
        video: "video";
        text: "text";
    }>;
    value: z.ZodString;
    width: z.ZodOptional<z.ZodNumber>;
    height: z.ZodOptional<z.ZodNumber>;
    durationMs: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const PostDetail: z.ZodObject<{
    video: z.ZodOptional<z.ZodBoolean>;
    topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
    preview: z.ZodOptional<z.ZodObject<{
        intro: z.ZodString;
        mediaCount: z.ZodNumber;
        videoUrl: z.ZodOptional<z.ZodURL>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    channelId: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    title: z.ZodString;
    cover: z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>;
    author: z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    placeName: z.ZodNullable<z.ZodString>;
    locationLabel: z.ZodOptional<z.ZodString>;
    outsideNearby: z.ZodOptional<z.ZodBoolean>;
    distanceM: z.ZodNullable<z.ZodNumber>;
    promoted: z.ZodOptional<z.ZodBoolean>;
    impressionId: z.ZodOptional<z.ZodString>;
    likeCount: z.ZodNumber;
    viewId: z.ZodOptional<z.ZodString>;
    related: z.ZodOptional<z.ZodArray<z.ZodObject<{
        video: z.ZodOptional<z.ZodBoolean>;
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        preview: z.ZodOptional<z.ZodObject<{
            intro: z.ZodString;
            mediaCount: z.ZodNumber;
            videoUrl: z.ZodOptional<z.ZodURL>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        channelId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        title: z.ZodString;
        cover: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        placeName: z.ZodNullable<z.ZodString>;
        locationLabel: z.ZodOptional<z.ZodString>;
        outsideNearby: z.ZodOptional<z.ZodBoolean>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        promoted: z.ZodOptional<z.ZodBoolean>;
        impressionId: z.ZodOptional<z.ZodString>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>>>;
    regionId: z.ZodOptional<z.ZodString>;
    googleMapsUrl: z.ZodOptional<z.ZodURL>;
    media: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>, z.ZodObject<{
        id: z.ZodString;
        url: z.ZodURL;
        width: z.ZodNumber;
        height: z.ZodNumber;
        kind: z.ZodLiteral<"video">;
        durationMs: z.ZodNumber;
        poster: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>], "kind">>;
    body: z.ZodString;
    blocks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        posterUrl: z.ZodOptional<z.ZodURL>;
        type: z.ZodEnum<{
            image: "image";
            video: "video";
            text: "text";
        }>;
        value: z.ZodString;
        width: z.ZodOptional<z.ZodNumber>;
        height: z.ZodOptional<z.ZodNumber>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>;
    publishedAt: z.ZodISODateTime;
    publishRegion: z.ZodNullable<z.ZodString>;
    authorRating: z.ZodNullable<z.ZodNumber>;
    merchant: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        image: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        category: z.ZodString;
        address: z.ZodString;
        rating: z.ZodNullable<z.ZodNumber>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        pricePerPerson: z.ZodNullable<z.ZodObject<{
            amountMinor: z.ZodNumber;
            currency: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    shareUrl: z.ZodURL;
    saveCount: z.ZodNumber;
    commentCount: z.ZodNumber;
    viewer: z.ZodObject<{
        liked: z.ZodBoolean;
        saved: z.ZodBoolean;
        isFollowing: z.ZodBoolean;
        isBlocked: z.ZodBoolean;
        canComment: z.ZodBoolean;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const MAX_REVIEW_IMAGES = 6;
export declare const Comment: z.ZodObject<{
    images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
    mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
    }, z.core.$strip>>>;
    id: z.ZodString;
    postId: z.ZodString;
    author: z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    content: z.ZodString;
    createdAt: z.ZodISODateTime;
    rootId: z.ZodNullable<z.ZodString>;
    replyTo: z.ZodNullable<z.ZodObject<{
        commentId: z.ZodString;
        userId: z.ZodString;
        nickname: z.ZodString;
    }, z.core.$strip>>;
    replyCount: z.ZodNumber;
    likeCount: z.ZodNumber;
    viewer: z.ZodObject<{
        liked: z.ZodBoolean;
        canReply: z.ZodBoolean;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const Page: <T extends z.ZodType>(schema: T) => z.ZodObject<{
    items: z.ZodArray<T>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const Feed: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        video: z.ZodOptional<z.ZodBoolean>;
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        preview: z.ZodOptional<z.ZodObject<{
            intro: z.ZodString;
            mediaCount: z.ZodNumber;
            videoUrl: z.ZodOptional<z.ZodURL>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        channelId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        title: z.ZodString;
        cover: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        placeName: z.ZodNullable<z.ZodString>;
        locationLabel: z.ZodOptional<z.ZodString>;
        outsideNearby: z.ZodOptional<z.ZodBoolean>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        promoted: z.ZodOptional<z.ZodBoolean>;
        impressionId: z.ZodOptional<z.ZodString>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>, Comments: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
        mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>>;
        id: z.ZodString;
        postId: z.ZodString;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        content: z.ZodString;
        createdAt: z.ZodISODateTime;
        rootId: z.ZodNullable<z.ZodString>;
        replyTo: z.ZodNullable<z.ZodObject<{
            commentId: z.ZodString;
            userId: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>;
        replyCount: z.ZodNumber;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
            canReply: z.ZodBoolean;
        }, z.core.$strip>;
        topReplies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
            mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>>;
            id: z.ZodString;
            postId: z.ZodString;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            content: z.ZodString;
            createdAt: z.ZodISODateTime;
            rootId: z.ZodNullable<z.ZodString>;
            replyTo: z.ZodNullable<z.ZodObject<{
                commentId: z.ZodString;
                userId: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>;
            replyCount: z.ZodNumber;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
                canReply: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const Paging: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const Language: z.ZodString;
export declare const SavedQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const LanguageKey: z.ZodObject<{
    code: z.ZodString;
}, z.core.$strip>;
export declare const Languages: z.ZodArray<z.ZodObject<{
    code: z.ZodString;
}, z.core.$strip>>;
export declare const ArticleKey: z.ZodObject<{
    postId: z.ZodString;
}, z.core.$strip>;
export declare const PlaceTranslation: z.ZodObject<{
    code: z.ZodString;
    name: z.ZodString;
}, z.core.$strip>;
export declare const TranslatedName: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strip>;
export declare const TranslationKey: z.ZodObject<{
    postId: z.ZodString;
    code: z.ZodString;
    version: z.ZodUUID;
    revision: z.ZodNullable<z.ZodUUID>;
}, z.core.$strip>;
export declare const ArticleText: z.ZodObject<{
    title: z.ZodString;
    place: z.ZodString;
    texts: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export declare const TranslationEdit: z.ZodObject<{
    postId: z.ZodString;
    code: z.ZodString;
    version: z.ZodUUID;
    revision: z.ZodNullable<z.ZodUUID>;
    content: z.ZodObject<{
        title: z.ZodString;
        place: z.ZodString;
        texts: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const Translations: z.ZodObject<{
    version: z.ZodUUID;
    source: z.ZodObject<{
        title: z.ZodString;
        place: z.ZodString;
        texts: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
    items: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        revision: z.ZodNullable<z.ZodUUID>;
        status: z.ZodEnum<{
            queued: "queued";
            failed: "failed";
            empty: "empty";
            manual: "manual";
            translated: "translated";
            stale: "stale";
        }>;
        content: z.ZodNullable<z.ZodObject<{
            title: z.ZodString;
            place: z.ZodString;
            texts: z.ZodArray<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type LocalizedText = z.infer<typeof ArticleText>;
export type TranslationRequest = z.infer<typeof TranslationKey>;
export declare const HomeQuery: z.ZodObject<{
    regionId: z.ZodString;
    locale: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const MapQuery: z.ZodObject<{
    regionId: z.ZodString;
    lat: z.ZodOptional<z.ZodString>;
    lng: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const MapShop: z.ZodObject<{
    coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    name: z.ZodString;
    category: z.ZodString;
    address: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    distanceM: z.ZodNullable<z.ZodNumber>;
    rating: z.ZodNullable<z.ZodNumber>;
    reviews: z.ZodNumber;
    hours: z.ZodString;
    images: z.ZodArray<z.ZodURL>;
}, z.core.$strip>;
export type MapItem = z.infer<typeof MapShop>;
export declare const MapPage: z.ZodObject<{
    browserKey: z.ZodOptional<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodString;
        name: z.ZodString;
        category: z.ZodString;
        address: z.ZodString;
        lat: z.ZodNumber;
        lng: z.ZodNumber;
        distanceM: z.ZodNullable<z.ZodNumber>;
        rating: z.ZodNullable<z.ZodNumber>;
        reviews: z.ZodNumber;
        hours: z.ZodString;
        images: z.ZodArray<z.ZodURL>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const FeedQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    surface: z.ZodOptional<z.ZodLiteral<"video">>;
    locale: z.ZodOptional<z.ZodString>;
    regionId: z.ZodOptional<z.ZodString>;
    mode: z.ZodEnum<{
        city: "city";
        channel: "channel";
        following: "following";
        nearby: "nearby";
    }>;
    categoryId: z.ZodOptional<z.ZodString>;
    channelId: z.ZodOptional<z.ZodString>;
    lat: z.ZodOptional<z.ZodString>;
    lng: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const GuideQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    regionId: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const GuideArticle: z.ZodObject<{
    post: z.ZodObject<{
        video: z.ZodOptional<z.ZodBoolean>;
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        preview: z.ZodOptional<z.ZodObject<{
            intro: z.ZodString;
            mediaCount: z.ZodNumber;
            videoUrl: z.ZodOptional<z.ZodURL>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        channelId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        title: z.ZodString;
        cover: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        placeName: z.ZodNullable<z.ZodString>;
        locationLabel: z.ZodOptional<z.ZodString>;
        outsideNearby: z.ZodOptional<z.ZodBoolean>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        promoted: z.ZodOptional<z.ZodBoolean>;
        impressionId: z.ZodOptional<z.ZodString>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>;
    merchant: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        address: z.ZodString;
        rating: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type GuideEntry = z.infer<typeof GuideArticle>;
export declare const GuidePage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        post: z.ZodObject<{
            video: z.ZodOptional<z.ZodBoolean>;
            topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
            preview: z.ZodOptional<z.ZodObject<{
                intro: z.ZodString;
                mediaCount: z.ZodNumber;
                videoUrl: z.ZodOptional<z.ZodURL>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strip>>;
            channelId: z.ZodOptional<z.ZodString>;
            id: z.ZodString;
            title: z.ZodString;
            cover: z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strip>;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            placeName: z.ZodNullable<z.ZodString>;
            locationLabel: z.ZodOptional<z.ZodString>;
            outsideNearby: z.ZodOptional<z.ZodBoolean>;
            distanceM: z.ZodNullable<z.ZodNumber>;
            promoted: z.ZodOptional<z.ZodBoolean>;
            impressionId: z.ZodOptional<z.ZodString>;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>;
        merchant: z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            address: z.ZodString;
            rating: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const SearchQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
    lat: z.ZodOptional<z.ZodString>;
    lng: z.ZodOptional<z.ZodString>;
    regionId: z.ZodString;
    q: z.ZodString;
    kind: z.ZodOptional<z.ZodEnum<{
        merchant: "merchant";
        place: "place";
        post: "post";
    }>>;
}, z.core.$strip>;
export declare const Search: z.ZodObject<{
    items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"post">;
        post: z.ZodObject<{
            video: z.ZodOptional<z.ZodBoolean>;
            topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
            preview: z.ZodOptional<z.ZodObject<{
                intro: z.ZodString;
                mediaCount: z.ZodNumber;
                videoUrl: z.ZodOptional<z.ZodURL>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strip>>;
            channelId: z.ZodOptional<z.ZodString>;
            id: z.ZodString;
            title: z.ZodString;
            cover: z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strip>;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            placeName: z.ZodNullable<z.ZodString>;
            locationLabel: z.ZodOptional<z.ZodString>;
            outsideNearby: z.ZodOptional<z.ZodBoolean>;
            distanceM: z.ZodNullable<z.ZodNumber>;
            promoted: z.ZodOptional<z.ZodBoolean>;
            impressionId: z.ZodOptional<z.ZodString>;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"merchant">;
        merchant: z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            image: z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strip>;
            category: z.ZodString;
            address: z.ZodString;
            rating: z.ZodNullable<z.ZodNumber>;
            distanceM: z.ZodNullable<z.ZodNumber>;
            pricePerPerson: z.ZodNullable<z.ZodObject<{
                amountMinor: z.ZodNumber;
                currency: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"place">;
        place: z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            address: z.ZodString;
        }, z.core.$strip>;
    }, z.core.$strip>], "kind">>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const NewComment: z.ZodObject<{
    content: z.ZodString;
    replyToId: z.ZodOptional<z.ZodString>;
    images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
    mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const Posted: z.ZodObject<{
    comment: z.ZodObject<{
        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
        mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>>;
        id: z.ZodString;
        postId: z.ZodString;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        content: z.ZodString;
        createdAt: z.ZodISODateTime;
        rootId: z.ZodNullable<z.ZodString>;
        replyTo: z.ZodNullable<z.ZodObject<{
            commentId: z.ZodString;
            userId: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>;
        replyCount: z.ZodNumber;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
            canReply: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>;
    commentCount: z.ZodNumber;
    rootReplyCount: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export declare const Toggle: z.ZodObject<{
    active: z.ZodBoolean;
}, z.core.$strict>;
export declare const Reaction: z.ZodObject<{
    active: z.ZodBoolean;
    count: z.ZodNumber;
}, z.core.$strict>;
export declare const Relation: z.ZodObject<{
    isFollowing: z.ZodBoolean;
    isBlocked: z.ZodBoolean;
}, z.core.$strip>;
export declare const InboxGroup: z.ZodEnum<{
    likes: "likes";
    comments: "comments";
    fans: "fans";
}>;
export type InboxCategory = z.infer<typeof InboxGroup>;
export declare const InboxFilter: z.ZodObject<{
    group: z.ZodOptional<z.ZodEnum<{
        likes: "likes";
        comments: "comments";
        fans: "fans";
    }>>;
}, z.core.$strip>;
export declare const Unread: z.ZodObject<{
    unreadCount: z.ZodNumber;
    likes: z.ZodOptional<z.ZodNumber>;
    comments: z.ZodOptional<z.ZodNumber>;
    fans: z.ZodOptional<z.ZodNumber>;
    latestComment: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        postId: z.ZodString;
        created: z.ZodString;
        reply: z.ZodBoolean;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const PushDevice: z.ZodObject<{
    token: z.ZodString;
    expiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const Interaction: z.ZodEnum<{
    post_like: "post_like";
    post_comment: "post_comment";
    comment_like: "comment_like";
    comment_reply: "comment_reply";
}>;
export declare const Messages: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        group: z.ZodOptional<z.ZodEnum<{
            likes: "likes";
            comments: "comments";
            fans: "fans";
        }>>;
        created: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        text: z.ZodString;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        unread: z.ZodBoolean;
        kind: z.ZodOptional<z.ZodEnum<{
            post_like: "post_like";
            post_comment: "post_comment";
            comment_like: "comment_like";
            comment_reply: "comment_reply";
        }>>;
        postId: z.ZodOptional<z.ZodString>;
        commentId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const ApiError: z.ZodObject<{
    code: z.ZodString;
    message: z.ZodString;
    requestId: z.ZodString;
}, z.core.$strip>;
export declare const Destination: z.ZodDiscriminatedUnion<[z.ZodObject<{
    channel: z.ZodLiteral<"sms">;
    address: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    channel: z.ZodLiteral<"email">;
    address: z.ZodEmail;
}, z.core.$strip>], "channel">;
export declare const Challenge: z.ZodObject<{
    challengeId: z.ZodString;
    retryAfter: z.ZodNumber;
}, z.core.$strip>;
export declare const LoginClient: z.ZodEnum<{
    app: "app";
    admin: "admin";
}>;
export type LoginSide = z.infer<typeof LoginClient>;
export declare const Renewal: z.ZodObject<{
    expiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const VerifyCode: z.ZodObject<{
    client: z.ZodOptional<z.ZodEnum<{
        app: "app";
        admin: "admin";
    }>>;
    challengeId: z.ZodString;
    code: z.ZodString;
}, z.core.$strip>;
export declare const NewPassword: z.ZodString;
export declare const PasswordLogin: z.ZodObject<{
    email: z.ZodEmail;
    password: z.ZodString;
}, z.core.$strip>;
export declare const PasswordConfirmation: z.ZodObject<{
    code: z.ZodString;
    challengeId: z.ZodString;
    password: z.ZodString;
    purpose: z.ZodEnum<{
        signup: "signup";
        reset: "reset";
        change: "change";
    }>;
}, z.core.$strip>;
export type PasswordPurpose = z.infer<typeof PasswordConfirmation>["purpose"];
export declare const PasswordAccount: z.ZodObject<{
    email: z.ZodNullable<z.ZodEmail>;
}, z.core.$strip>;
export declare const Profile: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export declare const Registration: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    client: z.ZodOptional<z.ZodLiteral<"app">>;
    ticket: z.ZodString;
    registrationToken: z.ZodString;
}, z.core.$strip>;
export declare const Session: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    googleLogin: z.ZodOptional<z.ZodBoolean>;
    userId: z.ZodString;
    token: z.ZodString;
    expiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const Verification: z.ZodUnion<readonly [z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    googleLogin: z.ZodOptional<z.ZodBoolean>;
    userId: z.ZodString;
    token: z.ZodString;
    expiresAt: z.ZodNumber;
}, z.core.$strip>, z.ZodObject<{
    ticket: z.ZodString;
    registrationToken: z.ZodString;
}, z.core.$strip>]>;
export declare const Identity: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    userId: z.ZodString;
    admin: z.ZodBoolean;
    avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
}, z.core.$strip>;
export declare const EditProfile: z.ZodObject<{
    nickname: z.ZodString;
    avatarUrl: z.ZodNullable<z.ZodURL>;
}, z.core.$strict>;
export declare const AccountSettings: z.ZodObject<{
    nickname: z.ZodString;
    avatarUrl: z.ZodNullable<z.ZodURL>;
    commentNotifications: z.ZodBoolean;
}, z.core.$strict>;
export declare const ProductCopy: z.ZodObject<{
    name: z.ZodString;
    category: z.ZodString;
    summary: z.ZodString;
    blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodEnum<{
            heading: "heading";
            paragraph: "paragraph";
            quote: "quote";
            bullet: "bullet";
        }>;
        text: z.ZodString;
        bold: z.ZodBoolean;
        italic: z.ZodBoolean;
    }, z.core.$strip>], "kind">>;
}, z.core.$strip>;
export declare const TranslateProduct: z.ZodObject<{
    code: z.ZodString;
    source: z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodEnum<{
                heading: "heading";
                paragraph: "paragraph";
                quote: "quote";
                bullet: "bullet";
            }>;
            text: z.ZodString;
            bold: z.ZodBoolean;
            italic: z.ZodBoolean;
        }, z.core.$strip>], "kind">>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const ProductSummary: z.ZodObject<{
    name: z.ZodString;
    category: z.ZodString;
    summary: z.ZodString;
    id: z.ZodString;
    cover: z.ZodNullable<z.ZodURL>;
    priceMinor: z.ZodNumber;
    currency: z.ZodEnum<{
        CNY: "CNY";
        USD: "USD";
        THB: "THB";
        HKD: "HKD";
        EUR: "EUR";
        SGD: "SGD";
        MYR: "MYR";
    }>;
}, z.core.$strip>;
export declare const ServicesQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    category: z.ZodString;
    regionId: z.ZodOptional<z.ZodString>;
    area: z.ZodOptional<z.ZodString>;
    service: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
    sort: z.ZodOptional<z.ZodEnum<{
        rating: "rating";
        price: "price";
        new: "new";
    }>>;
    budget: z.ZodOptional<z.ZodEnum<{
        100: "100";
        200: "200";
    }>>;
}, z.core.$strip>;
export type ServiceFilter = z.infer<typeof ServicesQuery>;
export declare const ServiceShop: z.ZodObject<{
    coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    name: z.ZodString;
    area: z.ZodString;
    address: z.ZodString;
    cover: z.ZodNullable<z.ZodURL>;
    intro: z.ZodString;
    hours: z.ZodString;
    rating: z.ZodNullable<z.ZodNumber>;
    reviews: z.ZodNumber;
    products: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        id: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
        priceMinor: z.ZodNumber;
        currency: z.ZodEnum<{
            CNY: "CNY";
            USD: "USD";
            THB: "THB";
            HKD: "HKD";
            EUR: "EUR";
            SGD: "SGD";
            MYR: "MYR";
        }>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Venue = z.infer<typeof ServiceShop>;
export declare const ServicesPage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodString;
        name: z.ZodString;
        area: z.ZodString;
        address: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
        intro: z.ZodString;
        hours: z.ZodString;
        rating: z.ZodNullable<z.ZodNumber>;
        reviews: z.ZodNumber;
        products: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            category: z.ZodString;
            summary: z.ZodString;
            id: z.ZodString;
            cover: z.ZodNullable<z.ZodURL>;
            priceMinor: z.ZodNumber;
            currency: z.ZodEnum<{
                CNY: "CNY";
                USD: "USD";
                THB: "THB";
                HKD: "HKD";
                EUR: "EUR";
                SGD: "SGD";
                MYR: "MYR";
            }>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
    serviceTabs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        source: z.ZodString;
        icon: z.ZodEnum<{
            food: "food";
            hotel: "hotel";
            foot: "foot";
            hands: "hands";
            flower: "flower";
            leaf: "leaf";
            sun: "sun";
            sparkles: "sparkles";
            heart: "heart";
            coffee: "coffee";
            scissors: "scissors";
        }>;
    }, z.core.$strip>>>>;
    categories: z.ZodArray<z.ZodString>;
    areas: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ProductDetail: z.ZodObject<{
    name: z.ZodString;
    category: z.ZodString;
    summary: z.ZodString;
    id: z.ZodString;
    cover: z.ZodNullable<z.ZodURL>;
    priceMinor: z.ZodNumber;
    currency: z.ZodEnum<{
        CNY: "CNY";
        USD: "USD";
        THB: "THB";
        HKD: "HKD";
        EUR: "EUR";
        SGD: "SGD";
        MYR: "MYR";
    }>;
    blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"image">;
        url: z.ZodURL;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodEnum<{
            heading: "heading";
            paragraph: "paragraph";
            quote: "quote";
            bullet: "bullet";
        }>;
        text: z.ZodString;
        bold: z.ZodBoolean;
        italic: z.ZodBoolean;
    }, z.core.$strip>], "kind">>;
    shopId: z.ZodString;
    shopName: z.ZodString;
}, z.core.$strip>;
export declare const ProductInput: z.ZodObject<{
    id: z.ZodString;
    cover: z.ZodNullable<z.ZodURL>;
    currency: z.ZodEnum<{
        CNY: "CNY";
        USD: "USD";
        THB: "THB";
        HKD: "HKD";
        EUR: "EUR";
        SGD: "SGD";
        MYR: "MYR";
    }>;
    priceMinor: z.ZodNumber;
    active: z.ZodBoolean;
    source: z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodEnum<{
                heading: "heading";
                paragraph: "paragraph";
                quote: "quote";
                bullet: "bullet";
            }>;
            text: z.ZodString;
            bold: z.ZodBoolean;
            italic: z.ZodBoolean;
        }, z.core.$strip>], "kind">>;
    }, z.core.$strip>;
    translations: z.ZodRecord<z.ZodString, z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodEnum<{
                heading: "heading";
                paragraph: "paragraph";
                quote: "quote";
                bullet: "bullet";
            }>;
            text: z.ZodString;
            bold: z.ZodBoolean;
            italic: z.ZodBoolean;
        }, z.core.$strip>], "kind">>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ShopSection: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        food: "food";
        gallery: "gallery";
        team: "team";
        feature: "feature";
    }>;
    title: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        description: z.ZodString;
        image: z.ZodNullable<z.ZodURL>;
        tag: z.ZodString;
        layout: z.ZodOptional<z.ZodEnum<{
            detail: "detail";
            article: "article";
        }>>;
        blocks: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodEnum<{
                heading: "heading";
                paragraph: "paragraph";
                quote: "quote";
                bullet: "bullet";
            }>;
            text: z.ZodString;
            bold: z.ZodBoolean;
            italic: z.ZodBoolean;
        }, z.core.$strip>], "kind">>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const StoreKey: z.ZodObject<{
    shopId: z.ZodString;
}, z.core.$strip>;
export declare const StoreItem: z.ZodObject<{
    shopId: z.ZodString;
    itemId: z.ZodString;
}, z.core.$strip>;
export declare const ItemScope: z.ZodObject<{
    sectionId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const ItemQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    sectionId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const ItemComment: z.ZodObject<{
    mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
    }, z.core.$strip>>>;
    score: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
    productName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodString;
    author: z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    content: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strip>;
export declare const ItemComments: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>>;
        score: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
        productName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodString;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        content: z.ZodString;
        createdAt: z.ZodString;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
    rating: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    total: z.ZodOptional<z.ZodNumber>;
    saved: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const AddItemComment: z.ZodObject<{
    content: z.ZodString;
    anonymous: z.ZodOptional<z.ZodBoolean>;
    images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
    mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    score: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const ShopReview: z.ZodObject<{
    content: z.ZodString;
    anonymous: z.ZodOptional<z.ZodBoolean>;
    images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
    mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    score: z.ZodNumber;
}, z.core.$strict>;
export declare const SaveStore: z.ZodObject<{
    active: z.ZodBoolean;
    productId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SavedStores: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        shopId: z.ZodString;
        coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        productId: z.ZodNullable<z.ZodString>;
        name: z.ZodString;
        shopName: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type Review = z.infer<typeof ItemComment>;
export type ReviewInput = z.infer<typeof ShopReview>;
export type ReviewTarget = {
    shopId: string;
    itemId?: string;
    sectionId?: string;
};
export declare const StoreDesign: z.ZodObject<{
    shopId: z.ZodString;
    coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    name: z.ZodString;
    address: z.ZodString;
    category: z.ZodString;
    revision: z.ZodNumber;
    cover: z.ZodNullable<z.ZodURL>;
    intro: z.ZodString;
    hours: z.ZodString;
    products: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
        currency: z.ZodEnum<{
            CNY: "CNY";
            USD: "USD";
            THB: "THB";
            HKD: "HKD";
            EUR: "EUR";
            SGD: "SGD";
            MYR: "MYR";
        }>;
        priceMinor: z.ZodNumber;
        active: z.ZodBoolean;
        source: z.ZodObject<{
            name: z.ZodString;
            category: z.ZodString;
            summary: z.ZodString;
            blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
            }, z.core.$strip>, z.ZodObject<{
                kind: z.ZodEnum<{
                    heading: "heading";
                    paragraph: "paragraph";
                    quote: "quote";
                    bullet: "bullet";
                }>;
                text: z.ZodString;
                bold: z.ZodBoolean;
                italic: z.ZodBoolean;
            }, z.core.$strip>], "kind">>;
        }, z.core.$strip>;
        translations: z.ZodRecord<z.ZodString, z.ZodObject<{
            name: z.ZodString;
            category: z.ZodString;
            summary: z.ZodString;
            blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
            }, z.core.$strip>, z.ZodObject<{
                kind: z.ZodEnum<{
                    heading: "heading";
                    paragraph: "paragraph";
                    quote: "quote";
                    bullet: "bullet";
                }>;
                text: z.ZodString;
                bold: z.ZodBoolean;
                italic: z.ZodBoolean;
            }, z.core.$strip>], "kind">>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    sections: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            food: "food";
            gallery: "gallery";
            team: "team";
            feature: "feature";
        }>;
        title: z.ZodString;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            description: z.ZodString;
            image: z.ZodNullable<z.ZodURL>;
            tag: z.ZodString;
            layout: z.ZodOptional<z.ZodEnum<{
                detail: "detail";
                article: "article";
            }>>;
            blocks: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
            }, z.core.$strip>, z.ZodObject<{
                kind: z.ZodEnum<{
                    heading: "heading";
                    paragraph: "paragraph";
                    quote: "quote";
                    bullet: "bullet";
                }>;
                text: z.ZodString;
                bold: z.ZodBoolean;
                italic: z.ZodBoolean;
            }, z.core.$strip>], "kind">>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ActivityEntry: z.ZodObject<{
    post: z.ZodObject<{
        video: z.ZodOptional<z.ZodBoolean>;
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        preview: z.ZodOptional<z.ZodObject<{
            intro: z.ZodString;
            mediaCount: z.ZodNumber;
            videoUrl: z.ZodOptional<z.ZodURL>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        channelId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        title: z.ZodString;
        cover: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        placeName: z.ZodNullable<z.ZodString>;
        locationLabel: z.ZodOptional<z.ZodString>;
        outsideNearby: z.ZodOptional<z.ZodBoolean>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        promoted: z.ZodOptional<z.ZodBoolean>;
        impressionId: z.ZodOptional<z.ZodString>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>;
    comment: z.ZodOptional<z.ZodObject<{
        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
        mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>>;
        id: z.ZodString;
        postId: z.ZodString;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        content: z.ZodString;
        createdAt: z.ZodISODateTime;
        rootId: z.ZodNullable<z.ZodString>;
        replyTo: z.ZodNullable<z.ZodObject<{
            commentId: z.ZodString;
            userId: z.ZodString;
            nickname: z.ZodString;
        }, z.core.$strip>>;
        replyCount: z.ZodNumber;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
            canReply: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const PeopleQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
    tab: z.ZodEnum<{
        likes: "likes";
        comments: "comments";
        posts: "posts";
    }>;
}, z.core.$strip>;
export declare const PersonPage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        post: z.ZodObject<{
            video: z.ZodOptional<z.ZodBoolean>;
            topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
            preview: z.ZodOptional<z.ZodObject<{
                intro: z.ZodString;
                mediaCount: z.ZodNumber;
                videoUrl: z.ZodOptional<z.ZodURL>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strip>>;
            channelId: z.ZodOptional<z.ZodString>;
            id: z.ZodString;
            title: z.ZodString;
            cover: z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strip>;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            placeName: z.ZodNullable<z.ZodString>;
            locationLabel: z.ZodOptional<z.ZodString>;
            outsideNearby: z.ZodOptional<z.ZodBoolean>;
            distanceM: z.ZodNullable<z.ZodNumber>;
            promoted: z.ZodOptional<z.ZodBoolean>;
            impressionId: z.ZodOptional<z.ZodString>;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>;
        comment: z.ZodOptional<z.ZodObject<{
            images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
            mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>>;
            id: z.ZodString;
            postId: z.ZodString;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            content: z.ZodString;
            createdAt: z.ZodISODateTime;
            rootId: z.ZodNullable<z.ZodString>;
            replyTo: z.ZodNullable<z.ZodObject<{
                commentId: z.ZodString;
                userId: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>;
            replyCount: z.ZodNumber;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
                canReply: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
    author: z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    cover: z.ZodNullable<z.ZodURL>;
    fans: z.ZodNumber;
    following: z.ZodNumber;
    likes: z.ZodNumber;
    comments: z.ZodNumber;
    isFollowing: z.ZodBoolean;
}, z.core.$strip>;
export declare const MentionQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    q: z.ZodString;
}, z.core.$strip>;
export declare const ConnectionQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    tab: z.ZodEnum<{
        following: "following";
        fans: "fans";
    }>;
}, z.core.$strip>;
export declare const Connections: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        nickname: z.ZodString;
        avatarUrl: z.ZodNullable<z.ZodURL>;
        cityName: z.ZodNullable<z.ZodString>;
        badge: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const StorePage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        post: z.ZodObject<{
            video: z.ZodOptional<z.ZodBoolean>;
            topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
            preview: z.ZodOptional<z.ZodObject<{
                intro: z.ZodString;
                mediaCount: z.ZodNumber;
                videoUrl: z.ZodOptional<z.ZodURL>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strip>>;
            channelId: z.ZodOptional<z.ZodString>;
            id: z.ZodString;
            title: z.ZodString;
            cover: z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strip>;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            placeName: z.ZodNullable<z.ZodString>;
            locationLabel: z.ZodOptional<z.ZodString>;
            outsideNearby: z.ZodOptional<z.ZodBoolean>;
            distanceM: z.ZodNullable<z.ZodNumber>;
            promoted: z.ZodOptional<z.ZodBoolean>;
            impressionId: z.ZodOptional<z.ZodString>;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>;
        comment: z.ZodOptional<z.ZodObject<{
            images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
            mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>>;
            id: z.ZodString;
            postId: z.ZodString;
            author: z.ZodObject<{
                id: z.ZodString;
                nickname: z.ZodString;
                avatarUrl: z.ZodNullable<z.ZodURL>;
                cityName: z.ZodNullable<z.ZodString>;
                badge: z.ZodNullable<z.ZodString>;
            }, z.core.$strip>;
            content: z.ZodString;
            createdAt: z.ZodISODateTime;
            rootId: z.ZodNullable<z.ZodString>;
            replyTo: z.ZodNullable<z.ZodObject<{
                commentId: z.ZodString;
                userId: z.ZodString;
                nickname: z.ZodString;
            }, z.core.$strip>>;
            replyCount: z.ZodNumber;
            likeCount: z.ZodNumber;
            viewer: z.ZodObject<{
                liked: z.ZodBoolean;
                canReply: z.ZodBoolean;
            }, z.core.$strip>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
    coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    shopId: z.ZodString;
    name: z.ZodString;
    address: z.ZodString;
    category: z.ZodString;
    maps: z.ZodURL;
    cover: z.ZodNullable<z.ZodURL>;
    intro: z.ZodString;
    hours: z.ZodString;
    rating: z.ZodNullable<z.ZodNumber>;
    comments: z.ZodNumber;
    posts: z.ZodArray<z.ZodObject<{
        video: z.ZodOptional<z.ZodBoolean>;
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        preview: z.ZodOptional<z.ZodObject<{
            intro: z.ZodString;
            mediaCount: z.ZodNumber;
            videoUrl: z.ZodOptional<z.ZodURL>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        channelId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        title: z.ZodString;
        cover: z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodLiteral<"image">;
            url: z.ZodURL;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strip>;
        author: z.ZodObject<{
            id: z.ZodString;
            nickname: z.ZodString;
            avatarUrl: z.ZodNullable<z.ZodURL>;
            cityName: z.ZodNullable<z.ZodString>;
            badge: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        placeName: z.ZodNullable<z.ZodString>;
        locationLabel: z.ZodOptional<z.ZodString>;
        outsideNearby: z.ZodOptional<z.ZodBoolean>;
        distanceM: z.ZodNullable<z.ZodNumber>;
        promoted: z.ZodOptional<z.ZodBoolean>;
        impressionId: z.ZodOptional<z.ZodString>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    products: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        id: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
        priceMinor: z.ZodNumber;
        currency: z.ZodEnum<{
            CNY: "CNY";
            USD: "USD";
            THB: "THB";
            HKD: "HKD";
            EUR: "EUR";
            SGD: "SGD";
            MYR: "MYR";
        }>;
    }, z.core.$strip>>;
    sections: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            food: "food";
            gallery: "gallery";
            team: "team";
            feature: "feature";
        }>;
        title: z.ZodString;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            description: z.ZodString;
            image: z.ZodNullable<z.ZodURL>;
            tag: z.ZodString;
            layout: z.ZodOptional<z.ZodEnum<{
                detail: "detail";
                article: "article";
            }>>;
            blocks: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"image">;
                url: z.ZodURL;
            }, z.core.$strip>, z.ZodObject<{
                kind: z.ZodEnum<{
                    heading: "heading";
                    paragraph: "paragraph";
                    quote: "quote";
                    bullet: "bullet";
                }>;
                text: z.ZodString;
                bold: z.ZodBoolean;
                italic: z.ZodBoolean;
            }, z.core.$strip>], "kind">>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Design = z.infer<typeof StoreDesign>;
export type Product = z.infer<typeof ProductInput>;
export type Copy = z.infer<typeof ProductCopy>;
export type SectionBlock = z.infer<typeof ShopSection>;
export type Person = z.infer<typeof PersonPage>;
export type Store = z.infer<typeof StorePage>;
export type Activity = z.infer<typeof ActivityEntry>;
export type Goods = z.infer<typeof ProductDetail>;
export declare const GoogleStart: z.ZodObject<{
    client: z.ZodEnum<{
        app: "app";
        admin: "admin";
    }>;
    challenge: z.ZodString;
}, z.core.$strip>;
export declare const GoogleUrl: z.ZodObject<{
    url: z.ZodURL;
}, z.core.$strip>;
export declare const GoogleExchange: z.ZodObject<{
    client: z.ZodOptional<z.ZodEnum<{
        app: "app";
        admin: "admin";
    }>>;
    code: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strip>;
export declare const Success: z.ZodObject<{
    ok: z.ZodLiteral<true>;
}, z.core.$strip>;
export type Account = z.infer<typeof Destination>;
export type AuthSession = z.infer<typeof Session>;
export type Card = z.infer<typeof PostCard>;
export type Detail = z.infer<typeof PostDetail>;
export type Reply = z.infer<typeof Comment>;
export type ImageData = z.infer<typeof Picture>;
export type Query = z.infer<typeof FeedQuery>;
export declare const DetailQuery: z.ZodObject<{
    lat: z.ZodOptional<z.ZodString>;
    lng: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
    channelId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const Coordinates: z.ZodObject<{
    lat: z.ZodOptional<z.ZodString>;
    lng: z.ZodOptional<z.ZodString>;
    locale: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const Country: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"country">;
}, z.core.$strip>;
export declare const City: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"city">;
    countryId: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    radiusKm: z.ZodNumber;
}, z.core.$strip>;
export declare const Area: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"area">;
    cityId: z.ZodString;
}, z.core.$strip>;
export declare const Place: z.ZodDiscriminatedUnion<[z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"country">;
}, z.core.$strip>, z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"city">;
    countryId: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    radiusKm: z.ZodNumber;
}, z.core.$strip>, z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"area">;
    cityId: z.ZodString;
}, z.core.$strip>], "kind">;
export declare const Places: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"country">;
}, z.core.$strip>, z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"city">;
    countryId: z.ZodString;
    radiusKm: z.ZodNumber;
    lat: z.ZodNullable<z.ZodNumber>;
    lng: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>, z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    translations: z.ZodRecord<z.ZodString, z.ZodString>;
    languages: z.ZodArray<z.ZodString>;
    kind: z.ZodLiteral<"area">;
    cityId: z.ZodString;
}, z.core.$strip>], "kind">>;
export type PlaceEntry = z.infer<typeof Place>;
export declare const PlaceKey: z.ZodObject<{
    kind: z.ZodEnum<{
        country: "country";
        city: "city";
        area: "area";
    }>;
    id: z.ZodString;
}, z.core.$strip>;
export declare const UserSearch: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    page: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const StoreBinding: z.ZodObject<{
    userId: z.ZodUUID;
    shopId: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export declare const AppUser: z.ZodObject<{
    shopId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    userId: z.ZodUUID;
    nickname: z.ZodString;
    email: z.ZodString;
    createdAt: z.ZodString;
    muted: z.ZodBoolean;
    enabled: z.ZodBoolean;
}, z.core.$strip>;
export declare const UserPage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        shopId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        userId: z.ZodUUID;
        nickname: z.ZodString;
        email: z.ZodString;
        createdAt: z.ZodString;
        muted: z.ZodBoolean;
        enabled: z.ZodBoolean;
    }, z.core.$strip>>;
    total: z.ZodNumber;
}, z.core.$strip>;
export declare const Moderation: z.ZodObject<{
    userId: z.ZodUUID;
    action: z.ZodEnum<{
        mute: "mute";
        unmute: "unmute";
        ban: "ban";
        unban: "unban";
    }>;
}, z.core.$strict>;
export declare const ActivityQuery: z.ZodObject<{
    userId: z.ZodUUID;
    kind: z.ZodEnum<{
        likes: "likes";
        comments: "comments";
        saves: "saves";
        articles: "articles";
    }>;
    page: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const ActivityPage: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        postId: z.ZodString;
        title: z.ZodString;
        content: z.ZodString;
        at: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    total: z.ZodNumber;
}, z.core.$strip>;
export type UserRecord = z.infer<typeof AppUser>;
export type Activities = z.infer<typeof ActivityQuery>;
export declare const ShopInput: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    category: z.ZodString;
    address: z.ZodString;
    region: z.ZodString;
    active: z.ZodBoolean;
}, z.core.$strip>;
export declare const ShopRow: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    category: z.ZodString;
    address: z.ZodString;
    region: z.ZodString;
    active: z.ZodBoolean;
    balanceMinor: z.ZodNumber;
    lockedMinor: z.ZodNumber;
}, z.core.$strip>;
export declare const Upload: z.ZodObject<{
    url: z.ZodURL;
    durationMs: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const VideoPart: z.ZodObject<{
    id: z.ZodUUID;
    media: z.ZodOptional<z.ZodObject<{
        url: z.ZodURL;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ArticleInput: z.ZodObject<{
    topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
    channelId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    categoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    recommended: z.ZodOptional<z.ZodBoolean>;
    authorRating: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    id: z.ZodString;
    title: z.ZodString;
    regionId: z.ZodString;
    shopId: z.ZodNullable<z.ZodString>;
    place: z.ZodString;
    lat: z.ZodNullable<z.ZodNumber>;
    lng: z.ZodNullable<z.ZodNumber>;
    googleMapsUrl: z.ZodString;
    video: z.ZodBoolean;
    blocks: z.ZodArray<z.ZodObject<{
        posterUrl: z.ZodOptional<z.ZodURL>;
        type: z.ZodEnum<{
            image: "image";
            video: "video";
            text: "text";
        }>;
        value: z.ZodString;
        width: z.ZodOptional<z.ZodNumber>;
        height: z.ZodOptional<z.ZodNumber>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    weight: z.ZodNumber;
    publish: z.ZodBoolean;
}, z.core.$strip>;
export declare const ArticleRow: z.ZodObject<{
    topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
    channelId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    categoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    recommended: z.ZodOptional<z.ZodBoolean>;
    authorRating: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    id: z.ZodString;
    title: z.ZodString;
    regionId: z.ZodString;
    shopId: z.ZodNullable<z.ZodString>;
    place: z.ZodString;
    lat: z.ZodNullable<z.ZodNumber>;
    lng: z.ZodNullable<z.ZodNumber>;
    googleMapsUrl: z.ZodString;
    video: z.ZodBoolean;
    blocks: z.ZodArray<z.ZodObject<{
        posterUrl: z.ZodOptional<z.ZodURL>;
        type: z.ZodEnum<{
            image: "image";
            video: "video";
            text: "text";
        }>;
        value: z.ZodString;
        width: z.ZodOptional<z.ZodNumber>;
        height: z.ZodOptional<z.ZodNumber>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    weight: z.ZodNumber;
    publish: z.ZodBoolean;
    publishPending: z.ZodOptional<z.ZodBoolean>;
    authorAvatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
    publishedAt: z.ZodNullable<z.ZodString>;
    updatedAt: z.ZodString;
    score: z.ZodNumber;
    scoreParts: z.ZodOptional<z.ZodObject<{
        distance: z.ZodNumber;
        quality: z.ZodNumber;
        fresh: z.ZodNumber;
        interest: z.ZodNumber;
        editorial: z.ZodNumber;
        paid: z.ZodNumber;
    }, z.core.$strip>>;
    likes: z.ZodNumber;
    views: z.ZodNumber;
    author: z.ZodString;
    comments: z.ZodNumber;
    saves: z.ZodNumber;
}, z.core.$strip>;
export declare const Credit: z.ZodObject<{
    shopId: z.ZodString;
    ref: z.ZodString;
    amountMinor: z.ZodNumber;
    memo: z.ZodString;
}, z.core.$strip>;
export declare const Receipt: z.ZodObject<{
    shopId: z.ZodString;
    ref: z.ZodString;
    amountMinor: z.ZodNumber;
    memo: z.ZodString;
    id: z.ZodString;
    afterMinor: z.ZodNumber;
    createdAt: z.ZodString;
}, z.core.$strip>;
export declare const CampaignInput: z.ZodObject<{
    targetCityId: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    postId: z.ZodString;
    shopId: z.ZodString;
    tier: z.ZodEnum<{
        basic: "basic";
        priority: "priority";
        premium: "premium";
    }>;
    mode: z.ZodEnum<{
        time: "time";
        impression: "impression";
    }>;
    quantity: z.ZodNumber;
}, z.core.$strip>;
export declare const Campaign: z.ZodObject<{
    targetCityId: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    postId: z.ZodString;
    shopId: z.ZodString;
    tier: z.ZodEnum<{
        basic: "basic";
        priority: "priority";
        premium: "premium";
    }>;
    mode: z.ZodEnum<{
        time: "time";
        impression: "impression";
    }>;
    quantity: z.ZodNumber;
    unitMinor: z.ZodNumber;
    remaining: z.ZodNumber;
    lockedMinor: z.ZodNumber;
    status: z.ZodString;
}, z.core.$strip>;
export declare const Metric: z.ZodObject<{
    date: z.ZodString;
    active: z.ZodNumber;
    views: z.ZodNumber;
    posts: z.ZodNumber;
    comments: z.ZodNumber;
}, z.core.$strip>;
export { channelPath, watchChats } from "./chat-events";
export { syncChat, prependHistory } from "./chat-history";
export declare const ChatQuery: z.ZodObject<{
    after: z.ZodOptional<z.ZodUUID>;
    image: z.ZodOptional<z.ZodUUID>;
    listen: z.ZodOptional<z.ZodLiteral<"1">>;
    id: z.ZodOptional<z.ZodUUID>;
    before: z.ZodOptional<z.ZodUUID>;
}, z.core.$strip>;
export declare const ChatAction: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"image">;
    id: z.ZodUUID;
    key: z.ZodUUID;
    jpeg: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"open">;
    shopId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"read">;
    id: z.ZodUUID;
    through: z.ZodUUID;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"text">;
    id: z.ZodUUID;
    key: z.ZodUUID;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"product">;
    id: z.ZodUUID;
    key: z.ZodUUID;
    productId: z.ZodString;
}, z.core.$strict>], "type">;
export declare const ChatThread: z.ZodObject<{
    cover: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    id: z.ZodUUID;
    shopId: z.ZodString;
    shop: z.ZodString;
    customer: z.ZodString;
    avatar: z.ZodNullable<z.ZodString>;
    preview: z.ZodString;
    updated: z.ZodString;
    unread: z.ZodNumber;
}, z.core.$strip>;
export declare const ChatLine: z.ZodObject<{
    hasImage: z.ZodOptional<z.ZodBoolean>;
    id: z.ZodUUID;
    staff: z.ZodBoolean;
    text: z.ZodString;
    product: z.ZodNullable<z.ZodObject<{
        name: z.ZodString;
        category: z.ZodString;
        summary: z.ZodString;
        id: z.ZodString;
        cover: z.ZodNullable<z.ZodURL>;
        priceMinor: z.ZodNumber;
        currency: z.ZodEnum<{
            CNY: "CNY";
            USD: "USD";
            THB: "THB";
            HKD: "HKD";
            EUR: "EUR";
            SGD: "SGD";
            MYR: "MYR";
        }>;
    }, z.core.$strip>>;
    created: z.ZodString;
}, z.core.$strip>;
export declare const Chats: z.ZodObject<{
    after: z.ZodOptional<z.ZodUUID>;
    imageData: z.ZodOptional<z.ZodString>;
    ticket: z.ZodOptional<z.ZodUUID>;
    threads: z.ZodArray<z.ZodObject<{
        cover: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodUUID;
        shopId: z.ZodString;
        shop: z.ZodString;
        customer: z.ZodString;
        avatar: z.ZodNullable<z.ZodString>;
        preview: z.ZodString;
        updated: z.ZodString;
        unread: z.ZodNumber;
    }, z.core.$strip>>;
    lines: z.ZodArray<z.ZodObject<{
        hasImage: z.ZodOptional<z.ZodBoolean>;
        id: z.ZodUUID;
        staff: z.ZodBoolean;
        text: z.ZodString;
        product: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            category: z.ZodString;
            summary: z.ZodString;
            id: z.ZodString;
            cover: z.ZodNullable<z.ZodURL>;
            priceMinor: z.ZodNumber;
            currency: z.ZodEnum<{
                CNY: "CNY";
                USD: "USD";
                THB: "THB";
                HKD: "HKD";
                EUR: "EUR";
                SGD: "SGD";
                MYR: "MYR";
            }>;
        }, z.core.$strip>>;
        created: z.ZodString;
    }, z.core.$strip>>;
    more: z.ZodBoolean;
}, z.core.$strip>;
export type ChatHistory = z.infer<typeof Chats>;
export type ChatCommand = z.infer<typeof ChatAction>;
export type Conversation = z.infer<typeof ChatThread>;
export declare const ChatResult: z.ZodObject<{
    id: z.ZodUUID;
}, z.core.$strip>;
export declare const StaffRole: z.ZodEnum<{
    merchant: "merchant";
    admin: "admin";
    super_admin: "super_admin";
    reviewer: "reviewer";
    support: "support";
}>;
export declare const StaffInput: z.ZodObject<{
    email: z.ZodEmail;
    name: z.ZodString;
    role: z.ZodEnum<{
        merchant: "merchant";
        admin: "admin";
        super_admin: "super_admin";
        reviewer: "reviewer";
        support: "support";
    }>;
    shopId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    enabled: z.ZodBoolean;
}, z.core.$strict>;
export declare const StaffMember: z.ZodObject<{
    email: z.ZodEmail;
    name: z.ZodString;
    shopId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    enabled: z.ZodBoolean;
    role: z.ZodEnum<{
        merchant: "merchant";
        admin: "admin";
        super_admin: "super_admin";
        reviewer: "reviewer";
        support: "support";
    }>;
    claimed: z.ZodBoolean;
    subjectIsSelf: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const StaffList: z.ZodArray<z.ZodObject<{
    email: z.ZodEmail;
    name: z.ZodString;
    shopId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    enabled: z.ZodBoolean;
    role: z.ZodEnum<{
        merchant: "merchant";
        admin: "admin";
        super_admin: "super_admin";
        reviewer: "reviewer";
        support: "support";
    }>;
    claimed: z.ZodBoolean;
    subjectIsSelf: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>>;
export type Staff = z.infer<typeof StaffMember>;
export declare const AdminData: z.ZodObject<{
    identity: z.ZodOptional<z.ZodObject<{
        nickname: z.ZodString;
        avatar: z.ZodNullable<z.ZodNumber>;
        userId: z.ZodString;
        admin: z.ZodBoolean;
        avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
    }, z.core.$strip>>;
    operator: z.ZodObject<{
        name: z.ZodString;
        role: z.ZodEnum<{
            merchant: "merchant";
            admin: "admin";
            super_admin: "super_admin";
            reviewer: "reviewer";
            support: "support";
        }>;
        shopId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    shops: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        category: z.ZodString;
        address: z.ZodString;
        region: z.ZodString;
        active: z.ZodBoolean;
        balanceMinor: z.ZodNumber;
        lockedMinor: z.ZodNumber;
    }, z.core.$strip>>;
    articles: z.ZodArray<z.ZodObject<{
        topics: z.ZodOptional<z.ZodArray<z.ZodString>>;
        channelId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        categoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        recommended: z.ZodOptional<z.ZodBoolean>;
        authorRating: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        id: z.ZodString;
        title: z.ZodString;
        regionId: z.ZodString;
        shopId: z.ZodNullable<z.ZodString>;
        place: z.ZodString;
        lat: z.ZodNullable<z.ZodNumber>;
        lng: z.ZodNullable<z.ZodNumber>;
        googleMapsUrl: z.ZodString;
        video: z.ZodBoolean;
        blocks: z.ZodArray<z.ZodObject<{
            posterUrl: z.ZodOptional<z.ZodURL>;
            type: z.ZodEnum<{
                image: "image";
                video: "video";
                text: "text";
            }>;
            value: z.ZodString;
            width: z.ZodOptional<z.ZodNumber>;
            height: z.ZodOptional<z.ZodNumber>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
        weight: z.ZodNumber;
        publish: z.ZodBoolean;
        publishPending: z.ZodOptional<z.ZodBoolean>;
        authorAvatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
        publishedAt: z.ZodNullable<z.ZodString>;
        updatedAt: z.ZodString;
        score: z.ZodNumber;
        scoreParts: z.ZodOptional<z.ZodObject<{
            distance: z.ZodNumber;
            quality: z.ZodNumber;
            fresh: z.ZodNumber;
            interest: z.ZodNumber;
            editorial: z.ZodNumber;
            paid: z.ZodNumber;
        }, z.core.$strip>>;
        likes: z.ZodNumber;
        views: z.ZodNumber;
        author: z.ZodString;
        comments: z.ZodNumber;
        saves: z.ZodNumber;
    }, z.core.$strip>>;
    users: z.ZodArray<z.ZodObject<{
        nickname: z.ZodString;
        avatar: z.ZodNullable<z.ZodNumber>;
        userId: z.ZodString;
        admin: z.ZodBoolean;
        avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
    }, z.core.$strip>>;
    receipts: z.ZodArray<z.ZodObject<{
        shopId: z.ZodString;
        ref: z.ZodString;
        amountMinor: z.ZodNumber;
        memo: z.ZodString;
        id: z.ZodString;
        afterMinor: z.ZodNumber;
        createdAt: z.ZodString;
    }, z.core.$strip>>;
    campaigns: z.ZodArray<z.ZodObject<{
        targetCityId: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        postId: z.ZodString;
        shopId: z.ZodString;
        tier: z.ZodEnum<{
            basic: "basic";
            priority: "priority";
            premium: "premium";
        }>;
        mode: z.ZodEnum<{
            time: "time";
            impression: "impression";
        }>;
        quantity: z.ZodNumber;
        unitMinor: z.ZodNumber;
        remaining: z.ZodNumber;
        lockedMinor: z.ZodNumber;
        status: z.ZodString;
    }, z.core.$strip>>;
    metrics: z.ZodArray<z.ZodObject<{
        date: z.ZodString;
        active: z.ZodNumber;
        views: z.ZodNumber;
        posts: z.ZodNumber;
        comments: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AdminSnapshot = z.infer<typeof AdminData>;
export type ArticleDraft = z.infer<typeof ArticleInput>;
export type Promotion = z.infer<typeof CampaignInput>;
export declare const EventProof: z.ZodObject<{
    proof: z.ZodString;
}, z.core.$strip>;
export declare const errors: {
    readonly MUTED: readonly ["This account is muted.", "账号已禁言，暂时无法评论或回复"];
    readonly BANNED: readonly ["This account has been suspended.", "账号已被封禁"];
    readonly PLACE_EXISTS: readonly ["Place already exists.", "同一层级下已有同名地区，请检查名称"];
    readonly PLACE_LINKED: readonly ["Place has dependencies.", "请先移除关联的下级地区、商户或文章，再删除该地区"];
    readonly STORE_CONFLICT: readonly ["Store changed. Reload before saving.", "店铺信息已更新或名称重复，请刷新后重试。"];
    readonly STAFF_CONFLICT: readonly ["Staff email is already registered or protected.", "该邮箱已存在或受保护，请检查人员列表"];
    readonly EMAIL: readonly ["Enter a valid email address.", "请输入有效邮箱"];
    readonly CODE_REQUIRED: readonly ["Enter the six-digit code.", "请输入六位验证码"];
    readonly PHONE: readonly ["Enter a valid phone number.", "请输入正确的手机号"];
    readonly VAULT: readonly ["Restart the app to securely save your session.", "无法安全保存登录状态，请重启后再试"];
    readonly LOCATION_DISABLED: readonly ["Turn on location services.", "请先开启系统定位服务"];
    readonly LOCATION_FAILED: readonly ["Location unavailable. Try again later.", "暂时无法定位，请稍后重试"];
    readonly LOCATION_PERMISSION: readonly ["Allow location access to see posts within 20 km.", "授权定位后可查看 20 公里内的内容"];
    readonly SHARE: readonly ["Sharing failed. Try again later.", "分享失败，请稍后重试"];
    readonly AMOUNT: readonly ["Enter a whole amount between CNY 100 and 10,000.", "请输入 100 至 10,000 元的整数金额"];
    readonly RECEIPT: readonly ["Enter a receipt number.", "请填写收款凭证号"];
    readonly TITLE: readonly ["Enter an article title.", "请填写文章标题"];
    readonly ADD_VIDEO: readonly ["Add a video.", "请添加视频"];
    readonly ADD_IMAGE: readonly ["Add an image.", "请添加图片"];
    readonly READ_FILE: readonly ["Cannot read this file. Choose another.", "无法读取媒体，请更换文件"];
    readonly DURATION: readonly ["Cannot determine video length.", "无法读取视频时长"];
    readonly EMPTY_MEDIA: readonly ["Choose a file or remove the empty media block.", "请先选择文件或移除空的图片、视频区域"];
    readonly ONE_FILE: readonly ["Choose one file at a time.", "请一次选择一个文件"];
    readonly IMAGE_FILE: readonly ["Drop images here. Insert videos in the article body.", "请拖入图片文件，视频可在正文中插入"];
    readonly VIDEO_FILE: readonly ["Choose a video file.", "请选择视频文件"];
    readonly TOO_LARGE: readonly ["Files must be 50 MB or smaller.", "单个文件不能超过 50 MB"];
    readonly REMOVE_VIDEO: readonly ["Remove the video from the article body first.", "请先移除正文中的视频"];
    readonly REMOVE_IMAGES: readonly ["Remove images before switching to video.", "请先移除图片，再切换为视频文章"];
    readonly ONE_VIDEO: readonly ["Keep only one main video.", "请仅保留一段主视频"];
    readonly UNAVAILABLE: readonly ["Service temporarily unavailable. Please try again.", "服务暂不可用，请稍后再试"];
    readonly DATABASE: readonly ["Database unavailable. Try again later.", "数据库暂不可用"];
    readonly LANGUAGE_CONFLICT: readonly ["Language already enabled, required, or in use.", "语言已启用、为必需语言或仍用于地区可见范围"];
    readonly TRANSLATION_CONFLICT: readonly ["Content changed. Reload before editing.", "原文、译文或语言配置已变更，请刷新后重新操作"];
    readonly TRANSLATION_FAILED: readonly ["Translation unavailable. Retry later.", "AI 翻译暂时不可用，请稍后重试或手动填写"];
    readonly NAV_LINK: readonly ["Assign a section before disabling recommendations.", "关闭默认推荐前请关联专栏"];
    readonly NAV_CONFLICT: readonly ["Check references, title, icon and position.", "请检查关联、名称、图标或页内位置是否冲突"];
    readonly INVALID_INPUT: readonly ["Check the submitted fields.", "请检查输入内容"];
    readonly NOT_FOUND: readonly ["Content not found.", "内容不存在"];
    readonly UNAUTHORIZED: readonly ["Please sign in again.", "请重新登录"];
    readonly FORBIDDEN: readonly ["You do not have permission to access this resource.", "没有访问权限"];
    readonly FILTER: readonly ["Invalid filter or expired cursor. Refresh and try again.", "筛选条件无效或分页已过期，请刷新"];
    readonly MEDIA: readonly ["Use JPG, PNG, WebP or MP4. Maximum file size is 50 MB.", "请使用 JPG、PNG、WebP 或 MP4，单文件上限 50 MB"];
    readonly VIDEO_PENDING: readonly ["Video is not ready", "请检查视频转码状态，失败后可重新转码"];
    readonly STORAGE: readonly ["Media upload failed. Please retry.", "媒体上传失败，请重试"];
    readonly RATE_LIMIT: readonly ["Too many requests. Try again later.", "请求过于频繁，请稍后再试"];
    readonly PASSWORD_LOGIN: readonly ["Incorrect email or password.", "邮箱或密码错误，请重试"];
    readonly PASSWORD_REJECTED: readonly ["Choose a different password and request a new code.", "请换一个新密码并重新获取验证码"];
    readonly PASSWORD_GOOGLE: readonly ["Sign in with Google.", "此账号请使用 Google 快速登录"];
    readonly EMAIL_REGISTERED: readonly ["Email already registered.", "该邮箱已注册，请返回登录或重置密码"];
    readonly EMAIL_UNREGISTERED: readonly ["Register first.", "该邮箱尚未注册，请返回注册"];
    readonly INVALID_CODE: readonly ["The verification code is incorrect or expired.", "验证码无效或已过期"];
    readonly INVALID_TICKET: readonly ["Registration expired. Verify your email again.", "注册凭证无效，请重新验证邮箱"];
    readonly AUTH_UNAVAILABLE: readonly ["Authentication is temporarily unavailable.", "认证服务暂不可用"];
    readonly GOOGLE: readonly ["Google sign-in failed. Try again.", "Google 登录失败，请重试"];
    readonly EMAIL_ONLY: readonly ["Only email verification is supported.", "目前仅支持邮箱验证码"];
    readonly NICKNAME_TAKEN: readonly ["This nickname is taken. Choose another.", "该昵称已被使用，请换一个"];
    readonly NICKNAME: readonly ["Enter a nickname.", "请输入昵称"];
    readonly COORDINATES: readonly ["Provide both latitude and longitude.", "请同时填写经纬度"];
    readonly MAP_URL: readonly ["Invalid Google Maps URL.", "Google 地图链接无效"];
    readonly MISSING_MEDIA: readonly ["Add media of the selected type.", "请添加对应类型的媒体"];
    readonly MEDIA_URL: readonly ["Invalid media URL.", "媒体地址无效"];
    readonly INVALID_VIDEO: readonly ["Invalid video.", "无效的视频"];
    readonly MISSING_UPLOAD: readonly ["Upload your media first.", "媒体尚未上传"];
    readonly SHOP_REGION: readonly ["Merchant is inactive or outside this region.", "商户与地区不匹配或已停用"];
    readonly ACTIVE_SHOP: readonly ["Cannot change merchants during a campaign.", "投放期间不能更换商户"];
    readonly SHOP_INACTIVE: readonly ["Merchant not found or disabled.", "商户不存在或已停用"];
    readonly DUPLICATE_RECEIPT: readonly ["This receipt has already been used.", "收款凭证号已使用"];
    readonly DAILY_LIMIT: readonly ["Daily credit limit exceeded.", "超过当日充值限额"];
    readonly QUANTITY: readonly ["Invalid campaign quantity.", "投放数量不在可选范围内"];
    readonly CAMPAIGN_POST: readonly ["Select a published article for this merchant.", "请选择该商户的已发布文章"];
    readonly DUPLICATE_CAMPAIGN: readonly ["Campaign ID already used.", "投放编号已使用"];
    readonly ACTIVE_CAMPAIGN: readonly ["This article already has an active campaign.", "该文章已有有效投放"];
    readonly BALANCE: readonly ["Merchant disabled or insufficient balance.", "商户停用或可用余额不足"];
    readonly DUPLICATE: readonly ["A record with these details already exists.", "相同记录已存在"];
    readonly NETWORK: readonly ["Check your connection and try again.", "请检查网络后重试"];
    readonly ADMIN_ONLY: readonly ["This account does not have admin access.", "当前账号未获管理权限，请联系管理员"];
};
export type ErrorCode = keyof typeof errors;
export declare function businessError(code: string, locale?: string): "This account is muted." | "账号已禁言，暂时无法评论或回复" | "This account has been suspended." | "账号已被封禁" | "Place already exists." | "同一层级下已有同名地区，请检查名称" | "Place has dependencies." | "请先移除关联的下级地区、商户或文章，再删除该地区" | "Store changed. Reload before saving." | "店铺信息已更新或名称重复，请刷新后重试。" | "Staff email is already registered or protected." | "该邮箱已存在或受保护，请检查人员列表" | "Enter a valid email address." | "请输入有效邮箱" | "Enter the six-digit code." | "请输入六位验证码" | "Enter a valid phone number." | "请输入正确的手机号" | "Restart the app to securely save your session." | "无法安全保存登录状态，请重启后再试" | "Turn on location services." | "请先开启系统定位服务" | "Location unavailable. Try again later." | "暂时无法定位，请稍后重试" | "Allow location access to see posts within 20 km." | "授权定位后可查看 20 公里内的内容" | "Sharing failed. Try again later." | "分享失败，请稍后重试" | "Enter a whole amount between CNY 100 and 10,000." | "请输入 100 至 10,000 元的整数金额" | "Enter a receipt number." | "请填写收款凭证号" | "Enter an article title." | "请填写文章标题" | "Add a video." | "请添加视频" | "Add an image." | "请添加图片" | "Cannot read this file. Choose another." | "无法读取媒体，请更换文件" | "Cannot determine video length." | "无法读取视频时长" | "Choose a file or remove the empty media block." | "请先选择文件或移除空的图片、视频区域" | "Choose one file at a time." | "请一次选择一个文件" | "Drop images here. Insert videos in the article body." | "请拖入图片文件，视频可在正文中插入" | "Choose a video file." | "请选择视频文件" | "Files must be 50 MB or smaller." | "单个文件不能超过 50 MB" | "Remove the video from the article body first." | "请先移除正文中的视频" | "Remove images before switching to video." | "请先移除图片，再切换为视频文章" | "Keep only one main video." | "请仅保留一段主视频" | "Service temporarily unavailable. Please try again." | "服务暂不可用，请稍后再试" | "Database unavailable. Try again later." | "数据库暂不可用" | "Language already enabled, required, or in use." | "语言已启用、为必需语言或仍用于地区可见范围" | "Content changed. Reload before editing." | "原文、译文或语言配置已变更，请刷新后重新操作" | "Translation unavailable. Retry later." | "AI 翻译暂时不可用，请稍后重试或手动填写" | "Assign a section before disabling recommendations." | "关闭默认推荐前请关联专栏" | "Check references, title, icon and position." | "请检查关联、名称、图标或页内位置是否冲突" | "Check the submitted fields." | "请检查输入内容" | "Content not found." | "内容不存在" | "Please sign in again." | "请重新登录" | "You do not have permission to access this resource." | "没有访问权限" | "Invalid filter or expired cursor. Refresh and try again." | "筛选条件无效或分页已过期，请刷新" | "Use JPG, PNG, WebP or MP4. Maximum file size is 50 MB." | "请使用 JPG、PNG、WebP 或 MP4，单文件上限 50 MB" | "Video is not ready" | "请检查视频转码状态，失败后可重新转码" | "Media upload failed. Please retry." | "媒体上传失败，请重试" | "Too many requests. Try again later." | "请求过于频繁，请稍后再试" | "Incorrect email or password." | "邮箱或密码错误，请重试" | "Choose a different password and request a new code." | "请换一个新密码并重新获取验证码" | "Sign in with Google." | "此账号请使用 Google 快速登录" | "Email already registered." | "该邮箱已注册，请返回登录或重置密码" | "Register first." | "该邮箱尚未注册，请返回注册" | "The verification code is incorrect or expired." | "验证码无效或已过期" | "Registration expired. Verify your email again." | "注册凭证无效，请重新验证邮箱" | "Authentication is temporarily unavailable." | "认证服务暂不可用" | "Google sign-in failed. Try again." | "Google 登录失败，请重试" | "Only email verification is supported." | "目前仅支持邮箱验证码" | "This nickname is taken. Choose another." | "该昵称已被使用，请换一个" | "Enter a nickname." | "请输入昵称" | "Provide both latitude and longitude." | "请同时填写经纬度" | "Invalid Google Maps URL." | "Google 地图链接无效" | "Add media of the selected type." | "请添加对应类型的媒体" | "Invalid media URL." | "媒体地址无效" | "Invalid video." | "无效的视频" | "Upload your media first." | "媒体尚未上传" | "Merchant is inactive or outside this region." | "商户与地区不匹配或已停用" | "Cannot change merchants during a campaign." | "投放期间不能更换商户" | "Merchant not found or disabled." | "商户不存在或已停用" | "This receipt has already been used." | "收款凭证号已使用" | "Daily credit limit exceeded." | "超过当日充值限额" | "Invalid campaign quantity." | "投放数量不在可选范围内" | "Select a published article for this merchant." | "请选择该商户的已发布文章" | "Campaign ID already used." | "投放编号已使用" | "This article already has an active campaign." | "该文章已有有效投放" | "Merchant disabled or insufficient balance." | "商户停用或可用余额不足" | "A record with these details already exists." | "相同记录已存在" | "Check your connection and try again." | "请检查网络后重试" | "This account does not have admin access." | "当前账号未获管理权限，请联系管理员";
