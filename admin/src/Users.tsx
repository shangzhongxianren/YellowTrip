import { BindStore } from "./StorePage";
import { SkeletonRows, ActivitySkeleton } from "./ListSkeleton";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Search, UserRound } from "lucide-react";
import type { Activities, UserRecord } from "@yellow-trip/contract/schemas";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { loadActivity, loadUsers, moderate } from "./api";
const kinds = {
  likes: "点赞",
  saves: "收藏",
  articles: "发布文章",
  comments: "评论",
};
const actions = {
  mute: "禁言",
  unmute: "解除禁言",
  ban: "封号",
  unban: "解除封号",
};
function pages(total: number, page: number, set: (n: number) => void) {
  return (
    <div className="flex items-center justify-end gap-3 px-5 py-3">
      <small>
        共 {total} 条 · 第 {page} 页
      </small>
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => set(page - 1)}
      >
        上一页
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={page * 20 >= total}
        onClick={() => set(page + 1)}
      >
        下一页
      </Button>
    </div>
  );
}
function Activity({ user }: { user: UserRecord }) {
  const [kind, choose] = useState<Activities["kind"]>("likes"),
    [page, setPage] = useState(1);
  const result = useQuery({
    queryKey: ["activity", user.userId, kind, page],
    queryFn: () =>
      loadActivity({ userId: user.userId, kind, page: String(page) }),
  });
  return (
    <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
      <DialogTitle>{user.nickname} 的动态</DialogTitle>
      <DialogDescription>{user.email}</DialogDescription>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(kinds) as Activities["kind"][]).map((k) => (
          <Button
            size="sm"
            variant={k === kind ? "default" : "outline"}
            aria-pressed={k === kind}
            key={k}
            onClick={() => {
              choose(k);
              setPage(1);
            }}
          >
            {kinds[k]}
          </Button>
        ))}
      </div>
      {result.isError ? (
        <p role="alert">
          {result.error.message}
          <Button onClick={() => result.refetch()}>重试</Button>
        </p>
      ) : !result.data ? (
        <ActivitySkeleton />
      ) : (
        <>
          <div className="divide-y">
            {result.data.items.map((x) => (
              <div key={x.id + x.postId} className="py-3 grid gap-1">
                <Link
                  className="font-medium underline underline-offset-4"
                  to="/articles/$postId"
                  params={{ postId: x.postId }}
                >
                  {x.title}
                </Link>
                {x.content && (
                  <p className="whitespace-pre-wrap break-all">
                    {kind === "likes" ? "点赞评论 · " : ""}
                    {x.content}
                  </p>
                )}
                <small>
                  {x.at ? new Date(x.at).toLocaleString("zh-CN") : "未记录时间"}
                </small>
              </div>
            ))}
            {!result.data.total && (
              <p className="py-8 text-center text-gray-500">
                暂无{kinds[kind]}记录
              </p>
            )}
          </div>
          {pages(result.data.total, page, setPage)}
        </>
      )}
    </DialogContent>
  );
}
export function UsersPage() {
  const cache = useQueryClient();
  const [input, setInput] = useState(""),
    [q, setQuery] = useState(""),
    [page, setPage] = useState(1);
  const [focus, show] = useState<UserRecord>(),
    [pending, confirm] = useState<{
      user: UserRecord;
      action: keyof typeof actions;
    }>();
  const list = useQuery({
    queryKey: ["users", q, page],
    queryFn: () => loadUsers(q, page),
  });
  const mutation = useMutation({
    mutationFn: moderate,
    onSuccess: async () => {
      confirm(undefined);
      await Promise.all(
        ["users", "admin"].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  return (
    <>
      <div>
        <h1>用户管理</h1>
        <small>仅显示已完成 App 注册的用户，后台人员不在此列表中。</small>
      </div>
      <Card className="min-w-0 overflow-hidden !p-0">
        <form
          className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-4 pt-4 sm:px-5 sm:pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(input.trim());
          }}
        >
          <Input
            className="max-w-sm"
            maxLength={254}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="搜索用户"
            placeholder="昵称、邮箱或用户 ID"
          />
          <Button type="submit">
            <Search />
            搜索
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              setPage(1);
              setInput("");
              setQuery("");
            }}
          >
            重置
          </Button>
        </form>
        <div className="overflow-x-auto">
          <table aria-busy={list.isPending} aria-label="App 用户列表">
            <thead>
              <tr>
                <th>用户与邮箱</th>
                <th>用户 ID</th>
                <th>注册时间</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {list.isPending && <SkeletonRows columns={5} />}
              {list.data?.items.map((user) => (
                <tr key={user.userId}>
                  <td>
                    <b>{user.nickname}</b>
                    <small className="block">{user.email}</small>
                  </td>
                  <td>
                    <small>{user.userId}</small>
                  </td>
                  <td>
                    {new Date(user.createdAt).toLocaleDateString("zh-CN")}
                  </td>
                  <td>
                    {user.enabled && !user.muted && (
                      <span className="badge bg-emerald-50 text-emerald-800">
                        正常
                      </span>
                    )}
                    {!user.enabled && (
                      <span className="badge bg-red-50 text-red-700">
                        已封号
                      </span>
                    )}
                    {user.muted && (
                      <span className="badge bg-amber-50 text-amber-800">
                        已禁言
                      </span>
                    )}
                  </td>
                  <td>
                    <BindStore key={user.shopId} user={user} />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => show(user)}
                    >
                      查看动态
                    </Button>
                    {(
                      [
                        user.muted ? "unmute" : "mute",
                        user.enabled ? "ban" : "unban",
                      ] as const
                    ).map((action) => (
                      <Button
                        key={action}
                        variant="ghost"
                        size="sm"
                        className={action === "ban" ? "text-red-600" : ""}
                        onClick={() => {
                          mutation.reset();
                          confirm({ user, action });
                        }}
                      >
                        {actions[action]}
                      </Button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.isError ? (
          <p role="alert">
            {list.error.message}
            <Button onClick={() => list.refetch()}>重试</Button>
          </p>
        ) : (
          list.isSuccess &&
          !list.data.items.length && (
            <div className="grid justify-items-center py-10 gap-2 text-gray-500">
              <UserRound />
              {q ? "没有匹配的用户" : "暂无 App 注册用户"}
            </div>
          )
        )}
        {list.data && pages(list.data.total, page, setPage)}
      </Card>
      <Dialog open={!!focus} onOpenChange={(v) => !v && show(undefined)}>
        {focus && <Activity user={focus} />}
      </Dialog>
      <Dialog
        open={!!pending}
        onOpenChange={(v) => !v && !mutation.isPending && confirm(undefined)}
      >
        {pending && (
          <DialogContent>
            <DialogTitle>
              确认{actions[pending.action]} · {pending.user.nickname}
            </DialogTitle>
            <DialogDescription>
              {pending.user.email}
              <br />
              {
                {
                  mute: "禁言后无法发布评论或回复。",
                  unmute: "恢复评论与回复权限，封号状态不变。",
                  ban: "将禁止登录并拦截已登录会话的后续请求。",
                  unban: "恢复登录权限，禁言状态不变。",
                }[pending.action]
              }
            </DialogDescription>
            {mutation.isError && <p role="alert">{mutation.error.message}</p>}
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => confirm(undefined)}
              >
                取消
              </Button>
              <Button
                disabled={mutation.isPending}
                onClick={() =>
                  mutation.mutate({
                    userId: pending.user.userId,
                    action: pending.action,
                  })
                }
              >
                确认{actions[pending.action]}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
