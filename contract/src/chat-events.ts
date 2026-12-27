// Event frames carry no content. Only the authenticated API returns rows.
export const channelPath = "/api/v1/chat-events";
export function watchChats(
  origin: string,
  issue: () => Promise<string | undefined>,
  refresh: () => void,
  setLive: (live: boolean) => void,
) {
  let socket: WebSocket | undefined,
    retry: ReturnType<typeof setTimeout> | undefined,
    renew: ReturnType<typeof setTimeout> | undefined;
  let closed = false,
    delay = 1000;
  function reconnect() {
    clearTimeout(renew);
    if (closed) return;
    setLive(false);
    retry = setTimeout(connect, delay);
    delay = Math.min(30000, delay * 2);
  }
  async function connect() {
    try {
      const ticket = await issue();
      if (closed || !ticket) return;
      const ws = new WebSocket(
        origin.replace(/^http/, "ws") + channelPath,
        "chat-" + ticket,
      );
      socket = ws;
      ws.onopen = () => {
        if (!closed) {
          delay = 1000;
          setLive(true);
          refresh();
        }
      };
      ws.onmessage = () => {
        if (!closed) refresh();
      };
      ws.onclose = reconnect;
      ws.onerror = () => ws.close();
      renew = setTimeout(() => ws.close(), 10 * 60 * 1000);
    } catch {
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
