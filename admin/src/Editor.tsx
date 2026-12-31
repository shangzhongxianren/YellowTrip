import {
  currentTask,
  rememberDraft,
  useUploads,
  startVideo,
  percent,
} from "./videoQueue";
import { CoverPicker } from "./CoverPicker";
import { Watermark } from "./VideoSettings";
import { useNavigationConfig } from "./NavigationPage";
import { businessError, Topics } from "@yellow-trip/contract/schemas";
import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Type,
  ImagePlus,
  Video,
  Trash2,
  Send,
  Save,
  X,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RegionPicker } from "./Management";
import { useAreas, useDirectory, mapSearch, validMap } from "./directory";
import { readFile } from "./readFile";
import { uploadMedia } from "./api";
import { Publisher, Media, issue, type Post, type Block } from "./Article";

export function Editor({
  suggestions,
  publisher,
  post,
  save,
  back,
}: {
  suggestions: string[];
  publisher: { name: string; avatar?: string | null };
  post?: Post;
  save: (p: Post, live: boolean) => void;
  back: () => void;
}) {
  const { shops } = useDirectory();
  const navigation = useNavigationConfig();
  const { label } = useAreas();
  const slot = post?.id ?? "new";
  const task = useUploads((s) => s.tasks.find((t) => t.target === slot));
  const [p, set] = useState<Post>(
    () =>
      currentTask(slot)?.draft?.post ??
      (post
        ? {
            ...post,
            blocks: post.blocks.some((b) => b.type === "text")
              ? post.blocks
              : [...post.blocks, { type: "text", value: "" }],
          }
        : {
            title: "",
            shop: -1,
            place: "",
            regionId: "sz",
            googleMapsUrl: "",
            published: "",
            updated: "",
            video: false,
            blocks: [{ type: "text", value: "" }],
          }),
  );
  const [error, setError] = useState(""),
    [saving, setBusy] = useState(false);
  const busy = saving || !!(task && !task.block);
  const progress = task ? percent(task) : 0;
  useEffect(() => {
    if (!task?.draft) return;
    const { index, replace } = task.draft;
    if (task.block && !task.draft.attached) {
      const next = p.blocks.slice();
      next.splice(index, replace ? 1 : 0, task.block);
      const post = { ...p, blocks: next };
      rememberDraft(task, { post, index, replace, attached: true });
      set(post);
    } else if (task.draft.post !== p)
      rememberDraft(task, { ...task.draft, post: p });
  }, [p, task]);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<{
    kind: "image" | "video";
    index: number;
    replace: boolean;
  }>({ kind: "image", index: 0, replace: false });
  const { blocks } = p;
  function change(diff: Partial<Post>) {
    set({ ...p, ...diff });
    setError("");
  }
  function move(i: number, j: number) {
    const next = blocks.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change({ blocks: next });
  }
  const [inputTopic, typeTopic] = useState("");
  const selected = p.topics ?? [];
  const pending = inputTopic
    .trim()
    .replace(/^[#＃]/u, "")
    .trim()
    .toLowerCase();
  function withTopic(name: string) {
    const topics = [...new Set([...selected, name])];
    if (!Topics.safeParse(topics).success) {
      setError(
        "每篇最多 8 个话题，每个 1 至 24 个字符，可用文字、数字、下划线或短横线。",
      );
      return;
    }
    return topics;
  }
  function addTopic(t: string) {
    const topics = withTopic(t);
    if (topics) {
      change({ topics });
      typeTopic("");
    }
  }
  function submit(live: boolean) {
    const topics = inputTopic.trim() ? withTopic(pending) : selected;
    if (!topics) return;
    if (p.recommended === false && !p.channelId)
      return setError(businessError("NAV_LINK"));
    if (p.authorRating != null && (p.authorRating < 1 || p.authorRating > 5))
      return setError("作者评分应在 1 到 5 之间");
    if (live && blocks.some((b) => b.type !== "text" && !b.value))
      return setError(businessError("EMPTY_MEDIA"));
    if (p.googleMapsUrl && !validMap(p.googleMapsUrl))
      return setError(businessError("MAP_URL"));
    const invalid = live
      ? issue(p)
      : !p.title.trim()
        ? businessError("TITLE")
        : "";
    if (invalid) return setError(invalid);
    if ((p.lat == null) !== (p.lng == null))
      return setError(businessError("COORDINATES"));
    setBusy(true);
    void Promise.resolve(
      save(
        {
          ...p,
          title: p.title.trim(),
          topics,
          blocks: blocks.filter((b) => b.value.trim()),
        },
        live,
      ),
    ).finally(() => setBusy(false));
  }
  const galleryEnd = blocks.findIndex((b) => b.type === "text");
  const count = galleryEnd < 0 ? blocks.length : galleryEnd;
  const gallery = blocks.slice(0, count);
  const body = blocks.slice(count);
  const [over, setOver] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [mark, watermark] = useState("");
  const [fileError, setFileError] = useState("");
  const type = p.video ? "video" : "image";
  function pick(kind: "image" | "video", index: number, replace = false) {
    const el = input.current!;
    target.current = { kind, index, replace };
    el.multiple = kind === "image" && !replace;
    el.accept = kind + "/*";
    el.click();
  }
  function insert(index: number, items: Block[], replace = false) {
    set((prev) => {
      const next = prev.blocks.slice();
      next.splice(index, replace ? 1 : 0, ...items);
      return { ...prev, blocks: next };
    });
    setError("");
    setFileError("");
  }
  async function upload(
    files: File[],
    kind: "image" | "video",
    index: number,
    replace = false,
  ) {
    if (busy || !files.length) return;
    if (files.length > 1 && (kind === "video" || replace))
      return setFileError(businessError("ONE_FILE"));
    if (files.some((file) => !file.type.startsWith(kind + "/")))
      return setFileError(
        kind === "image"
          ? businessError("IMAGE_FILE")
          : businessError("VIDEO_FILE"),
      );
    setFileError("");
    if (kind === "video") {
      try {
        void startVideo(files[0], mark, slot, { post: p, index, replace });
      } catch (e) {
        setFileError((e as Error).message);
      }
      return;
    }
    setBusy(true);
    const loaded: Block[] = [];
    try {
      for (const file of files) {
        if (file.size > 50 * 1024 * 1024)
          throw Error(businessError("TOO_LARGE"));
        const block = await readFile(file);
        URL.revokeObjectURL(block.value);
        const media = await uploadMedia(file);
        loaded.push({
          ...block,
          value: media.url,
          durationMs: media.durationMs,
        });
      }
      insert(index, loaded, replace);
    } catch (e) {
      loaded.forEach((item) => URL.revokeObjectURL(item.value));
      setFileError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function receive(files: File[]) {
    if (p.video && blocks.some((b) => b.type === "video") && !count)
      return setFileError(businessError("REMOVE_VIDEO"));
    upload(files, type, p.video ? 0 : count, p.video && count > 0);
  }
  function remove(i: number) {
    const next = blocks.filter((_, j) => j !== i);
    if (!next.some((b) => b.type === "text"))
      next.push({ type: "text", value: "" });
    change({ blocks: next });
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <Button aria-label="返回" size="icon" variant="outline" onClick={back}>
          <ArrowLeft />
        </Button>
        <h1>{post ? "编辑文章" : "新建文章"}</h1>
      </div>
      <div className="grid gap-5 items-start lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card
          className="!gap-5"
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              receive(files);
            }
          }}
        >
          <div className="flex items-center gap-3">
            <b>文章类型</b>
            {["图文", "视频"].map((v, i) => (
              <Button
                key={v}
                disabled={busy}
                variant={p.video === !!i ? "default" : "outline"}
                onClick={() => {
                  if (i && blocks.some((b) => b.type === "image"))
                    return setError(businessError("REMOVE_IMAGES"));
                  if (i && blocks.filter((b) => b.type === "video").length > 1)
                    return setError(businessError("ONE_VIDEO"));
                  if (p.video === !!i) return;
                  setFileError("");
                  const clips = blocks.filter((b) => b.type === "video"),
                    texts = blocks.filter((b) => b.type === "text");
                  change({
                    video: !!i,
                    blocks: i ? [...clips, ...texts] : [...texts, ...clips],
                  });
                }}
              >
                {v}
              </Button>
            ))}
          </div>
          <input
            hidden
            type="file"
            ref={input}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              const { kind, index, replace } = target.current;
              upload(files, kind, index, replace);
            }}
          />
          <fieldset className="min-w-0 grid gap-3" disabled={busy}>
            <Watermark value={mark} set={watermark} />
            <small>上传完成即可直接发布。视频转码成功后会自动展示。</small>
            <div className="flex items-center justify-between">
              <b>
                {p.video ? "主视频" : "文章图片"}
                {count > 0 && !p.video ? " · " + count : ""}
              </b>
            </div>
            <div
              className={
                "rounded-xl border-2 border-dashed transition-colors " +
                (over
                  ? "border-amber-400 bg-yellow-50"
                  : "border-slate-200 bg-slate-50/60 hover:border-amber-400") +
                (count
                  ? " grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 xl:grid-cols-5"
                  : "")
              }
              onDragOver={(e) => {
                e.preventDefault();
                if (e.dataTransfer.types.includes("Files")) {
                  e.dataTransfer.dropEffect = "copy";
                  setOver(true);
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                  setOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                receive(Array.from(e.dataTransfer.files));
              }}
            >
              {gallery.map((b, i) => (
                <div
                  key={i}
                  draggable={!busy && !p.video}
                  onDragStart={(e) => {
                    setDrag(i);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(i));
                  }}
                  onDragEnd={() => setDrag(null)}
                  onDragOver={(e) => {
                    if (drag !== null) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (drag === null) return;
                    e.stopPropagation();
                    e.preventDefault();
                    move(drag, i);
                    setDrag(null);
                  }}
                  className={
                    "relative min-w-0 " +
                    (drag === i ? "opacity-50 " : "") +
                    (p.video ? "col-span-full" : "cursor-grab")
                  }
                >
                  <Media block={b} />
                  {b.type === "video" && (
                    <CoverPicker
                      block={b}
                      set={(posterUrl) =>
                        change({
                          blocks: blocks.map((item) =>
                            item === b ? { ...item, posterUrl } : item,
                          ),
                        })
                      }
                    />
                  )}
                  {!i && !p.video && (
                    <span className="pointer-events-none absolute top-2 left-2 rounded bg-yellow-300 px-2 py-1 text-xs font-semibold">
                      封面
                    </span>
                  )}
                  <button
                    aria-label={"删除媒体 " + (i + 1)}
                    className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
                    onClick={() => remove(i)}
                  >
                    <X size={14} />
                  </button>
                  <div className="flex items-center justify-center gap-1 mt-1">
                    {i > 0 && (
                      <Button
                        aria-label="向前移动"
                        size="icon"
                        variant="ghost"
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowLeft />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        pick(b.type === "video" ? "video" : "image", i, true)
                      }
                    >
                      更换
                    </Button>
                    {i < count - 1 && (
                      <Button
                        aria-label="向后移动"
                        size="icon"
                        variant="ghost"
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowRight />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {(!p.video || !count) && (
                <button
                  type="button"
                  aria-label={p.video ? "上传主视频" : "上传图片"}
                  onClick={() => pick(type, count)}
                  className={
                    "flex w-full flex-col items-center justify-center gap-2 rounded-lg p-3 " +
                    (count
                      ? "min-h-32 border border-dashed bg-white"
                      : "min-h-48")
                  }
                >
                  <span className="grid size-12 place-items-center rounded-2xl bg-[#fff4b8] text-amber-900">
                    {p.video ? <Video /> : <ImagePlus />}
                  </span>
                  <b>
                    {task?.paused
                      ? "已暂停 · " + progress + "%"
                      : task?.error || task?.needFile
                        ? "请在视频任务中继续上传"
                        : busy
                          ? progress
                            ? "上传中 " + progress + "%"
                            : "读取中…"
                          : over
                            ? "松开即可添加"
                            : count
                              ? "继续添加图片"
                              : p.video
                                ? "拖入视频或点击上传"
                                : "拖入图片或点击上传"}
                  </b>
                  {!count && (
                    <small>
                      {p.video
                        ? "MP4 · 最大 10 GiB · 分块上传 · 最高 1080p，按网速自动切换"
                        : "支持多选或粘贴图片，首张作为封面"}
                    </small>
                  )}
                </button>
              )}
            </div>
            {count > 1 && <small>拖动缩略图调整顺序，第一张作为封面。</small>}
            {fileError && (
              <p role="alert" className="text-red-600">
                {fileError}
              </p>
            )}
          </fieldset>
          <label className="grid gap-2 font-semibold">
            文章标题
            <Input
              className="h-11 font-normal md:text-base"
              aria-label="文章标题"
              placeholder="输入文章标题"
              maxLength={100}
              value={p.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <b>文章话题</b>
                <small>{selected.length} / 8</small>
              </div>
              {!!selected.length && (
                <div className="flex gap-2 flex-wrap">
                  {selected.map((t) => (
                    <button
                      type="button"
                      key={t}
                      className="rounded-full inline-flex items-center gap-2 px-3 py-1 text-sm bg-amber-100 text-amber-950"
                      aria-label={"移除话题 " + t}
                      onClick={() =>
                        change({ topics: selected.filter((x) => x !== t) })
                      }
                    >
                      #{t}
                      <X size={13} />
                    </button>
                  ))}
                </div>
              )}
              {selected.length < 8 && (
                <>
                  <div className="flex gap-2">
                    <Input
                      aria-label="文章话题"
                      placeholder="搜索或创建话题，例如 #海边"
                      value={inputTopic}
                      onChange={(e) => typeTopic(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          if (pending) addTopic(pending);
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!pending}
                      onClick={() => addTopic(pending)}
                    >
                      添加话题
                    </Button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {[
                      ...new Set([
                        ...suggestions,
                        "海边",
                        "美食",
                        "探店",
                        "周末出游",
                      ]),
                    ]
                      .filter(
                        (t) => !selected.includes(t) && t.includes(pending),
                      )
                      .slice(0, 10)
                      .map((t) => (
                        <button
                          type="button"
                          key={t}
                          className="rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700 hover:bg-amber-100"
                          onClick={() => addTopic(t)}
                        >
                          #{t}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
            <b>{p.video ? "视频说明" : "正文"}</b>
            {body.map((b, j) => {
              const i = j + count;
              return (
                <div key={j} className="grid gap-2">
                  {b.type === "text" ? (
                    <textarea
                      aria-label={j ? "正文 " + (j + 1) : "正文"}
                      value={b.value}
                      placeholder={
                        p.video
                          ? "输入视频说明…"
                          : "输入正文，分享你的旅行体验…"
                      }
                      className="min-h-44 w-full rounded-lg border p-4 text-base leading-7 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                      onChange={(e) =>
                        change({
                          blocks: blocks.map((x, k) =>
                            i === k ? { ...x, value: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  ) : (
                    <div className="max-w-sm">
                      <Media block={b} />
                      {b.type === "video" && (
                        <CoverPicker
                          block={b}
                          set={(posterUrl) =>
                            change({
                              blocks: blocks.map((item) =>
                                item === b ? { ...item, posterUrl } : item,
                              ),
                            })
                          }
                        />
                      )}
                    </div>
                  )}
                  {body.length > 1 && (
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="上移"
                        disabled={busy || j === 0}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="下移"
                        disabled={busy || i === blocks.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="删除内容块"
                        disabled={busy}
                        onClick={() => remove(i)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
            {!p.video && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  variant="outline"
                  onClick={() =>
                    insert(blocks.length, [{ type: "text", value: "" }])
                  }
                >
                  <Type />
                  添加段落
                </Button>
                <Button
                  size="sm"
                  disabled={busy}
                  variant="outline"
                  onClick={() => pick("image", blocks.length)}
                >
                  <ImagePlus />
                  正文插图
                </Button>
                <Button
                  size="sm"
                  disabled={busy}
                  variant="outline"
                  onClick={() => pick("video", blocks.length)}
                >
                  <Video />
                  插入视频
                </Button>
              </div>
            )}
          </div>
        </Card>
        <Card className="!gap-5 lg:sticky lg:top-5">
          <h2>发布设置</h2>
          <p className="flex justify-between">
            发布人
            <Publisher
              {...(post
                ? {
                    name: post.author ?? publisher.name,
                    avatar: post.authorAvatarUrl,
                  }
                : publisher)}
            />
          </p>
          <RegionPicker
            value={p.regionId}
            onChange={(regionId) => change({ regionId, shop: -1 })}
          />
          <label className="grid gap-2">
            地点
            <Input
              placeholder="例如 深圳 · 大鹏半岛"
              value={p.place}
              maxLength={60}
              onChange={(e) => change({ place: e.target.value })}
            />
          </label>
          <div className="grid gap-2">
            <label className="grid gap-2">
              Google 地图链接（选填）
              <Input
                type="url"
                placeholder="粘贴 Google Maps 分享链接"
                value={p.googleMapsUrl}
                onChange={(e) =>
                  change({ googleMapsUrl: e.target.value.trim() })
                }
              />
            </label>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!p.place.trim()}
                onClick={() =>
                  change({
                    googleMapsUrl: mapSearch(
                      label(p.regionId).replaceAll(" · ", " ") +
                        " " +
                        p.place.trim(),
                    ),
                  })
                }
              >
                按地点生成链接
              </Button>
              {validMap(p.googleMapsUrl) && (
                <a
                  className="text-blue-700"
                  href={p.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  预览地图 ↗
                </a>
              )}
            </div>
            {p.googleMapsUrl && !validMap(p.googleMapsUrl) && (
              <small className="text-red-600">
                请输入 Google 地图的 HTTPS 链接
              </small>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label>
              纬度
              <Input
                type="number"
                step="any"
                min="-90"
                max="90"
                placeholder="22.5431"
                value={p.lat ?? ""}
                onChange={(e) =>
                  change({
                    lat: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              经度
              <Input
                type="number"
                step="any"
                min="-180"
                max="180"
                placeholder="114.0579"
                value={p.lng ?? ""}
                onChange={(e) =>
                  change({
                    lng: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
          <small>
            使用 WGS84 主地点坐标。未填写坐标的文章不会进入附近推荐。
          </small>
          <h2>展示位置</h2>
          {navigation.isError && (
            <Button variant="outline" onClick={() => void navigation.refetch()}>
              重新加载专栏和分类
            </Button>
          )}
          <label className="grid gap-2">
            顶部专栏
            <select
              disabled={!navigation.data}
              value={p.channelId ?? ""}
              onChange={(e) => change({ channelId: e.target.value || null })}
            >
              <option value="">不关联专栏</option>
              {navigation.data?.channels.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={p.recommended !== false}
              onChange={(e) => change({ recommended: e.target.checked })}
            />
            出现在默认推荐中
          </label>
          {p.recommended === false ? (
            <small className="text-amber-700">
              仅在所选专栏展示，不进入推荐、附近、关注、分类和搜索。
            </small>
          ) : (
            <label className="grid gap-2">
              金刚区分类
              <select
                disabled={!navigation.data}
                value={p.categoryId ?? ""}
                onChange={(e) => change({ categoryId: e.target.value || null })}
              >
                <option value="">按商户分类匹配</option>
                {navigation.data?.shortcuts
                  .filter((x) => !x.channelId)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title} · 第 {x.page} 页
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label className="grid gap-2">
            作者评分（选填）
            <Input
              type="number"
              min={1}
              max={5}
              step={0.1}
              placeholder="1–5 星"
              value={p.authorRating ?? ""}
              onChange={(e) =>
                change({
                  authorRating: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <small>
            作者评分对读者可见，关联商户的已发布文章评分用于计算商户均分。
          </small>
          <label>
            运营权重（0–1000）
            <Input
              type="number"
              min="0"
              max="1000"
              value={p.weight ?? 0}
              onChange={(e) => change({ weight: Number(e.target.value) })}
            />
          </label>
          <label className="grid gap-2">
            关联商户
            <select
              value={p.shop}
              onChange={(e) =>
                change({
                  shop: +e.target.value,
                  ...(+e.target.value >= 0
                    ? { regionId: shops[+e.target.value].region }
                    : {}),
                })
              }
            >
              <option value={-1}>不关联商户</option>
              {shops.map((s, i) => (
                <option key={i} value={i} disabled={!s.active}>
                  {s.name}
                  {s.active ? "" : "（停用）"}
                </option>
              ))}
            </select>
          </label>
          <small>选择商户会同步所在地区。更改地区会解除商户关联。</small>

          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}
          {!p.published && (
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => submit(false)}
            >
              <Save />
              {p.publishPending ? "撤回为草稿" : "保存草稿"}
            </Button>
          )}
          <Button disabled={busy} onClick={() => submit(true)}>
            <Send />
            {p.published
              ? "更新文章"
              : p.publishPending
                ? "更新待发布文章"
                : "直接发布"}
          </Button>
        </Card>
      </div>
    </>
  );
}
