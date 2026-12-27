# Yellow Trip 共享接口契约

当前已实现首批公共接口的定义与类型生成。依据 [首页](../design/screens/home-light.json)、[详情](../design/screens/detail-light.json)、[评论状态](../design/screens/comments-light.json) 和 [交互定义](../design/components.json) 反推。接口由 [移动端 Mock](../app/src/api/mock.ts) 在内存中响应。示例城市、店铺及价格只作为测试数据。

## 公共依赖发布规则

contract 是全端公共依赖。推送 dev 后，契约源码、生成物、构建配置、依赖或锁文件变更均触发 **Admin、Backend、Android、iOS 四个目标全部重新发版**。每个目标先安装并生成同一提交的 contract，生成失败则阻止该目标发布。移动端按原生兼容性选择签名包或 OTA。所有部署由 [GitHub Actions](../.github/workflows/dev.yml) 执行，contract 本身无需单独发布到 npm。详见 [CI 发布手册](../ci/README.md)。

## 当前交付

1. 编辑 [Zod Schema](./src/schemas.ts) 和 [Hono 路由](./src/routes.ts)。在仓库根目录执行 `pnpm install --frozen-lockfile` 和 `pnpm -C contract run build`。
2. 构建产出 [OpenAPI 3.1](./generated/openapi.json)、[客户端 paths](./dist/public.d.ts) 和 dist 下的共享运行时代码。消费端从 `@yellow-trip/contract/schemas` 引入校验器，从 `@yellow-trip/contract/public` 仅导入类型。
3. 更新 [类型化客户端](../app/src/api/client.ts) 及 Mock，安装 app 依赖后在 app 目录运行 `pnpm run check`、`pnpm run test:mock`。已接入 19 个操作，具体以生成的 OpenAPI 为准。移动端目前仅搜索文章。环境切换、拉黑、管理写接口、真实鉴权和推荐服务仍为下述规划，尚未提供线上 HTTP 服务。

## 1. 契约的维护方式

| 模块 | 内容 | 使用方 |
| --- | --- | --- |
| `src/schemas.ts` | 公共标量、分页、错误、媒体、商家、文章、用户、评论的纯 Zod Schema | 三端 |
| `src/routes.ts` | 使用 `createRoute` 定义公共端点，生成时分配 operationId | Hono 后端、文档生成器 |
| `src/env/`（规划） | 环境枚举、允许的 API 源地址及其解析校验 | App、Admin、部署校验 |
| `generated/`、`dist/` | 生成公共 OpenAPI 文档、JS 和 paths 类型 | 共享包消费者 |
| `app/scripts/test-mock.cjs` | 正常、空态、边界、错误与分页样例 | 契约测试和 CI |

公共入口拟为 `@yellow-trip/contract/schemas`、`/env` 和仅类型的 `/public`。`/admin`、`/routes` 独立导出。避免从一个总入口重导出 Hono、Node.js 或管理端运行时代码。按 workspace 构建 JS 和声明文件，三端只通过包名引用，禁止跨目录引用私有源码。

Zod 定义字段，`z.input` 和 `z.output` 分别表示解析前后类型。路由负责将同一组 Schema 绑定到 method、path、params、query、headers、body、responses。Hono 注册这些路由并读取校验后的数据。服务端对外响应显式序列化和校验，避免返回数据库私有列。OpenAPI 与客户端路径类型从契约生成，前端对实际 JSON 再做运行时解析。

