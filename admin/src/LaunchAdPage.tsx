import { BannerCrop } from "./BannerCrop";
import { VideoSettings, VideoAsset, Watermark } from "./VideoSettings";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ImagePlus, Save, Smartphone } from "lucide-react";
import {
  bannerPreset,
  MinePlacement,
  HomeSlides,
  MineAd,
  type MineBanner,
  LaunchPlacement,
  LaunchAd,
  type SplashAd,
  type AdminSnapshot,
} from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { client, parse, uploadMedia, maxVideoBytes } from "./api";
import {
  startVideo,
  useUploads,
  percent as progressOf,
  discard,
} from "./videoQueue";

type Shops = AdminSnapshot["shops"];
function ShopSelect({
  shops,
  value,
  onChange,
}: {
  shops: Shops;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="grid gap-2">
      跳转商家
      <select
        className="border rounded-lg bg-background text-sm h-10 px-3 min-w-0 w-full"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">选择商家</option>
        {shops
          .filter((s) => s.active || s.id === value)
          .map((s) => (
            <option key={s.id} value={s.id} disabled={!s.active}>
              {s.name} · {s.address || s.id}
              {!s.active ? "（已停用）" : ""}
            </option>
          ))}
      </select>
    </label>
  );
}

function BannerCard({ shops, home = false }: { shops: Shops; home?: boolean }) {
  const bannerPath = home
    ? "/api/v1/admin/home-banner"
    : "/api/v1/admin/mine-ad";

  const title = home ? "首页横幅" : "我的页横幅";
  const [crop, setCrop] = useState<File>();
  const [issue, warn] = useState("");
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: [bannerPath],
    queryFn: () => parse(client.GET(bannerPath), MinePlacement),
  });
  const [draft, set] = useState<MineBanner[]>();
  const [selected, select] = useState(0);
  const rows =
    draft ?? query.data?.ads ?? (query.data?.ad ? [query.data.ad] : []);
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const ad = rows[index] ?? { enabled: false, shopId: "", mediaUrl: "" };
  const presets = home
    ? [bannerPreset("home"), bannerPreset("mine")]
    : [bannerPreset("mine")];
  const bound = presets.find((x) => x.mediaUrl === ad.mediaUrl);
  const save = useMutation({
    mutationFn: (ads: MineBanner[]) =>
      parse(
        home
          ? client.PUT("/api/v1/admin/home-banner", {
              body: { ads: HomeSlides.parse(ads) },
            })
          : client.PUT("/api/v1/admin/mine-ad", { body: MineAd.parse(ads[0]) }),
        MinePlacement,
      ),
    onSuccess: (result) => {
      cache.setQueryData([bannerPath], result);
      set(undefined);
    },
  });
  function change(patch: Partial<MineBanner>) {
    save.reset();
    const copy = [...rows];
    copy[index] = { ...ad, ...patch };
    set(copy);
  }
  function reorder(to: number) {
    const copy = [...rows];
    copy.splice(to, 0, ...copy.splice(index, 1));
    set(copy);
    select(to);
    save.reset();
  }
  const upload = useMutation({
    mutationFn: (file: File) => uploadMedia(file),
    onSuccess: (media) => change({ mediaUrl: media.url }),
  });
  if (query.isPending) return <Skeleton className="h-48" />;
  if (!query.data)
    return (
      <Button onClick={() => void query.refetch()}>重新加载{title}</Button>
    );
  const busy = save.isPending || upload.isPending;
  const shop = shops.find((s) => s.id === ad.shopId);
  const valid =
    HomeSlides.safeParse(rows).success &&
    rows.every(
      (row) =>
        !row.enabled || shops.some((s) => s.id === row.shopId && s.active),
    );
  const duplicate = rows.some(
    (row, i) =>
      row.mediaUrl && rows.findIndex((r) => r.mediaUrl === row.mediaUrl) !== i,
  );
  return (
    <Card className="p-6 gap-5">
      <div className="flex items-center gap-3">
        <h2 className="font-bold text-xl">{title}</h2>
        <span className="text-xs px-2 py-1 rounded-full bg-muted">
          {home
            ? "已启用 " +
              (query.data.ads ?? (query.data.ad ? [query.data.ad] : [])).filter(
                (x) => x.enabled,
              ).length +
              " 张"
            : query.data.ad?.enabled
              ? "已启用"
              : "未启用"}
        </span>
      </div>
      {home && (
        <fieldset disabled={busy} className="grid gap-3">
          <div className="flex gap-2 flex-wrap">
            {rows.map((row, i) => (
              <Button
                type="button"
                key={i}
                variant={index === i ? "default" : "outline"}
                aria-pressed={index === i}
                onClick={() => {
                  select(i);
                  warn("");
                  upload.reset();
                }}
              >
                {i + 1} ·{" "}
                {shops.find((s) => s.id === row.shopId)?.name ?? "待配置"}
                {row.enabled ? "" : "（停用）"}
              </Button>
            ))}
            <Button
              variant="outline"
              disabled={rows.length >= 10}
              onClick={() => {
                select(rows.length);
                set([...rows, { enabled: true, shopId: "", mediaUrl: "" }]);
                save.reset();
                warn("");
                upload.reset();
              }}
            >
              ＋ 添加轮播图
            </Button>
          </div>
          {rows.length > 0 && (
            <div className="flex gap-2 items-center">
              <Button
                variant="outline"
                size="sm"
                disabled={index === 0}
                onClick={() => reorder(index - 1)}
              >
                前移
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={index === rows.length - 1}
                onClick={() => reorder(index + 1)}
              >
                后移
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  set(rows.filter((_, i) => i !== index));
                  select(Math.max(0, index - 1));
                  warn("");
                  upload.reset();
                  save.reset();
                }}
              >
                移除当前图
              </Button>
            </div>
          )}
          <small className="text-muted-foreground">
            最多 10
            张，每张单独设置图片和跳转商家。按顺序轮播，停用的图片自动跳过。
          </small>
        </fieldset>
      )}
      {(!home || rows.length > 0 || !draft) && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <fieldset disabled={busy} className="grid gap-4 min-w-0">
            <label className="flex items-center justify-between gap-3">
              <span>
                启用{home ? "当前轮播图" : title}
                <small className="block mt-1 text-muted-foreground">
                  {home
                    ? "显示在首页快捷入口下方，点击进入商家详情。"
                    : "启用后替换「我的旅行足迹」，点击进入商家详情。关闭后恢复足迹卡片。"}
                </small>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="size-5 accent-yellow-400"
                checked={ad.enabled}
                onChange={(e) => change({ enabled: e.target.checked })}
              />
            </label>
            <label className="grid gap-2 text-sm">
              {upload.isPending ? "上传中…" : "横幅图片"}
              <input
                type="file"
                className="border rounded-lg p-3 w-full"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  upload.reset();
                  warn("");
                  if (
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      file.type,
                    ) ||
                    file.size > 5 * 1024 ** 2
                  )
                    warn("请选择不超过 5 MB 的 JPG、PNG 或 WebP 图片");
                  else setCrop(file);
                }}
              />
              <small className="text-muted-foreground">
                原图至少 1200 × 360 像素，上传前裁剪为 1200 × 360。支持
                JPG、PNG、WebP，最大 5 MB。
              </small>
            </label>
            {crop && (
              <BannerCrop
                file={crop}
                onCancel={() => setCrop(undefined)}
                onDone={(file) => {
                  setCrop(undefined);
                  upload.mutate(file);
                }}
              />
            )}
            {issue && (
              <p role="alert" className="text-red-600">
                {issue}
              </p>
            )}
            {upload.error && (
              <p role="alert" className="text-red-600">
                {upload.error.message}
              </p>
            )}
            {bound && <small>默认图绑定对应店铺，换图后可更改商家。</small>}
            {presets.map(
              (p) =>
                shops.some((s) => s.id === p.shopId && s.active) &&
                !rows.some((row) => row.mediaUrl === p.mediaUrl) && (
                  <Button
                    key={p.shopId}
                    variant="outline"
                    onClick={() => {
                      warn("");
                      upload.reset();
                      change(p);
                    }}
                  >
                    {home
                      ? "使用默认图 · " +
                        shops.find((s) => s.id === p.shopId)?.name
                      : "恢复默认图和商家"}
                  </Button>
                ),
            )}
            <fieldset disabled={!!bound}>
              <ShopSelect
                shops={shops}
                value={ad.shopId}
                onChange={(shopId) => change({ shopId })}
              />
            </fieldset>
          </fieldset>
          <div className="grid content-start gap-3">
            <h3 className="font-semibold">横幅预览</h3>
            <div className="relative aspect-[10/3] rounded-xl overflow-hidden bg-muted grid place-items-center text-sm">
              {ad.mediaUrl ? (
                <>
                  <img
                    src={ad.mediaUrl}
                    alt={title}
                    className="absolute size-full object-cover"
                  />
                  <span className="absolute bottom-2 right-2 rounded bg-black/60 text-white px-1.5 text-xs">
                    广告
                  </span>
                </>
              ) : (
                "上传横图后预览"
              )}
            </div>
            <small className="text-muted-foreground">
              {shop?.name ?? "尚未选择商家"}
            </small>
          </div>
        </div>
      )}
      {duplicate && <p role="alert">请为每一页选择不同的图片</p>}
      {draft && !valid && !duplicate && (
        <p role="alert">请为每张图片设置素材和有效商家</p>
      )}
      <div className="flex items-center gap-3 border-t pt-5">
        <Button
          disabled={!draft || busy || !valid}
          onClick={() => save.mutate(rows)}
        >
          <Save size={16} />
          {save.isPending ? "保存中…" : "保存横幅"}
        </Button>
        {draft && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              set(undefined);
              select(0);
              warn("");
              upload.reset();
              save.reset();
            }}
          >
            取消修改
          </Button>
        )}
        <small role="status">
          {save.isSuccess ? "已保存" : save.error?.message}
        </small>
      </div>
    </Card>
  );
}

