import { useState } from "react";
import { useQuery, useMutation, useIsMutating } from "@tanstack/react-query";
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Camera,
  Sparkles,
  Utensils,
  Users,
  Images,
  PanelTop,
} from "lucide-react";
import * as S from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDirectory } from "./directory";
import { client, parse, queryClient, uploadMedia } from "./api";
import { languageLabel, useLanguages } from "./Languages";

const select = "max-w-full rounded-lg border bg-white px-3 h-9 text-sm";
const refresh = (key: string) =>
  queryClient.invalidateQueries({ queryKey: [key] });
async function sampleCover(file: File) {
  const bitmap = await createImageBitmap(file, {
    resizeWidth: 32,
    resizeHeight: 32,
    resizeQuality: "high",
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, 32, 32).data;
    const sums = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3];
      weight += alpha;
      for (let j = 0; j < 3; j++) sums[j] += pixels[i + j] ** 2 * alpha;
    }
    return weight
      ? S.imageTone(sums.map((s) => Math.sqrt(s / weight)))
      : undefined;
  } finally {
    bitmap.close();
  }
}
function Photo({
  url,
  label,
  avatar = false,
  extractTone = false,
  change,
}: {
  url: string | null;
  label: string;
  avatar?: boolean;
  extractTone?: boolean;
  change: (value: string | null, tone?: string) => void;
}) {
  const upload = useMutation({
    mutationKey: ["asset"],
    mutationFn: async (file: File) => {
      if (file.size > 5242880) throw Error("请选择不超过 5 MB 的图片");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
        throw Error("请选择 JPG、PNG 或 WebP 图片");
      const tone = extractTone ? await sampleCover(file) : undefined;
      return { ...(await uploadMedia(file)), tone };
    },
    onSuccess: (data) => change(data.url, data.tone),
  });
  return (
    <div className="grid gap-1 content-start">
      <label
        className={
          "relative grid cursor-pointer bg-stone-100 overflow-hidden place-content-center text-center text-xs focus-within:ring-2 focus-within:ring-yellow-400 focus-within:ring-offset-2 " +
          (avatar
            ? "size-28 rounded-full justify-self-center"
            : "rounded-xl min-w-24 h-28")
        }
      >
        {url && (
          <img
            alt=""
            className="absolute inset-0 size-full object-cover"
            src={url}
          />
        )}
        <span
          className={
            avatar && url
              ? "absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/55 pt-1.5 pb-3 text-white"
              : "relative grid justify-items-center gap-1 rounded-lg p-2 " +
                (url ? "bg-black/55 text-white" : "text-stone-600")
          }
        >
          <Camera size={avatar && url ? 14 : 18} />
          {upload.isPending ? "上传中…" : avatar && url ? "更换" : label}
        </span>
        <input
          type="file"
          aria-label={label}
          disabled={upload.isPending}
          accept="image/jpeg,image/png,image/webp"
          className="absolute inset-0 size-full opacity-0 cursor-pointer"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
            e.target.value = "";
          }}
        />
      </label>
      {url && (
        <button className="text-xs text-gray-500" onClick={() => change(null)}>
          移除图片
        </button>
      )}
      {upload.error && <small role="alert">{upload.error.message}</small>}
    </div>
  );
}
export function Account({
  data,
  editable,
}: {
  data: S.AdminSnapshot;
  editable: boolean;
}) {
  const name = data.identity?.nickname || data.operator.name,
    avatar = data.identity?.avatarUrl ?? null;
  const [open, set] = useState(false),
    [nickname, rename] = useState(name),
    [avatarUrl, pick] = useState(avatar);
  const busy = useIsMutating({ mutationKey: ["asset"] });
  const save = useMutation({
    mutationFn: () =>
      parse(
        client.PUT("/api/v1/admin/profile", { body: { nickname, avatarUrl } }),
        S.Success,
      ),
    onSuccess: async () => {
      set(false);
      await refresh("admin");
    },
  });
  return (
    <>
      <button
        className="flex items-center gap-2 border-l pl-4"
        title={editable ? "编辑个人资料" : name}
        disabled={!editable}
        onClick={() => {
          rename(name);
          pick(avatar);
          set(true);
        }}
      >
        {avatar ? (
          <img
            src={avatar}
            alt=""
            className="size-8 rounded-full object-cover"
          />
        ) : (
          <b className="grid size-8 place-items-center rounded-full bg-yellow-200">
            {name.slice(0, 1)}
          </b>
        )}
        <span className="hidden sm:inline">{name}</span>
      </button>
      <Dialog open={open} onOpenChange={set}>
        <DialogContent>
          <DialogTitle>个人资料</DialogTitle>
          <DialogDescription>
            昵称和头像会展示在你发布的文章和评论中。
          </DialogDescription>
          <Photo avatar url={avatarUrl} label="上传头像" change={pick} />
          <label>
            昵称
            <Input
              maxLength={20}
              value={nickname}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          {save.error && <p role="alert">{save.error.message}</p>}
          <Button
            disabled={!!busy || !nickname.trim() || save.isPending}
            onClick={() => save.mutate()}
          >
            保存资料
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function BindStore({ user }: { user: S.UserRecord }) {
  const shops = useDirectory((s) => s.shops);
  const [open, set] = useState(false),
    [id, pick] = useState(user.shopId ?? "");
  const save = useMutation({
    mutationFn: () =>
      parse(
        client.PUT("/api/v1/admin/store-binding", {
          body: { userId: user.userId, shopId: id || null },
        }),
        S.Success,
      ),
    onSuccess: () => {
      set(false);
      void refresh("users");
    },
  });
  return (
    <Dialog open={open} onOpenChange={set}>
      <Button
        variant="outline"
        size="sm"
        disabled={!user.enabled && !user.shopId}
        onClick={() => {
          pick(user.shopId ?? "");
          set(true);
        }}
      >
        {user.shopId
          ? "商家 · " + shops.find((s) => s.id === user.shopId)?.name
          : "绑定商家"}
      </Button>
      <DialogContent>
        <DialogTitle>商家权限 · {user.nickname}</DialogTitle>
        <DialogDescription>
          {user.email} 只能装修所选店铺。更换或解除绑定将撤销原店铺权限。
        </DialogDescription>
        <select
          aria-label="授权店铺"
          className={select}
          value={id}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">不授予商家权限</option>
          {shops.map((s) => (
            <option value={s.id} key={s.id}>
              {s.name} · {s.address}
            </option>
          ))}
        </select>
        {save.error && <p role="alert">{save.error.message}</p>}
        <Button
          disabled={save.isPending || id === (user.shopId ?? "")}
          onClick={() => save.mutate()}
        >
          {id ? "确认授权" : "解除绑定"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function StorePage({ id }: { id?: string }) {
  const shops = useDirectory((s) => s.shops);
  const valid = !!id && shops.some((s) => s.id === id);
  const query = useQuery({
    queryKey: ["store", id],
    enabled: valid,
    queryFn: () =>
      parse(
        client.GET("/api/v1/admin/store", {
          params: { query: { shopId: id! } },
        }),
        S.StoreDesign,
      ),
  });
  if (!valid) return <Card>暂无可配置的店铺。</Card>;
  if (query.isError && !query.data)
    return (
      <Card>
        {query.error.message}
        <Button onClick={() => query.refetch()}>重试</Button>
      </Card>
    );
  if (!query.data)
    return (
      <>
        <Skeleton className="h-14" />
        <Skeleton className="h-60" />
        <Skeleton className="h-80" />
      </>
    );
  return <Designer key={id} initial={query.data} />;
}
function Order({
  i,
  list,
  update,
}: {
  i: number;
  list: unknown[];
  update: (move: number) => void;
}) {
  return (
    <div className="flex gap-1 ml-auto">
      {[-1, 1, 0].map((move, j) => {
        const Icon = [ArrowUp, ArrowDown, Trash2][j];
        return (
          <Button
            variant="ghost"
            size="icon"
            aria-label={["上移", "下移", "删除"][j]}
            disabled={i + move < 0 || i + move >= list.length}
            key={move}
            onClick={() => {
              if (move || confirm("从店铺中删除此项？保存店铺后生效。"))
                update(move);
            }}
          >
            <Icon />
          </Button>
        );
      })}
    </div>
  );
}
function moveItem<T>(list: T[], i: number, move: number) {
  const [item] = list.splice(i, 1);
  if (move) list.splice(i + move, 0, item);
}
const presets = [
  ["team", "技师团队", "人物名片", Users, "bg-indigo-50 text-indigo-900"],
  ["food", "招牌美食", "横向菜品", Utensils, "bg-orange-50 text-orange-900"],
  ["gallery", "店内环境", "图片画廊", Images, "bg-emerald-50 text-emerald-900"],
  ["feature", "到店亮点", "横幅介绍", PanelTop, "bg-rose-50 text-rose-900"],
] as const;
const uuid = () => crypto.randomUUID();
const item = () => ({
  id: uuid(),
  name: "",
  image: null,
  description: "",
  tag: "",
});
function Designer({ initial }: { initial: S.Design }) {
  const [draft, set] = useState<S.Design | null>(null);
  const d = draft ?? initial;
  const edit = (change: (v: S.Design) => void) =>
    set((prev) => {
      const next = structuredClone(prev ?? initial);
      change(next);
      return next;
    });
  const busy = useIsMutating({ mutationKey: ["asset"] });
  const save = useMutation({
    mutationFn: () => {
      if (d.products.some((p) => !Number.isSafeInteger(p.priceMinor)))
        throw Error("请输入有效价格，最多两位小数。");
      const check = S.StoreDesign.safeParse(d);
      if (!check.success) {
        const [part, i] = check.error.issues[0].path;
        throw Error(
          (typeof i === "number"
            ? (part === "products" ? "商品" : "板块") + " " + (i + 1)
            : "店铺") +
            " 信息不完整，请检查名称、分类、正文和图片，以及字数和数量限制。",
        );
      }
      return parse(
        client.PUT("/api/v1/admin/store", { body: check.data }),
        S.StoreDesign,
      );
    },
    onSuccess: (s) => {
      queryClient.setQueryData(["store", s.shopId], s);
      set(null);
      void refresh("admin");
    },
  });
  return (
    <>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-white rounded-xl p-3 shadow-sm">
        <h1>店铺装修</h1>
        <span className="text-sm text-stone-600 break-all">
          {initial.name} · ID {initial.shopId}
        </span>
        <span role="status" className="ml-auto text-sm text-amber-800">
          {save.error?.message ||
            (draft ? "有未保存的修改" : save.isSuccess ? "已保存" : "")}
        </span>
        <Button
          disabled={!draft || !!busy || save.isPending}
          onClick={() => save.mutate()}
        >
          保存店铺
        </Button>
      </div>
      <fieldset
        disabled={save.isPending || !!busy}
        className="min-w-0 grid gap-5"
      >
        <Card>
          <h2>门店信息</h2>
          <div className="grid md:grid-cols-[200px_1fr] gap-5">
            <Photo
              label="店铺封面"
              url={d.cover}
              extractTone
              change={(url, tone) =>
                edit((v) => {
                  v.cover = url;
                  v.coverTone = tone;
                })
              }
            />
            <div className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  ["name", "店名", 80],
                  ["category", "行业分类", 80],
                  ["hours", "营业时间", 80],
                  ["address", "地址", 250],
                  ["intro", "店铺简介", 300],
                ] as const
              ).map(([k, label, max]) => (
                <label key={k} className={k === "intro" ? "sm:col-span-2" : ""}>
                  {label}
                  <Input
                    maxLength={max}
                    value={d[k]}
                    onChange={(e) => {
                      const val = e.target.value;
                      edit((v) => (v[k] = val));
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <h2>商品 · {d.products.filter((p) => p.active).length} 件上架</h2>
            <Button
              disabled={d.products.length >= 100}
              onClick={() => {
                const id = uuid();
                edit((v) =>
                  v.products.push({
                    id,
                    priceMinor: 0,
                    currency: "CNY",
                    cover: null,
                    source: { category: "", name: "", summary: "", blocks: [] },
                    active: false,
                    translations: {},
                  }),
                );
              }}
            >
              ＋ 添加商品
            </Button>
          </div>
          <p className="text-sm text-stone-500">
            相同分类会自动分组，按首次出现的顺序展示。勾选上架并保存后，顾客即可看到商品。
          </p>
          <datalist id="categories">
            {[...new Set(d.products.map((p) => p.source.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
          {d.products.map((p, i) => (
            <details
              className="border rounded-xl p-4"
              key={p.id}
              ref={(el) => {
                if (el && !el.dataset.ready) {
                  el.open = !p.source.name;
                  el.dataset.ready = "1";
                }
              }}
            >
              <summary className="cursor-pointer">
                <b>{p.source.name || "新商品"}</b>　{p.source.category} ·{" "}
                {p.currency} {(p.priceMinor / 100).toFixed(2)}{" "}
                <span className="float-right text-sm">
                  {p.active ? "已选上架" : "未上架"}
                </span>
              </summary>
              <div className="flex items-center mt-3">
                <label>
                  <input
                    type="checkbox"
                    checked={p.active}
                    onChange={() =>
                      edit((v) => (v.products[i].active = !p.active))
                    }
                  />{" "}
                  上架
                </label>
                <Order
                  list={d.products}
                  i={i}
                  update={(m) => edit((v) => moveItem(v.products, i, m))}
                />
              </div>
              <ProductEditor
                p={p}
                change={(fn) => edit((v) => fn(v.products[i]))}
              />
            </details>
          ))}
        </Card>
        <Card>
          <h2>自定义板块</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {presets.map(([kind, title, desc, Icon, color]) => (
              <button
                key={kind}
                className={
                  "flex flex-col rounded-xl p-4 items-start gap-2 text-left " +
                  color
                }
                disabled={d.sections.length >= 20}
                onClick={() => {
                  const section = { id: uuid(), kind, title, items: [item()] };
                  edit((v) => v.sections.push(section));
                }}
              >
                <Icon />
                <b>＋ {title}</b>
                <small>{desc}</small>
              </button>
            ))}
          </div>
          {d.sections.map((s, i) => (
            <div key={s.id} className="rounded-xl border p-4 grid gap-4">
              <div className="flex items-center gap-2">
                <Input
                  className="font-bold max-w-sm"
                  aria-label="板块标题"
                  value={s.title}
                  maxLength={100}
                  onChange={(e) => {
                    const name = e.target.value;
                    edit((v) => (v.sections[i].title = name));
                  }}
                />
                <Order
                  list={d.sections}
                  i={i}
                  update={(m) => edit((v) => moveItem(v.sections, i, m))}
                />
              </div>
              {s.items.map((a, j) => (
                <div
                  key={a.id}
                  className="grid sm:grid-cols-[128px_1fr_auto] items-start gap-3"
                >
                  <Photo
                    label="项目图片"
                    url={a.image}
                    change={(url) =>
                      edit((v) => (v.sections[i].items[j].image = url))
                    }
                  />
                  <div className="grid gap-2">
                    {(
                      [
                        ["name", "名称", 100],
                        ["tag", "标签", 24],
                        ["description", "简介", 300],
                      ] as const
                    ).map(([k, label, max]) => (
                      <Input
                        key={k}
                        maxLength={max}
                        placeholder={label}
                        value={a[k]}
                        onChange={(e) => {
                          const value = e.target.value;
                          edit((v) => (v.sections[i].items[j][k] = value));
                        }}
                      />
                    ))}
                    <label className="flex gap-3 items-center">
                      打开方式
                      <select
                        className="border rounded-md p-2"
                        value={a.layout ?? "detail"}
                        onChange={(e) => {
                          const layout =
                            e.target.value === "article" ? "article" : "detail";
                          edit((v) => {
                            v.sections[i].items[j].layout = layout;
                          });
                        }}
                      >
                        <option value="detail">商品式详情</option>
                        <option value="article">富文本文章</option>
                      </select>
                    </label>
                    <details open={a.layout === "article" || undefined}>
                      <summary className="cursor-pointer py-2 font-medium">
                        正文 · {a.blocks?.length ?? 0} 个内容块
                      </summary>
                      <RichBlocks
                        blocks={a.blocks ?? []}
                        edit={(change) =>
                          edit((v) =>
                            change((v.sections[i].items[j].blocks ??= [])),
                          )
                        }
                      />
                    </details>
                  </div>
                  <Order
                    i={j}
                    list={s.items}
                    update={(m) =>
                      edit((v) => {
                        if (!m && s.items.length === 1) v.sections.splice(i, 1);
                        else moveItem(v.sections[i].items, j, m);
                      })
                    }
                  />
                </div>
              ))}
              <Button
                variant="outline"
                disabled={s.items.length >= 24}
                onClick={() => {
                  const a = item();
                  edit((v) => v.sections[i].items.push(a));
                }}
              >
                ＋ 添加项目
              </Button>
            </div>
          ))}
        </Card>
      </fieldset>
    </>
  );
}

const kinds = {
  heading: "标题",
  paragraph: "正文",
  quote: "引用",
  bullet: "列表",
  image: "图片",
};
function ProductEditor({
  p,
  change,
}: {
  p: S.Product;
  change: (fn: (v: S.Product) => void) => void;
}) {
  const languages = useLanguages();
  const [code, pick] = useState("");
  const copy = p.translations[code] ?? p.source;
  const edit = (fn: (v: S.Copy) => void) =>
    change((v) => {
      if (code && !v.translations[code])
        v.translations[code] = structuredClone(v.source);
      fn(code ? v.translations[code] : v.source);
    });
  const ai = useMutation({
    mutationKey: ["asset"],
    mutationFn: () => {
      if (!S.ProductCopy.safeParse(p.source).success)
        throw Error("请先完善原文名称、分类和正文。");
      return parse(
        client.POST("/api/v1/admin/translate-product", {
          body: { source: p.source, code },
        }),
        S.ProductCopy,
      );
    },
    onSuccess: (result) => change((v) => (v.translations[code] = result)),
  });
  return (
    <div className="grid gap-4 py-3">
      <div className="flex gap-4 items-start flex-wrap">
        <Photo
          url={p.cover}
          label="商品封面"
          change={(url) => change((v) => (v.cover = url))}
        />
        <label>
          价格
          <Input
            type="number"
            min={0}
            max={9999999.99}
            step="0.01"
            defaultValue={p.priceMinor / 100}
            onChange={(e) => {
              const n = e.target.validity.valid ? e.target.valueAsNumber : NaN;
              change((v) => (v.priceMinor = Math.round(n * 100)));
            }}
          />
        </label>
        <label className="grid">
          币种
          <select
            className={select}
            value={p.currency}
            onChange={(e) => {
              const cur = S.ProductSummary.shape.currency.parse(e.target.value);
              change((v) => (v.currency = cur));
            }}
          >
            {S.ProductSummary.shape.currency.options.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex gap-2 flex-wrap items-center border-t pt-4">
        <select
          className={select}
          aria-label="商品语言"
          value={code}
          onChange={(e) => {
            ai.reset();
            pick(e.target.value);
          }}
        >
          <option value="">原文</option>
          {[
            ...new Set([
              ...(languages.data ?? []).map((l) => l.code),
              ...Object.keys(p.translations),
            ]),
          ].map((c) => (
            <option value={c} key={c}>
              {languageLabel(c)} {p.translations[c] ? "✓" : ""}
            </option>
          ))}
        </select>
        {languages.error && (
          <button onClick={() => languages.refetch()}>重新加载语言</button>
        )}
        {code && (
          <>
            <Button
              variant="outline"
              disabled={ai.isPending}
              onClick={() => {
                if (!p.translations[code] || confirm("替换当前语言的译文？"))
                  ai.mutate();
              }}
            >
              <Sparkles />
              {ai.isPending ? "翻译中…" : "AI 翻译"}
            </Button>
            {p.translations[code] ? (
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirm("删除此语言的译文？"))
                    change((v) => {
                      delete v.translations[code];
                    });
                }}
              >
                删除译文
              </Button>
            ) : (
              <small>当前显示原文，可直接编辑译文</small>
            )}
          </>
        )}
        {ai.error && <small role="alert">{ai.error.message}</small>}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {(
          [
            ["name", "商品名称", 100],
            ["category", "商品分类", 40],
            ["summary", "商品简介", 240],
          ] as const
        ).map(([k, label, max]) => (
          <label key={k} className={k === "summary" ? "sm:col-span-2" : ""}>
            {label}
            <Input
              list={k === "category" && !code ? "categories" : undefined}
              maxLength={max}
              value={copy[k]}
              onChange={(e) => {
                const value = e.target.value;
                edit((v) => (v[k] = value));
              }}
            />
          </label>
        ))}
      </div>
      <h3>商品详情</h3>
      <RichBlocks
        key={code}
        blocks={copy.blocks}
        edit={(change) => edit((v) => change(v.blocks))}
      />
    </div>
  );
}

function RichBlocks({
  blocks,
  edit,
}: {
  blocks: S.Copy["blocks"];
  edit: (change: (blocks: S.Copy["blocks"]) => void) => void;
}) {
  return (
    <div className="grid gap-3">
      {blocks.map((b, i) => (
        <div className="rounded-lg p-3 bg-stone-50" key={i}>
          <div className="flex gap-2 items-center mb-1">
            {kinds[b.kind]}
            {b.kind !== "image" &&
              (["bold", "italic"] as const).map((k) => (
                <Button
                  size="icon"
                  key={k}
                  variant={b[k] ? "default" : "outline"}
                  aria-pressed={b[k]}
                  onClick={() =>
                    edit((v) => {
                      const block = v[i];
                      if (block.kind !== "image") block[k] = !block[k];
                    })
                  }
                >
                  {k === "bold" ? <b>粗</b> : <i>斜</i>}
                </Button>
              ))}
            <Order
              list={blocks}
              i={i}
              update={(m) => edit((v) => moveItem(v, i, m))}
            />
          </div>
          {b.kind === "image" ? (
            <Photo
              label="正文图片"
              url={b.url}
              change={(url) =>
                edit((v) => {
                  if (url) v[i] = { kind: "image", url };
                  else v.splice(i, 1);
                })
              }
            />
          ) : (
            <textarea
              placeholder={kinds[b.kind]}
              maxLength={2000}
              className={
                "w-full rounded-lg bg-white p-3 " +
                (b.kind === "quote" ? "border-l-4 border-yellow-400 " : "") +
                (b.kind === "heading" ? "text-xl font-bold " : "") +
                (b.bold ? "font-bold " : "") +
                (b.italic ? "italic" : "")
              }
              value={b.text}
              onChange={(e) => {
                const text = e.target.value;
                edit((v) => {
                  const block = v[i];
                  if (block.kind !== "image") block.text = text;
                });
              }}
            />
          )}
        </div>
      ))}
      <div className="flex gap-2 flex-wrap">
        {(Object.keys(kinds) as (keyof typeof kinds)[]).map((kind) => (
          <Button
            variant="outline"
            size="sm"
            key={kind}
            disabled={blocks.length >= 40}
            onClick={() =>
              edit((v) =>
                v.push(
                  kind === "image"
                    ? { kind, url: "" }
                    : { kind, text: "", bold: false, italic: false },
                ),
              )
            }
          >
            ＋ {kinds[kind]}
          </Button>
        ))}
      </div>
    </div>
  );
}
