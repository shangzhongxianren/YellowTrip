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

import {
  useDirectory,
  useAreas,
  seedShops,
  mapSearch,
  validMap,
} from "./directory";
export const titles = [
  "推开窗就是海，这家民宿适合慢慢住",
  "下班后，一起去巷子里吃炭火烤串",
  "从红砖到光影，周末逛展好去处",
  "躲进山林，沿着溪流散步的半日路线",
  "街角咖啡馆的午后时光",
];
export const authors = [
  "一颗椰子",
  "阿澄吃不饱",
  "小满在路上",
  "山野小鹿",
  "橙子汽水",
];
const photos = [2, 1, 0, 8, 3];
export function photo(i: number) {
  const t = photos[i];
  return {
    backgroundImage: "url(/travel.png)",
    backgroundSize: "300% 300%",
    backgroundPosition: (t % 3) * 50 + "% " + Math.floor(t / 3) * 50 + "%",
  };
}
const places = ["大鹏半岛", "桂庙路", "华侨城", "梧桐山", "南头古城"];
const copy = [
  [
    "在大鹏半岛住了两晚，最喜欢清晨推开窗的那一刻。沿着海边小路往东走，十分钟就能到一片安静的沙滩。",
    "把这段旅行剪成了小短片。建议傍晚再出门，等太阳落到海平面，沿路的灯就亮了。",
  ],
  [
    "从地铁站出来拐进第二条小巷，跟着炭火香就能找到。等第一盘烤串上桌的时间，刚好够朋友们到齐。",
    "喜欢焦脆口感的可以试试烤鸡皮。周五晚上人多，我们六点到刚好还有露天座位。",
  ],
  [
    "旧厂房的红砖墙保留了下来，下午三点，窗框的影子正好投在走廊上。",
    "从东门进，走过中庭就是小展厅。逛完可以去隔壁书店坐坐。",
  ],
  [
    "周末从梧桐山脚出发，沿着溪边的石阶走了一小段。把路上的风景收进了这段视频里。",
    "往返大约两小时，雨后石面湿滑，记得穿防滑鞋。",
  ],
  [
    "藏在街角的小店，窗边只有两个座位。点一杯手冲，正好看街坊慢慢从门口走过。",
    "下午四点阳光会落到木桌上，配一块刚出炉的可颂刚好。",
  ],
];

export type Block = { type: "text" | "video" | "image"; value: string };
export type Post = {
  title: string;
  shop: number;
  place: string;
  regionId: string;
  googleMapsUrl: string;
  video: boolean;
  blocks: Block[];
  published: string;
  updated: string;
  modifiedAt?: number;
};
export const seeds: Post[] = titles.map((title, i) => {
  const time = "今天 " + (14 - i) + ":" + [32, 16, 42, 18, 27][i];
  const blocks: Block[] = [
    i === 3
      ? { type: "video", value: "/sample.mp4" }
      : { type: "image", value: String(i) },
    { type: "text", value: copy[i][0] },
  ];
  if (i === 0) blocks.push({ type: "video", value: "/sample.mp4" });
  blocks.push({ type: "text", value: copy[i][1] });
  return {
    title,
    shop: i,
    place: places[i],
    regionId: seedShops[i].region,
    googleMapsUrl: mapSearch("深圳 " + places[i]),
    video: i === 3,
    blocks,
    published: i === 2 ? "" : time,
    updated: time,
  };
});
export const kind = (p: Post) =>
  p.video
    ? "视频"
    : p.blocks.some((b) => b.type === "video")
      ? "图文 · 含视频"
      : "图文";
export function cover(b?: Block) {
  if (!b || b.type !== "image") return { backgroundColor: "#e2e8f0" };
  return b.value.startsWith("blob:")
    ? {
        backgroundImage: "url(" + b.value + ")",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }
    : photo(+b.value);
}
export function Media({ block }: { block: Block }) {
  const [zoom, setZoom] = useState(false);
  if (block.type === "video")
    return (
      <video
        controls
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
          {block.value.startsWith("blob:") ? (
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
    ? "请填写文章标题"
    : p.video && !p.blocks.some((b) => b.type === "video")
      ? "请添加视频"
      : !p.video && !p.blocks.some((b) => b.type === "image")
        ? "请添加图片"
        : "";
export function Article({
  post: p,
  index,
  back,
  publish,
}: {
  post: Post;
  index: number;
  back: () => void;
  publish: () => void;
}) {
  const { shops } = useDirectory();
  const { label } = useAreas();
  const live = !!p.published;
  const edit = () => (location.hash = "edit/" + (index + 1));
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
          {live ? "已发布" : "草稿"}
        </span>
        <small className="ml-auto">文章编号　A2026{3108 + index}</small>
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
                <b>
                  {seeds[index]?.published ? [2860, 183, 96, 24][j] + index : 0}
                </b>
              </div>
            ))}
          </div>
        </Card>
        <div className="grid gap-5">
          <Card className="!gap-4">
            <h2>发布信息</h2>
            <div className="flex justify-between">
              发布人<b>管理员</b>
            </div>
            <p className="flex items-center gap-2 text-gray-600">
              <Clock3 size={16} />
              {live ? "首次发布 " + p.published : "草稿仅在后台可见"}
            </p>
            <Button variant={live ? "default" : "outline"} onClick={edit}>
              <Pencil />
              编辑文章
            </Button>
            {!live &&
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
                      M{1001 + p.shop} · {label(shops[p.shop].region)}
                    </small>
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => (location.hash = "recharge/" + (p.shop + 1))}
              >
                商户充值
                <ChevronRight />
              </Button>
            </Card>
          )}
          <Card className="!gap-3">
            <h2>推荐状态</h2>
            <div className="flex justify-between">
              <span>城市推荐</span>
              <b>{live ? "自然推荐" : "未参与"}</b>
            </div>
            <div className="flex justify-between">
              商户推广<span>未投放</span>
            </div>
            <small>商户充值后需另行投放，余额不会直接提高文章评分。</small>
          </Card>
        </div>
      </div>
    </>
  );
}