const path = "/api/v1/admin/launch-ad";
const empty: SplashAd = {
  mediaUrl: "",
  shopId: "",
  kind: "image",
  enabled: false,
  seconds: 5,
};
export function LaunchAdPage({ shops }: { shops: Shops }) {
  return (
    <div className="grid gap-5">
      <BannerCard shops={shops} home />
      <BannerCard shops={shops} />
      <LaunchCard shops={shops} />
      <VideoSettings />
    </div>
  );
}
function LaunchCard({ shops }: { shops: Shops }) {
  const [mark, watermark] = useState("");
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: [path],
    queryFn: () => parse(client.GET(path), LaunchPlacement),
  });
  const [draft, set] = useState<SplashAd>();
  const ad = draft ?? query.data?.ad ?? empty;
  const shop = shops.find((s) => s.id === ad.shopId);
  const save = useMutation({
    mutationFn: (body: SplashAd) =>
      parse(client.PUT(path, { body: LaunchAd.parse(body) }), LaunchPlacement),
    onSuccess: (result) => {
      cache.setQueryData([path], result);
      set(undefined);
      if (task?.block && result.ad?.mediaUrl === task.block.value)
        discard(task);
    },
  });
  function change(patch: Partial<SplashAd>) {
    save.reset();
    set({ ...ad, ...patch });
  }
  const task = useUploads((s) => s.tasks.find((t) => t.target === "launch"));
  const percent = task ? progressOf(task) : 0;
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const video = file.type === "video/mp4";
      if (
        !video &&
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error("请选择 JPG、PNG、WebP 或 MP4");
      if (file.size > (video ? maxVideoBytes : 5 * 1024 ** 2))
        throw Error(video ? "视频不能超过 10 GiB" : "图片不能超过 5 MB");
      if (!video) return uploadMedia(file);
      const block = await startVideo(file, mark, "launch");
      return block
        ? { url: block.value, durationMs: block.durationMs }
        : undefined;
    },
    onSuccess: (media) =>
      media &&
      change({
        mediaUrl: media.url,
        kind: media.durationMs ? "video" : "image",
      }),
  });
  if (query.isPending)
    return (
      <Card className="p-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64" />
      </Card>
    );
  if (!query.data)
    return <Button onClick={() => void query.refetch()}>加载失败，重试</Button>;
  const busy = save.isPending || upload.isPending;
  const valid = LaunchAd.safeParse(ad).success && (!ad.enabled || shop?.active);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="p-6 gap-6 self-start">
        <div className="flex items-center gap-3">
          <h1 className="font-bold text-xl">开屏广告</h1>
          <span className="text-xs px-2 py-1 rounded-full bg-muted">
            {query.data.ad?.enabled ? "已启用" : "未启用"}
          </span>
        </div>
        <fieldset disabled={busy} className="grid gap-6">
          <label className="flex items-center justify-between gap-4">
            <span>
              启用开屏广告
              <small className="block mt-1 text-muted-foreground">
                用户冷启动 App 时展示，点击广告进入商家详情。
              </small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="size-5 accent-yellow-400"
              checked={ad.enabled}
              onChange={(e) => change({ enabled: e.target.checked })}
            />
          </label>
          {task?.block && task.block.value !== ad.mediaUrl && (
            <Button
              onClick={() =>
                change({ mediaUrl: task.block!.value, kind: "video" })
              }
            >
              使用上次上传的视频
            </Button>
          )}
          <Watermark value={mark} set={watermark} />
          <label className="grid gap-2">
            广告素材
            <span className="relative grid gap-2 justify-items-center text-sm p-7 rounded-xl border border-dashed bg-stone-50 hover:bg-amber-50 focus-within:ring-2 ring-yellow-400">
              <ImagePlus size={24} />
              {upload.isPending
                ? percent
                  ? "上传中 " + percent + "%"
                  : "上传中…"
                : ad.mediaUrl
                  ? "替换图片或视频"
                  : "上传图片或视频"}
              <span className="text-xs text-muted-foreground text-center">
                建议 9∶16 竖版 · JPG、PNG、WebP ≤ 5 MB · MP4 ≤ 10 GiB
              </span>
              <input
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) upload.mutate(file);
                }}
              />
            </span>
          </label>
          {upload.error && (
            <p role="alert" className="text-red-600 text-sm">
              {upload.error.message}
            </p>
          )}
          <ShopSelect
            shops={shops}
            value={ad.shopId}
            onChange={(shopId) => change({ shopId })}
          />
          <label className="grid gap-2">
            展示时长（秒）
            <Input
              className="max-w-36"
              type="number"
              min={1}
              max={15}
              step={1}
              value={ad.seconds || ""}
              onChange={(e) => change({ seconds: Number(e.target.value) })}
            />
            <small
              className={
                ad.seconds < 1 ||
                ad.seconds > 15 ||
                !Number.isInteger(ad.seconds)
                  ? "text-red-600"
                  : "text-muted-foreground"
              }
            >
              可设置 1–15 秒，视频静音循环，到时自动关闭，可随时跳过。
            </small>
          </label>
        </fieldset>
        <div className="flex items-center gap-3 border-t pt-5">
          <Button
            disabled={!valid || busy || !draft}
            onClick={() => save.mutate(ad)}
          >
            <Save size={16} />
            {save.isPending ? "保存中…" : "保存设置"}
          </Button>
          {draft && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                set(undefined);
                upload.reset();
                save.reset();
              }}
            >
              取消修改
            </Button>
          )}
          <small role="status">
            {save.isSuccess ? "已保存" : save.error?.message}
          </small>
        </div>
      </Card>
      <Card className="p-6 gap-4">
        <h2 className="flex gap-2 items-center font-semibold">
          <Smartphone size={17} />
          开屏预览
        </h2>
        <div className="relative aspect-[9/16] w-full max-w-[285px] mx-auto rounded-[30px] overflow-hidden bg-stone-100 grid place-items-center">
          {!ad.mediaUrl ? (
            <span className="text-muted-foreground text-sm">
              上传素材后预览
            </span>
          ) : ad.mediaUrl.endsWith(".m3u8") ? (
            <VideoAsset url={ad.mediaUrl} />
          ) : ad.kind === "video" ? (
            <video
              key={ad.mediaUrl}
              src={ad.mediaUrl}
              muted
              playsInline
              autoPlay
              loop
              className="absolute size-full object-cover"
            />
          ) : (
            <img
              className="absolute size-full object-cover"
              alt="开屏广告"
              src={ad.mediaUrl}
            />
          )}
          <div className="absolute inset-x-4 top-5 flex items-center justify-between text-xs text-white">
            <span className="bg-black/50 px-2 py-1 rounded">广告</span>
            <span className="bg-black/50 px-3 py-1 rounded-full">
              跳过 {ad.seconds} s
            </span>
          </div>
          <div className="absolute bottom-6 inset-x-6 bg-white/95 px-4 py-3 rounded-full text-sm font-semibold flex items-center justify-between">
            进入店铺
            <ArrowRight size={16} />
          </div>
        </div>
        <small className="text-center text-muted-foreground">
          {shop?.name ?? "尚未选择商家"}
        </small>
      </Card>
    </div>
  );
}
