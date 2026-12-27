export declare const channelPath = "/api/v1/chat-events";
export declare function watchChats(origin: string, issue: () => Promise<string | undefined>, refresh: () => void, setLive: (live: boolean) => void): () => void;
