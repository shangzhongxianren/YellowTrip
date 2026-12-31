import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Midroll, VideoStatus, Success } from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { client, parse, maxVideoBytes } from "./api";
import {
  startVideo,
  useUploads,
  percent as progressOf,
  discard,
} from "./videoQueue";

const videoPath = "/api/v1/admin/video";
const path = "/api/v1/admin/midroll";
const labels = {
  queued: "等待转码",
  processing: "转码中",
  ready: "可播放",
  failed: "转码失败",
};
export function Watermark({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm">
      视频水印（可选）
      <Input
        placeholder="例如 © YTrip"
        maxLength={32}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <small className="text-muted-foreground">
        上传前填写，最多 32 个文字、数字或 . _ @ © -
        和空格。水印会永久显示在新视频右下角。
      </small>
    </label>
  );
}
export function VideoAsset({
  url,
  cover,
  compact,
}: {
  url: string;
  cover?: string;
  compact?: boolean;
}) {
  const query = useQuery({
    queryKey: [videoPath, url],
    queryFn: () =>
      parse(client.GET(videoPath, { params: { query: { url } } }), VideoStatus),
    refetchInterval: (q) =>
      ["queued", "processing"].includes(q.state.data?.status ?? "")
        ? 10000
        : false,
  });
  const retry = useMutation({
    mutationFn: () => parse(client.POST(videoPath, { body: { url } }), Success),
    onSuccess: () => void query.refetch(),
  });
  const job = query.data;
  const [failedPoster, setFailedPoster] = useState("");
  const poster =
    cover ??
    url.replace(/\.m3u8$/, ".v1.poster.jpg") +
      (job?.status === "ready"
        ? "?ready=1"
        : job?.progress
          ? "?generated=1"
          : "");
  const progress = job?.status === "processing" ? job.progress : null;
  const label = (edge: number) => (edge === 1440 ? "2K" : edge + "p");
  return (
    <div className="grid gap-2 text-sm min-w-0">
      {compact ? null : failedPoster === poster ? (
        <div className="grid min-h-32 place-content-center rounded-xl bg-muted text-muted-foreground">
          {job?.status === "ready" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setFailedPoster("")}
            >
              重新加载封面
            </Button>
          ) : job?.status === "failed" ? (
            "暂无首帧"
          ) : (
            "正在生成视频首帧…"
          )}
        </div>
      ) : (
        <img
          key={poster}
          src={poster}
          onError={() => setFailedPoster(poster)}
          className="max-h-72 w-full object-contain rounded-xl bg-black"
          alt="视频封面"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <b>
          {job
            ? labels[job.status]
            : query.isError
              ? "状态获取失败"
              : "查询转码进度…"}
        </b>
        {job?.failure && (
          <span className="text-amber-800">
            {
              {
                container: "转码服务中断",
                source: "原片读取失败",
                encode: "编码或分档失败",
                storage: "存储或网络异常",
              }[job.failure]
            }{" "}
            · {job.status === "queued" ? "即将自动重试" : "请重试"}
          </span>
        )}
        {progress && (
          <span role="status">
            {progress.edges
              ? progress.edges.map(label).join(" · ")
              : progress.edge
                ? label(progress.edge) +
                  "（第 " +
                  progress.step +
                  " / " +
                  progress.total +
                  " 档）"
                : progress.stage === "source"
                  ? "读取原片"
                  : "上传切片"}{" "}
            {progress.percent}%
          </span>
        )}
        {job?.qualities?.length ? (
          <span>{job.qualities.map(label).join(" · ")}</span>
        ) : null}
        {job?.watermark && <span>水印 · {job.watermark}</span>}
        {job?.status === "failed" && (
          <Button
            type="button"
            size="sm"
            disabled={retry.isPending}
            onClick={() => retry.mutate()}
          >
            重新转码
          </Button>
        )}
        {query.isError && (
          <Button type="button" size="sm" onClick={() => void query.refetch()}>
            刷新
          </Button>
        )}
        {retry.error?.message}
      </div>
      {progress && (
        <progress
          className="w-full accent-amber-500"
          aria-label="当前阶段进度"
          max={100}
          value={progress.percent}
        />
      )}
    </div>
  );
}

