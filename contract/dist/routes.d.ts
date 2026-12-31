import { z } from "@hono/zod-openapi";
export declare const routes: (({
    method: "get";
    path: "/api/v1/shops/{shopId}/reviews";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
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
    getRoutingPath(): "/api/v1/shops/:shopId/reviews";
}) | ({
    method: "post";
    path: "/api/v1/shops/{shopId}/reviews";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        content: z.ZodString;
                        anonymous: z.ZodOptional<z.ZodBoolean>;
                        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
                        mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        score: z.ZodNumber;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/shops/:shopId/reviews";
}) | ({
    method: "put";
    path: "/api/v1/shops/{shopId}/favorite";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        active: z.ZodBoolean;
                        productId: z.ZodOptional<z.ZodString>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/shops/:shopId/favorite";
}) | ({
    method: "get";
    path: "/api/v1/me/store-favorites";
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
                            shopId: z.ZodString;
                            coverTone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                            productId: z.ZodNullable<z.ZodString>;
                            name: z.ZodString;
                            shopName: z.ZodString;
                            cover: z.ZodNullable<z.ZodURL>;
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
    getRoutingPath(): "/api/v1/me/store-favorites";
}) | ({
    method: "post";
    path: "/api/v1/review-images";
    request: {
        body: {
            required: true;
            content: {
                "multipart/form-data": {
                    schema: z.ZodObject<{
                        file: z.ZodString;
                    }, z.core.$strip>;
                };
            };
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        url: z.ZodURL;
                        durationMs: z.ZodOptional<z.ZodNumber>;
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
    getRoutingPath(): "/api/v1/review-images";
}) | ({
    method: "get";
    path: "/api/v1/shops/{shopId}/items/{itemId}/comments";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
            itemId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            sectionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/shops/:shopId/items/:itemId/comments";
}) | ({
    method: "post";
    path: "/api/v1/shops/{shopId}/items/{itemId}/comments";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
            itemId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            sectionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        content: z.ZodString;
                        anonymous: z.ZodOptional<z.ZodBoolean>;
                        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
                        mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                        score: z.ZodOptional<z.ZodNumber>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/shops/:shopId/items/:itemId/comments";
}) | ({
    method: "put";
    path: "/api/v1/admin/store-binding";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        userId: z.ZodUUID;
                        shopId: z.ZodNullable<z.ZodString>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/store-binding";
}) | ({
    method: "put";
    path: "/api/v1/admin/profile";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatarUrl: z.ZodNullable<z.ZodURL>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/profile";
}) | ({
    method: "get";
    path: "/api/v1/admin/store";
    request: {
        query: z.ZodObject<{
            shopId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/store";
}) | ({
    method: "put";
    path: "/api/v1/admin/store";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/store";
}) | ({
    method: "post";
    path: "/api/v1/admin/translate-product";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/translate-product";
}) | ({
    method: "get";
    path: "/api/v1/people/{userId}";
    request: {
        params: z.ZodObject<{
            userId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            locale: z.ZodOptional<z.ZodString>;
            tab: z.ZodEnum<{
                likes: "likes";
                comments: "comments";
                posts: "posts";
            }>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/people/:userId";
}) | ({
    method: "get";
    path: "/api/v1/mentions";
    request: {
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            q: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        items: z.ZodArray<z.ZodObject<{
                            id: z.ZodString;
                            nickname: z.ZodString;
                            avatarUrl: z.ZodNullable<z.ZodURL>;
                            cityName: z.ZodNullable<z.ZodString>;
                            badge: z.ZodNullable<z.ZodString>;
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
    getRoutingPath(): "/api/v1/mentions";
}) | ({
    method: "get";
    path: "/api/v1/people/{userId}/connections";
    request: {
        params: z.ZodObject<{
            userId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            tab: z.ZodEnum<{
                following: "following";
                fans: "fans";
            }>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        items: z.ZodArray<z.ZodObject<{
                            id: z.ZodString;
                            nickname: z.ZodString;
                            avatarUrl: z.ZodNullable<z.ZodURL>;
                            cityName: z.ZodNullable<z.ZodString>;
                            badge: z.ZodNullable<z.ZodString>;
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
    getRoutingPath(): "/api/v1/people/:userId/connections";
}) | ({
    method: "get";
    path: "/api/v1/shops/{shopId}";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            locale: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/shops/:shopId";
}) | ({
    method: "get";
    path: "/api/v1/shops/{shopId}/products/{productId}";
    request: {
        params: z.ZodObject<{
            shopId: z.ZodString;
            productId: z.ZodString;
        }, z.core.$strip>;
        query: z.ZodObject<{
            locale: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/shops/:shopId/products/:productId";
}) | ({
    method: "get";
    path: "/api/v1/home/launch-ad";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/home/launch-ad";
}) | ({
    method: "get";
    path: "/api/v1/home/mine-ad";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/home/mine-ad";
}) | ({
    method: "get";
    path: "/api/v1/admin/mine-ad";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/mine-ad";
}) | ({
    method: "put";
    path: "/api/v1/admin/mine-ad";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        enabled: z.ZodBoolean;
                        mediaUrl: z.ZodURL;
                        shopId: z.ZodString;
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
    getRoutingPath(): "/api/v1/admin/mine-ad";
}) | ({
    method: "get";
    path: "/api/v1/home/home-banner";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/home/home-banner";
}) | ({
    method: "get";
    path: "/api/v1/admin/home-banner";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/home-banner";
}) | ({
    method: "put";
    path: "/api/v1/admin/home-banner";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodUnion<readonly [z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/home-banner";
}) | ({
    method: "post";
    path: "/api/v1/playback";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        url: z.ZodURL;
                        launch: z.ZodBoolean;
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
                        path: z.ZodString;
                        at: z.ZodNumber;
                        length: z.ZodNumber;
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
    getRoutingPath(): "/api/v1/playback";
}) | ({
    method: "get";
    path: "/api/v1/admin/midroll";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        enabled: z.ZodBoolean;
                        seconds: z.ZodNumber;
                        urls: z.ZodArray<z.ZodURL>;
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
    getRoutingPath(): "/api/v1/admin/midroll";
}) | ({
    method: "put";
    path: "/api/v1/admin/midroll";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        enabled: z.ZodBoolean;
                        seconds: z.ZodNumber;
                        urls: z.ZodArray<z.ZodURL>;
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
                        enabled: z.ZodBoolean;
                        seconds: z.ZodNumber;
                        urls: z.ZodArray<z.ZodURL>;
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
    getRoutingPath(): "/api/v1/admin/midroll";
}) | ({
    method: "get";
    path: "/api/v1/admin/video";
    request: {
        query: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/video";
}) | ({
    method: "post";
    path: "/api/v1/admin/video";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        url: z.ZodString;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/video";
}) | ({
    method: "get";
    path: "/api/v1/admin/launch-ad";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/launch-ad";
}) | ({
    method: "put";
    path: "/api/v1/admin/launch-ad";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        enabled: z.ZodBoolean;
                        kind: z.ZodEnum<{
                            image: "image";
                            video: "video";
                        }>;
                        mediaUrl: z.ZodURL;
                        shopId: z.ZodString;
                        seconds: z.ZodNumber;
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
    getRoutingPath(): "/api/v1/admin/launch-ad";
}) | ({
    method: "get";
    path: "/api/v1/admin/navigation";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/navigation";
}) | ({
    method: "put";
    path: "/api/v1/admin/navigation";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/navigation";
}) | ({
    method: "delete";
    path: "/api/v1/admin/navigation";
    request: {
        query: z.ZodObject<{
            kind: z.ZodEnum<{
                channel: "channel";
                shortcut: "shortcut";
            }>;
            id: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/navigation";
}) | ({
    method: "get";
    path: "/api/v1/admin/languages";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodArray<z.ZodObject<{
                        code: z.ZodString;
                    }, z.core.$strip>>;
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
    getRoutingPath(): "/api/v1/admin/languages";
}) | ({
    method: "post";
    path: "/api/v1/admin/languages";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/languages";
}) | ({
    method: "delete";
    path: "/api/v1/admin/languages";
    request: {
        query: z.ZodObject<{
            code: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/languages";
}) | ({
    method: "post";
    path: "/api/v1/admin/translate-place";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        name: z.ZodString;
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
                        name: z.ZodString;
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
    getRoutingPath(): "/api/v1/admin/translate-place";
}) | ({
    method: "get";
    path: "/api/v1/admin/translations";
    request: {
        query: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/translations";
}) | ({
    method: "post";
    path: "/api/v1/admin/translations";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        postId: z.ZodString;
                        code: z.ZodString;
                        version: z.ZodUUID;
                        revision: z.ZodNullable<z.ZodUUID>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/translations";
}) | ({
    method: "put";
    path: "/api/v1/admin/translations";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/translations";
}) | ({
    method: "get";
    path: "/api/v1/admin/regions";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/regions";
}) | ({
    method: "post";
    path: "/api/v1/admin/regions";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/regions";
}) | ({
    method: "delete";
    path: "/api/v1/admin/regions";
    request: {
        query: z.ZodObject<{
            kind: z.ZodEnum<{
                country: "country";
                city: "city";
                area: "area";
            }>;
            id: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/regions";
}) | ({
    method: "get";
    path: "/api/v1/admin/users";
    request: {
        query: z.ZodObject<{
            q: z.ZodOptional<z.ZodString>;
            page: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/users";
}) | ({
    method: "get";
    path: "/api/v1/admin/activity";
    request: {
        query: z.ZodObject<{
            userId: z.ZodUUID;
            kind: z.ZodEnum<{
                likes: "likes";
                comments: "comments";
                saves: "saves";
                articles: "articles";
            }>;
            page: z.ZodOptional<z.ZodString>;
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
                            title: z.ZodString;
                            content: z.ZodString;
                            at: z.ZodNullable<z.ZodString>;
                        }, z.core.$strip>>;
                        total: z.ZodNumber;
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
    getRoutingPath(): "/api/v1/admin/activity";
}) | ({
    method: "put";
    path: "/api/v1/admin/moderation";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        userId: z.ZodUUID;
                        action: z.ZodEnum<{
                            mute: "mute";
                            unmute: "unmute";
                            ban: "ban";
                            unban: "unban";
                        }>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/moderation";
}) | ({
    method: "get";
    path: "/api/v1/admin/staff";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodArray<z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/staff";
}) | ({
    method: "post";
    path: "/api/v1/admin/staff";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/staff";
}) | ({
    method: "put";
    path: "/api/v1/admin/staff";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/staff";
}) | ({
    method: "get";
    path: "/api/v1/admin/data";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/data";
}) | ({
    method: "put";
    path: "/api/v1/admin/regions";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/regions";
}) | ({
    method: "put";
    path: "/api/v1/admin/shops";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        id: z.ZodString;
                        name: z.ZodString;
                        category: z.ZodString;
                        address: z.ZodString;
                        region: z.ZodString;
                        active: z.ZodBoolean;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/shops";
}) | ({
    method: "put";
    path: "/api/v1/admin/articles";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/articles";
}) | ({
    method: "post";
    path: "/api/v1/admin/credits";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        shopId: z.ZodString;
                        ref: z.ZodString;
                        amountMinor: z.ZodNumber;
                        memo: z.ZodString;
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
                        shopId: z.ZodString;
                        ref: z.ZodString;
                        amountMinor: z.ZodNumber;
                        memo: z.ZodString;
                        id: z.ZodString;
                        afterMinor: z.ZodNumber;
                        createdAt: z.ZodString;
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
    getRoutingPath(): "/api/v1/admin/credits";
}) | ({
    method: "post";
    path: "/api/v1/admin/campaigns";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/admin/campaigns";
}) | ({
    method: "post";
    path: "/api/v1/admin/video-part";
    request: {
        body: {
            required: true;
            content: {
                "multipart/form-data": {
                    schema: z.ZodObject<{
                        file: z.ZodString;
                        id: z.ZodOptional<z.ZodString>;
                        index: z.ZodString;
                        total: z.ZodString;
                        poster: z.ZodOptional<z.ZodString>;
                        watermark: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                };
            };
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        id: z.ZodUUID;
                        media: z.ZodOptional<z.ZodObject<{
                            url: z.ZodURL;
                            durationMs: z.ZodOptional<z.ZodNumber>;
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
    getRoutingPath(): "/api/v1/admin/video-part";
}) | ({
    method: "post";
    path: "/api/v1/admin/media";
    request: {
        body: {
            required: true;
            content: {
                "multipart/form-data": {
                    schema: z.ZodObject<{
                        file: z.ZodString;
                        watermark: z.ZodOptional<z.ZodString>;
                        poster: z.ZodOptional<z.ZodString>;
                    }, z.core.$strip>;
                };
            };
        };
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        url: z.ZodURL;
                        durationMs: z.ZodOptional<z.ZodNumber>;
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
    getRoutingPath(): "/api/v1/admin/media";
}) | ({
    method: "post";
    path: "/api/v1/posts/{postId}/view";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        proof: z.ZodString;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/posts/:postId/view";
}) | ({
    method: "post";
    path: "/api/v1/posts/{postId}/impression";
    request: {
        params: z.ZodObject<{
            postId: z.ZodString;
        }, z.core.$strip>;
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        proof: z.ZodString;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/posts/:postId/impression";
}) | ({
    method: "post";
    path: "/api/v1/auth/google";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        client: z.ZodEnum<{
                            app: "app";
                            admin: "admin";
                        }>;
                        challenge: z.ZodString;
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
                        url: z.ZodURL;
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
    getRoutingPath(): "/api/v1/auth/google";
}) | ({
    method: "post";
    path: "/api/v1/auth/google/exchange";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        client: z.ZodOptional<z.ZodEnum<{
                            app: "app";
                            admin: "admin";
                        }>>;
                        code: z.ZodString;
                        verifier: z.ZodString;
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
                        googleLogin: z.ZodOptional<z.ZodBoolean>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>, z.ZodObject<{
                        ticket: z.ZodString;
                        registrationToken: z.ZodString;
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
    getRoutingPath(): "/api/v1/auth/google/exchange";
}) | ({
    method: "post";
    path: "/api/v1/auth/renew";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/auth/renew";
}) | ({
    method: "get";
    path: "/api/v1/auth/me";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatar: z.ZodNullable<z.ZodNumber>;
                        userId: z.ZodString;
                        admin: z.ZodBoolean;
                        avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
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
    getRoutingPath(): "/api/v1/auth/me";
}) | ({
    method: "post";
    path: "/api/v1/auth/logout";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/auth/logout";
}) | ({
    method: "get";
    path: "/api/v1/auth/password-account";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        email: z.ZodNullable<z.ZodEmail>;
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
    getRoutingPath(): "/api/v1/auth/password-account";
}) | ({
    method: "post";
    path: "/api/v1/auth/password-login";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        email: z.ZodEmail;
                        password: z.ZodString;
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
                        googleLogin: z.ZodOptional<z.ZodBoolean>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>, z.ZodObject<{
                        ticket: z.ZodString;
                        registrationToken: z.ZodString;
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
    getRoutingPath(): "/api/v1/auth/password-login";
}) | ({
    method: "post";
    path: "/api/v1/auth/password-confirm";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        code: z.ZodString;
                        challengeId: z.ZodString;
                        password: z.ZodString;
                        purpose: z.ZodEnum<{
                            signup: "signup";
                            reset: "reset";
                            change: "change";
                        }>;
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
                        googleLogin: z.ZodOptional<z.ZodBoolean>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>, z.ZodObject<{
                        ticket: z.ZodString;
                        registrationToken: z.ZodString;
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
    getRoutingPath(): "/api/v1/auth/password-confirm";
}) | ({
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
                        client: z.ZodOptional<z.ZodEnum<{
                            app: "app";
                            admin: "admin";
                        }>>;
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
                        googleLogin: z.ZodOptional<z.ZodBoolean>;
                        userId: z.ZodString;
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
                    }, z.core.$strip>, z.ZodObject<{
                        ticket: z.ZodString;
                        registrationToken: z.ZodString;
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
                        client: z.ZodOptional<z.ZodLiteral<"app">>;
                        ticket: z.ZodString;
                        registrationToken: z.ZodString;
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
                        googleLogin: z.ZodOptional<z.ZodBoolean>;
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
    path: "/api/v1/map/shops";
    request: {
        query: z.ZodObject<{
            regionId: z.ZodString;
            lat: z.ZodOptional<z.ZodString>;
            lng: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/map/shops";
}) | ({
    method: "get";
    path: "/api/v1/regions";
    request: {
        query: z.ZodObject<{
            lat: z.ZodOptional<z.ZodString>;
            lng: z.ZodOptional<z.ZodString>;
            locale: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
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
                            cityId: z.ZodOptional<z.ZodString>;
                            countryId: z.ZodOptional<z.ZodString>;
                            popular: z.ZodOptional<z.ZodBoolean>;
                        }, z.core.$strip>>;
                        locatedId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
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
    path: "/api/v1/home/services";
    request: {
        query: z.ZodObject<{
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
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/home/services";
}) | ({
    method: "get";
    path: "/api/v1/home/config";
    request: {
        query: z.ZodObject<{
            regionId: z.ZodString;
            locale: z.ZodOptional<z.ZodString>;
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
    path: "/api/v1/guides";
    request: {
        query: z.ZodObject<{
            cursor: z.ZodOptional<z.ZodString>;
            limit: z.ZodOptional<z.ZodString>;
            regionId: z.ZodOptional<z.ZodString>;
            locale: z.ZodOptional<z.ZodString>;
            q: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/guides";
}) | ({
    method: "get";
    path: "/api/v1/feed";
    request: {
        query: z.ZodObject<{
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
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
        query: z.ZodObject<{
            lat: z.ZodOptional<z.ZodString>;
            lng: z.ZodOptional<z.ZodString>;
            locale: z.ZodOptional<z.ZodString>;
            channelId: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
                        images: z.ZodOptional<z.ZodArray<z.ZodURL>>;
                        mentionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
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
    method: "delete";
    path: "/api/v1/comments/{commentId}/thread";
    request: {
        params: z.ZodObject<{
            commentId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/comments/:commentId/thread";
}) | ({
    method: "delete";
    path: "/api/v1/comments/{commentId}";
    request: {
        params: z.ZodObject<{
            commentId: z.ZodString;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/comments/:commentId";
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
    path: "/api/v1/me/chats";
    request: {
        query: z.ZodObject<{
            after: z.ZodOptional<z.ZodUUID>;
            image: z.ZodOptional<z.ZodUUID>;
            listen: z.ZodOptional<z.ZodLiteral<"1">>;
            id: z.ZodOptional<z.ZodUUID>;
            before: z.ZodOptional<z.ZodUUID>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/me/chats";
}) | ({
    method: "post";
    path: "/api/v1/me/chats";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
                        id: z.ZodUUID;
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
    getRoutingPath(): "/api/v1/me/chats";
}) | ({
    method: "get";
    path: "/api/v1/admin/chats";
    request: {
        query: z.ZodObject<{
            after: z.ZodOptional<z.ZodUUID>;
            image: z.ZodOptional<z.ZodUUID>;
            listen: z.ZodOptional<z.ZodLiteral<"1">>;
            id: z.ZodOptional<z.ZodUUID>;
            before: z.ZodOptional<z.ZodUUID>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    getRoutingPath(): "/api/v1/admin/chats";
}) | ({
    method: "post";
    path: "/api/v1/admin/chats";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
                        id: z.ZodUUID;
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
    getRoutingPath(): "/api/v1/admin/chats";
}) | ({
    method: "get";
    path: "/api/v1/me/settings";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatarUrl: z.ZodNullable<z.ZodURL>;
                        commentNotifications: z.ZodBoolean;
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
    getRoutingPath(): "/api/v1/me/settings";
}) | ({
    method: "put";
    path: "/api/v1/me/profile";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        nickname: z.ZodString;
                        avatarUrl: z.ZodNullable<z.ZodURL>;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/me/profile";
}) | ({
    method: "put";
    path: "/api/v1/me/comment-notifications";
    request: {
        body: {
            required: true;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/me/comment-notifications";
}) | ({
    method: "get";
    path: "/api/v1/me/messages/unread-count";
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
            locale: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
            group: z.ZodOptional<z.ZodEnum<{
                likes: "likes";
                comments: "comments";
                fans: "fans";
            }>>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
    path: "/api/v1/me/push-device";
    request: {
        body: {
            required: true;
            content: {
                "application/json": {
                    schema: z.ZodObject<{
                        token: z.ZodString;
                        expiresAt: z.ZodNumber;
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
                        ok: z.ZodLiteral<true>;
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
    getRoutingPath(): "/api/v1/me/push-device";
}) | ({
    method: "put";
    path: "/api/v1/me/messages/read-all";
    request: {
        query: z.ZodObject<{
            group: z.ZodOptional<z.ZodEnum<{
                likes: "likes";
                comments: "comments";
                fans: "fans";
            }>>;
            messageId: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
    };
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: z.ZodObject<{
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
