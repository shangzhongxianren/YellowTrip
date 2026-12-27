// Cloudflare-only invalidation channel. One-time tickets are minted by the
// authenticated HTTP handler, never by the public WebSocket endpoint.
export type ChannelNamespace = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
};
interface State {
  storage: {
    sql: {
      exec(
        query: string,
        ...bindings: (string | number)[]
      ): Iterable<Record<string, unknown>>;
    };
  };
  acceptWebSocket(ws: WebSocket, tags: string[]): void;
  getWebSockets(tag: string): WebSocket[];
}
declare const WebSocketPair: new () => { 0: WebSocket; 1: WebSocket };
export function channel(ns: ChannelNamespace) {
  return ns.get(ns.idFromName("chat-events-v1"));
}
export class ChatEvents {
  state: State;
  constructor(state: State) {
    this.state = state;
    state.storage.sql.exec(
      "create table if not exists tickets(id text primary key, tag text not null, expires integer not null)",
    );
  }
  async fetch(req: Request) {
    const path = new URL(req.url).pathname,
      sql = this.state.storage.sql;
    if (path === "/issue" && req.method === "POST") {
      const tag = await req.text(),
        id = crypto.randomUUID();
      sql.exec("delete from tickets where expires<=?", Date.now());
      sql.exec(
        "insert into tickets values(?,?,?)",
        id,
        tag,
        Date.now() + 30000,
      );
      return new Response(id);
    }
    if (path === "/notify" && req.method === "POST") {
      const tags = (await req.json()) as string[];
      for (const tag of tags)
        for (const ws of this.state.getWebSockets(tag)) {
          try {
            ws.send("refresh");
          } catch {
            ws.close(1011, "Unavailable");
          }
        }
      return new Response(null, { status: 204 });
    }
    const protocol = req.headers.get("Sec-WebSocket-Protocol") ?? "";
    if (
      req.headers.get("Upgrade")?.toLowerCase() !== "websocket" ||
      !/^chat-[0-9a-f-]{36}$/.test(protocol)
    )
      return new Response(null, { status: 400 });
    const [ticket] = sql.exec(
      "delete from tickets where id=? and expires>? returning tag",
      protocol.slice(5),
      Date.now(),
    );
    if (!ticket) return new Response(null, { status: 403 });
    const pair = new WebSocketPair();
    this.state.acceptWebSocket(pair[1], [String(ticket.tag)]);
    return new Response(null, {
      status: 101,
      headers: { "Sec-WebSocket-Protocol": protocol },
      webSocket: pair[0],
    } as ResponseInit);
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008, "Receive only");
  }
  webSocketClose(ws: WebSocket, code: number) {
    ws.close(code === 1000 ? 1000 : 1001);
  }
  webSocketError(ws: WebSocket) {
    ws.close(1011, "Unavailable");
  }
}
