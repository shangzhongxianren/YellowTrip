import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send, ImagePlus } from "lucide-react";
import * as S from "@yellow-trip/contract/schemas";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { watchChats } from "@yellow-trip/contract/schemas";
import { client, parse, origin } from "./api";

const path = "/api/v1/admin/chats";
function load(id?: string, before?: string, image?: string) {
  return parse(
    client.GET(path, { params: { query: { id, before, image } } }),
    S.Chats,
  );
}
function Picture({ id, line }: { id: string; line: string }) {
  const q = useQuery({
    queryKey: ["desk-image", id, line],
    queryFn: async () => {
      const { imageData } = await load(id, undefined, line);
      if (!imageData) throw Error("图片读取失败");
      return "data:image/jpeg;base64," + imageData;
    },
    gcTime: 0,
    staleTime: Infinity,
    retry: 1,
  });
  if (!q.data)
    return q.isError ? (
      <Button variant="ghost" onClick={() => void q.refetch()}>
        重试加载图片
      </Button>
    ) : (
      <div className="size-36 rounded-lg bg-muted animate-pulse" />
    );
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button>
          <img
            className="size-36 rounded-lg object-cover"
            src={q.data}
            alt="查看图片"
          />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogTitle>聊天图片</DialogTitle>
        <img
          src={q.data}
          alt="聊天图片"
          className="max-h-[75vh] w-full object-contain"
        />
      </DialogContent>
    </Dialog>
  );
}
function Attachment({
  disabled,
  send,
}: {
  disabled: boolean;
  send: (jpeg: string) => void;
}) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function select(file: File) {
    setFailed(false);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      try {
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      } finally {
        bitmap.close();
      }
      const url = canvas.toDataURL("image/jpeg", 0.78);
      if (url.length > 2800023) throw Error();
      setSrc(url);
    } catch {
      setFailed(true);
    }
  }
  return (
    <>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void select(file);
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="选择图片"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        <ImagePlus />
      </Button>
      {failed && <small role="alert">请换一张图片</small>}
      <Dialog
        open={!!src}
        onOpenChange={(open) => {
          if (!open) setSrc("");
        }}
      >
        <DialogContent>
          <DialogTitle>发送图片</DialogTitle>
          {src && (
            <img
              alt="预览"
              className="max-h-[60vh] w-full object-contain"
              src={src}
            />
          )}
          <Button
            type="button"
            disabled={disabled}
            onClick={() => {
              send(src.split(",")[1]);
              setSrc("");
            }}
          >
            确认发送
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
function post(body: S.ChatCommand) {
  return parse(client.POST(path, { body }), S.ChatResult);
}
export function useDesk(
  uid: string | undefined,
  enabled: boolean,
  shop?: string,
) {
  const cache = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const sync = () => {
      for (const key of ["desk", "desk-room"])
        void cache.invalidateQueries({ queryKey: [key] });
    };
    const stop = watchChats(
      origin,
      async () =>
        (
          await parse(
            client.GET(path, { params: { query: { listen: "1" } } }),
            S.Chats,
          )
        ).ticket,
      sync,
      (b) => {
        cache.setQueryData(["desk-live"], b);
        if (!b) sync();
      },
    );
    return () => {
      stop();
      cache.setQueryData(["desk-live"], false);
    };
  }, [uid, shop, enabled, cache]);
  const previous = useRef<Map<string, number> | null>(null);
  useEffect(() => {
    previous.current = null;
  }, [uid, shop, enabled]);
  const inbox = useQuery({
    queryKey: ["desk", uid, shop],
    enabled,
    queryFn: () => load(),
    refetchInterval: () => (cache.getQueryData(["desk-live"]) ? 30000 : 4500),
    retry: 1,
  });
  useEffect(() => {
    if (!enabled || !inbox.data) return;
    const counts = new Map(inbox.data.threads.map((t) => [t.id, t.unread]));
    const old = previous.current;
    previous.current = counts;
    if (
      !old ||
      !document.hidden ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    )
      return;
    if ([...counts].some(([id, n]) => n > (old.get(id) ?? 0))) {
      try {
        const alert = new Notification("Yellow Trip · 在线咨询", {
          body: "有新的咨询消息，点击返回后台查看",
          tag: "trip-desk",
        });
        alert.onclick = () => window.focus();
      } catch {
        /* Some mobile browsers require a service worker. */
      }
    }
  }, [enabled, inbox.data]);
  return inbox;
}
function ProductDetail({
  shopId,
  productId,
}: {
  shopId: string;
  productId: string;
}) {
  const q = useQuery({
    queryKey: ["consult-product", shopId, productId],
    queryFn: () =>
      parse(
        client.GET("/api/v1/shops/{shopId}/products/{productId}", {
          params: { path: { shopId, productId }, query: { locale: "zh-Hans" } },
        }),
        S.ProductDetail,
      ),
    retry: false,
  });
  const p = q.data;
  if (!p) return <p>{q.isPending ? "正在加载…" : "商品已下架或暂不可用"}</p>;
  return (
    <div className="grid gap-3">
      {p.cover && (
        <img
          className="rounded-xl max-h-64 object-cover w-full"
          src={p.cover}
          alt=""
        />
      )}
      <strong>
        {p.name} · {p.currency} {p.priceMinor / 100}
      </strong>
      <p>{p.summary}</p>
      {p.blocks.map((b, i) =>
        b.kind === "image" ? (
          <img className="w-full rounded-lg" key={i} src={b.url} alt="" />
        ) : (
          <p
            key={i}
            className={b.kind === "heading" || b.bold ? "font-bold" : ""}
          >
            {b.text}
          </p>
        ),
      )}
    </div>
  );
}
export function ChatDesk({
  threads,
  error,
}: {
  threads?: S.Conversation[];
  error: boolean;
}) {
  const [selected, select] = useState(""),
    [search, setSearch] = useState("");
  const [permission, permissionChanged] = useState(() =>
    typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
  );
  const current = threads?.find((t) => t.id === selected);
  if (error) return <p role="alert">暂时无法获取会话，正在重连…</p>;
  return (
    <div className="flex h-[calc(100dvh-130px)] min-h-96 border rounded-2xl bg-white overflow-hidden">
      <section className="w-72 border-r flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-3">
            <h1>在线咨询</h1>
            {permission === "default" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void Notification.requestPermission().then(permissionChanged)
                }
              >
                开启提醒
              </Button>
            )}
          </div>
          <Input
            value={search}
            placeholder="搜索用户或店铺"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="overflow-auto">
          {!threads ? (
            <div className="m-4 h-14 bg-gray-100 animate-pulse rounded-xl" />
          ) : !threads.length ? (
            <p className="p-6 text-gray-500">暂无咨询</p>
          ) : (
            threads
              .filter((t) =>
                (t.customer + t.shop)
                  .toLowerCase()
                  .includes(search.trim().toLowerCase()),
              )
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => select(t.id)}
                  className={
                    "flex gap-3 w-full text-left p-4 border-b hover:bg-yellow-50 " +
                    (t.id === selected ? "bg-yellow-50" : "")
                  }
                >
                  <span className="rounded-full bg-amber-100 grid place-items-center size-10 shrink-0 overflow-hidden">
                    {t.avatar ? (
                      <img
                        src={t.avatar}
                        className="size-full object-cover"
                        alt=""
                      />
                    ) : (
                      t.customer.slice(0, 1)
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between">
                      <strong className="truncate">{t.customer}</strong>
                      <small>
                        {new Date(t.updated).toLocaleTimeString("zh-CN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </small>
                    </div>
                    <div className="truncate text-xs text-amber-800 my-1">
                      {t.shop}
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="truncate text-gray-500">
                        {t.preview || "新会话"}
                      </span>
                      {t.unread > 0 && (
                        <b className="bg-red-500 rounded-full text-white px-2 text-xs">
                          {t.unread}
                        </b>
                      )}
                    </div>
                  </div>
                </button>
              ))
          )}
        </div>
      </section>
      {current ? (
        <Room key={current.id} thread={current} />
      ) : (
        <div className="flex-1 grid place-content-center text-gray-500 gap-2">
          <MessageCircle className="mx-auto" size={34} />
          选择会话开始接待
        </div>
      )}
    </div>
  );
}

