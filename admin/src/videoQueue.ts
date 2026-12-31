import { create } from "zustand";
import { VideoPart } from "@yellow-trip/contract/schemas";
import {
  client,
  origin,
  parse,
  useSession,
  maxVideoBytes,
  uploadMedia,
} from "./api";
import { readFile } from "./readFile";
import type { Post, Block } from "./Article";

const partSize = 4 * 1024 * 1024;
type Draft = {
  attached?: boolean;
  post: Post;
  index: number;
  replace: boolean;
};
export type Task = {
  id: string;
  owner: string;
  target: string;
  name: string;
  size: number;
  modified: number;
  fingerprint?: string;
  mark: string;
  started: number;
  parts: number[];
  remote?: string;
  draft?: Draft;
  block?: Block;
  paused?: boolean;
  error?: string;
  needFile?: boolean;
  temporary?: boolean;
};
const files = new Map<string, File>();
const running = new Map<string, AbortController>();
const user = () => useSession.getState().session?.userId;
const key = (owner: string) => "yt.video." + origin + "." + owner;
export const useUploads = create<{ tasks: Task[] }>(() => ({ tasks: [] }));
function saved(owner: string): Task[] {
  try {
    return JSON.parse(localStorage.getItem(key(owner)) || "[]").filter(
      (t: Task) => t.owner === owner,
    );
  } catch {
    return [];
  }
}
function store(tasks: Task[], owner: string) {
  if (owner !== user()) return;
  try {
    localStorage.setItem(key(owner), JSON.stringify(tasks));
  } catch {
    tasks = tasks.map((t) => ({ ...t, temporary: true }));
  }
  useUploads.setState({ tasks });
}
function update(t: Task, values: Partial<Task>) {
  const tasks = useUploads.getState().tasks;
  store(
    tasks.map((row) => (row.id === t.id ? { ...row, ...values } : row)),
    t.owner,
  );
}
export function rememberDraft(t: Task, draft: Draft) {
  update(t, { draft });
}
export function currentTask(target: string) {
  const owner = user();
  if (!owner) return;
  return (
    useUploads
      .getState()
      .tasks.find((t) => t.owner === owner && t.target === target) ??
    saved(owner).find((t) => t.target === target)
  );
}
// Keep binary data out of React state and localStorage. IndexedDB can persist
// the File without reading the whole movie into the JavaScript heap.
async function binary(
  t: Task,
  action: "save" | "read" | "delete",
  file?: File,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("yt.video", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<File | undefined>((resolve, reject) => {
      const tx = db.transaction(
        "files",
        action === "read" ? "readonly" : "readwrite",
      );
      const table = tx.objectStore("files"),
        k = key(t.owner) + t.id;
      const get = action === "read" ? table.get(k) : undefined;
      if (action === "save") table.put(file, k);
      if (action === "delete") table.delete(k);
      tx.oncomplete = () => resolve(get?.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function sourceFile(t: Task) {
  return files.get(t.id) ?? (await binary(t, "read").catch(() => undefined));
}
export function discard(t: Task) {
  running.get(t.id)?.abort();
  files.delete(t.id);
  store(
    useUploads.getState().tasks.filter((row) => row.id !== t.id),
    t.owner,
  );
  void binary(t, "delete").catch(() => {});
}
export function pause(t: Task) {
  running.get(t.id)?.abort();
  update(t, { paused: true });
}
export function startVideo(
  file: File,
  mark: string,
  target: string,
  draft?: Draft,
) {
  const owner = user();
  if (!owner) throw Error("请重新登录");
  if (file.type !== "video/mp4" || !file.size || file.size > maxVideoBytes)
    throw Error("请选择 10 GiB 以内的 MP4 视频");
  if (!/^[\p{L}\p{N} ._@©-]{0,32}$/u.test(mark)) throw Error("请检查水印内容");
  const t: Task = {
    owner,
    id: crypto.randomUUID(),
    target,
    draft,
    name: file.name,
    size: file.size,
    modified: file.lastModified,
    mark,
    started: Date.now(),
    parts: [],
  };
  const old = currentTask(target);
  if (old && !old.block) throw Error("请先完成或取消当前上传");
  if (old) discard(old);
  store([t, ...useUploads.getState().tasks], owner);
  return resume(t, file);
}
export function percent(t: Task) {
  return t.block
    ? 100
    : Math.min(99, Math.floor((100 * t.parts.length * partSize) / t.size));
}
async function transfer(t: Task, file: File, signal: AbortSignal) {
  const { poster, ...block } = await readFile(file);
  URL.revokeObjectURL(block.value);
  signal.throwIfAborted();
  if (t.target === "midroll" && (!block.durationMs || block.durationMs > 60000))
    throw Error("广告最长 60 秒");
  if (file.size <= partSize) {
    const media = await uploadMedia(file, poster, t.mark, signal);
    return { ...block, value: media.url, durationMs: media.durationMs };
  }
  const total = Math.ceil(file.size / partSize);
  const done = new Set(t.parts);
  let remote = t.remote;
  async function send(i: number) {
    if (done.has(i)) return;
    const form = new FormData();
    form.set("file", file.slice(i * partSize, (i + 1) * partSize), "part");
    form.set("index", String(i));
    form.set("total", String(total));
    if (remote) form.set("id", remote);
    if (i === total - 1 && poster) form.set("poster", poster, "poster.jpg");
    if (t.mark) form.set("watermark", t.mark);
    for (let attempt = 0; ; attempt++) {
      signal.throwIfAborted();
      if (user() !== t.owner) throw Error("请重新登录");
      try {
        const part = await parse(
          client.POST("/api/v1/admin/video-part", {
            signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
            body: { file: "part", index: String(i), total: String(total) },
            bodySerializer: () => form,
          }),
          VideoPart,
        );
        signal.throwIfAborted();
        remote = part.id;
        if (i === total - 1) {
          if (!part.media) throw Error("合并分片失败");
          return part.media;
        }
        done.add(i);
        update(t, { remote, parts: [...done] });
        return;
      } catch (e) {
        if (signal.aborted || attempt >= 3) throw e;
        await new Promise((r) => setTimeout(r, 700 * 2 ** attempt));
      }
    }
  }
  await send(0);
  let cursor = 1;
  async function worker() {
    while (cursor < total - 1) await send(cursor++);
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  const media = await send(total - 1);
  if (!media) throw Error("视频上传未完成");
  return { ...block, value: media.url, durationMs: media.durationMs };
}
// Check a small sample before reattaching a file. Do not read 10 GiB up front.
async function fingerprint(file: File) {
  const bytes = new Blob([
    file.slice(0, 65536),
    file.slice(Math.floor(file.size / 2), Math.floor(file.size / 2) + 65536),
    file.slice(-65536),
  ]);
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await bytes.arrayBuffer()),
    ),
  ).join(".");
}
export async function resume(task: Task, file?: File) {
  if (
    task.owner !== user() ||
    task.block ||
    running.get(task.id)?.signal.aborted === false
  )
    return;
  const control = new AbortController(),
    signal = control.signal;
  running.set(task.id, control);
  let t = task;
  if (t.remote && Date.now() - t.started >= 7 * 86400000) {
    t = { ...task, started: Date.now(), remote: undefined, parts: [] };
    update(t, { started: t.started, remote: t.remote, parts: [] });
  }
  update(t, { paused: false, needFile: false, error: undefined });
  try {
    if (file) {
      const sample = await fingerprint(file);
      signal.throwIfAborted();
      if (
        (t.fingerprint && sample !== t.fingerprint) ||
        file.size !== t.size ||
        file.name !== t.name ||
        file.lastModified !== t.modified
      ) {
        update(t, { needFile: true, error: "文件不匹配，请选择原视频" });
        return;
      }
      update(t, { fingerprint: sample });
      files.set(t.id, file);
      void binary(t, "save", file).catch(() => update(t, { temporary: true }));
    }
    const movie = file ?? (await sourceFile(t));
    signal.throwIfAborted();
    if (!movie) {
      update(t, { needFile: true });
      return;
    }
    const run = async () => {
      signal.throwIfAborted();
      const block = await transfer(t, movie, signal);
      signal.throwIfAborted();
      update(t, { block });
      return block;
    };
    return navigator.locks
      ? await navigator.locks.request(
          key(t.owner) + t.id,
          { ifAvailable: true },
          (lock) => {
            if (!lock) throw Error("另一窗口正在上传，请在该窗口查看");
            return run();
          },
        )
      : await run();
  } catch (e) {
    if (!signal.aborted) {
      control.abort();
      update(t, { error: e instanceof Error ? e.message : "上传中断" });
    }
  } finally {
    if (running.get(t.id) === control) running.delete(t.id);
  }
}
let active = "";
export function restoreUploads(owner: string) {
  if (active === owner) return;
  active = owner;
  const tasks = saved(owner);
  useUploads.setState({ tasks });
  for (const t of tasks)
    if (!t.block && !t.paused && !t.needFile) void resume(t);
}
useSession.subscribe(({ session }) => {
  if (session?.userId === active) return;
  active = "";
  for (const c of running.values()) c.abort();
  files.clear();
  useUploads.setState({ tasks: [] });
});
