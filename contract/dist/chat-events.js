"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.channelPath = void 0;
exports.watchChats = watchChats;
// Event frames carry no content. Only the authenticated API returns rows.
exports.channelPath = "/api/v1/chat-events";
function watchChats(origin, issue, refresh, setLive) {
    let socket, retry, renew;
    let closed = false, delay = 1000;
    function reconnect() {
        clearTimeout(renew);
        if (closed)
            return;
        setLive(false);
        retry = setTimeout(connect, delay);
        delay = Math.min(30000, delay * 2);
    }
    async function connect() {
        try {
            const ticket = await issue();
            if (closed || !ticket)
                return;
            const ws = new WebSocket(origin.replace(/^http/, "ws") + exports.channelPath, "chat-" + ticket);
            socket = ws;
            ws.onopen = () => {
                if (!closed) {
                    delay = 1000;
                    setLive(true);
                    refresh();
                }
            };
            ws.onmessage = () => {
                if (!closed)
                    refresh();
            };
            ws.onclose = reconnect;
            ws.onerror = () => ws.close();
            renew = setTimeout(() => ws.close(), 10 * 60 * 1000);
        }
        catch {
            reconnect();
        }
    }
    void connect();
    return () => {
        closed = true;
        clearTimeout(retry);
        clearTimeout(renew);
        socket?.close();
    };
}
