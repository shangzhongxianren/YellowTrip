import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { create } from "zustand";
import {
  LayoutDashboard,
  FileText,
  Users,
  MapPin,
  PanelLeft,
  Plus,
  Film,
  ArrowRight,
  LogOut,
  NotebookPen,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Article, authors, seeds, cover, kind, type Post } from "./Article";
import { Editor } from "./Editor";
import { Recharge } from "./Recharge";
import { Wallet } from "lucide-react";
import { Management } from "./Management";
import { useDirectory } from "./directory";
import { Store } from "lucide-react";
import { Dashboard } from "./Dashboard";
import { Login } from "./Login";
import "./style.css";

const pages = [
  "数据概览",
  "文章管理",
  "新建文章",
  "用户管理",
  "地区管理",
  "商户充值",
  "商户管理",
];
const icons = [
  LayoutDashboard,
  FileText,
  NotebookPen,
  Users,
  MapPin,
  Wallet,
  Store,
];
const routes = [
  "overview",
  "articles",
  "new",
  "users",
  "regions",
  "recharge",
  "merchants",
];
function readRoute() {
  const [route, id, origin] = location.hash.slice(1).split("/");
  const i = Number(id) - 1;
  const index = Number.isInteger(i) && i >= 0 ? i : 0;
  return {
    login: route === "login",
    page:
      route === "edit"
        ? 1
        : route === "article"
          ? Math.max(0, routes.indexOf(origin || "articles"))
          : Math.max(0, routes.indexOf(route)),
    detail: route === "article" || route === "edit" ? index : null,
    editing: route === "edit",
    shop:
      route === "recharge" && index < useDirectory.getState().shops.length
        ? index
        : 0,
  };
}
const useUI = create<{
  collapsed: boolean;
  toggle: () => void;
}>((set) => ({
  collapsed: false,
  toggle: () => set((s) => ({ collapsed: !s.collapsed })),
}));
const queryClient = new QueryClient();
function App() {
  const { collapsed, toggle } = useUI();
  const [{ page, detail, shop, login, editing }, setRoute] =
    useState(readRoute);
  const [posts, setPosts] = useState(seeds);
  const [tab, setTab] = useState("全部");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const sync = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function setDetail(i: number) {
    location.hash = "article/" + (i + 1) + "/" + routes[page];
  }
  function save(post: Post, live: boolean) {
    const now = new Date().toLocaleString("zh-CN", { hour12: false });
    const updated = {
      ...post,
      published: post.published || (live ? now : ""),
      updated: now,
      modifiedAt: Date.now(),
    };
    const i = detail ?? posts.length;
    setPosts((prev) =>
      detail === null
        ? [...prev, updated]
        : prev.map((p, j) => (i === j ? updated : p)),
    );
    setTab("全部");
    setFilter("");
    location.hash = "article/" + (i + 1);
  }
  const { shops } = useDirectory();
  function navigate(n: number) {
    setFilter("");
    location.hash = routes[n];
  }
  function session(show: boolean) {
    setFilter("");
    location.hash = show ? "login" : "overview";
  }
  if (login) return <Login enter={() => session(false)} />;
  const current = detail === null ? undefined : posts[detail];
  const rows = posts
    .map((_, i) => i)
    .filter((i) =>
      page === 0
        ? !!posts[i].published
        : (tab === "全部" || (tab === "已发布") === !!posts[i].published) &&
          (posts[i].title + (shops[posts[i].shop]?.name ?? "")).includes(
            filter.trim(),
          ),
    );
  const users = authors.filter((a) => a.includes(filter.trim()));
  return (
    <div className="flex min-h-screen">
      <aside className={collapsed ? "compact" : ""}>
        <div className="brand">
          <img width="35" src="/yellow-trip.svg" />
          <b>Yellow Trip</b>
        </div>
        <nav>
          {[0, 1, 2, 6, 5, 3, 4].map((i) => {
            const p = pages[i];
            const Icon = icons[i];
            return (
              <div key={p}>
                {[0, 1, 6, 3].includes(i) && (
                  <small>
                    {i === 0
                      ? "工作台"
                      : i === 1
                        ? "内容运营"
                        : i === 6
                          ? "商户运营"
                          : "平台管理"}
                  </small>
                )}
                <button
                  title={p}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <Icon size={18} />
                  <span>{p}</span>
                </button>
              </div>
            );
          })}
        </nav>
        <button
          className="mt-auto"
          onClick={() => session(true)}
          title="退出登录"
        >
          <LogOut size={18} />
          <span>退出登录</span>
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <header>
          <Button
            size="icon"
            variant="ghost"
            className="hidden md:inline-flex"
            onClick={toggle}
            aria-label="切换侧栏"
          >
            <PanelLeft />
          </Button>
          <span className="hidden border-l pl-5 text-gray-500 md:inline">
            管理后台
          </span>
          <ChevronRight size={14} className="hidden text-gray-400 md:block" />
          {editing ? "编辑文章" : detail !== null ? "文章详情" : pages[page]}
          <div className="ml-auto flex items-center gap-3">
            <small className="rounded-md bg-gray-100 px-2 py-1">演示模式</small>

            <button
              className="flex items-center gap-2 border-l pl-4"
              onClick={() => session(true)}
              title="切换账号，预览登录页"
            >
              <b className="grid size-8 place-items-center rounded-full bg-yellow-200">
                管
              </b>
              <span className="hidden sm:inline">管理员</span>
            </button>
          </div>
        </header>
        <main className="mx-auto grid max-w-[1600px] gap-5 p-4 md:p-7">
          {detail !== null && !current ? (
            <Card>
              文章不存在或本次演示已刷新。
              <Button onClick={() => navigate(1)}>返回文章管理</Button>
            </Card>
          ) : editing || page === 2 ? (
            <Editor
              key={detail ?? "new"}
              post={current}
              save={save}
              back={() => navigate(1)}
            />
          ) : current && detail !== null ? (
            <Article
              key={detail}
              index={detail}
              post={current}
              back={() => (location.hash = routes[page])}
              publish={() => save(current, true)}
            />
          ) : page === 6 || page === 4 ? (
            <Management key={page} merchant={page === 6} />
          ) : page === 5 ? (
            <Recharge
              key={shop}
              shop={shop}
              choose={(i) => (location.hash = "recharge/" + (i + 1))}
            />
          ) : (
            <>
              {page === 0 ? (
                <Dashboard factor={1} />
              ) : (
                <div className="flex items-center justify-between">
                  <h1>{pages[page]}</h1>
                  {page === 1 && (
                    <Button onClick={() => navigate(2)}>
                      <Plus />
                      新建文章
                    </Button>
                  )}
                </div>
              )}
              <Card className="overflow-hidden !p-0">
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <h2 className="shrink-0">
                    {
                      [
                        "最新文章",
                        "全部文章",
                        "新建文章",
                        "用户列表",
                        "开放地区",
                      ][page]
                    }
                  </h2>
                  {page === 0 ? (
                    <Button variant="ghost" onClick={() => navigate(1)}>
                      查看全部
                      <ArrowRight />
                    </Button>
                  ) : (
                    <Input
                      className="max-w-60"
                      placeholder={page === 3 ? "搜索昵称" : "搜索文章或商户"}
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  )}
                </div>
                {page === 1 && (
                  <div className="flex gap-2 px-5 pb-4">
                    {["全部", "已发布", "草稿"].map((v) => (
                      <Button
                        size="sm"
                        key={v}
                        variant={v === tab ? "default" : "ghost"}
                        onClick={() => setTab(v)}
                      >
                        {v}{" "}
                        {
                          posts.filter(
                            (p) =>
                              v === "全部" ||
                              (v === "已发布") === !!p.published,
                          ).length
                        }
                      </Button>
                    ))}
                  </div>
                )}
                <div className="overflow-x-auto">
                  {page === 3 ? (
                    <table>
                      <thead>
                        <tr>
                          <th>昵称</th>
                          <th>用户编号</th>
                          <th>账号类型</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u}>
                            <td>{u}</td>
                            <td>U{1001 + authors.indexOf(u)}</td>
                            <td>普通用户</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          {[
                            "文章标题",
                            "发布人",
                            "更新时间",
                            "状态",
                            "操作",
                          ].map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows
                          .sort(
                            (a, b) =>
                              (posts[b].modifiedAt ?? 0) -
                              (posts[a].modifiedAt ?? 0),
                          )
                          .map((i) => {
                            const p = posts[i],
                              media = p.blocks.find((b) => b.type !== "text");
                            return (
                              <tr key={i}>
                                <td>
                                  <button
                                    className="flex items-center gap-3 font-medium"
                                    onClick={() => setDetail(i)}
                                  >
                                    <div
                                      className="grid size-10 place-items-center rounded-md"
                                      style={cover(media)}
                                    >
                                      {media?.type === "video" && (
                                        <Film size={16} />
                                      )}
                                    </div>
                                    <span className="max-w-72 truncate text-left">
                                      {p.title}
                                      <small className="block mt-0.5">
                                        {kind(p)}
                                      </small>
                                    </span>
                                  </button>
                                </td>
                                <td>管理员</td>
                                <td>{p.updated}</td>
                                <td>
                                  <span
                                    className={
                                      "badge " +
                                      (p.published
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-amber-50 text-amber-700")
                                    }
                                  >
                                    {p.published ? "已发布" : "草稿"}
                                  </span>
                                </td>
                                <td>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDetail(i)}
                                  >
                                    查看
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      (location.hash = "edit/" + (i + 1))
                                    }
                                  >
                                    编辑
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  )}
                  {!(page === 3 ? users : rows).length && (
                    <p className="p-10 text-center text-gray-500">
                      {filter ? "没有匹配的结果" : "暂无文章"}
                    </p>
                  )}
                </div>
              </Card>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
);
