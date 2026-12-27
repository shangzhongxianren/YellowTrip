# Yellow Trip 移动端

移动端的产品定位、功能范围和交互规则以[根目录 README 的业务需求](../README.md#业务需求)为准。业务需求变更时，先更新根目录文档。本文件记录移动端的技术选型和各依赖的用途。

## 页面性能与错误恢复

前台焦点页按 3 秒窗口采集 JS 的 requestAnimationFrame 与 Reanimated UI 线程回调，目标 JS > 50 FPS、UI > 55 FPS。slowPercent 统计间隔超过 18.4 毫秒的比例，按 60 Hz 设备计算。worstMs 记录最长间隔。UI 回调不代表 GPU 实际呈现的每一帧，Android 还需用 gfxinfo framestats 复核。复测需要包含页面切换、快速滚动和返回，分开记录首次和稳定窗口。

initial 从挂载到双帧回调估算首次绘制。responseBody 从 React Query 写入数据到主体提交后的双帧回调计时，命中旧数据记作 cachedBody。图片下载另计，视频记录 videoFirstFrame 和从点按开始的 tapToFirstFrame。

页面渲染失败后点击重试，刷新对应查询并重新挂载，不重放写操作。原生崩溃只能采集，无法通过 React 边界恢复。App 的错误和性能数据进入 [Sentry yellow-trip](https://seasplayoffical.sentry.io/projects/yellow-trip/)，按 environment 筛选。GitHub 环境 dev 使用 test，production 使用 production。两者分别配置 SENTRY_DSN 与 EXPO_PUBLIC_APP_ENV，CI 把公开上报地址映射到 EXPO_PUBLIC_SENTRY_DSN，把 github.sha 映射到 EXPO_PUBLIC_BUILD_SHA 作为 build_commit 标签，便于定位 OTA。dev 发布只接受 test。生产工作流尚未启用。缺少 DSN、环境名无效或调试模式意外指定 production 时禁用上报。不要把管理令牌写入 EXPO_PUBLIC_*。测试包可用 adb logcat -s ReactNativeJS 查看 TripPerf。发布前需核对原生错误和 JS 堆栈，按 APK 与 OTA 版本留存匹配的符号及源码映射。模拟器操作后在仓库根运行 `node app/scripts/frames.cjs Home Video Shop Product`，按当前进程汇总每个窗口，指定页面缺样或任一窗口未达标都以非零状态退出。视频处理见[转码方案](../backend/VIDEO.md)。

## 移动端 UI 开发规范

以下路径均相对 `app/`。启动屏、首页、详情页已按此规范迁入 src。开发前先查阅[组件索引](./src/components/README.md)和[设计参数](../design/tokens.json)。

### 目录与复用范围

```text
src/
├── components/
│   ├── README.md          # 公共组件索引、用法与 Props
│   └── index.tsx          # Button、IconButton 等公共组件

├── hooks/                 # 跨页面复用的 Hooks
├── helpers/               # 跨页面复用的工具函数
└── screens/
    └── Home/
        ├── index.tsx      # 页面入口，负责组合各模块
        ├── components/    # 首页专用组件
        ├── hooks/         # 首页专用 Hooks
        └── helpers/       # 首页专用工具函数
```

- 页面目录使用 PascalCase，例如 `src/screens/Home/`、`src/screens/PostDetail/`。页面私有逻辑就近放置，例如 `Home/components/ChannelTabs.tsx`、`Home/hooks/useHomeFeed.ts`、`Home/helpers/groupChannels.ts`。
- 跨页面复用时把组件、Hooks、工具函数分别提升到 `src/components/`、`src/hooks/`、`src/helpers/`。页面之间不直接引用对方的私有目录。公共模块通过参数或回调接收业务数据，不依赖具体页面。
- 所有按钮都必须封装成组件。主题色主按钮、次要按钮共用 `Button` 的不同变体，纯图标操作统一使用 `IconButton`。页面专用按钮可在本页 `components/` 组合基础组件，页面内避免重复编写 `Pressable` 样式与交互逻辑。
- 公共按钮统一处理按下、禁用、加载、防重复提交和无障碍状态，图标按钮必须提供可读的操作名称。新增、修改、迁移、重命名或删除公共组件时，**同次变更必须更新[组件索引](./src/components/README.md)**，包括用法、Props、默认值与示例。

### NativeWind 与深浅色

- 样式优先使用 NativeWind v5 的 `className`。布局、颜色、字号、间距和圆角复用设计参数。运行时测量、动画等动态值可使用 `style`，避免重复覆盖同一属性。
- 全局统一解析系统主题与用户偏好。组件使用语义颜色，如页面背景、卡片、正文、次要文字、分隔线和品牌色。通过主题变量或 `dark:` 变体同步切换，图标、输入框占位符和加载状态也要适配。
- 主按钮沿用品牌黄 `#FDD803` 与深色文字。两套主题都要检查默认、按下、选中、禁用、加载和错误状态，切换时无需重启页面。

### 多语言与公共设置

- 使用 `react-i18n` 管理界面文案。首批支持简体中文（`zh-Hans`）、繁体中文（`zh-Hant`）、日语（`ja`）、韩语（`ko`）、越南语（`vi`）和泰语（`th`）。页面、公共组件、错误提示和无障碍标签统一使用翻译键。
- 语言偏好 `languagePreference` 默认为 `system`（跟随系统）。按系统首选语言列表从前往后逐项匹配，跳过不支持的语言，命中第一项即停止。日语、韩语、越南语和泰语按语言代码匹配，忽略地区差异。
- 中文优先识别显式脚本 `Hans` 或 `Hant`。未指定脚本时，`TW`、`HK`、`MO` 匹配繁体，其余中文匹配简体。例如系统顺序为 `en-US → zh-HK → ja-JP` 时采用繁体中文。列表为空或全部不支持时，暂以简体中文兜底。
- 后续「设置 → 语言」提供「跟随系统」及上述六种语言。手动选择立即生效，重启后仍优先使用该选择，系统语言变化不覆盖它。切回「跟随系统」时立即重新匹配，并在系统语言变化或应用回到前台时刷新。
- 语言、主题等跨页面公共设置统一由 Zustand 管理，使用 `react-native-mmkv` 持久化。启动时先恢复偏好再渲染页面。只保存用户选择的偏好值，跟随系统时保存 `system`，不保存本次匹配结果。缺失或无效的语言偏好按 `system` 处理。

### 登录守卫与会话管理

- 统一使用登录守卫（Auth Guard）保护页面和操作。游客可以浏览公开首页、详情和评论。进入私信、个人收藏等需要账号的页面，或点击点赞、收藏、关注、评论、回复、拉黑等操作时，先检查登录态。路由跳转和深链入口执行相同检查，服务端仍需独立鉴权。
- 未登录时保留当前页面及滚动位置，在发起请求、修改计数或乐观更新之前拦截操作并唤起登录页。连续点击只打开一个登录流程。已登录用户直接执行操作，不能重复进入登录或注册页。首次注册资料页仅允许已验证且待注册的用户进入。
- 登录／注册层从屏幕底部向上滑入，使用 245 ms 缓出动画。关闭时向下退出，系统开启减弱动态效果时跳过位移。流程内部切换区号、验证码和资料页时不重复播放整屏入场动画。
- 使用 `react-native-safe-area-context` 处理顶部安全区。状态栏背景跟随页面主题，导航和全屏登录层各自避让一次，键盘容器不再额外预留状态栏高度。
- 登录注册表单使用 `react-native-keyboard-controller` 的 `KeyboardAwareScrollView`。输入框、错误提示和按钮一起滚动，按操作区实际高度预留空间，不另设键盘悬浮按钮。键盘动画期间保持布局稳定，避免按键盘高度切换紧凑布局或强制滚到底部。
- 首页顶部频道栏和内容区都支持左右滑动切换相邻频道。拖动时当前页与相邻页跟随手指移动，松手后按距离和速度决定翻页或回弹，选中项自动滚入可视范围。纵向滚动保持原有行为。未登录时「关注」仅展示登录提示，滑入与点击使用相同的登录检查。
- 顶部频道栏固定，频道文字按翻页进度在 16 和 19 之间缩放，黄色指示线在相邻标题中心之间移动。首页搜索框连续上滑 48 dp 后向上收起，下滑 28 dp 或回到顶部时展开，输入期间保持可见。
- 首页瀑布流的列间距、卡片纵向间距和左右边距统一为 8 dp。每组较短列的末张封面填满剩余高度，图片居中裁剪，跨组不额外留白。
- 登录成功后关闭登录流程并回到原位置。受保护页面继续跳转，点赞、收藏按原目标状态执行一次。评论、回复恢复编辑入口，不自动发布。取消登录时丢弃待办操作，不改变原业务状态。
- 使用 Zustand 的 `useAuthStore` 统一管理会话，区分恢复中、未登录、待完成注册和已登录。启动恢复期间等待结果，避免误弹登录页。只有正式会话可通过守卫，注册验证凭证不能当作登录 token。
- 登录 token 使用独立的加密 MMKV 实例持久化，按环境和账号隔离。加密密钥由 iOS Keychain 或 Android Keystore 保护，与 token 分开保存。启动时恢复并检查会话，刷新成功后替换 token。退出登录或会话确认失效时清除对应 token、Zustand 会话、待办操作和用户私有缓存。

### 尺寸、字体与小屏验收

标题、简介、正文、引用与评论统一使用 `Label` 的 `variant`，详见[App 字体与富文本](../design/README.md#app-字体与富文本)。

- 390 × 844 是设计参考尺寸。宽度优先按父容器、Flex 和可用空间分配，高度由内容撑开，图片用宽高比。底栏和输入区考虑安全区及键盘，禁止把长图高度写死为页面高度。
- 需要动态尺寸时，公共 Hook 用 `useWindowDimensions()` 跟随窗口变化，嵌套组件用实际容器宽度。统一提供紧凑、常规、大屏的尺寸与字体档位，给宽高、间距、字号和行高设合理上下限，避免整页等比缩放。
- 例如双列瀑布流的列宽为 `(容器宽度 - 左右内边距之和 - 列间距) / 2`。空间不足时优先缩小间距、允许文字换行或调整排列。按钮用最小高度和内边距适配多行，触控区域至少 44 × 44 个逻辑单位。
- 字体保留系统字号缩放，不重复乘以系统缩放系数。正文、评论和地址允许换行，只有设计明确限制行数的摘要才截断。图标和文字并排时给文字预留可收缩空间。
- 提交前至少检查 320、360、390、430 逻辑宽度，覆盖深浅色、系统大字号、长文案和键盘弹出。确认搜索栏、金刚区、卡片、消息角标与详情底栏不重叠、不溢出，最后一条评论和所有按钮可见可操作。

### 列表渲染（强制）

- 所有列表统一使用 `@legendapp/list` 的 `LegendList`，包括横向、纵向、短列表和多列瀑布流。首页频道、金刚区、推荐流、搜索结果、详情评论与回复、消息和个人动态均遵守此约定。
- 禁止使用 `FlatList`、`SectionList`、其他列表库或 `ScrollView + map` 替代。列表项使用稳定的业务 ID 作为 key，禁止用数组下标标识可变列表项。
- 详情页将正文和商家信息作为评论列表头部，展开的回复按顺序插入同一数据源，避免同方向嵌套滚动。点赞、展开等状态按业务 ID 保存，避免列表项复用时串位。

### 页面动画与个人主页（强制）

- App 自定义动画统一使用 `react-native-reanimated`。路由位移、滚动折叠、指示条和骨架明暗变化由共享值及动画样式驱动，避免逐帧更新 React 状态。系统开启减弱动态效果时跳过非必要的补间和循环动画。
- 常规详情页使用 [SlidePage](./src/components/SlidePage.tsx)。个人、商家、商品、话题和关系列表从右向左推入，返回时反向退出，动画完成后再移除页面。首页到文章保留共享封面转场，登录保留底部弹出。
- [个人主页](./src/screens/Profile.tsx) 的背景、头像、昵称、关注按钮及标签栏独立于列表，切换动态、点赞、评论时保持挂载。用 AnimatedLegendList 的滚动偏移连续折叠背景，将头像和关注按钮缩至顶部导航栏，标签栏吸顶。下拉恢复，切换时保留折叠程度，空列表也能下拉展开。
- 个人页、店铺页的整屏首次加载和个人页标签首次加载立即绘制对应骨架。动态与点赞使用双列封面及标题，评论使用头像、文本与来源文章缩略图。缓存命中时直接展示已有数据。
- 文章顶部使用紧凑作者栏。店铺采用封面叠加信息卡，单分类商品使用整行卡片，多分类保留分类栏。仅一篇关联文章时采用横向图文卡，零评论时引导前往文章。无内容的商品和自定义板块不留空位。

### 首页与详情页共享元素转场（强制）

- 从首页任一频道点击文章卡片进入详情页时，必须使用 `react-native-reanimated` 实现共享元素转场。卡片封面从原位置平滑展开到详情页首图，视频使用封面海报。详情数据未就绪时沿用卡片封面，避免闪白。
- 使用 `postId` 和封面媒体 ID 匹配两端元素，不依赖列表下标。返回时执行反向转场，收回到原卡片，保留首页频道、筛选条件和滚动位置。
- 详情页保留转场封面，返回时复用。通过 UI 线程上的平移、缩放与裁剪完成收回，避免每帧重排图片。
- 返回前核对目标卡片的业务 ID，避免动画落到被复用的列表项。仅在原卡片已不可用或系统开启减弱动态效果时使用淡入淡出。
- 验收时覆盖瀑布流左右两列、滚动分页后进入详情、点击返回和系统手势返回，确认封面衔接连续、卡片匹配正确、列表位置不跳动。

## 共享接口接入方案

当前通过共享契约和本地 Mock 运行，真实 API 环境和身份校验仍属后续规划。按 [设计稿](../design/README.md) 确认 UI，按 [共享契约](../contract/README.md) 确认字段、路由和错误码。本文只说明移动端如何消费这些定义。

### 请求分层

| 拟建位置 | 职责 |
| --- | --- |
| `src/config/environment.ts` | 读取构建参数，调用共享环境校验并解析允许访问的 API 源地址 |
| `src/api/client.ts` | 通过 `openapi-fetch` 和公共 paths 类型创建客户端，集中处理鉴权、超时、AbortSignal、响应校验和错误映射 |
| `src/api/{home,posts,comments,me}.ts` | 每个操作封装一次路径模板和参数，复用共享 Zod Schema，返回已验证的 DTO |
| `src/queries/` | 管理 React Query 的查询键、游标分页、失效刷新、乐观更新和回滚 |
| 页面与组件 | 消费 hooks，格式化价格、距离与文案。Zustand 只保存选中城市、主题、语言等本地状态 |

示意调用如下。包导出、客户端和 Schema 名称待实施，示例不会在当前原型运行。

```ts
import createClient from 'openapi-fetch'
import type { paths } from '@yellow-trip/contract/public'
import { PostDetailSchema } from '@yellow-trip/contract/schemas'

const api = createClient<paths>({ baseUrl: environment.apiOrigin })
const { data, error, response } = await api.GET('/api/v1/posts/{postId}', {
  params: { path: { postId } },
  signal,
})
if (!response.ok) throw mapApiError(response.status, error)
const post = PostDetailSchema.parse(data)
```

接口地址由受控源地址和类型化路径组成。页面只调用如 `usePost(postId)` 的业务 hooks。接入前先在 RN 真机验证请求、取消、路径编码和响应解析。若目标运行时缺少所需 Fetch 能力，通过 client 层适配，保持契约和页面调用不变。

### 环境切换

以下均为保留示例域名，不提供真实服务。拟在共享包用 Zod 枚举约束 `test | production`，以环境名查找唯一的 `apiOrigin`。正式接入时替换为实际部署域名。App 与 Admin 复用同一份映射和校验，独立选择部署环境。

| 环境名 | API 源地址示例 | 允许使用的构建 |
| --- | --- | --- |
| `test` | `https://api-test.yellowtrip.example` | 开发、内部测试 |
| `production` | `https://api.yellowtrip.example` | 经确认的内部测试、正式 |

- **构建默认值**　拟由构建配置注入 `EXPO_PUBLIC_APP_ENV`，以 `process.env.EXPO_PUBLIC_APP_ENV` 静态读取。内部构建默认 test，正式构建只允许 production，发布前检查构建类型与环境匹配。缺失或非法配置阻止请求并报告原因，不自动回退线上。公开变量仅放非敏感配置。参见 [Expo 环境变量说明](https://docs.expo.dev/guides/environment-variables/)。
- **快速切换**　仅内部构建提供「开发设置 → API 环境 → 测试 / 线上」。切线上先显示目标域名并确认，保留醒目标识。选择保存在本机，下次启动再次校验。正式构建不包含切换入口，忽略本地覆盖值。禁止手输任意 URL、从深链改域名或把测试请求自动转发到线上。
- **域名校验**　仅允许预设 HTTPS origin，拒绝用户信息、额外路径、查询串、片段和未批准端口。版本前缀只出现在契约路径。分享链接和媒体 URL 不作为 API 客户端的目标地址，不附带 API 登录凭据。

切换按以下顺序执行，达到无需修改源码或重新打包即可在内部包切换的目标。

1. 校验目标环境，暂停发起新请求。若有未完成的写操作，等待结果或提示核对，禁止跨环境自动重放。
2. 增加会话代次，取消旧查询、刷新令牌任务和长连接。所有异步回调在写入缓存或存储前检查代次，丢弃迟到结果。
3. 清除旧客户端的内存状态和待办操作，按环境和用户隔离令牌、持久化缓存、地区偏好与离线队列。登录令牌按上文会话管理规范使用独立的加密 MMKV 实例，禁止把旧令牌带入新环境。
4. 保存合法选择，重建 API 客户端和 QueryClient，重置导航与角标。在目标环境重新登录，重新读取开放城市、首页配置和数据。失败时停留在目标环境并允许重试。

### 页面数据与缓存

所有查询键以 `[env, accountId ?? 'guest']` 起始，用户或环境变化时重建作用域。以下列出业务部分。

| 页面 | 查询键与渲染规则 |
| --- | --- |
| 启动屏 | 本地资源直接显示，接口不返回插画、主题或转场参数 |
| 首页 | 读取 regions 时并行预取已有 regionId 的公开 homeConfig，确认地区有效后才展示配置并请求 feed。feed 键追加 regionId、mode、channelId、categoryId 和位置分区。切换地区或筛选后重置游标 |
| 搜索 | 键包含 regionId、规范化的关键词和搜索类型。取消过时查询，不将输入草稿提交为搜索词 |
| 商品详情 | 点击商品时并行预取详情和评价。详情按店铺 ID、商品 ID 和语言缓存，60 秒内复用，过期后先展示缓存并后台刷新，离开页面 20 分钟后可回收。冷启动未命中详情时，优先用当前账号和语言的店铺缓存作为 `placeholderData` 展示封面、价格和简介，仅正文显示骨架。摘要不写入详情缓存。评价与收藏状态按账号隔离。 |
| 详情 | 点击后立即按文章 ID、位置、账号、频道和语言查询详情，与封面转场、评论首屏加载并行。先显示卡片已有的封面、标题与首段，详情补齐图集、评分、商家与分享链接。详情接口会签发浏览凭证，禁止滑动列表时批量预取 |
| 评论 | 主列表以 postId 和 sort 区分，每个 rootId 独立分页。默认显示点赞最多的 3 条回复，按点赞数降序、ID 升序排列。在回复下方点击「展开更多回复」按游标追加下一页，每页 3 条。收起后保留首屏。回复另一个回复时传直接目标 replyToId，界面保持一级缩进 |
| 未读消息 | 登录后单独读取 unreadCount，0 隐藏，超过 99 显示 99+。退出或切换账号后清空旧值 |

使用 `useInfiniteQuery`，将 `nextCursor ?? undefined` 作为下一页参数。首屏成功且无数据时展示空态。有数据、无下一页、未加载且无错误时才显示「暂无更多」。分页失败保留已加载内容和原游标。

点赞和收藏按目标状态提交，按资源串行处理，乐观更新列表和详情，失败回滚并重新拉取。评论发送时锁定提交按钮，失败保留草稿，同一次重试复用幂等键，编辑内容后生成新键。成功用服务端 ID 去重，更新评论总数和对应回复列表。403 时刷新互动权限，拉黑后同步刷新相关列表。

## 运行与验证

[离线预览](./design/Yellow-Trip.html) · [启动屏](./design/launch.png) · [深色启动屏](./design/launch-dark.png) · [双主题四屏](./design/overview.png) · [评论弹窗](./design/composer.png)

使用 Expo SDK 54、RN 0.81.5 和 TypeScript。先在项目根目录执行以下命令。共享契约通过 pnpm workspace 链接。

```sh
pnpm install --frozen-lockfile
pnpm -C contract run build
cd app
pnpm run check
pnpm run test:mock
pnpm run web
```

| 命令（在 app 目录运行） | 用途 |
| --- | --- |
| `pnpm run contract` | 重新生成 Zod 包、OpenAPI 和 paths |
| `pnpm run prebuild:native` | 由 [app.config.ts](./app.config.ts) 和 Expo 插件生成原生工程。Windows 仅生成 Android，iOS 在 macOS 生成 |
| `pnpm run android` / `pnpm run ios` | 编译运行开发客户端，需要对应的 Android SDK、JDK 或 Xcode、CocoaPods |
| `pnpm start --dev-client` | 已装开发客户端时启动 Metro |
| `pnpm run bundle:native` | 导出两端 JS/Hermes 资源，不生成 APK 或 IPA |
| `pnpm run preview`、`pnpm run test:preview` | 依次生成 Web 离线文件和运行 Edge 交互测试、更新截图 |
| `pnpm run assets` | 设计 SVG 更新时通过本机 Edge 重新导出图标和启动屏资源 |

### 登录注册预览

- 从「我的 → 登录 / 注册」或游客点击收藏、点赞等操作进入[登录流程](./src/screens/Auth/index.tsx)。手机号按国旗对应地区校验，邮箱使用契约校验。表单通过 `@tanstack/react-form` 在失焦和提交时校验，聚焦清除错误。提交期间禁止重复请求，统一显示 [Spinner](./src/components/Spinner.tsx)。
- 邮箱验证码与 Google 通过后端接入 Supabase Auth。首次登录按需补充昵称。只有设置 `EXPO_PUBLIC_MOCK_API=1` 才启用模拟接口和测试验证码。
- [会话管理](./src/auth/store.ts) 通过 Zustand 恢复会话。原生 MMKV 密钥由 Expo SecureStore 保存，会话过期或服务端返回 401 时清理身份，目前需重新登录。
- `pnpm run preview` 后运行 `pnpm run test:auth`，使用 Edge 检查守卫、表单、协议、键盘缩小视口、重发、注册、登录恢复和退出。真机另需检查 iOS 和 Android 软键盘、验证码自动填充及系统密钥存储。新增原生依赖后重新构建开发客户端。

### 当前实现范围

- [应用入口](./src/Root.tsx) 使用 React Navigation Stack。原生冷启动先显示品牌图标，再由 [Launch](./src/screens/Launch/index.tsx) 渲染字标和深圳海湾。导航就绪即进首页，无固定等待。Web 地址加 `#launch` 后刷新可单独查看启动屏。
- [首页](./src/screens/Home/index.tsx) 使用 LegendList 分组虚拟化双列卡片，React Query 分页。通过「我的 → 外观」切换主题，城市与主题偏好使用 MMKV 持久化。宽屏 Web 的运营面板用于本地演示。
- 文章卡片和详情使用共享契约中的 `video` 区分类型。视频文章进入[全屏播放器](./src/screens/PostDetail/components/VideoArticle.tsx)，独立视频默认有声，右上角仅提供全屏按钮，左上角返回按钮从加载到播放保持同一位置和尺寸。右侧展示作者、关注、点赞、评论、收藏和转发。评论入口只保留在侧栏，左下可进店并展开两行摘要。底部进度条常驻，隐藏两端时间，触碰放大并显示拖动把柄。图文内嵌视频保留独立静音偏好。离开页面或应用进入后台暂停。评论抽屉和视频高度由同一个 Reanimated 进度控制，下拉标题栏关闭，复用图文评论列表。
- 文章评论和回复可附最多六张图片，可以只发图片。输入 @ 或点 @ 从关注列表选择，最多提及十人。店铺、商品和自定义板块评价共用图片和提及组件。服务端验证图片归属和关注关系，文章评论按幂等键去重，匿名评价不发送署名提及通知。
- 富文本中的[行内视频](./src/screens/PostDetail/components/InlineVideo.tsx)完全进入文章阅读区才自动播放，顶部作者栏和底部评论栏不计入可视高度。多条同时完整可见时播放最靠近中心的一条。滑出、离开详情或切到后台时暂停，返回后续播。
- 行内播放默认只显示右下角声音按钮，首次静音，后续沿用本机上次选择。轻点画面展开单行半透明控制栏，声音按钮位置保持固定。可点按或拖动进度条，也可进入全屏。按住进度条时轨道加粗、滑块放大，黄色时间浮标跟随滑块移动，松手后跳转播放。拖动期间保持控件可见，松手后重新计时，3 秒无操作或再次轻点画面收起。行内无暂停按钮，全屏使用系统播放器。
- [详情](./src/screens/PostDetail/index.tsx) 通过 Reanimated 对齐卡片和详情封面，支持返回按钮、系统返回及左缘手势。轮播支持图片和视频，当前示例媒体为图片。分享地址使用示例域名。
- [评论](./src/screens/PostDetail/components/Composer.tsx) 使用 npm 实际发布的 `react-native-promise-portal` 与 `react-native-keyboard-controller`。PortalProvider 托管弹窗，KeyboardStickyView 跟随软键盘。发送失败保留草稿，继续提交同一内容复用幂等键。
- [API 客户端](./src/api/client.ts) 使用生成的路径类型和 Zod，默认连接测试 Worker，可通过 `EXPO_PUBLIC_API_ORIGIN` 切换。附近推荐按需申请前台定位，坐标用于推荐与详情距离。接口错误通过共享业务码映射为中文或英文。

### Revopush

包名默认 `com.yellowtrip.app`。按 [SDK 54 接入说明](https://docs.revopush.org/intro/expo) 使用 Revopush 2.5.4 和配置插件 1.0.1，iOS 最低部署版本 15.5。原生模块需要自定义客户端，不能直接使用 Expo Go。

1. 无部署键时可直接本地开发。复制 [.env.example](./.env.example) 为本机 `.env.local`，按平台设置 `REVOPUSH_IOS_STAGING_KEY` 和 `REVOPUSH_ANDROID_STAGING_KEY`。Expo Prebuild 通过插件注入 Info.plist 和 strings.xml。生产构建显式设置 `EXPO_PUBLIC_APP_ENV=production`，只读取对应平台的 PRODUCTION_KEY，缺失时禁用 OTA。部署键随安装包分发，账号发布令牌只供 CI 使用。
2. 修改键值、应用 ID 或原生依赖后重新执行 prebuild 并重编原生应用。生成的 android、ios 目录不纳入源码。配置插件同时修正该版本插件在 Android 模板中重复插入 super.onCreate 的问题。
3. [同步入口](./src/updates.native.ts) 在导航就绪后执行。Release 冷启动时自动检查适配当前原生基线的最新版本。检查中和无更新时品牌下方留空，不显示文字或转圈。仅在开始下载后显示黄色进度条，不显示百分比文字。安装和重载时保持满格，失败静默进入当前版本。安装成功后立即调用 `restartApp(true)`，仅在存在待应用更新时自动重载并进入新版。检查最多等待 8 秒，下载或安装阶段连续 15 秒无进度或启动同步总计超过 60 秒时进入当前版本。如果超时后才安装完成，留到下次冷启动应用，避免打断已开始的操作。失败保留当前版本。开发模式、Web 或未配置部署键时跳过检查。Web 预览可使用 `#launch?ota=64` 查看模拟进度。
4. Android 重载前用[原生启动屏覆盖层](./native/LaunchOverlayPackage.java)暂存启动屏本身，不捕获首页和登录内容，不写文件。新版导航就绪后使用 `notifyAppReady` 确认首次启动，跳过第二轮更新检查。首页挂载后用 180ms 淡出覆盖层，8 秒兜底移除。常规启动未发现更新时直接淡入首页，省去结果提示的额外停留。系统内存不足时允许退回普通重载。修改此模块或其 Expo 插件须由 CI 重新构建 APK 并注册新基线。
5. 实际 OTA 验收需在测试部署上使用签名 Release 包，验证本次启动下载后自动重载、无更新正常进入、超时不打断及失败回退。原生模块变更须重新发包。

### GitHub CI 与原生基线

只通过 [GitHub Actions](../.github/workflows/dev.yml) 发布。推送 dev 后，App 或 contract 等公共依赖变化会触发 Android 和 iOS 独立发版。原生项目默认由 Expo Prebuild 生成。原生修改应提交到 app.config.ts、plugins 或本地模块，直接修改被 Git 忽略的生成目录不会触发 CI。

1. 从 package.json 读取三段式版本。每次原生打包使用工作流运行编号 × 100 加重试次数作为 versionCode 和 CFBundleVersion。Android 和 iOS 各自使用独立的 Revopush 应用及 Staging 部署键。
2. 首次接入缺少可信发布记录、版本或应用标识变化、原生代码与依赖变化、远端对应基线缺失时，构建签名 Release APK 或 Ad Hoc IPA，存入 Actions Artifacts。使用 [release-native](https://docs.revopush.org/revopush20/parts/base-release) 从该安装包注册基线，回查成功才记录构建号。本次不发布 OTA。测试设备需安装这个新包，CI 不会自动分发到商店。
3. 后续 JS、样式、普通资源或契约源码变化，由[基线检查](../ci/revopush.mjs)核实远端精确版本与构建号，再运行 [release-expo](https://docs.revopush.org/intro/expo)。OTA 只面向该构建，旧原生包不会收到不兼容更新。内容完全重复时 CLI 跳过重复上传。鉴权、限流、网络异常会阻止发布。
4. 演示资源 photos.png 超过 CLI 单文件 500 KiB 限制。该文件超限时测试 OTA 启用 --force，放宽本次发布的资源大小检查。替换为小图后自动恢复默认检查。

签名、部署键、首次安装和验证步骤见 [CI 发布手册](../ci/README.md)。

## 核心框架与状态管理

| 技术 | 用途 |
| --- | --- |
| React Native（`react-native`） | 开发 iOS 和 Android 客户端 |
| React Query（`@tanstack/react-query`） | 请求和缓存服务端数据，处理瀑布流分页、评论加载和互动后的数据刷新 |
| Zustand（`zustand`） | 管理登录会话、当前区域、主题、语言偏好等跨页面共享的客户端状态 |
| `react-i18n`（规划） | 管理多语言资源，根据语言偏好切换界面文案 |
| NativeWind v5（`nativewind`） | 编写组件样式，适配浅色和深色模式 |

## 配套依赖

| 依赖 | 用途 |
| --- | --- |
| React Navigation（`@react-navigation/native`） | 管理「首页」「消息」「我的」底部标签导航，以及详情页和个人主页等页面路由 |
| `react-native-reanimated` | 实现首页卡片到详情页的共享元素转场等动画 |
| `react-native-gesture-handler` | 处理滑动、拖拽等手势 |
| `@legendapp/list` | 所有列表的统一渲染组件，包括短列表、横向列表和瀑布流 |
| `react-native-mmkv` | 持久化区域、主题、语言等公共设置，另用独立加密实例持久化登录 token |
| Revopush | 管理移动端热更新 |
| `react-native-promise-portal`、`react-native-keyboard-controller` | 评论与回复弹窗、软键盘避让 |
| `expo-image` | 加载、展示和缓存图片 |
| `expo-video` | 播放视频 |
| `react-native-pager-view` | 支持个人主页的动态、点赞和评论分页滑动切换 |
| `react-native-reanimated-carousel` | 实现详情页图片和视频的轮播展示 |

### 地区与定位

按系统语言获取地区译名和开放范围。前台仅在已获授权时自动定位，主动点击自动定位可请求权限。匹配最近的覆盖城市，未命中时保留现有可用选项。手动选区优先并保存到本机，可重新开启自动定位。城市范围和附近文章的 20 公里检索分别计算。

## 异步加载与骨架屏

- 除上述立即显示骨架的页面外，需要异步网络加载的元素在请求开始时保留布局，**超过 300 ms 仍未就绪才显示局部骨架**。命中缓存或快速返回时不闪现骨架。刷新期间保留当前有效内容，切换文章、用户或筛选条件时不得串用旧数据。
- 骨架与真实元素必须使用相同的几何约束，包括坐标、宽高、宽高比、内外边距、圆角、行高、字号缩放和安全区。动态列表按真实行模板占位，媒体按元数据预留尺寸。禁止占位切换引起重叠、错位、滚动位置跳变或共享元素闪退。
- 详情进场直接复用卡片封面、作者、标题、定位和操作栏。共享动画结束后保持封面，正文按首段预览排版占位，详情、评分与商家一起呈现，评论单独加载。禁止用全屏转圈替换正文。提交按钮仍使用局部进度反馈。
- 使用 [Skeleton](./src/components/Skeleton.tsx)，卸载时清除计时器。等待期间禁用依赖数据的操作，按契约校验后再读取可选字段。区分加载、无结果、失败和重试。测试短请求、长请求、断网、快速返回、深浅主题及字体缩放。

## 首页专栏、金刚区与文章详情

首页顶部专栏和金刚区来自 home/config。金刚区每行五项，左右滑动或点指示器翻页，高度随行数变化。远程图标由 expo-image 按 URL 缓存到磁盘，失败时显示内置图标。地区选择和最近访问只展示 regions 返回的地区，按城市合并，支持搜索和定位。

打开专栏限定文章时传递 channelId。正文、作者评分、商家和其他推荐随详情一次展示，评论独立加载。封面下方展示可点击的 `#话题`，跳转至文章所在城市的同话题列表。首页可输入 `#话题` 精确搜索，普通关键词也会匹配话题。作者昵称下方显示皇冠官方徽章，底部只显示日期。商家地址或独立地图入口保留 Google 地图跳转。

## 个人主页与店铺

[个人主页](src/screens/Profile.tsx)和[店铺页面](src/screens/Showcase.tsx)通过共享契约加载数据。点文章作者、评论头像或「我的」昵称进入主页。粉丝和关注可进入分页列表，动态及点赞打开文章，评论可回到来源文章。关注操作需要登录。管理员文章仅显示官方徽章，不展示昵称下的地区。

文章商家卡片的店名打开店铺，地址保留地图入口。商品按分类展示，分类下方依次渲染自定义板块、相关动态和店铺评价。商品按设备语言加载，译文缺失时显示原文，价格使用商品币种。当前无购买和私聊入口。

店铺、商品和自定义板块条目共用 [CoverPanel](src/components/CoverPanel.tsx)，在封面底部显示主要信息。图片加载后异步取代表色，原生端优先读磁盘缓存，缩小到 32 像素内再取 BlurHash 的平均色，Web 使用 16 × 16 采样。颜色按图片 URL 缓存，闲置 30 分钟后释放。取色失败使用深棕底，列表滚动时不采样。

多分类商品按分组连续展示。侧栏每项高 46。随动区的分类栏直接放在商品滚动容器中，吸顶区使用固定位置，Reanimated 负责两者可见性和触控切换。切换分组时才更新选中项。点击分类跳转到对应分组。商品和自定义板块条目可进入独立详情页。评论区按店铺、板块及条目 ID 隔离，商品评论省略板块 ID。商家页底部只展示本店直评和商品评价，商品评价标明商品名。商家评分对两类有效星级取算术平均，商品和板块详情只统计各自的评价。历史无星评论不计分，文章评论保留在文章详情。

登录用户可收藏商家及商品，在「我的 → 收藏的商家与商品」回访。自定义条目支持商品式详情和富文本文章。到店亮点卡片只显示封面、标签、标题和简介。富文本正文仅在点击进入详情后渲染。点评价标题或底部「写评价」共用登录守卫，登录后进入对应的黄色评价页，取消登录则留在原页。三类评价共用五档星级、文字、匿名开关及最多六张照片。照片最长边压缩到 1600 像素内再上传，评价卡片点击照片可全屏查看和切换。评价首屏加载使用带头像、星级、正文和照片的卡片骨架，翻页时保留原列表，仅在末尾显示一条简版骨架。匿名仅隐藏公开的身份信息，照片及文字仍公开。