export function Room({ thread }: { thread: S.Conversation }) {
  const id = thread.id,
    cache = useQueryClient(),
    [draft, setDraft] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const q = useQuery({
    queryKey: ["desk-room", id],
    queryFn: () => load(id),
    refetchInterval: () => (cache.getQueryData(["desk-live"]) ? 15000 : 2000),
    retry: 1,
  });
  const [past, setPast] = useState<ReturnType<typeof S.Chats.parse>>();
  const lines = q.data?.lines,
    last = lines?.at(-1)?.id;
  const refresh = () =>
    Promise.all(
      ["desk", "desk-room"].map((k) =>
        cache.invalidateQueries({ queryKey: [k] }),
      ),
    );
  useEffect(() => {
    if (!lines?.length) return;
    // Keep the previous tail when new arrivals displace rows from the latest page.
    setPast((p) =>
      p
        ? {
            ...p,
            lines: Array.from(
              new Map([...p.lines, ...lines].map((l) => [l.id, l])).values(),
            ),
          }
        : p,
    );
  }, [lines]);
  const older = useMutation({
    mutationFn: () => load(id, (past?.lines ?? lines)?.[0]?.id),
    onSuccess: (p) =>
      setPast((prev) => ({
        ...p,
        lines: [...p.lines, ...(prev?.lines ?? lines ?? [])],
      })),
  });
  const send = useMutation({
    mutationFn: post,
    retry: 1,
    onSuccess: (_, a) => {
      if (a.type === "text") setDraft("");
      return refresh();
    },
  });
  useEffect(() => {
    const el = history.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last]);
  useEffect(() => {
    if (!last || !q.data?.threads[0]?.unread || document.hidden) return;
    void post({ type: "read", id, through: last })
      .then(() => cache.invalidateQueries({ queryKey: ["desk"] }))
      .catch(() => {});
  }, [last, q.dataUpdatedAt, id, cache, q.data]);
  return (
    <section className="flex flex-col flex-1 min-w-0">
      <header className="p-4 border-b">
        <strong>{thread.customer}</strong> · {thread.shop}
      </header>
      <div
        ref={history}
        className="flex-1 bg-slate-50 overflow-auto p-5 space-y-4"
      >
        {(past ?? q.data)?.more && (
          <Button
            disabled={older.isPending}
            variant="ghost"
            onClick={() => older.mutate()}
          >
            加载更早消息
          </Button>
        )}
        {q.isError && <p>连接中断，正在重试…</p>}
        {Array.from(
          new Map(
            [...(past?.lines ?? []), ...(lines ?? [])].map((l) => [l.id, l]),
          ).values(),
        ).map((l) => (
          <div
            key={l.id}
            className={
              l.staff ? "flex flex-col items-end" : "flex flex-col items-start"
            }
          >
            <small>
              {l.staff ? "客服" : thread.customer} ·{" "}
              {new Date(l.created).toLocaleString("zh-CN")}
            </small>
            <div
              className={
                "mt-1 rounded-xl px-4 py-3 max-w-[75%] whitespace-pre-wrap break-words shadow-sm " +
                (l.staff ? "bg-yellow-300" : "bg-white")
              }
            >
              {l.hasImage ? (
                <Picture id={id} line={l.id} />
              ) : l.product ? (
                <Dialog>
                  <DialogTrigger asChild>
                    <button className="flex gap-3 text-left">
                      {l.product.cover && (
                        <img
                          className="size-16 rounded-lg object-cover"
                          src={l.product.cover}
                          alt=""
                        />
                      )}
                      <div>
                        <strong>{l.product.name}</strong>
                        <p>{l.product.summary}</p>
                        {l.product.currency} {l.product.priceMinor / 100} ·{" "}
                        查看详情 ›
                      </div>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[85vh] overflow-y-auto">
                    <DialogTitle>{thread.shop} · 商品详情</DialogTitle>
                    <ProductDetail
                      shopId={thread.shopId}
                      productId={l.product.id}
                    />
                  </DialogContent>
                </Dialog>
              ) : (
                l.text
              )}
            </div>
          </div>
        ))}
      </div>
      <form
        className="p-4 flex gap-3 items-center border-t"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim() && !send.isPending)
            send.mutate({
              type: "text",
              id,
              key: crypto.randomUUID(),
              text: draft.trim(),
            });
        }}
      >
        <Attachment
          disabled={send.isPending}
          send={(jpeg) =>
            send.mutate({ type: "image", id, key: crypto.randomUUID(), jpeg })
          }
        />
        <Input
          disabled={send.isPending}
          placeholder="输入回复，按回车发送"
          value={draft}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
        />
        {send.isError && <small role="alert">发送失败</small>}
        <Button disabled={!draft.trim() || send.isPending}>
          <Send size={16} />
          发送
        </Button>
      </form>
    </section>
  );
}
