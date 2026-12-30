import { ServiceTabsEditor } from "./ServiceTabsEditor";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  NavigationItem,
  ServiceTabs,
  type NavItem,
  type AdminSnapshot,
} from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonRows } from "./ListSkeleton";
import {
  loadNavigation,
  saveNavigation,
  removeNavigation,
  uploadMedia,
} from "./api";
const icons = {
  food: "餐饮",
  fun: "娱乐",
  hotel: "住宿",
  coast: "海岸",
  cafe: "咖啡",
  trips: "旅行",
  night: "夜游",
  gallery: "展览",
  massage: "按摩足疗",
  ride: "出行",
  mountain: "户外",
  plane: "机票",
  pin: "定位",
};
const artwork = import.meta.glob<string>("../../assets/icons/*.svg", {
  eager: true,
  import: "default",
  query: "?url",
});
function icon(key: keyof typeof icons) {
  return artwork[`../../assets/icons/${key}.svg`];
}
export function useNavigationConfig() {
  return useQuery({ queryKey: ["navigation"], queryFn: loadNavigation });
}
export function NavigationPage({
  shortcut,
  articles,
  shops,
}: {
  shortcut: boolean;
  articles: AdminSnapshot["articles"];
  shops: AdminSnapshot["shops"];
}) {
  const query = useNavigationConfig(),
    cache = useQueryClient();
  const channels = query.data?.channels ?? [],
    items = query.data?.shortcuts ?? [];
  const [page, show] = useState(1);
  const [draft, set] = useState<NavItem>();
  const name = shortcut ? "分类" : "专栏";
  const pages = Array.from(
    new Set([1, page, ...items.map((x) => x.page)]),
  ).sort((a, b) => a - b);
  const slots = items.filter((x) => x.page === page);
  const available = Array.from({ length: 15 }, (_, i) => i + 1).find(
    (i) => !slots.some((x) => x.position === i),
  );
  const mutation = useMutation({
    mutationFn: async ({
      item,
      remove,
    }: {
      item: NavItem;
      remove?: boolean;
    }) => {
      if (remove) return removeNavigation({ kind: item.kind, id: item.id });
      return saveNavigation(NavigationItem.parse(item));
    },
    onSuccess: async (_, input) => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["navigation"] }),
        cache.invalidateQueries({ queryKey: ["service-tabs"] }),
      ]);
      if (!input.remove && input.item.kind === "shortcut")
        show(input.item.page);
      set(undefined);
    },
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 2 * 1024 * 1024
      )
        throw Error("请使用 2 MB 内的 PNG、JPEG 或 WebP 图片");
      return uploadMedia(file);
    },
    onSuccess: ({ url }) =>
      set((current) =>
        current?.kind === "shortcut" ? { ...current, iconUrl: url } : current,
      ),
  });
  const group =
    draft?.layout === "services"
      ? draft.kind === "shortcut"
        ? draft.category
        : draft.serviceCategory
      : null;
  const invalidTabs =
    !!draft?.serviceTabs && !ServiceTabs.safeParse(draft.serviceTabs).success;
  const busy = mutation.isPending || upload.isPending;
  const rows: NavItem[] = shortcut
    ? slots.map((x) => ({ ...x, kind: "shortcut" }))
    : channels.map((x) => ({ ...x, kind: "channel" }));
  const editing =
    draft && [...items, ...channels].some((x) => x.id === draft.id);
  function open(item?: NavItem) {
    mutation.reset();
    upload.reset();
    const id = crypto.randomUUID(),
      title = "";
    set(
      item ??
        (shortcut
          ? {
              kind: "shortcut",
              id,
              title,
              page,
              position: available ?? 1,
              iconKey: "food",
              iconUrl: null,
              channelId: null,
              category: null,
            }
          : {
              kind: "channel",
              id,
              title,
              position: Math.min(999, (channels.at(-1)?.position ?? 0) + 1),
            }),
    );
  }
  function target(item: (typeof items)[number]) {
    if (item.channelId)
      return "专栏 · " + channels.find((x) => x.id === item.channelId)?.title;
    return item.category ? "商户分类 · " + item.category : "手动关联文章";
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>{shortcut ? "金刚区" : "专栏管理"}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {shortcut
              ? "每页最多 15 个入口。App 按页码和顺序排列，自动跳过空白页。"
              : "显示在 App 首页顶部。编辑文章时可选择专栏及是否同时进入默认推荐。"}
          </p>
        </div>
        <Button
          disabled={!query.data || busy || (shortcut && !available)}
          onClick={() => open()}
        >
          <Plus />
          新增{name}
        </Button>
      </div>
      {query.error && (
        <Button onClick={() => void query.refetch()}>重新加载</Button>
      )}
      {shortcut && (
        <Card>
          <div className="flex flex-wrap gap-2">
            {pages.map((n) => (
              <Button
                key={n}
                variant={n === page ? "default" : "outline"}
                size="sm"
                onClick={() => show(n)}
              >
                第 {n} 页
              </Button>
            ))}
            {pages.length < 20 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  show(
                    Array.from({ length: 20 }, (_, i) => i + 1).find(
                      (n) => !pages.includes(n),
                    )!,
                  )
                }
              >
                <Plus />
                新增一页
              </Button>
            )}
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-5 gap-y-4 rounded-2xl border bg-white py-5">
            {slots.map((x) => (
              <button
                key={x.id}
                onClick={() => open({ ...x, kind: "shortcut" })}
                className="flex min-w-0 flex-col items-center gap-1 text-xs"
              >
                <img
                  className={
                    "size-10 object-contain " +
                    (x.iconStyle === "round"
                      ? "bg-orange-50 rounded-full p-1"
                      : x.iconStyle === "tile"
                        ? "bg-amber-50 rounded-xl p-1"
                        : "rounded-xl")
                  }
                  src={x.iconUrl ?? icon(x.iconKey)}
                  alt=""
                />
                <span className="max-w-full truncate">{x.title}</span>
              </button>
            ))}
            {query.isPending &&
              [1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <Skeleton className="size-10 rounded-xl" />
                  <Skeleton className="h-4 w-10" />
                </div>
              ))}
            {query.isSuccess && !slots.length && (
              <small className="col-span-5 text-center">
                添加分类后本页将在 App 中展示
              </small>
            )}
          </div>
        </Card>
      )}
      {!draft && mutation.error && (
        <p role="alert">{mutation.error.message}。删除前请先解除关联。</p>
      )}
      <Card>
        <table>
          <thead>
            <tr>
              <th>顺序</th>
              <th>{name}名称</th>
              <th>{shortcut ? "打开内容" : "关联文章"}</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {query.isPending ? (
              <SkeletonRows columns={4} />
            ) : (
              rows.map((x) => (
                <tr key={x.id}>
                  <td>{x.position}</td>
                  <td>
                    <b>{x.title}</b>
                    <small className="block text-slate-500">
                      {x.kind === "shortcut" && x.channelId
                        ? "跟随专栏"
                        : x.layout === "services"
                          ? "商家服务列表"
                          : x.layout === "card"
                            ? "单列卡片"
                            : "双列瀑布流"}
                    </small>
                  </td>
                  <td>
                    {x.kind === "shortcut"
                      ? target(x)
                      : x.layout === "services"
                        ? x.serviceCategory
                        : articles.filter((p) => p.channelId === x.id).length +
                          " 篇"}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => open(x)}
                      >
                        <Pencil />
                        编辑
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              "删除「" + x.title + "」？有关联时将阻止删除。",
                            )
                          )
                            mutation.mutate({ item: x, remove: true });
                        }}
                      >
                        <Trash2 />
                        删除
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
            {!query.isPending && !rows.length && (
              <tr>
                <td colSpan={4}>暂无{name}</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
      <Dialog
        open={!!draft}
        onOpenChange={(v) => {
          if (!v && !busy) {
            set(undefined);
            mutation.reset();
          }
        }}
      >
        {draft && (
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogTitle>
              {editing ? "编辑" : "新增"}
              {name}
            </DialogTitle>
            <DialogDescription>
              {shortcut
                ? "可展示文章、商家服务列表，或跳转到专栏。"
                : "数字越小，专栏在首页的位置越靠前。"}
            </DialogDescription>
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && !invalidTabs) mutation.mutate({ item: draft });
              }}
            >
              <label className="grid gap-1">
                {name}名称
                <Input
                  required
                  maxLength={16}
                  value={draft.title}
                  onChange={(e) => set({ ...draft, title: e.target.value })}
                />
              </label>
              <div className="flex gap-4">
                {draft.kind === "shortcut" && (
                  <label>
                    页码
                    <Input
                      type="number"
                      required
                      min={1}
                      max={20}
                      value={draft.page || ""}
                      onChange={(e) => set({ ...draft, page: +e.target.value })}
                    />
                  </label>
                )}
                <label>
                  顺序
                  <Input
                    type="number"
                    required
                    min={shortcut ? 1 : 0}
                    max={shortcut ? 15 : 999}
                    value={draft.position}
                    onChange={(e) =>
                      set({ ...draft, position: +e.target.value })
                    }
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1">
                  展示样式
                  <select
                    value={
                      draft.kind === "shortcut" && draft.channelId
                        ? "channel"
                        : (draft.layout ?? "waterfall")
                    }
                    disabled={draft.kind === "shortcut" && !!draft.channelId}
                    onChange={(e) => {
                      const layout = e.target.value as NavItem["layout"];
                      set({ ...draft, layout, serviceTabs: undefined });
                    }}
                  >
                    <option value="waterfall">双列瀑布流</option>
                    <option value="card">单列卡片</option>
                    <option value="services">商家服务列表</option>
                    {draft.kind === "shortcut" && draft.channelId && (
                      <option value="channel">跟随专栏</option>
                    )}
                  </select>
                </label>
                {draft.kind === "shortcut" && (
                  <label className="grid gap-1">
                    图标样式
                    <select
                      value={draft.iconStyle ?? "plain"}
                      onChange={(e) =>
                        set({
                          ...draft,
                          iconStyle: e.target.value as typeof draft.iconStyle,
                        })
                      }
                    >
                      <option value="plain">原图</option>
                      <option value="round">圆形底</option>
                      <option value="tile">圆角方底</option>
                    </select>
                  </label>
                )}
              </div>
              {draft.layout === "services" && (
                <label className="grid gap-1">
                  商户分类
                  <select
                    required
                    value={
                      (draft.kind === "channel"
                        ? draft.serviceCategory
                        : draft.category) ?? ""
                    }
                    onChange={(e) =>
                      set(
                        draft.kind === "channel"
                          ? {
                              ...draft,
                              serviceTabs: undefined,
                              serviceCategory: e.target.value,
                            }
                          : {
                              ...draft,
                              serviceTabs: undefined,
                              category: e.target.value,
                              channelId: null,
                            },
                      )
                    }
                  >
                    <option value="">请选择要展示的商户分类</option>
                    {Array.from(new Set(shops.map((s) => s.category))).map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </select>
                  <small className="text-muted-foreground">
                    按商户分类展示店铺，服务分类与价格取自已上架的商品。
                  </small>
                </label>
              )}
              {group && (
                <ServiceTabsEditor
                  key={group}
                  category={group}
                  value={draft.serviceTabs}
                  onChange={(serviceTabs) => set({ ...draft, serviceTabs })}
                />
              )}
              {draft.kind === "shortcut" && (
                <>
                  {draft.layout !== "services" && (
                    <label className="grid gap-1">
                      打开内容
                      <select
                        value={
                          draft.channelId
                            ? "c:" + draft.channelId
                            : draft.category
                              ? "s:" + draft.category
                              : ""
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          set({
                            ...draft,
                            channelId: v.startsWith("c:") ? v.slice(2) : null,
                            category: v.startsWith("s:") ? v.slice(2) : null,
                          });
                        }}
                      >
                        <option value="">手动关联文章</option>
                        {channels.map((x) => (
                          <option key={x.id} value={"c:" + x.id}>
                            专栏 · {x.title}
                          </option>
                        ))}
                        {Array.from(new Set(shops.map((x) => x.category))).map(
                          (x) => (
                            <option key={x} value={"s:" + x}>
                              商户分类 · {x}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                  )}
                  <b>入口图标</b>
                  <div className="grid grid-cols-6 gap-2">
                    {(Object.keys(icons) as (keyof typeof icons)[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        title={icons[k]}
                        className={
                          "rounded-xl border p-1 " +
                          (!draft.iconUrl && k === draft.iconKey
                            ? "bg-yellow-100 ring-2 ring-yellow-400"
                            : "")
                        }
                        onClick={() =>
                          set({ ...draft, iconKey: k, iconUrl: null })
                        }
                      >
                        <img src={icon(k)} alt={icons[k]} width="38" />
                      </button>
                    ))}
                  </div>
                  <label className="grid gap-2">
                    自定义图标（PNG、JPEG、WebP，最多 2 MB）
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={busy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) upload.mutate(file);
                      }}
                    />
                  </label>
                  {draft.iconUrl && (
                    <img
                      className="size-12 rounded-xl object-contain"
                      alt="自定义图标"
                      src={draft.iconUrl}
                    />
                  )}
                </>
              )}
              {(mutation.error || upload.error) && (
                <p role="alert" className="text-red-600">
                  {(mutation.error ?? upload.error)?.message}
                </p>
              )}
              <Button disabled={busy || invalidTabs || !draft.title.trim()}>
                {upload.isPending ? "上传中…" : "保存" + name}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
