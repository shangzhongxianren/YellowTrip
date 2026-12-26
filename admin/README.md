# Yellow Trip 管理后台开发指南

管理后台连接测试 Worker。登录后由后端核验管理员身份，普通 App 账号无权进入。测试环境的写操作会持久保存。

## 测试发布

所有部署走 [GitHub Actions](../.github/workflows/dev.yml)。推送 dev 后，admin 或 contract 等公共依赖变化都会重新构建共享契约，执行后台 TypeScript 检查和 Vite 构建，将 admin/dist 上传到独立的 Cloudflare Pages 测试项目。关闭 Pages 自带的 Git 自动构建。建议用 Cloudflare Access 限制访问。所需变量与令牌见 [CI 发布手册](../ci/README.md)。

## 启动与验证

从仓库根目录执行以下命令。首次安装和契约变更后先构建共享包。

```sh
pnpm install --frozen-lockfile
pnpm -C contract run build
cd admin
pnpm run dev
```

打开 Vite 输出的地址，默认是 [数据概览](http://127.0.0.1:5173/) 和 [登录页](http://127.0.0.1:5173/#login)。在 admin 目录执行 `pnpm run build` 可检查 TypeScript 并生成 dist。

- 概览可切换近 7、14、30 天和趋势指标。统计来自后台接口。
- [文章管理](http://127.0.0.1:5173/#articles)支持管理员[新建文章](http://127.0.0.1:5173/#new)、保存草稿和直接发布。可打开[图文混排详情](http://127.0.0.1:5173/#article/1)或[视频文章](http://127.0.0.1:5173/#article/4)查看内容、编辑和关联商户。现阶段无文章审核流程，用户发文留待后续版本。
- 从文章关联商户或侧栏进入[管理员手动充值](http://127.0.0.1:5173/#recharge)。选择商户和金额，填写模拟收款凭证号（如 DEMO-001），核对前后余额后确认。单笔 100–10,000 元整，同一商户每日限 20,000 元。重复凭证不能再次入账。
- 文章、商户和流水保存在 Supabase PostgreSQL，媒体由后端验证并写入 Cloudflare R2，通过 CDN 公开读取，包括已上传的草稿素材。请勿上传敏感文件。充值由管理员手工核对凭证，系统未接支付渠道。
- [用户管理](http://127.0.0.1:5173/users)支持按昵称、邮箱与用户 ID 分页搜索。动态分为点赞、收藏、已发布文章和评论。禁言或封号需要确认，且可分别解除。进入[地区管理](http://127.0.0.1:5173/#regions)维护国家、城市、地区。进入[商户管理](http://127.0.0.1:5173/#merchants)新增、编辑、停用和查询商户，或进入对应充值流水。
- 图文编辑器支持分别添加文字、图片和视频。图片支持多选与拖放。发布设置可粘贴 Google 地图分享链接，或按地区与地点生成搜索链接。
- 登录支持邮箱验证码和 Google。Google 回调依赖原页面的会话存储，请从测试站主域名发起。错误按契约业务码显示中文或英文。

## 代码与状态管理

| 模块 | 开发约定 |
| --- | --- |
| [应用入口](./src/main.tsx) | React + TypeScript + Vite。Zustand 管理当前页面、侧栏折叠等跨组件状态。表单输入和弹窗放在组件内部。 |
| [基础组件](./src/components/ui/) | 使用 shadcn/ui 和 Tailwind CSS。复用 Button、Input、Card、Dialog。品牌主色为 `#FDD803`，配深色文字。 |
| [数据概览](./src/Dashboard.tsx) | 使用 Recharts。接入统计接口后将周期和指标纳入查询键。 |
| [请求层](./src/api.ts) | TanStack React Query 负责异步请求和缓存，openapi-fetch 负责 HTTP 调用。服务端结果避免再复制到 Zustand。 |
| [登录页](./src/Login.tsx) | 管理后台提供邮箱验证码登录和 Google 快速登录。 |

## 列表加载规范

- 所有列表首次请求、搜索或翻页没有缓存数据时，使用 [Skeleton](./src/components/ui/skeleton.tsx) 和 [ListSkeleton](./src/ListSkeleton.tsx)。表格保留表头、筛选条件和操作区，骨架行与实际列数对齐。用户动态按内容行占位。
- React Query 使用 `isPending` 判断首次等待。后台刷新已有数据时保留原列表，避免闪屏。请求成功且结果为空才展示空状态，失败时显示错误和重试入口。加载时不显示虚假的零条记录。
- 表格设置 `aria-busy`，占位元素不参与键盘操作和屏幕阅读。使用 `motion-safe:animate-pulse` 尊重减少动态效果设置。提交按钮独立显示操作状态。

## 通过 contract 与 backend 交互

1. 在 [contract](../contract/README.md) 定义 Zod Schema 和 Hono 路由，声明参数、权限、成功及错误响应。构建生成 OpenAPI 和路径类型，禁止手改生成物。
2. [backend](../backend/) 注册同一份路由，校验请求、管理员身份与区域权限。管理接口通过 Hono 连接 Supabase。
3. Admin 通过 `workspace:*` 引入共享包。从 `@yellow-trip/contract/public` 导入 paths 类型，从 `@yellow-trip/contract/schemas` 引入校验器。管理专用的 `/admin` 类型入口尚待生成和导出。页面不重复定义 DTO，不引入服务端路由实现。
4. 在 `admin/.env.local` 用 `VITE_API_ORIGIN` 指定 API 源站，不含 `/api/v1`。所有请求共用该地址。
5. 读取使用 `useQuery` 并透传 signal。写入使用 `useMutation`，提交期间禁用按钮，成功后刷新相关列表、详情与计数。按契约解析错误，保留 requestId 便于排查。版本冲突时保留草稿并提示重新加载。

## 正式登录接入

- **邮箱验证码**复用公共契约 `POST /api/v1/auth/code`，传入 `{ channel: "email", address }`。根据 retryAfter 控制重发，再通过 `POST /api/v1/auth/verify` 提交 challengeId 和六位验证码。注册 ticket 不能作为管理会话。
- **Google 快速登录**使用 PKCE 和后端凭证交换接口。由后端验证凭证、匹配获授权的管理账号并建立会话。客户端不保存 Google 客户端密钥。
- 同一标签页刷新时从 `sessionStorage` 恢复短期访问凭据，按 API 源站隔离，只保存用户 ID、访问令牌和过期时间。使用 `/api/v1/auth/me` 重新校验身份与权限，再恢复当前路由。退出、过期或权限失效时清除凭据。不保存刷新令牌。
- 两种登录均须通过后端管理员权限检查。恢复会话期间暂缓加载受保护页面。401 时清理会话并返回登录页，403 时显示权限不足。退出或切换账号时取消旧请求并清空私有缓存。

恢复会话遇到网络错误或服务暂时不可用时，保留未过期的凭据并显示重试入口。单项操作返回 403 时重新获取权限，后台入口权限被撤销时退出。关闭标签页或访问令牌到期后需要重新登录。

## 后台权限

菜单、受保护路由和操作按钮共用 [CASL 权限规则](../contract/src/permissions.ts)。角色来自服务端返回的 operator。审核人员只读文章，管理员可管理文章、商户、充值、地区及用户，超级管理员还能维护后台人员。没有权限的菜单和操作不渲染，访问受限地址时跳转到首个可用页面。接口独立校验权限。

## 路由和地区

使用 TanStack Router 管理路径。文章详情和编辑页用文章 ID，充值页用商户 ID。兼容旧版哈希入口。部署需将前端深链接回退到 index.html。

「地区管理」位于「管理员管理」下方，按国家、城市、区县分别管理。输入默认名称后可追加多语言译名。可见语言填逗号分隔的语言代码，留空表示全部。新增城市需要经纬度和 1 至 500 公里半径，也可以选择使用当前位置后在 Google 地图核对。自动创建「全市」地区以便立即关联文章和商户。

## 后台人员权限

在「平台管理 → 管理员管理」中填写姓名、登录邮箱并选择角色。授权后由本人使用同邮箱验证码或 Google 首次登录，系统不会自动发信。后台姓名与已有 App 昵称分开保存。改邮箱时先停用原账号，再添加新邮箱。

- 超级管理员由 BOOTSTRAP_ADMIN_EMAIL 指定，唯一且受保护。可新增人员、改名、调整角色和停用后台权限。
- 管理员可管理文章、地区、商户、充值、投放和查看用户，无人员授权权限。
- 审核人员只读查看文章和草稿。当前仍由管理员直接发布，无强制审批。
