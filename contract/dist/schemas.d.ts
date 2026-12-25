import { z } from "zod";
export declare const Id: z.ZodString;
export declare const Region: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    country: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const Regions: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        country: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const HomeConfig: z.ZodObject<{
    regionId: z.ZodString;
    searchHint: z.ZodString;
    version: z.ZodNumber;
    channels: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    }, z.core.$strip>>;
    shortcuts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        iconKey: z.ZodString;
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
export declare const PostCard: z.ZodObject<{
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
    distanceM: z.ZodNullable<z.ZodNumber>;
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
export declare const PostDetail: z.ZodObject<{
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
    distanceM: z.ZodNullable<z.ZodNumber>;
    likeCount: z.ZodNumber;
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
export declare const Comment: z.ZodObject<{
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
        distanceM: z.ZodNullable<z.ZodNumber>;
        likeCount: z.ZodNumber;
        viewer: z.ZodObject<{
            liked: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>, Comments: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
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
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const Paging: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const FeedQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    regionId: z.ZodString;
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
export declare const SearchQuery: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodString>;
    regionId: z.ZodString;
    q: z.ZodString;
    kind: z.ZodOptional<z.ZodEnum<{
        merchant: "merchant";
        post: "post";
        place: "place";
    }>>;
}, z.core.$strip>;
export declare const Search: z.ZodObject<{
    items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"post">;
        post: z.ZodObject<{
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
            distanceM: z.ZodNullable<z.ZodNumber>;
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
}, z.core.$strict>;
export declare const Posted: z.ZodObject<{
    comment: z.ZodObject<{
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
export declare const Unread: z.ZodObject<{
    unreadCount: z.ZodNumber;
}, z.core.$strip>;
export declare const Messages: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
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
export declare const VerifyCode: z.ZodObject<{
    challengeId: z.ZodString;
    code: z.ZodString;
}, z.core.$strip>;
export declare const Profile: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
export declare const Registration: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    ticket: z.ZodString;
}, z.core.$strip>;
export declare const Session: z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    userId: z.ZodString;
    token: z.ZodString;
    expiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const Verification: z.ZodUnion<readonly [z.ZodObject<{
    nickname: z.ZodString;
    avatar: z.ZodNullable<z.ZodNumber>;
    userId: z.ZodString;
    token: z.ZodString;
    expiresAt: z.ZodNumber;
}, z.core.$strip>, z.ZodObject<{
    ticket: z.ZodString;
}, z.core.$strip>]>;
export type Account = z.infer<typeof Destination>;
export type AuthSession = z.infer<typeof Session>;
export type Card = z.infer<typeof PostCard>;
export type Detail = z.infer<typeof PostDetail>;
export type Reply = z.infer<typeof Comment>;
export type ImageData = z.infer<typeof Picture>;
export type Query = z.infer<typeof FeedQuery>;
