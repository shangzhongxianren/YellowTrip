import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { VideoStatus } from "@yellow-trip/contract/schemas";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { client, origin, parse, uploadMedia } from "./api";
import { sourceFile, useUploads } from "./videoQueue";
import type { Block } from "./Article";

const path = "/api/v1/admin/video";
export function CoverPicker({
  block,
  set,
}: {
  block: Block;
  set: (url?: string) => void;
}) {
  const [open, show] = useState(false),
    [error, fail] = useState(""),
    [busy, save] = useState(false),
    [ready, loaded] = useState(false);
  const [video, bind] = useState<HTMLVideoElement | null>(null);
  const task = useUploads((s) =>
    s.tasks.find((t) => t.block?.value === block.value),
  );
  const cache = useQueryClient();
  const [time, seek] = useState(0);
  useEffect(() => {
    if (!open || !video) return;
    let closed = false,
      blob = "",
      stop = () => {};
    async function load() {
      const file = task ? await sourceFile(task) : null;
      if (closed) return;
      const el = video!;
      if (file) {
        blob = URL.createObjectURL(file);
        el.src = blob;
        return;
      }
      if (!block.value.endsWith(".m3u8")) {
        el.src =
          block.value === "https://media-dev.mewpupu.com/sample.mp4"
            ? "/sample.mp4"
            : block.value;
        return;
      }
      const status = await cache.fetchQuery({
        queryKey: [path, block.value],
        queryFn: () =>
          parse(
            client.GET(path, { params: { query: { url: block.value } } }),
            VideoStatus,
          ),
      });
      if (closed) return;
      if (!status.previewPath)
        throw Error("原文件不在此设备，请在转码完成后选帧。");
      const src = origin + status.previewPath;
      if (el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = src;
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (closed) return;
      if (!Hls.isSupported()) throw Error("浏览器不支持此视频");
      const player = new Hls({ maxBufferLength: 10 });
      stop = () => player.destroy();
      player.on(Hls.Events.ERROR, (_, e) => {
        if (e.fatal) fail("视频加载失败，请重新打开");
      });
      player.loadSource(src);
      player.attachMedia(el);
    }
    void load().catch((e) => {
      if (!closed) fail(e.message);
    });
    return () => {
      closed = true;
      stop();
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [open, block.value, cache, task, video]);
  async function capture() {
    const el = video!;
    el.pause();
    if (!el.currentTime) {
      set(undefined);
      show(false);
      return;
    }
    save(true);
    fail("");
    try {
      const c = document.createElement("canvas"),
        ratio = Math.min(1, 1280 / Math.max(el.videoWidth, el.videoHeight));
      c.width = Math.round(el.videoWidth * ratio);
      c.height = Math.round(el.videoHeight * ratio);
      c.getContext("2d")!.drawImage(el, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob>((ok, no) =>
        c.toBlob((b) => (b ? ok(b) : no(Error("截图失败"))), "image/jpeg", 0.9),
      );
      const media = await uploadMedia(
        new File([blob], "cover.jpg", { type: "image/jpeg" }),
      );
      set(media.url);
      show(false);
    } catch {
      fail("封面保存失败，请重新选帧");
    } finally {
      save(false);
    }
  }
  return (
    <div className="flex gap-2 items-center flex-wrap mt-2 text-sm">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          fail("");
          loaded(false);
          seek(0);
          show(true);
        }}
      >
        <ImageIcon />
        选择视频封面
      </Button>
      {block.posterUrl ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => set(undefined)}
        >
          恢复首帧
        </Button>
      ) : (
        <small>默认使用第一帧</small>
      )}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy) show(v);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogTitle>选择视频封面</DialogTitle>
          <DialogDescription>
            拖动时间轴或暂停在喜欢的画面，随文章一起保存。
          </DialogDescription>
          <video
            className="bg-black w-full max-h-[46vh] rounded-lg"
            ref={bind}
            controls
            muted
            playsInline
            crossOrigin="anonymous"
            onError={() => fail("无法预览视频，请重试")}
            onLoadedData={() => loaded(true)}
            onSeeking={() => loaded(false)}
            onSeeked={(e) => {
              seek(e.currentTarget.currentTime);
              loaded(true);
            }}
            onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
          />
          <input
            aria-label="视频选帧时间"
            className="w-full accent-yellow-500"
            type="range"
            min={0}
            max={Math.max(0.01, (block.durationMs ?? 0) / 1000 - 0.01)}
            step={0.01}
            value={time}
            onChange={(e) => {
              const v = video!;
              v.pause();
              v.currentTime = Number(e.target.value);
              seek(v.currentTime);
            }}
          />
          {error && <small role="alert">{error}</small>}
          <div className="flex items-center justify-between">
            <span className="tabular-nums">{time.toFixed(2)} 秒</span>
            <Button disabled={busy || !ready} onClick={() => void capture()}>
              {busy ? "保存中…" : "使用当前画面"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
