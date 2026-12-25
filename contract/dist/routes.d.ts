import { z } from "@hono/zod-openapi";
export declare const routes: (({
    method: "post";
    path: "/api/v1/auth/code";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        channel: z.ZodLiteral<"sms">;
                        address: z.ZodString;
                    }, z.core.$strip>, z.ZodObject<{
                        channel: z.ZodLiteral<"email">;
                        address: z.ZodEmail;
                    }, z.core.$strip>], "channel">;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        challengeId: z.ZodString;
                        retryAfter: z.ZodNumber;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/auth/code";
}) | ({
    method: "post";
    path: "/api/v1/auth/verify";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        challengeId: z.ZodString;
                        code: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodUnion<readonly [z.ZodObject<{
                        nickname: z.ZodString;
                        avatar: z.ZodNullable<z.ZodNumber>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>, z.ZodObject<{
                        ticket: z.ZodString;
                    }, z.core.$strip>]>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/auth/verify";
}) | ({
    method: "post";
    path: "/api/v1/auth/register";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatar: z.ZodNullable<z.ZodNumber>;
                        ticket: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatar: z.ZodNullable<z.ZodNumber>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/auth/register";
}) | ({
    method: "get";
    path: "/api/v1/regions";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        items: z.ZodArray<z.ZodObject<{
                            id: z.ZodString;
                            name: z.ZodString;
                            country: z.ZodOptional<z.ZodString>;
                            city: z.ZodOptional<z.ZodString>;
                        }, z.core.$strip>>;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/regions";
}) | ({
    method: "get";
    path: "/api/v1/home/config";
    request: {
        query: z.ZodObject<{
            regionId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/home/config";
}) | ({
    method: "get";
    path: "/api/v1/feed";
    request: {
        query: z.ZodObject<{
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
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/feed";
}) | ({
    method: "get";
    path: "/api/v1/search";
    request: {
        query: z.ZodObject<{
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
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/search";
}) | ({
    method: "get";
    path: "/api/v1/posts/{postId}";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/posts/:postId";
}) | ({
    method: "get";
    path: "/api/v1/posts/{postId}/comments";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            sort: z.ZodOptional<z.ZodEnum<{
                hot: "hot";
                latest: "latest";
            }>>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/posts/:postId/comments";
}) | ({
    method: "get";
    path: "/api/v1/comments/{rootId}/replies";
    description: string;
    request: {
        params: z.ZodObject<{
            rootId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/comments/:rootId/replies";
}) | ({
    method: "post";
    path: "/api/v1/posts/{postId}/comments";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
        headers: z.ZodObject<{
            "Idempotency-Key": z.ZodString;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        content: z.ZodString;
                        replyToId: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
    };
    responses: {
        201: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/posts/:postId/comments";
}) | ({
    method: "put";
    path: "/api/v1/posts/{postId}/like" | "/api/v1/posts/{postId}/save";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: boolean;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                        count: z.ZodNumber;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/posts/:postId/like" | "/api/v1/posts/:postId/save";
}) | ({
    method: "put";
    path: "/api/v1/comments/{commentId}/like";
    request: {
        params: z.ZodObject<{
            commentId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: boolean;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                        count: z.ZodNumber;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/comments/:commentId/like";
}) | ({
    method: "put";
    path: "/api/v1/users/{userId}/follow";
    request: {
        params: z.ZodObject<{
            userId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: boolean;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                    }, z.core.$strict>;
                };
            };
            description: string;
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        isFollowing: z.ZodBoolean;
                        isBlocked: z.ZodBoolean;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/users/:userId/follow";
}) | ({
    method: "get";
    path: "/api/v1/me/messages/unread-count";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        unreadCount: z.ZodNumber;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/me/messages/unread-count";
}) | ({
    method: "get";
    path: "/api/v1/me/saved";
    request: {
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/me/saved";
}) | ({
    method: "get";
    path: "/api/v1/me/messages";
    request: {
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/me/messages";
}) | ({
    method: "put";
    path: "/api/v1/me/messages/read-all";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        unreadCount: z.ZodNumber;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
        default: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        message: z.ZodString;
                        requestId: z.ZodString;
                    }, z.core.$strip>;
                };
            };
            description: string;
        };
    };
} & {
    getRoutingPath(): "/api/v1/me/messages/read-all";
}))[];
