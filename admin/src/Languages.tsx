import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Language } from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SkeletonRows } from "./ListSkeleton";
import { changeLanguage, loadLanguages } from "./api";

const display = new Intl.DisplayNames("zh-CN", {
  type: "language",
  fallback: "none",
});
export function languageLabel(code: string) {
  try {
    return display.of(code) ?? code;
  } catch {
    return code;
  }
}
export function useLanguages() {
  return useQuery({ queryKey: ["languages"], queryFn: loadLanguages });
}
export function LanguagesPage({ writable }: { writable: boolean }) {
  const [code, setCode] = useState("");
  const list = useLanguages();
  const cache = useQueryClient();
  const action = useMutation({
    mutationFn: changeLanguage,
    onSuccess: async () => {
      setCode("");
      await Promise.all(
        ["languages", "translations", "places", "regions"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  const tag = code.trim().toLowerCase();
  const valid =
    Language.safeParse(tag).success &&
    languageLabel(tag) !== tag &&
    !list.data?.some((x) => x.code === tag);
  return (
    <>
      <div>
        <h1>语言管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          地区和文章共用此列表。App 优先匹配完整语言代码，找不到时使用基础语言。
        </p>
      </div>
      {writable && (
        <Card>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) action.mutate({ code: tag, remove: false });
            }}
          >
            <label className="grid gap-2">
              新增语言
              <Input
                placeholder="例如 fr、zh-Hant"
                list="locale-suggestions"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <datalist id="locale-suggestions">
              {[
                "zh-Hant",
                "ko",
                "fr",
                "de",
                "it",
                "es",
                "pt",
                "th",
                "vi",
                "id",
                "ms",
                "ru",
                "ar",
              ]
                .filter(
                  (x) => !list.data?.some((y) => y.code === x.toLowerCase()),
                )
                .map((x) => (
                  <option key={x} value={x}>
                    {languageLabel(x)}
                  </option>
                ))}
            </datalist>
            <Button disabled={!valid || action.isPending}>
              <Plus />
              添加语言
            </Button>
            <small className="pb-2">
              {tag
                ? valid
                  ? languageLabel(tag)
                  : "请输入未启用的有效语言代码"
                : "使用 App 设备语言代码（BCP 47）"}
            </small>
          </form>
        </Card>
      )}
      {(action.error || list.error) && (
        <p role="alert">{(action.error ?? list.error)?.message}</p>
      )}
      <Card>
        <table>
          <thead>
            <tr>
              <th>语言</th>
              <th>App 代码</th>
              <th>地区译名</th>
              {writable && <th>操作</th>}
            </tr>
          </thead>
          <tbody>
            {list.isPending ? (
              <SkeletonRows columns={writable ? 4 : 3} />
            ) : (
              list.data?.map(({ code }) => (
                <tr key={code}>
                  <td>{languageLabel(code)}</td>
                  <td>
                    <code>{code}</code>
                  </td>
                  <td>{code === "en" ? "必填" : "选填"}</td>
                  {writable && (
                    <td>
                      {code === "en" ? (
                        <small>默认语言</small>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={action.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                "删除" +
                                  languageLabel(code) +
                                  "？App 将停止展示该语言，已有译文保留，重新添加即可恢复。",
                              )
                            )
                              action.mutate({ code, remove: true });
                          }}
                        >
                          <Trash2 />
                          删除
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </>
  );
}
