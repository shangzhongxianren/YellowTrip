import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { adminAbility, type Resource } from "@yellow-trip/contract/permissions";
import { businessError } from "@yellow-trip/contract/schemas";
import { PageSkeleton } from "./ListSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { useQuery, QueryClientProvider } from "@tanstack/react-query";
import { create } from "zustand";
import {
  Languages,
  ShieldCheck,
  GalleryVertical,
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
import { Article, Publisher, cover, kind, type Post } from "./Article";
import { VideoAsset } from "./VideoSettings";
import { UploadPanel } from "./UploadPanel";
import { currentTask, discard } from "./videoQueue";
import { Editor } from "./Editor";
import { Recharge, useLedger } from "./Recharge";
import { Wallet } from "lucide-react";
import { UsersPage } from "./Users";
import { PlacesPage } from "./Places";
import { Management } from "./Management";
import { useDirectory } from "./directory";
import { Store } from "lucide-react";
import { Dashboard } from "./Dashboard";
import {
  queryClient,
  restore,
  logout,
  useSession,
  saveArticle,
  loadAdmin,
} from "./api";
import { Login } from "./Login";
import { LaunchAdPage } from "./LaunchAdPage";
import { NavigationPage } from "./NavigationPage";
import { PanelsTopLeft, LayoutGrid } from "lucide-react";
import { LanguagesPage } from "./Languages";
import { StaffPage, roles } from "./Staff";
import { Account, StorePage } from "./StorePage";
import { MessageCircle } from "lucide-react";
import { ChatDesk, useDesk } from "./ChatDesk";
import "./style.css";

const pages = [
  "数据概览",
  "文章管理",
  "新建文章",
  "用户管理",
  "地区管理",
  "商户充值",
  "商户管理",
  "管理员管理",
  "语言管理",
  "专栏管理",
  "金刚区",
  "店铺装修",
  "在线咨询",
  "广告管理",
];
const icons = [
  LayoutDashboard,
  FileText,
  NotebookPen,
  Users,
  MapPin,
  Wallet,
  Store,
  ShieldCheck,
  Languages,
  PanelsTopLeft,
  LayoutGrid,
  Store,
  MessageCircle,
  GalleryVertical,
];
const paths = [
  "/overview",
  "/articles",
  "/new",
  "/users",
  "/regions",
  "/recharge",
  "/merchants",
  "/staff",
  "/languages",
  "/channels",
  "/shortcuts",
  "/stores",
  "/chats",
  "/launch-ad",
] as const;
const pageResources: Record<(typeof paths)[number], Resource> = {
  "/overview": "Dashboard",
  "/articles": "Article",
  "/new": "Article",
  "/users": "User",
  "/regions": "Region",
  "/recharge": "Billing",
  "/merchants": "Merchant",
  "/staff": "Staff",
  "/languages": "Language",
  "/channels": "Navigation",
  "/shortcuts": "Navigation",
  "/stores": "Store",
  "/chats": "Chat",
  "/launch-ad": "Navigation",
};
const root = createRootRoute({
  component: App,
  notFoundComponent: () => <Navigate to="/overview" replace />,
});
const listRoutes = paths.map((path, i) =>
  createRoute({
    getParentRoute: () => root,
    path,
    component: () => <Console requested={i} />,
  }),
);
const article = createRoute({
  getParentRoute: () => root,
  path: "/articles/$postId",
  component: () => (
    <Console requested={1} postId={article.useParams().postId} />
  ),
});
const editArticle = createRoute({
  getParentRoute: () => root,
  path: "/articles/$postId/edit",
  component: () => (
    <Console
      requested={1}
      postId={editArticle.useParams().postId}
      editRequested
    />
  ),
});
const configure = createRoute({
  getParentRoute: () => root,
  path: "/stores/$shopId",
  component: () => (
    <Console requested={11} shopId={configure.useParams().shopId} />
  ),
});
const wallet = createRoute({
  getParentRoute: () => root,
  path: "/recharge/$shopId",
  component: () => <Console requested={5} shopId={wallet.useParams().shopId} />,
});
const index = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: () => <Navigate to="/overview" replace />,
});
const loginRoute = createRoute({
  getParentRoute: () => root,
  path: "/login",
  component: () => <Navigate to="/overview" replace />,
});
const legacy = createRoute({
  getParentRoute: () => root,
  path: "/legacy/$kind/$number",
  component: () => {
    const { kind, number } = legacy.useParams();
    if (kind !== "recharge") return <Navigate to="/articles" replace />;
    return <Console requested={5} legacyIndex={Number(number) - 1} />;
  },
});
const hash = location.hash.slice(1);
if (paths.some((p) => p === "/" + hash) || hash === "login")
  history.replaceState(null, "", "/" + hash);
