"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prependHistory = prependHistory;
exports.syncChat = syncChat;
function prependHistory(current, older) {
    if (!current.threads[0] || older.threads[0]?.id !== current.threads[0].id)
        return current;
    const lines = new Map(older.lines.map((l) => [l.id, l]));
    for (const line of current.lines)
        lines.set(line.id, line);
    return { ...current, lines: [...lines.values()], more: older.more };
}
// The server echoes only a valid, conversation-scoped cursor. Older servers
// and expired cursors return a fresh tail instead of a delta.
async function syncChat(id, current, load) {
    const cached = current();
    const tail = cached?.threads[0]?.id === id ? cached.lines.at(-1)?.id : undefined;
    let cursor = tail;
    const additions = new Map();
    for (;;) {
        const page = await load(cursor);
        if (page.threads.length !== 1 || page.threads[0].id !== id)
            throw Error("Invalid conversation");
        if (!cached || !cursor || page.after !== cursor)
            return page;
        if (page.more && !page.lines.length)
            throw Error("Missing chat cursor");
        for (const line of page.lines)
            additions.set(line.id, line);
        if (!page.more) {
            // A history page may have been prepended while this request was in flight.
            const fresh = current();
            const base = fresh?.threads[0]?.id === id && fresh.lines.at(-1)?.id === tail
                ? fresh
                : cached;
            if (!additions.size)
                return { ...base, threads: page.threads };
            const merged = new Map(base.lines.map((l) => [l.id, l]));
            for (const line of additions.values())
                merged.set(line.id, line);
            return {
                threads: page.threads,
                lines: [...merged.values()],
                more: base.more,
            };
        }
        const next = page.lines.at(-1)?.id;
        if (!next || next === cursor || next === tail)
            throw Error("Invalid chat cursor");
        cursor = next;
    }
}
