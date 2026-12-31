import { VideoAsset } from "./VideoSettings";
import { ArticleTranslations } from "./ArticleTranslations";
import { businessError } from "@yellow-trip/contract/schemas";
import { useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Pencil,
  Send,
  Clock3,
  Eye,
  Heart,
  MessageCircle,
  Bookmark,
  MapPin,
  Store,
  Images,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { useDirectory, useAreas, validMap } from "./directory";
function photo(t: number) {
  return {
    backgroundImage: "url(/travel.png)",
    backgroundSize: "300% 300%",
    backgroundPosition: (t % 3) * 50 + "% " + Math.floor(t / 3) * 50 + "%",
  };
}
export type Block = {
  posterUrl?: string;
  width?: number;
  height?: number;
  durationMs?: number;
  type: "text" | "video" | "image";
  value: string;
};
export function Publisher({
  name,
  avatar,
}: {
  name: string;
  avatar?: string | null;
}) {
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      {avatar ? (
        <img src={avatar} alt="" className="size-7 rounded-full object-cover" />
      ) : (
        <span className="grid size-7 place-items-center rounded-full bg-amber-100 text-amber-900 text-xs">
          {name.slice(0, 1)}
        </span>
      )}
      <b>{name}</b>
    </span>
  );
}
export type Post = {
  topics?: string[];
  authorAvatarUrl?: string | null;
  id?: string;
  channelId?: string | null;
  categoryId?: string | null;
  recommended?: boolean;
  authorRating?: number | null;
  weight?: number;
  lat?: number | null;
  lng?: number | null;
  score?: number;
  scoreParts?: import("@yellow-trip/contract/schemas").AdminSnapshot["articles"][number]["scoreParts"];
  views?: number;
  comments?: number;
  likes?: number;
  saves?: number;
  author?: string;
  title: string;
  shop: number;
  place: string;
  regionId: string;
  googleMapsUrl: string;
  video: boolean;
  blocks: Block[];
  publishPending?: boolean;
  published: string;
  updated: string;
  modifiedAt?: number;
};
export const kind = (p: Post) =>
  p.video
    ? "视频"
    : p.blocks.some((b) => b.type === "video")
      ? "图文 · 含视频"
      : "图文";