type Config = ReturnType<typeof Midroll.parse>;
export function VideoSettings() {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: [path],
    queryFn: () => parse(client.GET(path), Midroll),
  });
  const [draft, set] = useState<Config>();
  const [mark, watermark] = useState("");
  const config = draft ?? query.data;
  const save = useMutation({
    mutationFn: (body: Config) => parse(client.PUT(path, { body }), Midroll),
    onSuccess: (result) => {
      cache.setQueryData([path], result);
      set(undefined);
      if (task?.block && result.urls.includes(task.block.value)) discard(task);
    },
  });
  const task = useUploads((s) => s.tasks.find((t) => t.target === "midroll"));
  const percent = task ? progressOf(task) : 0;
  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (file.type !== "video/mp4" || file.size > maxVideoBytes)
        throw Error("请选择 10 GiB 内的 MP4");
      return startVideo(file, mark, "midroll");
    },
    onSuccess: (media) => {
      if (config && media)
        set({ ...config, urls: [...config.urls, media.value] });
    },
  });
  if (!config)
    return (
      <Card className="p-5">
        {query.isError ? (
          <Button onClick={() => void query.refetch()}>重新加载中插广告</Button>
        ) : (
          "加载中插广告…"
        )}
      </Card>
    );
  const busy = upload.isPending || save.isPending;
  function change(value: Partial<Config>) {
    save.reset();
    if (config) set({ ...config, ...value });
  }
  return (
    <Card className="p-6 gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">视频中插广告</h2>
        <span className="text-sm">{config.urls.length} / 30 条素材</span>
      </div>
      <fieldset disabled={busy} className="grid gap-4">
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            role="switch"
            checked={config.enabled}
            onChange={(e) => change({ enabled: e.target.checked })}
          />
          启用随机推荐
        </label>
        <label className="flex gap-3 items-center">
          播放至
          <Input
            className="w-24"
            type="number"
            min={2}
            max={600}
            value={config.seconds || ""}
            onChange={(e) => change({ seconds: Number(e.target.value) })}
          />
          秒后插播一次
        </label>
        <p className="text-sm text-muted-foreground">
          每次播放在下一个切片边界随机插入一条广告，各档画质使用同一条。视频太短时跳过。请在素材中标明广告，开启前需完成转码。
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {config.urls.map((url, i) => (
            <div key={url} className="rounded-xl border p-3 grid gap-2">
              <VideoAsset url={url} />
              <Button
                variant="outline"
                onClick={() =>
                  change({ urls: config.urls.filter((_, j) => j !== i) })
                }
              >
                移出广告池
              </Button>
            </div>
          ))}
        </div>
        {task?.block &&
          !config.urls.includes(task.block.value) &&
          config.urls.length < 30 && (
            <Button
              onClick={() =>
                change({ urls: [...config.urls, task.block!.value] })
              }
            >
              添加上次上传的视频
            </Button>
          )}
        <Watermark value={mark} set={watermark} />
        <label className="grid gap-2 text-sm">
          {upload.isPending
            ? percent
              ? "上传中 " + percent + "%"
              : "上传中…"
            : "上传广告视频 · MP4，最多 60 秒、10 GiB"}
          <Input
            type="file"
            accept="video/mp4"
            disabled={config.urls.length >= 30}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                save.reset();
                upload.mutate(file);
              }
            }}
          />
        </label>
        <div className="flex items-center gap-3">
          <Button
            disabled={
              !Midroll.safeParse(config).success ||
              (config.enabled && !config.urls.length)
            }
            onClick={() => save.mutate(config)}
          >
            保存中插设置
          </Button>
          {save.isSuccess && !draft && "设置已保存"}
          {draft && "有未保存的更改"}
        </div>
        {upload.error && <p role="alert">{upload.error.message}</p>}
        {save.error && (
          <p role="alert">
            {save.error.message}。启用时请确认所有素材已转码完成。
          </p>
        )}
      </fieldset>
    </Card>
  );
}