参考 [Zod 类型与解析](https://zod.dev/basics)、[Hono 路由和 OpenAPI](https://hono.dev/examples/zod-openapi)、[openapi-fetch 类型客户端](https://openapi-ts.dev/openapi-fetch/)。

## 2. 公共规则

- 路由全文为 `/api/v1` 加下表中的相对路径。例如 `GET /api/v1/posts/{postId}`。路径模板和请求方法进入生成类型，动态参数经 `params.path` 传入，查询经 `params.query` 序列化。禁止把 host、任意跳转 URL 或原始路径当作业务参数。
- 字段用 camelCase。`Id` 为 1–64 位字母、数字、下划线或短横线组成的字符串，保留前导零。路径 ID 与请求体不重复。`?` 表示允许省略，`| null` 表示字段存在但无值。时间为带时区的 ISO 8601 字符串，距离为非负整数米，计数为非负安全整数。
- JSON 写入采用严格对象，拒绝未知字段。查询以字符串传输，对数值先校验格式再转换并检查范围，拒绝空串、重复单值参数和非有限数。响应消费者允许新增字段，必需字段错误时报告契约不匹配。
- `Page<T> = { items: T[], nextCursor: string | null }`。请求带 `limit?`（整数 1–50，默认 20）和 `cursor?`（非空不透明串）。首屏省略游标，`null` 表示结束。游标绑定用户、筛选、排序及快照，禁止跨频道复用。失效返回 `400 CURSOR_INVALID`，从首屏刷新。置顶和普通内容按 ID 去重。
- 成功直接返回下表所列对象。失败统一 `{ code, message, requestId, issues?: [{ path, code }] }`。区分 400 参数错误、401 未登录、403 禁止操作、404 不可见或不存在、409 配置冲突或幂等冲突、429 限流和 5xx 服务异常。Hono 校验钩子和异常处理器统一输出此结构。客户端依赖稳定的 code，按语言映射文案。
- `公开` 允许匿名，可带凭据返回个人状态。`登录` 要求有效会话。`管理` 还需后端验证管理权限与区域范围。服务端从身份上下文确定操作者，客户端不能指定本人 userId 或写入计数。

### API 源地址

共享包定义 `Environment = "test" | "production"` 及类型完整的 `Record<Environment, ApiOrigin>`。用 Zod 验证配置完整性、两个环境不能指向同一源、地址仅含 HTTPS 协议和批准的主机与端口。通过 `resolveApiOrigin(env)` 获取地址。OpenAPI 的 paths 不携带域名。客户端禁止外部输入覆盖目标地址，正式包只接受 production。示例域名及切换时序见 [移动端环境切换](../app/README.md#环境切换)。

## 3. UI 反推的数据结构

| 组件 | 拟定响应字段 | 约束与解释 |
| --- | --- | --- |
| ChannelTabs | `Region { id, name, country?, city? }`，`Channel { id, title }` | 仅下发开放区域。固定频道由端内渲染，后台按数组顺序追加动态频道 |
| CategoryGrid | `Shortcut { id, label, iconKey, target }` | iconKey 对应 [SVG 图标](../assets/icons/)，未知键用通用图标。target 按 kind 区分 category 和 channel 并带 targetId |
| 首页配置 | `HomeConfig { regionId, searchHint, channels: Channel[], shortcuts: Shortcut[], version }` | version 为非负整数。客户端按五列换行，不传颜色或像素。搜索提示不作为默认查询值 |
| 作者与关注 | `Author { id, nickname, avatarUrl: string \| null, cityName: string \| null, badge: string \| null }` | 详情另带 `viewer.isFollowing` 和 `viewer.isBlocked`。本人、游客和无权限状态由身份及权限决定 |
| 图库与转场 | `Image { id, kind: 'image', url, width, height }`，`Video { id, kind: 'video', url, poster: Image, width, height, durationMs }` | 媒体 URL 为 HTTPS，尺寸及视频时长为正整数。封面取首图或视频海报，转场使用 postId 和媒体 ID |
| PostCard | `{ id, title, cover: Image, author: Author, placeName, distanceM, likeCount, viewer: { liked } }` | placeName、distanceM 可为 null。按封面宽高预估瀑布流高度，附近频道优先展示距离 |
| MerchantCard | `Merchant { id, name, image: Image, category, address, rating, distanceM, pricePerPerson }` | 地址为完整文本。评分 0–5，缺失评分、距离或人均价返回 null。金额为 `{ amountMinor, currency }`，非负整数最小货币单位及 ISO 4217 代码，按币种格式化 |
| ArticleBody 与 ActionBar | `PostDetail` 复用 PostCard 并补充 `media: (Image \| Video)[], body, publishedAt, publishRegion, authorRating, merchant, shareUrl, saveCount, commentCount` | 至少一个媒体项。作者评分 1–5，与商家平均分分开。作者评分、发布地区和商家可为 null。公开 HTTPS 分享链接不含登录信息。viewer 额外含 saved、isFollowing、isBlocked、canComment |
| 评论与回复 | `Comment { id, postId, author, content, createdAt, rootId, replyTo, replyCount, likeCount, viewer: { liked, canReply } }` | 主评论 rootId、replyTo 为 null。回复保留根评论 ID 和直接目标 `{ commentId, userId, nickname }`。replyCount 统计根下所有可见回复，子回复为 0。总评论数含折叠回复 |
| 消息角标 | `{ unreadCount }` | 返回真实计数，0 隐藏，超过 99 由端显示 99+ |

启动屏插画、字标、主题、共享元素动画、评论展开状态、输入草稿与发送进度全部由客户端管理。推荐分、内部权重、审核备注不进入公开 DTO。

## 4. 路由清单

以下省略统一前缀。`分页` 使用上面的 cursor 和 limit。读取和更新成功默认 200，创建评论成功为 201。

| 方法与路径 | 权限与入参 | 成功响应 |
| --- | --- | --- |
| `POST /auth/code` | 公开，`{channel: "sms" 或 "email", address}`，手机号使用 E.164 | `{challengeId, retryAfter}`，等待秒数 |
| `POST /auth/verify` | 公开，`{challengeId, code}`，六位数字字符串 | 已注册返回 Session，新用户仅返回一次性 `{ticket}` |
| `POST /auth/register` | 注册票据，`{ticket, nickname, avatar}`，头像为可空示例资源编号 | Session 包含 userId、nickname、avatar、token 和 expiresAt（毫秒时间戳） |
| `GET /regions` | 公开 | `{ items: Region[] }` |
| `GET /home/config` | 公开，regionId | HomeConfig |
| `GET /feed` | 公开，regionId?、mode、channelId?、categoryId?、lat?、lng?、surface?、分页。following 需登录。无地区时使用 GPS 匹配或全球自然推荐。surface=video 仅取自然视频，不预留曝光 | `Page<PostCard>` |
| `GET /search` | 公开，regionId、q、kind?、分页 | `Page<SearchHit>`，kind 为 post、merchant 或 place，分别携带 PostCard、Merchant 或 `{ id, name, address }` |
| `GET /posts/{postId}` | 公开，lat?、lng? | PostDetail |
| `GET /posts/{postId}/comments` | 公开，sort 为 hot 或 latest，分页 | `Page<Comment>`，只返回主评论 |
| `GET /comments/{rootId}/replies` | 公开，分页 | `Page<Comment>`，按时间正序返回根下回复 |
| `POST /posts/{postId}/comments` | 登录，`{ content, replyToId? }`，必传 Idempotency-Key | `{ comment, commentCount, rootReplyCount }`，主评论的 rootReplyCount 为 null |
| `PUT /posts/{postId}/like`、`PUT /posts/{postId}/save` | 登录，`{ active: boolean }` | `{ active, count }`，分别返回点赞或收藏总数 |
| `PUT /comments/{commentId}/like` | 登录，`{ active: boolean }`，适用于回复 | `{ active, count }` |
| `PUT /users/{userId}/follow`、`PUT /users/{userId}/block` | 登录，userId 是目标用户，`{ active: boolean }` | `{ isFollowing, isBlocked }` |
| `GET /me/messages/unread-count` | 登录 | `{ unreadCount }` |
| `GET /me/messages`、`PUT /me/messages/read-all` | 登录，读取支持分页 | 消息页或更新后的未读数 |
| `GET /me/saved` | 登录，分页 | `Page<PostCard>` |
| `PUT /admin/regions/{regionId}/home` | 管理，`{ version, searchHint, channels, shortcuts }` | 更新后的 HomeConfig |
| `PUT /admin/regions/{regionId}/ranking/{postId}` | 管理，`{ scope, channelId?, pinOrder, weight, version }` | 保存后的排序规则及新版本 |

### 联合校验与业务边界

- mode 取 city、nearby、following、channel。仅 channel 模式必须带 channelId，其余禁止。lat 与 lng 必须成对，纬度 lat 范围为 ±90，经度 lng 范围为 ±180。nearby 必传位置，拒绝授权时提示回到城市推荐。搜索 q 去首尾空白后 1–80 字符。
- 评论 content 去首尾空白后 1–1000 字符。发主评论省略 replyToId，继续回复传直接目标 ID。后端校验目标属于同一文章并推导根 ID。读取时过滤被拉黑用户，写入时再次检查回复权限。禁止仅依靠隐藏按钮实现权限。
- 重试同一次评论提交时复用幂等键。服务端按当前用户、操作、键去重，同键不同内容返回 409。点赞、收藏和关系接口提交目标状态，重复请求不重复计数。
- 运营配置中的频道和入口 ID 唯一，目标须属于已开放范围。scope 为 city 或 channel，后者要求 channelId。pinOrder 为正整数或 null，较小值优先。weight 为 0–1000 的整数，0 表示不加权。置顶优先于加权。version 不匹配返回 409，重新读取后再编辑。管理端另需同路径 GET 读取当前规则，空规则按 version 0、无置顶和零加权处理。

## 5. 首批验收样例

| 场景 | 预期 |
| --- | --- |
| 路由路径误写、遗漏 postId、把 active 写成字符串 | 错误方法、路径及类型在类型检查失败，非法网络输入在服务端被拒绝 |
| 首页 8 张卡片，末页 nextCursor 为 null | 仅显示一次「暂无更多」，失败时保留重试 |
| 店铺 4.8 分、作者 5 分，距离 800，人均 4200 CNY 最小单位 | 分开显示评分、800 m、人均 ¥42 |
| 4 条主评论、2 条展开回复、2 条折叠回复 | 总数 8，未展开时不必下载所有回复 |
| 请求超时后用同一幂等键重发，或拉黑后继续回复 | 前者只新增一次，后者返回 403 |
| 测试切换线上时旧请求延迟返回 | 旧响应不修改线上会话、列表和未读数。具体步骤见 [移动端方案](../app/README.md#环境切换) |


