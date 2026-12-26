import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Languages, Sparkles } from "lucide-react";
import type {
  LocalizedText,
  TranslationRequest,
  Translations,
} from "@yellow-trip/contract/schemas";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { languageLabel } from "./Languages";
import { loadTranslations, submitTranslation } from "./api";
type Item = ReturnType<typeof Translations.parse>["items"][number];
type Draft = { key: TranslationRequest; content: LocalizedText };
const labels = {
  empty: "未翻译",
  queued: "翻译中",
  failed: "翻译失败",
  manual: "已校对",
  translated: "AI 已翻译",
  stale: "原文已修改",
};
export function ArticleTranslations({
  postId,
  writable,
}: {
  postId: string;
  writable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [code, select] = useState("en");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [notice, setNotice] = useState("");
  const query = useQuery({
    queryKey: ["translations", postId],
    queryFn: () => loadTranslations(postId),
    enabled: open,
    refetchInterval: (q) =>
      open && q.state.data?.items.some((x) => x.status === "queued")
        ? 6000
        : false,
  });
  const source = query.data?.source;
  const items = query.data?.items ?? [];
  const selected = items.find((x) => x.code === code) ?? items[0];
  function key(item: Item) {
    return {
      postId,
      code: item.code,
      version: query.data!.version,
      revision: item.revision,
    };
  }
  const enqueue = useMutation({
    mutationFn: async (targets: Item[]) => {
      setNotice("");
      const failed: string[] = [];
      for (const item of targets) {
        try {
          await submitTranslation(key(item));
        } catch {
          failed.push(languageLabel(item.code));
        }
      }
      await query.refetch();
      setNotice(
        failed.length
          ? failed.join("、") + " 未能加入队列，请刷新后重试"
          : "已加入翻译队列，可以关闭窗口，稍后查看。",
      );
    },
  });
  const save = useMutation({
    mutationFn: async (draft: Draft) => {
      setNotice("");
      await submitTranslation(draft.key, draft.content);
      return draft.key.code;
    },
    onSuccess: async (tag) => {
      setDrafts((old) => {
        const next = { ...old };
        delete next[tag];
        return next;
      });
      await query.refetch();
      setNotice(languageLabel(tag) + "译文已保存");
    },
  });
  const busy = enqueue.isPending || save.isPending;
  const missing = items.filter(
    (x) => !drafts[x.code] && !x.content && x.status !== "queued",
  );
  const draft = selected && drafts[selected.code];
  const content = draft?.content ?? selected?.content;
  function change(patch: Partial<LocalizedText>) {
    if (!source || !selected) return;
    const value = {
      key: draft?.key ?? key(selected),
      content: {
        title: content?.title ?? "",
        place: content?.place ?? "",
        texts: source.texts.map((_, i) => content?.texts[i] ?? ""),
        ...patch,
      },
    };
    setDrafts({ ...drafts, [selected.code]: value });
    setNotice("");
  }
  function toggle(next: boolean) {
    if (
      !next &&
      Object.keys(drafts).length &&
      !window.confirm("放弃尚未保存的译文？")
    )
      return;
    setDrafts({});
    setOpen(next);
    setNotice("");
    save.reset();
  }
  return (
    <Dialog open={open} onOpenChange={toggle}>
      <Button variant="outline" onClick={() => toggle(true)}>
        <Languages />
        文章翻译
      </Button>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogTitle>文章翻译</DialogTitle>
        <DialogDescription>
          按语言查看标题、地点和正文。图片和视频沿用原文。
          {writable && "保存后 App 会显示对应译文。"}
        </DialogDescription>
        {query.isPending ? (
          <Skeleton className="h-64" />
        ) : query.isError ? (
          <Button onClick={() => void query.refetch()}>加载失败，重试</Button>
        ) : (
          source &&
          selected && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  aria-label="译文语言"
                  value={selected.code}
                  onChange={(e) => {
                    select(e.target.value);
                    save.reset();
                    setNotice("");
                  }}
                >
                  {items.map((x) => (
                    <option key={x.code} value={x.code}>
                      {languageLabel(x.code)} · {x.code} ·{" "}
                      {drafts[x.code] ? "未保存" : labels[x.status]}
                    </option>
                  ))}
                </select>
                {writable && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={busy || !missing.length}
                      onClick={() => enqueue.mutate(missing)}
                    >
                      翻译全部空缺（{missing.length}）
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || !!draft || selected.status === "queued"}
                      onClick={() => {
                        if (
                          !selected.content ||
                          window.confirm(
                            "AI 翻译完成后将替换当前译文，是否继续？",
                          )
                        )
                          enqueue.mutate([selected]);
                      }}
                    >
                      <Sparkles />
                      {selected.status === "queued"
                        ? "翻译中…"
                        : selected.content
                          ? "重新翻译"
                          : "AI 翻译"}
                    </Button>
                  </div>
                )}
              </div>
              {selected.status === "stale" && (
                <p className="text-amber-700">
                  原文已修改，旧译文暂不展示。请对照新原文逐段校对后保存。
                </p>
              )}
              {selected.status === "failed" && (
                <p role="alert">翻译失败，可重试或手动填写。</p>
              )}
              <div className="grid gap-3">
                {[source.title, source.place, ...source.texts].map(
                  (original, i) => {
                    const label =
                      i === 0 ? "标题" : i === 1 ? "地点" : "正文 " + (i - 1);
                    const value =
                      (i === 0
                        ? content?.title
                        : i === 1
                          ? content?.place
                          : content?.texts[i - 2]) ?? "";
                    const changeValue = (v: string) =>
                      change(
                        i === 0
                          ? { title: v }
                          : i === 1
                            ? { place: v }
                            : {
                                texts: source.texts.map((_, j) =>
                                  i === j + 2 ? v : (content?.texts[j] ?? ""),
                                ),
                              },
                      );
                    if (i === 1 && !original && !value) return null;
                    return (
                      <div
                        key={i}
                        className="grid gap-3 border-t pt-3 sm:grid-cols-2"
                      >
                        <div>
                          <small>{label} · 原文</small>
                          <p className="mt-1 whitespace-pre-wrap break-words">
                            {original}
                          </p>
                        </div>
                        <label className="grid gap-1">
                          <small>
                            {label} · {languageLabel(selected.code)}
                          </small>
                          {i < 2 ? (
                            <Input
                              readOnly={!writable || busy}
                              value={value}
                              maxLength={i === 0 ? 160 : 180}
                              placeholder="暂无译文"
                              onChange={(e) => changeValue(e.target.value)}
                            />
                          ) : (
                            <textarea
                              className="min-h-28 w-full rounded-md border p-3"
                              maxLength={12000}
                              readOnly={!writable || busy}
                              value={value}
                              placeholder="暂无译文"
                              onChange={(e) => changeValue(e.target.value)}
                            />
                          )}
                        </label>
                      </div>
                    );
                  },
                )}
              </div>
              {notice && <p role="status">{notice}</p>}
              {save.error && (
                <p role="alert" className="text-red-600">
                  {save.error.message}
                </p>
              )}
              {writable && (
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {draft && draft.key.revision !== selected.revision && (
                    <small>译文已更新，请复制修改后重新打开。</small>
                  )}
                  <Button
                    disabled={
                      !draft ||
                      busy ||
                      !draft.content.title.trim() ||
                      source.texts.some(
                        (text, i) =>
                          text.trim() && !draft.content.texts[i]?.trim(),
                      )
                    }
                    onClick={() => save.mutate(draft)}
                  >
                    保存当前译文
                  </Button>
                </div>
              )}
            </>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
