import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Pause,
  Play,
  X,
} from "lucide-react";
import {
  discard,
  pause,
  percent,
  restoreUploads,
  resume,
  useUploads,
  type Task,
} from "./videoQueue";
import { useSession } from "./api";
import { VideoAsset } from "./VideoSettings";
import { Button } from "@/components/ui/button";

function Row({
  task: t,
  open,
}: {
  task: Task;
  open: (target: string) => void;
}) {
  const n = percent(t);
  const status = t.block
    ? "已上传"
    : t.needFile
      ? "需要原文件"
      : t.error
        ? "上传中断"
        : t.paused
          ? "已暂停"
          : "上传中";
  return (
    <div className="space-y-2 border-t p-4 text-sm">
      <div className="flex gap-2 items-center">
        <b className="truncate flex-1" title={t.name}>
          {t.name}
        </b>
        {!t.block && !t.needFile && (
          <Button
            size="icon"
            variant="ghost"
            aria-label={t.paused || t.error ? "继续上传" : "暂停上传"}
            onClick={() => (t.paused || t.error ? void resume(t) : pause(t))}
          >
            {t.paused || t.error ? <Play /> : <Pause />}
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          aria-label="移除任务"
          onClick={() => {
            if (
              confirm(
                t.block
                  ? "移除本地任务和未保存的编辑内容？"
                  : "取消上传并清除本地进度？",
              )
            )
              discard(t);
          }}
        >
          <X />
        </Button>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {status} · {(t.size / 1048576).toFixed(1)} MiB
        </span>
        <span>{n}%</span>
      </div>
      <progress
        aria-label="上传进度"
        className="block w-full h-1.5 accent-amber-500 rounded-full overflow-hidden"
        max="100"
        value={n}
      />
      {t.error && <p className="text-red-700">{t.error}</p>}
      {t.temporary && !t.block && (
        <small>本地空间不足，下次可能需重新选择原文件。</small>
      )}
      {t.needFile && (
        <label className="grid gap-1">
          选择原视频继续上传
          <input
            type="file"
            accept="video/mp4"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void resume(t, f);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {t.block && <VideoAsset compact url={t.block.value} />}
      <Button variant="outline" size="sm" onClick={() => open(t.target)}>
        返回编辑
      </Button>
    </div>
  );
}
export function UploadPanel({ open }: { open: (target: string) => void }) {
  const owner = useSession((s) => s.session?.userId);
  const tasks = useUploads((s) => s.tasks);
  const [fold, setFold] = useState(false);
  useEffect(() => {
    if (owner) restoreUploads(owner);
  }, [owner]);
  if (!tasks.length) return null;
  return (
    <section
      aria-label="视频上传任务"
      className="video-tasks fixed z-40 right-4 bottom-4 w-[min(22rem,90vw)] overflow-hidden rounded-2xl border bg-white shadow-xl"
    >
      <button
        className="flex items-center w-full gap-2 py-3 px-4 text-sm font-semibold bg-zinc-900 text-white"
        onClick={() => setFold(!fold)}
        aria-expanded={!fold}
      >
        <CloudUpload className="text-yellow-300" size={18} />
        视频任务 · {tasks.length}
        <span className="ml-auto">
          {tasks[0].block ? "已上传" : percent(tasks[0]) + "%"}
        </span>
        {fold ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {!fold && (
        <div className="max-h-[52vh] overflow-y-auto">
          {tasks.map((t) => (
            <Row key={t.id} task={t} open={open} />
          ))}
        </div>
      )}
    </section>
  );
}