const old = /^(article|edit|recharge)\/(\d+)/.exec(hash);
if (old) history.replaceState(null, "", "/legacy/" + old[1] + "/" + old[2]);
const router = createRouter({
  routeTree: root.addChildren([
    index,
    loginRoute,
    ...listRoutes,
    article,
    editArticle,
    wallet,
    configure,
    legacy,
  ]),
  scrollRestoration: true,
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
const useUI = create<{
  collapsed: boolean;
  toggle: () => void;
}>((set) => ({
  collapsed: false,
  toggle: () => set((s) => ({ collapsed: !s.collapsed })),
}));

useSession.subscribe((state, previous) => {
  if (state.permissionRevision !== previous.permissionRevision)
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
});
function App() {
  const { session, restoring, retryRestore, error } = useSession();
  if (restoring) return <Outlet />;
  if (retryRestore)
    return (
      <main role="alert" className="grid gap-4 place-content-center h-screen">
        <h1>暂时无法恢复登录</h1>
        <p>{error}</p>
        <Button onClick={() => void restore()}>重试</Button>
        <Button variant="outline" onClick={logout}>
          退出登录
        </Button>
      </main>
    );
  if (!session)
    return (
      <Login
        enter={() => {
          if (location.pathname === "/login")
            void router.navigate({ to: "/overview", replace: true });
        }}
      />
    );
  return <Outlet key={session.userId} />;
}
function Console({
  requested,
  postId,
  shopId,
  legacyIndex,
  editRequested = false,
}: {
  requested: number;
  postId?: string;
  shopId?: string;
  legacyIndex?: number;
  editRequested?: boolean;
}) {
  const { collapsed, toggle } = useUI();
  const snapshot = useQuery({
    queryKey: ["admin", useSession.getState().session?.userId],
    queryFn: loadAdmin,
    refetchInterval: (q) =>
      q.state.data?.articles.some((a) => a.publishPending) ? 8000 : false,
    enabled: !!useSession.getState().session,
    staleTime: 15000,
    retry: 1,
    refetchOnWindowFocus: "always",
  });
  const data = snapshot.data;
  const ability = adminAbility(data?.operator.role);
  const page = requested;
  const canWrite = ability.can("write", "Article");
  const editing = editRequested && canWrite;
  const desk = useDesk(
    data?.identity?.userId,
    ability.can("read", "Chat"),
    data?.operator.shopId,
  );
  const unread = desk.data?.threads.reduce((n, t) => n + t.unread, 0) ?? 0;
  const visible = [0, 12, 1, 2, 9, 10, 13, 6, 11, 5, 3, 7, 4, 8].filter((i) =>
    ability.can(i === 2 ? "write" : "read", pageResources[paths[i]]),
  );
  useLayoutEffect(() => {
    if (!data) return;
    useDirectory.setState({ shops: data.shops });
    useLedger.setState({
      entries: data.receipts.map((r) => ({
        ...r,
        shop: data.shops.findIndex((s) => s.id === r.shopId),
        amount: r.amountMinor / 100,
        after: r.afterMinor / 100,
        time: new Date(r.createdAt).toLocaleString("zh-CN"),
        date: new Date(r.createdAt).toDateString(),
      })),
    });
  }, [data]);
  const posts: Post[] = (data?.articles ?? []).map((a) => ({
    ...a,
    shop: data!.shops.findIndex((s) => s.id === a.shopId),
    published: a.publishedAt
      ? new Date(a.publishedAt).toLocaleString("zh-CN")
      : "",
    updated: new Date(a.updatedAt).toLocaleString("zh-CN"),
    modifiedAt: Date.parse(a.updatedAt),
  }));
  const [tab, setTab] = useState("全部");
  const [filter, setFilter] = useState("");
  const current = posts.find((p) => p.id === postId);
  const shop = shopId
    ? (data?.shops.findIndex((s) => s.id === shopId) ?? -1)
    : requested === 5
      ? (legacyIndex ?? 0)
      : 0;
  function setDetail(postId: string) {
    void router.navigate({ to: "/articles/$postId", params: { postId } });
  }
  function edit(postId: string) {
    void router.navigate({ to: "/articles/$postId/edit", params: { postId } });
  }
  function recharge(i: number) {
    const shopId = data?.shops[i]?.id;
    if (shopId)
      void router.navigate({ to: "/recharge/$shopId", params: { shopId } });
  }
  async function save(post: Post, live: boolean) {
    const id = post.id ?? crypto.randomUUID();
    try {
      await saveArticle({
        ...post,
        id,
        publish: live || !!post.published,
        shopId: shops[post.shop]?.id ?? null,
        lat: post.lat ?? null,
        lng: post.lng ?? null,
        weight: post.weight ?? 0,
      });
      const task = currentTask(post.id ?? "new");
      if (task?.block) discard(task);
      await snapshot.refetch({ throwOnError: true });
      void router.navigate({ to: "/articles/$postId", params: { postId: id } });
    } catch (e) {
      window.alert(
        e instanceof Error ? e.message : businessError("UNAVAILABLE"),
      );
    }
  }
  const { shops } = useDirectory();
  function navigate(n: number) {
    setFilter("");
    void router.navigate({ to: paths[n] });
  }
  function signOut() {
    logout();
    void router.navigate({ to: "/login", replace: true });
  }
  if (snapshot.isError && !data)
    return (
      <main role="alert" className="grid gap-4 place-content-center h-screen">
        {snapshot.error.message}
        <Button onClick={() => snapshot.refetch()}>重试</Button>
        <Button onClick={logout}>退出</Button>
      </main>
    );

  if (data && (!visible.includes(page) || (editRequested && !canWrite)))
    return <Navigate to={paths[visible[0]]} replace />;
  if (data && page === 11 && !shopId) {
    if (data.operator.role !== "merchant")
      return <Navigate to="/merchants" replace />;
    if (data.operator.shopId)
      return (
        <Navigate
          to="/stores/$shopId"
          params={{ shopId: data.operator.shopId }}
          replace
        />
      );
  }
  const stateOf = (p: Post) =>
    p.published ? "已发布" : p.publishPending ? "待发布" : "草稿";
  const rows = posts
    .map((_, i) => i)
    .filter((i) =>
      page === 0
        ? !!posts[i].published
        : (tab === "全部" || tab === stateOf(posts[i])) &&
          (
            (posts[i].topics ?? []).map((t) => "#" + t).join(" ") +
            " " +
            posts[i].title +
            " " +
            posts[i].id +
            " " +
            (shops[posts[i].shop]?.name ?? "")
          ).includes(filter.trim()),
    );

  return (
    <div className="flex min-h-screen">
      {data && canWrite && (
        <UploadPanel
          open={(target) =>
            target === "new"
              ? navigate(2)
              : target === "midroll" || target === "launch"
                ? navigate(13)
                : edit(target)
          }
        />
      )}
      <aside className={collapsed ? "compact" : ""}>
        <div className="brand">
          <img alt="" width="35" src="/yellow-trip.svg" />
          <b>Yellow Trip</b>
        </div>
        <nav>
          {!data
            ? [1, 4, 2, 4].map((n, group) => (
                <div key={group} aria-hidden="true">
                  <small>
                    <Skeleton className="h-[18px] w-12" />
                  </small>
                  {Array.from({ length: n }, (_, i) => (
                    <div
                      key={i}
                      className="my-1 flex h-[45px] items-center justify-center gap-[13px] md:justify-start md:px-[15px]"
                    >
                      <Skeleton className="size-[18px] shrink-0" />
                      <Skeleton className="hidden h-3 w-16 md:block" />
                    </div>
                  ))}
                </div>
              ))
            : visible
                .filter((i) => i !== 11 || data.operator.role === "merchant")
                .map((i) => {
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
                        aria-label={p}
                        aria-current={
                          page === i || (page === 11 && i === 6)
                            ? "page"
                            : undefined
                        }
                        onClick={() => navigate(i)}
                      >
                        <Icon size={18} />
                        <span>{p}</span>
                        {i === 12 && unread > 0 && (
                          <b className="rounded-full bg-red-500 text-white px-2 text-xs">
                            {unread}
                          </b>
                        )}
                      </button>
                    </div>
                  );
                })}
        </nav>
        <button
          disabled={!data}
          className="mt-auto"
          onClick={signOut}
          title="退出登录"
        >
          <LogOut size={18} />
          <span>退出登录</span>
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="topbar">
          <Button
            size="icon"
            variant="ghost"
            className="hidden md:inline-flex"
            onClick={toggle}
            aria-label="切换侧栏"
            aria-expanded={!collapsed}
          >
            <PanelLeft />
          </Button>
          <span className="hidden border-l pl-5 text-gray-500 md:inline">
            管理后台
          </span>
          <ChevronRight size={14} className="hidden text-gray-400 md:block" />
          {editing ? "编辑文章" : postId ? "文章详情" : pages[page]}
          {!data ? (
            <div className="ml-auto flex items-center gap-3">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="hidden sm:block h-4 w-16" />
            </div>
          ) : (
            <div className="ml-auto flex items-center gap-3">
              <small className="rounded-md bg-gray-100 px-2 py-1">
                {roles[data.operator.role]}
              </small>

              <Account data={data} editable={ability.can("write", "Self")} />
            </div>
          )}
        </header>
        <main className="workspace mx-auto grid max-w-[1600px] gap-5">
          {!data || data.shops !== shops ? (
            <PageSkeleton
              columns={
                [7, 9, 10].includes(requested)
                  ? 4
                  : requested === 3 || requested === 4
                    ? 5
                    : 6
              }
              overview={requested === 0}
              articles={requested === 1 && !postId}
              detail={!!postId || requested === 2}
            />
          ) : !!postId && !current ? (
            <Card>
              文章不存在。
              <Button onClick={() => navigate(1)}>返回文章管理</Button>
            </Card>
          ) : editing || page === 2 ? (
            <Editor
              publisher={{
                name: data.identity?.nickname ?? data.operator.name,
                avatar: data.identity?.avatarUrl,
              }}
              suggestions={[
                ...new Set(data.articles.flatMap((a) => a.topics ?? [])),
              ]}
              key={postId ?? "new"}
              post={current}
              save={save}
              back={() => navigate(1)}
            />
          ) : current && !!postId ? (
            <Article
              key={postId}
              edit={() => edit(postId)}
              recharge={recharge}
              post={current}
              back={() => navigate(1)}
              publish={canWrite ? () => save(current, true) : undefined}
            />
          ) : page === 13 ? (
            <LaunchAdPage shops={data.shops} />
          ) : page === 11 ? (
            <StorePage id={shopId} />
          ) : page === 9 || page === 10 ? (
            <NavigationPage
              key={page}
              shortcut={page === 10}
              articles={data.articles}
              shops={data.shops}
            />
          ) : page === 8 ? (
            <LanguagesPage writable={ability.can("write", "Language")} />
          ) : page === 7 ? (
            <StaffPage
              shops={data.shops}
              manage={ability.can("write", "Staff")}
            />
          ) : page === 12 ? (
            <ChatDesk
              key={data.operator.shopId ?? data.operator.role}
              threads={desk.data?.threads}
              error={desk.isError}
            />
          ) : page === 3 ? (
            <UsersPage />
          ) : page === 4 ? (
            <PlacesPage />
          ) : page === 6 ? (
            <Management
              configure={(id) =>
                void router.navigate({
                  to: "/stores/$shopId",
                  params: { shopId: id },
                })
              }
              onRecharge={recharge}
            />
          ) : page === 5 && !shops[shop] ? (
            <Card>
              暂无对应商户<Button onClick={() => navigate(6)}>管理商户</Button>
            </Card>
          ) : page === 5 ? (
            <Recharge data={data} key={shop} shop={shop} choose={recharge} />
          ) : (
            <>
              {page === 0 ? (
                <Dashboard dataSet={data} />
              ) : (
                <div className="flex items-center justify-between">
                  <h1>{pages[page]}</h1>
                  {page === 1 && canWrite && (
                    <Button onClick={() => navigate(2)}>
                      <Plus />
                      新建文章
                    </Button>
                  )}
                </div>
              )}
              <Card className="overflow-hidden !p-0 gap-0">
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
                      placeholder="搜索文章、ID、话题或商户"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  )}
                </div>
                {page === 1 && (
                  <div className="flex flex-wrap gap-2 px-5 pb-4">
                    {["全部", "已发布", "待发布", "草稿"].map((v) => (
                      <Button
                        size="sm"
                        key={v}
                        variant={v === tab ? "default" : "ghost"}
                        onClick={() => setTab(v)}
                      >
                        {v}{" "}
                        {
                          posts.filter((p) => v === "全部" || v === stateOf(p))
                            .length
                        }
                      </Button>
                    ))}
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="article-table">
                    <thead>
                      <tr>
                        {[
                          "文章标题",
                          "推荐基准分",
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
                        .slice(0, page === 0 ? 6 : undefined)
                        .map((i) => {
                          const p = posts[i],
                            media = p.blocks.find((b) => b.type !== "text");
                          return (
                            <tr key={p.id}>
                              <td>
                                <button
                                  className="flex items-center gap-3 font-medium"
                                  onClick={() => setDetail(p.id!)}
                                >
                                  <div
                                    className="grid size-12 place-items-center rounded-md"
                                    style={cover(media)}
                                  >
                                    {media?.type === "video" && (
                                      <Film
                                        size={16}
                                        className="text-white bg-black/50 rounded-sm"
                                      />
                                    )}
                                  </div>
                                  <span className="max-w-72 truncate text-left">
                                    {p.title}
                                    <small className="block mt-0.5">
                                      {kind(p)} · {p.id}
                                    </small>
                                  </span>
                                </button>
                              </td>
                              <td title="无定位、无偏好的城市分">
                                {p.published ? p.score?.toFixed(2) : "—"}
                              </td>
                              <td>
                                <Publisher
                                  name={p.author || "管理员"}
                                  avatar={p.authorAvatarUrl}
                                />
                              </td>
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
                                  {stateOf(p)}
                                </span>
                                {p.publishPending &&
                                  canWrite &&
                                  p.blocks
                                    .filter(
                                      (b) =>
                                        b.type === "video" &&
                                        b.value.endsWith(".m3u8"),
                                    )
                                    .map((b, i) => (
                                      <VideoAsset
                                        key={i}
                                        compact
                                        url={b.value}
                                      />
                                    ))}
                              </td>
                              <td>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDetail(p.id!)}
                                >
                                  查看
                                </Button>
                                {canWrite && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => edit(p.id!)}
                                  >
                                    编辑
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  {!rows.length && (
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
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