export function cover(b?: Block) {
  if (b?.type === "video")
    return {
      backgroundImage:
        "url(" +
        (b.posterUrl ??
          (b.value === "https://media-dev.mewpupu.com/sample.mp4"
            ? "/sample.v1.poster.jpg"
            : b.value.replace(/\.(mp4|m3u8)$/i, ".v1.poster.jpg"))) +
        ")",
      backgroundPosition: "center",
      backgroundSize: "cover",
    };
  if (!b || b.type !== "image") return { backgroundColor: "#e2e8f0" };
  return !b.value.startsWith("https://mock.yellowtrip.example/photos/")
    ? {
        backgroundImage: "url(" + b.value + ")",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }
    : photo(Number(b.value.split("/").pop()));
}
export function Media({ block }: { block: Block }) {
  const [zoom, setZoom] = useState(false);
  if (block.type === "video" && block.value.endsWith(".m3u8"))
    return <VideoAsset url={block.value} cover={block.posterUrl} />;
  if (block.type === "video")
    return (
      <video
        controls
        poster={block.posterUrl}
        playsInline
        preload="metadata"
        className="w-full max-h-[480px] rounded-xl bg-black"
        src={block.value}
        aria-label="文章视频"
      />
    );
  if (block.type === "text")
    return <p className="whitespace-pre-wrap break-words">{block.value}</p>;
  return (
    <>
      <button
        aria-label="放大图片"
        onClick={() => setZoom(true)}
        className="aspect-square w-full rounded-xl cursor-zoom-in"
        style={cover(block)}
      />
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="sm:max-w-[min(82vh,800px)]">
          <DialogTitle>图片预览</DialogTitle>
          <DialogDescription className="sr-only">文章图片</DialogDescription>
          {!block.value.startsWith(
            "https://mock.yellowtrip.example/photos/",
          ) ? (
            <img
              className="max-h-[70vh] mx-auto"
              src={block.value}
              alt="文章图片"
            />
          ) : (
            <div className="aspect-square rounded-lg" style={cover(block)} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
export const issue = (p: Post) =>
  !p.title.trim()
    ? businessError("TITLE")
    : p.video && !p.blocks.some((b) => b.type === "video")
      ? businessError("ADD_VIDEO")
      : !p.video && !p.blocks.some((b) => b.type === "image")
        ? businessError("ADD_IMAGE")
        : "";
export function Article({
  post: p,
  edit,
  recharge,
  back,
  publish,
}: {
  post: Post;
  edit: () => void;
  recharge: (i: number) => void;
  back: () => void;
  publish?: () => void;
}) {
  const { shops } = useDirectory();
  const { label } = useAreas();
  const live = !!p.published;

  const lead = p.blocks[0]?.type !== "text";
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label="返回列表"
          onClick={back}
        >
          <ArrowLeft />
        </Button>
        <h1>文章详情</h1>
        <span
          className={
            "badge " +
            (live
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800")
          }
        >
          {live ? "已发布" : p.publishPending ? "等待转码发布" : "草稿"}
        </span>
        <small className="ml-auto">文章编号　{p.id}</small>
        {p.id && <ArticleTranslations postId={p.id} writable={!!publish} />}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="!gap-5 lg:!p-7">
          <div className="flex items-center gap-3">
            <img width="40" src="/yellow-trip.svg" alt="" />
            <div>
              <b>Yellow Trip 官方</b>
              <p className="text-xs text-slate-500">{p.updated} 更新</p>
            </div>
            <span className="ml-auto flex items-center gap-2 rounded-md bg-slate-100 px-3 py-1.5 text-xs">
              {p.video ? <Film size={15} /> : <Images size={15} />}
              {kind(p)}
            </span>
          </div>
          <h2 className="text-2xl break-all">{p.title}</h2>
          {!!p.topics?.length && (
            <div className="flex gap-2 flex-wrap">
              {p.topics.map((t) => (
                <span className="badge bg-amber-50 text-amber-900" key={t}>
                  #{t}
                </span>
              ))}
            </div>
          )}
          <div
            className={
              "grid items-start gap-6 " +
              (lead && p.blocks.length > 1 ? "lg:grid-cols-2" : "")
            }
          >
            {lead && p.blocks[0] && <Media block={p.blocks[0]} />}
            <div className="grid min-w-0 gap-5 text-[15px] leading-8 text-slate-700">
              {p.blocks.slice(lead ? 1 : 0).map((b, j) => (
                <Media block={b} key={j} />
              ))}
            </div>
          </div>
          {(p.place || p.regionId || p.googleMapsUrl) && (
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3 text-slate-600">
              <MapPin size={16} />
              <span>
                {[label(p.regionId), p.place].filter(Boolean).join(" · ")}
              </span>
              {validMap(p.googleMapsUrl) && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto text-blue-700 hover:underline"
                  href={p.googleMapsUrl}
                >
                  在 Google 地图中打开 ↗
                </a>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-around gap-4 border-t pt-5">
            {[Eye, Heart, Bookmark, MessageCircle].map((Icon, j) => (
              <div key={j} className="flex items-center gap-2">
                <Icon size={17} className="text-slate-400" />
                {["浏览", "点赞", "收藏", "评论"][j]}{" "}
                <b>{[p.views, p.likes, p.saves, p.comments][j] ?? 0}</b>
              </div>
            ))}
          </div>
        </Card>
        <div className="grid gap-5">
          <Card className="!gap-4">
            <h2>发布信息</h2>
            <p>
              {p.recommended === false
                ? "仅专栏展示"
                : p.channelId
                  ? "默认推荐与专栏"
                  : "默认推荐"}
              {p.authorRating ? " · 作者评分 " + p.authorRating + " 星" : ""}
            </p>
            <div className="flex justify-between">
              发布人
              <Publisher
                name={p.author || "管理员"}
                avatar={p.authorAvatarUrl}
              />
            </div>
            <p className="flex items-center gap-2 text-gray-600">
              <Clock3 size={16} />
              {live
                ? "首次发布 " + p.published
                : p.publishPending
                  ? "转码成功后自动发布"
                  : "草稿仅在后台可见"}
            </p>
            {publish && (
              <Button variant={live ? "default" : "outline"} onClick={edit}>
                <Pencil />
                编辑文章
              </Button>
            )}
            {publish &&
              !live &&
              !p.publishPending &&
              (issue(p) ? (
                <small>{issue(p)}后即可发布</small>
              ) : (
                <Button onClick={publish}>
                  <Send />
                  直接发布
                </Button>
              ))}
          </Card>
          {p.shop >= 0 && (
            <Card className="!gap-4">
              <h2>关联商户</h2>
              <div className="flex items-center gap-3">
                <Store className="size-10 rounded-lg bg-amber-50 p-2 text-amber-700" />
                <div>
                  <b>{shops[p.shop].name}</b>
                  <p>
                    <small>
                      ID {shops[p.shop].id} · {label(shops[p.shop].region)}
                    </small>
                  </p>
                </div>
              </div>
              {publish && (
                <Button variant="outline" onClick={() => recharge(p.shop)}>
                  商户充值
                  <ChevronRight />
                </Button>
              )}
            </Card>
          )}
          {publish && (
            <Card className="!gap-3">
              <h2>推荐状态</h2>
              <div className="flex justify-between">
                <span>城市推荐</span>
                <b>{live ? "自然推荐" : "未参与"}</b>
              </div>
              <div className="flex justify-between">
                商户推广
                <span>
                  {p.scoreParts?.paid
                    ? `目标城市 +${p.scoreParts.paid}`
                    : live
                      ? "无有效投放"
                      : "尚未发布"}
                </span>
              </div>
              {p.scoreParts && (
                <>
                  <small>
                    {label(p.regionId)} · 基准分 {p.score?.toFixed(2)}
                  </small>
                  <small>
                    质量 {p.scoreParts.quality.toFixed(2)} · 时效{" "}
                    {p.scoreParts.fresh.toFixed(2)} · 兴趣{" "}
                    {p.scoreParts.interest.toFixed(2)} · 运营{" "}
                    {p.scoreParts.editorial.toFixed(2)}
                  </small>
                  <small>
                    基准地域分为 0，实际按位置加 0–25
                    分。目标城市不匹配、频控或自然排名已领先时按自然展示。
                  </small>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
