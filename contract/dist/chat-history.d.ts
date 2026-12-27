import type { ChatHistory } from "./schemas";
export declare function prependHistory(current: ChatHistory, older: ChatHistory): {
    threads: {
        id: string;
        shopId: string;
        shop: string;
        customer: string;
        avatar: string | null;
        preview: string;
        updated: string;
        unread: number;
        cover?: string | null | undefined;
    }[];
    lines: {
        id: string;
        staff: boolean;
        text: string;
        product: {
            name: string;
            category: string;
            summary: string;
            id: string;
            cover: string | null;
            priceMinor: number;
            currency: "CNY" | "USD" | "THB" | "HKD" | "EUR" | "SGD" | "MYR";
        } | null;
        created: string;
        hasImage?: boolean | undefined;
    }[];
    more: boolean;
    after?: string | undefined;
    imageData?: string | undefined;
    ticket?: string | undefined;
};
export declare function syncChat(id: string, current: () => ChatHistory | undefined, load: (after?: string) => Promise<ChatHistory>): Promise<{
    threads: {
        id: string;
        shopId: string;
        shop: string;
        customer: string;
        avatar: string | null;
        preview: string;
        updated: string;
        unread: number;
        cover?: string | null | undefined;
    }[];
    lines: {
        id: string;
        staff: boolean;
        text: string;
        product: {
            name: string;
            category: string;
            summary: string;
            id: string;
            cover: string | null;
            priceMinor: number;
            currency: "CNY" | "USD" | "THB" | "HKD" | "EUR" | "SGD" | "MYR";
        } | null;
        created: string;
        hasImage?: boolean | undefined;
    }[];
    more: boolean;
    after?: string | undefined;
    imageData?: string | undefined;
    ticket?: string | undefined;
}>;
