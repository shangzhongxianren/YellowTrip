# Yellow Trip 后端开发与部署约束

## 接口性能验证

目标为每个接口服务端处理小于 250 毫秒。在根目录运行 `node backend/supabase/benchmark.mjs 8` 对 dev 公开接口采样。worker 含数据库与序列化，db 含连接、查询和清理，networkIncluded95 另含客户端网络。隔离集成测试可设置 TRIP_ASSERT_TIMINGS=1，覆盖写入和鉴权路径，外部服务使用模拟实现。

匿名店铺和个人动态第一页仅在当前 Worker 实例内保留最多 10 秒，按完整 URL 区分语言，每个环境最多 24 条，每条最多 64000 字符。有 Authorization 或 Cookie 时绕过。成功写入后清除当前实例缓存，其他实例依赖短 TTL。视频处理见[转码方案](./VIDEO.md)。

[产品需求](../README.md) · [接口契约](../contract/README.md) · [首页推荐 V2](../RECOMMENDATION_V2_PRD.md) · [商户投放与对账](../RECOMMENDATION.md)

已提供 Hono Worker 入口、健康检查与契约错误响应。已接入 Cloudflare Hyperdrive、Supabase PostgreSQL 和 PostGIS 就绪检查。已实现登录注册、管理员操作、文章推荐、互动和消息接口，尚未完成压测。推荐算法、权重、投放价格及资金不变量以推荐文档为准。

## Supabase 测试环境

- GitHub 的 dev 环境变量为 `SUPABASE_URL` 和 `SUPABASE_POOLER_HOST`。数据库密码只保存在环境 Secret `SUPABASE_DB_PASSWORD`，通过 PGPASSWORD 原样传给 psql，不拼接 URI。
- 后端测试通过后，[迁移脚本](./supabase/migrate.sh) 使用 TLS 验证会话池（5432），按文件名执行 [SQL 迁移](./supabase/migrations/)。新增文件按 UTC 时间命名为 `YYYYMMDDHHMM_description.sql`，每份迁移在单独事务中写入 yellow_trip_internal.migrations。已执行的文件不可改写，用新迁移修正。
- Worker 使用 [Wrangler dev 绑定](./wrangler.jsonc) 的 HYPERDRIVE，连接 Supabase PostgreSQL 直连地址 5432。数据库端连接由 Hyperdrive 跨请求复用，关闭查询缓存，软上限 10。迁移继续使用 Supavisor 会话池。迁移角色与业务角色隔离，Worker 无需配置数据库管理员密码或 Data API 键。
- 业务角色 yellow_trip_worker 设置连接上限 15、语句超时 5 秒。dev 环境 Secret HYPERDRIVE_DB_PASSWORD 用于首次角色迁移与池初始化。初次创建连接池时通过 GitHub CI 运行 [初始化脚本](./supabase/bootstrap-hyperdrive.mjs)，需要 CF_HYPERDRIVE_TOKEN、CLOUDFLARE_ACCOUNT_ID、SUPABASE_URL 和 HYPERDRIVE_DB_PASSWORD，将返回的 ID 写入 dev 绑定。日常部署无需 Hyperdrive 编辑令牌。改密码时须同步修改数据库角色和连接池源站凭据。
- 在请求内用 [withDatabase](./src/database.ts) 执行参数化 SQL，每个请求最多一个客户端连接，结束时释放。不要把请求的连接或 sql 实例缓存在模块全局。事务中的所有语句使用同一个 sql.begin 回调，避免跨事务会话依赖。
- 本地开发时用忽略的 backend/.dev.vars.dev 配置 CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE，指向独立的本地 PostgreSQL 实例。GET /ready 查询当前角色并调用 yellow_trip_ready_v1 检查 PostGIS，缺少绑定或查询失败返回 503。GET /health 只检查进程。
- 迁移通过后部署 Worker，线上 /ready 成功才记录部署进度。数据库密码轮换时同步修改 dev 环境 Secret。

## GitHub CI 发布

推送 dev 后，backend 或 contract 等公共依赖变化都必须重新部署。由 [GitHub Actions](../.github/workflows/dev.yml) 生成契约、检查类型、运行测试，再用 [Wrangler dev 配置](./wrangler.jsonc) 发布到 Cloudflare Workers 测试环境。用 `GET /health` 验证进程可用，该接口不检查数据库连接。PostGIS 在 Supabase PostgreSQL 中启用，Worker 负责调用。

生产部署也只能从 GitHub Actions 发起。AWS Lambda、Google Cloud Run 和生产数据库迁移尚未接入发布流程，dev 不触发生产。见 [CI 发布手册](../ci/README.md)。

## 1. 必须满足的技术选型

| 范围 | 约束 |
| --- | --- |
| API | TypeScript + Hono。App 和 Admin 均经 Hono 调用同一套版本化接口 |
| 测试环境 | 部署到 Cloudflare Workers，联调必须覆盖真实 Workers 运行时 |
| 生产环境 | 同一代码库必须可部署到 AWS Lambda + API Gateway 或 Google Cloud Run。每次上线选一个目标，无需双云同时运行 |
| 主数据库 | 使用 Supabase 托管的 PostgreSQL，启用 PostGIS。业务数据、推荐特征、推广额度和资金流水均以 PostgreSQL 为准 |
| 数据访问 | 常规业务读写统一使用 Drizzle ORM，复用 postgres.js 和平台连接池。复杂查询与关键事务遵循第 3.1 节 |
| 身份认证 | App 与 Admin 的注册、登录、验证码和会话统一使用 Supabase Auth。Hono 负责契约适配和业务授权，详见第 3.2 节 |
| 缓存 | Redis 可选。首版允许仅用 PostgreSQL 实现快照和任务队列，缓存不可承担唯一的扣费记录或幂等判断 |
| 接口契约 | [contract](../contract/README.md) 是 Admin、App、Backend 三端共用的唯一 API 契约。禁止客户端直接写入数据库、提交推荐分或决定扣费金额 |

### 三端共用 contract

- **Contract** 统一定义 Zod 请求与响应、Hono 路由、错误结构、认证会话和分页规则。任何接口变更先改 contract，再生成 OpenAPI 和客户端类型。管理端专用路由也放在同一包中，按模块划分。
- **Backend** 注册公共契约中的路由并校验输入、输出和权限。Drizzle 表结构与 Supabase Auth 原始响应由后端映射到契约类型，不作为客户端接口。
- **Admin 和 App** 都从 `@yellow-trip/contract` 使用共享类型和接口定义，禁止各自复制 DTO、硬编码另一套路由或绕过 Backend 直接读写业务数据库。共享契约不代表共享权限，管理接口仍由后端鉴权。
- **联动验证** 修改 contract 时检查三端兼容性，尤其要覆盖仍在使用旧契约的已安装 App。推送 dev 后，CI 必须触发 Admin、Backend、Android 和 iOS 的发布流程，移动端按原生改动与基线决定打包或 OTA。

## 2. 运行时与目录边界

建议按以下目录组织。所有平台入口调用同一个 createApp(deps)，平台识别、凭证读取和事件格式转换只出现在入口与适配器中。

~~~text
backend/
  src/
    app.ts                  Hono 中间件、路由注册、统一错误响应
    entries/
      workers.ts            Cloudflare HTTP 与定时事件
      lambda.ts             AWS API Gateway 与任务事件
      cloud-run.ts          Cloud Run HTTP 服务
    modules/                身份、地区、文章、互动、推荐、商户、钱包、投放
    adapters/               Supabase、缓存、调度、对象存储及日志
    jobs/                   可分批执行、重试和恢复的后台任务
  supabase/migrations/      表、索引、扩展、函数、访问权限与数据迁移
  tests/                    契约、排序回放、事务并发和压测
  deploy/                   三个平台的构建与部署配置
~~~

| 平台 | HTTP 入口 | 后台任务建议 |
| --- | --- | --- |
| Cloudflare Workers | 通过 fetch 入口处理 Hono 请求，绑定从环境注入；参考 [Hono Workers](https://hono.dev/docs/getting-started/cloudflare-workers) | Cron Triggers 触发短批任务，必要时使用 Queues |
| AWS Lambda | API Gateway 事件交给 Hono 的 Lambda 适配器，参考 [Hono Lambda](https://hono.dev/docs/getting-started/aws-lambda) | EventBridge Scheduler 触发任务 Lambda，必要时使用 SQS |
| Google Cloud Run | 容器用 [Hono Node 适配器](https://hono.dev/docs/getting-started/nodejs) 监听 0.0.0.0 和平台注入的 PORT，遵循 [容器运行约定](https://docs.cloud.google.com/run/docs/container-contract) | Cloud Scheduler 触发 Cloud Run Jobs，必要时使用 Cloud Tasks |

- 业务模块使用标准 Request、Response、fetch 和显式依赖。禁止直接依赖 Node 专用模块、Workers bindings 或云 SDK。禁止将本地磁盘、进程内变量、常驻循环或定时器作为跨请求状态与任务可靠性的前提。
- 测试与生产分别使用独立的 Supabase 项目、缓存、媒体桶、密钥和支付配置。只在后端注入数据库凭证，生产密钥不得进入前端包、仓库或请求日志。切换平台只变更适配与配置，保持 /api/v1 路径、鉴权、错误码及分页语义一致。
- 大图和视频通过受控上传凭证进入对象存储，数据库保存对象键、尺寸、时长、封面和顺序。发布时后端复核媒体归属及实际时长。当前仅管理员可直接发布文章，普通用户不可发布，草稿不得参与推荐。
- 部署时优先缩短 API 执行位置到 Supabase 主库的网络距离。分别测量测试与生产的网络往返、冷启动和数据库耗时，不按测试环境耗时直接推算生产容量。

## 3. Supabase PostgreSQL 连接与事务

**测试环境**由 Hono 经 Hyperdrive 访问 PostgreSQL。其他平台可通过独立适配器接入 Supavisor 或 Supabase Data API。简单查询使用参数化筛选，复杂空间召回和一致性写入使用版本化 PostgreSQL 函数。一个原子业务动作对应一次 RPC，不能把多次 HTTP 请求当作同一事务。参考 [Supabase 数据库函数](https://supabase.com/docs/guides/database/functions) 和 [PostgREST 请求事务](https://docs.postgrest.org/en/stable/references/transactions.html)。

- 推荐明细、风控、钱包、流水和投放表放在非公开 schema。仅暴露需要的函数，撤销 PUBLIC、anon 和非授权角色的执行权限。对暴露的表启用 RLS。后端从已验证会话确定操作者，校验角色、商户归属和地区范围。高权限服务凭证不得代替业务授权。
- Workers 经 Hyperdrive 连接 Supabase 直连地址，不叠加 Supavisor。AWS 和 GCP 的弹性实例默认使用 Supavisor 事务池。关闭命名预处理语句，不依赖跨事务的会话状态。迁移和需要固定会话的维护作业使用独立直连或会话池。参考 [Supabase 连接模式](https://supabase.com/docs/guides/database/connecting-to-postgres)。
- 直连适配器的连接预算按“最大并发实例数 × 每实例池上限 + 任务连接 + 运维预留”估算。分别核对池客户端上限与实际 PostgreSQL 后端连接上限。HTTP 路径也要限制在途请求，监控 Data API 的连接等待和超时。禁止每次请求创建无上限的连接池。
- 迁移由部署流水线单独执行，实例启动不执行 DDL。先扩展字段和索引，再回填、切读写、清理旧结构。测试项目必须验证从空库初始化、升级、恢复和旧版本兼容。

### 3.1 Drizzle ORM 使用边界

登录注册通过 Supabase Auth，通用资料读写使用 Drizzle，PostGIS 查询和投放结算使用参数化 SQL。三端共用 [contract](../contract/src/schemas.ts)。接口只返回英文错误信息、稳定业务码和请求 ID，前端通过 businessError 映射中英文，不透传数据库或认证供应商的错误文本。

测试环境首次部署前在 GitHub dev Secrets 配置 BOOTSTRAP_ADMIN_EMAIL。迁移将该邮箱设为首位超级管理员，兼容已登录的账号。`trip.admin_invites` 保存后台姓名、授权邮箱、角色和启用状态。首次验证邮箱后绑定 Supabase UID。每次后台请求通过 `trip.staff_access` 核验 UID、已验证邮箱和启用状态，停用不影响普通 App 身份。超级管理员通过 `/api/v1/admin/staff` 管理其余账号，不能修改自身授权。管理员可查看人员和维护非超级管理员姓名，数据库函数拒绝其更改角色和访问范围。审核人员仅可读取 `/api/v1/admin/data` 的文章及关联商户摘要。Google Web 客户端回调为 Supabase 项目地址加 `/auth/v1/callback`。Supabase 允许的回跳地址为 `https://yellow-trip-admin-dev.pages.dev/` 和 `yellowtrip://auth/callback`。验证码长度设为 6，注册确认和 Magic Link 邮件模板均需显示 `{{ .Token }}`，需先配置 SMTP 才能修改受限模板。

- **常规读写**使用 Drizzle 的 PostgreSQL schema、类型推导和查询构造器，覆盖商户、文章、互动和充值订单等业务。查询放在数据访问层，显式选择字段、限定分页大小和访问范围。对外响应通过 [contract](../contract/src/schemas.ts) 校验，不直接返回数据库行。
- **连接与事务**使用 `drizzle-orm/postgres-js`，在 [withDatabase](./src/database.ts) 回调内用传入的 sql 客户端创建 Drizzle 实例。禁止另建连接池或全局缓存客户端。事务内只使用当前 tx，禁止在事务中另取连接或调用外部支付接口。
- **复杂 SQL**允许 PostGIS 范围召回、推荐打分排序、窗口查询和批量聚合使用参数化 SQL 或版本化 PostgreSQL 函数。动态列名、排序方向只能来自白名单。禁止将请求值直接拼接进 SQL 或传给 `sql.raw`。
- **资金与额度**涉及入账、扣费、曝光核销或退款时，必须在同一数据库事务中完成幂等校验、条件更新、流水和审计写入。禁止先读余额再无条件覆盖。并发重试必须验证不会重复入账或超扣。
- **迁移**以 `backend/supabase/migrations/` 下已审查的 SQL 为唯一部署来源。Drizzle Kit 可生成差异供审查，合入前补齐索引、函数、RLS 和授权。禁止向共享环境执行 `drizzle-kit push`，禁止启动时自动迁移或维护第二套迁移记录。不得让 Drizzle 管理 Supabase 的 auth、storage 等托管表。

### 3.2 Supabase Auth 与业务授权

App 和 Admin 通过 Hono 使用[公共认证路由](../contract/src/routes.ts)。由后端适配 Supabase Auth，统一处理注册、验证码发送与验证、第三方登录、会话刷新和退出。禁止自建密码库、验证码校验器或平行的登录令牌体系。

| 场景 | 后端要求 |
| --- | --- |
| App 注册与登录 | 支持邮箱密码和 Google 快速登录。注册、重置和修改密码通过 Supabase 邮件验证码验证后更新密码，改密时核对当前用户并撤销已有业务会话。用 Supabase Auth 用户 UUID 关联业务资料，昵称、头像、角色和商户归属存放在业务表 |
| Admin 登录 | 支持邮箱验证码和 Google 快速登录。仅允许已授权且启用的管理员访问。首次登录或普通用户注册不得自动获得管理权限 |
| 验证码 | `POST /api/v1/auth/code` 绑定渠道和接收地址，返回 challengeId 和 retryAfter。按地址和来源限流。`POST /api/v1/auth/verify` 通过 challengeId 找到原始目标，交由 Supabase Auth 验证。挑战须限时、限制尝试次数并防重放 |
| 首次完善资料 | 已验证但缺少业务资料时，按契约返回短时、一次性 ticket，绑定已验证用户。仅 `POST /api/v1/auth/register` 可消费它，幂等创建资料后返回 Session。ticket 不能调用受保护接口 |
| 会话生命周期 | Session.token 使用 Supabase Auth 的访问令牌。Google、Apple、刷新和退出接口先补充 contract 与测试。刷新令牌不得进入 URL、日志或普通前端持久化存储。退出时撤销相应刷新会话并清理客户端缓存 |

- 语言管理使用 CASL 的 Language 资源，文章翻译使用 Article 权限，地区翻译使用 Region 写权限。通过 [Workers AI 绑定](wrangler.jsonc) 调用翻译模型。仅发送当前待译文本和目标语言代码，不发送凭据、媒体和操作者数据。
- [翻译队列](src/translations.ts)复用 PostgreSQL 与每分钟的定时任务。每次领取最多三个语言任务，租约三分钟，每轮最多处理五段，每段最多一千个 Unicode 码点。连续三次失败后可手动重试。原文版本、译文版本和任务租约分别防止错配、过期编辑和后台覆盖。App 按语言标签从具体到通用回退，无匹配译文返回原文。其他云环境部署时需为 AI 与调度器提供对应适配。
- 后台采用 [CASL 角色权限规则](../contract/src/permissions.ts)。每次请求通过已验证的用户 ID 从数据库读取有效角色，再按[请求方法和路径](src/permissions.ts)校验。新增后台接口必须登记权限并通过角色矩阵测试，未登记默认拒绝。聚合数据根据权限裁剪，审核人员仅可查看文章与关联商户的必要信息。
- 邮箱验证、首次注册和 Google 换码按 `client` 签发独立会话。App 有效期 30 天，admin 有效期 7 天。`POST /api/v1/auth/renew` 从服务端记录取客户端类型，核验用户、Supabase 会话及后台权限后按当前时间续期。App 会话不能调用后台接口，退出时删除当前会话和关联的推送设备绑定。旧客户端使用的 Supabase 短期令牌不能直接续期。
- `trip.login_sessions` 仅存随机会话凭据的摘要、用户、Supabase 会话 ID、客户端类型及过期时间。`trip.active_logins` 核对 Supabase 会话与用户状态。禁止将长期凭据写入日志。
- Hono 中间件必须验证访问令牌的签名、签发方、受众和过期时间，只信任当前环境项目的身份。用已验证的 sub 确定操作者。无效会话返回 401，无业务权限返回 403。
- 每次受保护操作校验账号状态、角色、商户归属和地区范围。禁止信任客户端传入的角色或可由用户修改的元数据。Hyperdrive 使用共享数据库角色，不能假定 SQL 查询自动继承用户 JWT。需要 RLS 上下文时，只能在当前事务内设置已验证身份，并测试连接复用不会串号。
- 第三方登录仅允许已登记的回调地址。开发和生产分离 Auth 项目、回调地址及会话。禁止记录验证码、ticket、令牌和第三方密钥。测试须覆盖跨环境令牌、过期与重放、普通账号访问后台、管理员被停用和跨商户访问。

## 4. 推荐系统的数据与查询设计

完整字段见[推荐数据库设计](../RECOMMENDATION.md#5-数据库设计)。同一套表和函数必须支持城市、自定义频道、附近和关注模式。

| 数据 | 持久化及查询要求 |
| --- | --- |
| 地区与内容 | 国家 → 城市 → 地区。复用 articles_feed(region_id, published_at DESC, id)、publications_analytics 和 placement_channel。频道可限制同城，单篇可指定分发城市 |
| 空间检索 | 文章主地点及门店使用 geography(Point,4326) 和 GiST 索引。写入顺序为经度、纬度。先用 ST_DWithin 限定半径，再计算 ST_Distance 米数。Google 地图分享链接只用于跳转，不能直接作为坐标。参考 [Supabase PostGIS](https://supabase.com/docs/guides/database/extensions/postgis) |
| 有效互动 | interactions 按文章和用户去重。近 30 天有效浏览和点赞排除作者、商户员工、停用和不可信账户，保证点赞人数不超过有效浏览人数 |
| 候选与特征 | feed_metrics 维护有效浏览、点赞和下一次过期时间。互动、人员资格或归属变更使统计失效。每分钟按 feed_metrics_due 锁定最多 500 篇刷新，过期未刷新的文章直接按实时数据计算。用户兴趣复用 interaction_history、interaction_likes、interaction_saves |
| 规则与投放 | campaigns.target_city 在购买时锁定，campaigns_market 仅索引活动计划。投放城市使用 cities.billing_timezone，未配置时按中国、日本或 UTC 缺省值计算自然日 |
| 分页 | snapshots 保存规则版本、地区、筛选、用户、10 分钟共同截止时间、频控及重试结果。自然候选尾部每 64 条压缩为一组，只写一次。独立的 impressions 表用于计费 |

### 一次推荐请求

1. Hono 校验身份、地区、频道、定位和游标。关注流只取已关注作者并按发布时间倒序。附近需要定位，按推荐规则限定 20 公里；缺少坐标的文章不进入附近流。
2. 首屏只读打分所需字段。用一次候选 SQL 关联投放、兴趣与有效互动，按可见地区分池。两次读取均检查上架状态、商家状态、频道和分类、placements.feed_city、channels.local_only、feed_hidden_posts 与双向 feed_blocked_authors。后三类限制由数据库配置，未增加操作界面。
3. Hono 按同一时间计算自然分和推广分。投放最高 60 分，地理最高 25 分，其他四项合计 15 分。自然首选依次取同城、同国、海外。第 12 位保护稀缺海外内容。推广不相邻，连续 5 条最多 2 条，同商家 6 条内最多推广一次。
4. 预测本页需要的卡片，批量取回并检查被替换的自然首选。仅对实际提位的计划加行锁，锁冲突、到期和超预算时重新竞争。未登录用户、视频预加载、自然展示均不预留曝光。按时间购买的计划可向访客展示。
5. 翻页读取快照并再次校验。到期、跨用户或筛选不匹配返回 HTTP 400 FILTER，重新从首屏请求。已返回页重试复用原游标和凭证，移除不再可见的卡片。

### 推荐 V2 验证和回滚

- 从仓库根目录运行 `pnpm -C backend test` 测纯排序，`bash backend/supabase/integration.sh` 在一次性 PostGIS 容器执行全量迁移、接口和账务断言。使用 `TRIP_BENCHMARK=1 bash backend/supabase/integration.sh` 单独测量耗时并打印执行计划。容器脚本依赖 Docker。
- 本机隔离 PGlite + PostGIS 复测使用相同迁移和测试程序。5,008 篇文章，包含 5,000 篇正文 2,000 字符的样本，每篇一条互动。每页 4 条，预热一轮后串行采样 20 轮。下表为推荐函数调用耗时，包含数据库读写和分页快照，未包含 Worker、鉴权和公网传输。5,000 篇统计同时失效时，首次城市请求单次测得 154 ms。

| 场景 | 首屏 P50 / P95（ms） | 下一页 P50 / P95（ms） |
| --- | ---: | ---: |
| 访客城市 | 42.9 / 54.3 | 5.8 / 8.9 |
| 登录用户城市，含 5,000 条历史 | 48.9 / 57.6 | 6.2 / 8.1 |
| 附近 20 km | 5.9 / 6.7 | 4.0 / 5.5 |

- EXPLAIN ANALYZE 显示附近命中 articles_geo，卡片按 articles_pkey 读取，公开点赞命中 feed_public_likes。默认城市首次请求为保证海外补位和付费候选完整，顺序读取全部合格候选，统计有效时跳过实时聚合。首屏数据库读取与快照写入量随库存线性增长，应用排序为 O(n log n)。尚需在目标环境按下方容量和并发方案验证。
- 版本由 Git 和游标中的 v2 标识。先部署迁移，再部署服务端和客户端。需回滚时先冻结新增投放并核对未结计划，特别是跨城市投放和分发限制。旧服务不理解这些限制，须先停投、隐藏受限文章。通过 GitHub CI 恢复配套前后端版本，使用前向修复迁移还原对应版本的 settle 函数，保留资金流水、投放城市和凭证。客户端刷新后重建游标。

### 资金与异步任务

- 管理员手工充值须核验收款凭证和权限。用唯一凭证号、业务幂等键防止重复入账。钱包余额、批次、复式流水、操作审计和 outbox 在同一事务提交。金额用整数最小货币单位。第三方支付请求放在数据库事务外。
- 按时长只结算新增运行分钟，按次数仅在有效曝光后核销。预留、确认、过期释放均使用数据库条件更新与唯一键。并发确认和超时释放只能有一个成功。推广故障回退自然推荐，禁止无凭证扣费。
- 互动聚合、过期释放、计时结算、快照清理和日对账拆成有批量上限的任务。事务中用 FOR UPDATE SKIP LOCKED 领取任务，写入租约与重试次数后提交。执行后校验租约再确认。超时可接管，重复执行按业务键幂等，持续失败进入人工处理。
- 不依赖 HTTP 响应后的进程继续存活。数据库提交与 outbox 同事务，调度器只负责唤醒。切换生产云时先停止旧调度，再启用新调度，保留租约与幂等防线。

## 5. 上线验收

以下为建议起测基线，实际容量须按 Supabase 规格、数据分布和真实流量压测后确认。

| 项目 | 最低验证内容 |
| --- | --- |
| 平台可移植性 | CI 构建 Workers、Lambda 和 Cloud Run 三个入口。Workers 测试部署通过，两个生产目标分别在隔离环境完成部署冒烟，使用同一套 contract 样例核对鉴权、Feed 和错误返回 |
| 推荐正确性 | 固定时钟回放推荐文档的三篇样例，校验自然分、推广分、距离边界、置顶、频控、草稿过滤、连续翻页去重和版本切换 |
| 数据库容量 | 建议以 10 万篇文章、100 万条互动事件、单城热点和跨城均匀两种分布起测。用 EXPLAIN (ANALYZE, BUFFERS) 检查召回、附近和分页查询，记录索引命中、扫描行数及数据库耗时 |
| 流量 | 建议按每页 20 条、首屏与翻页 7:3，先 10 再 50 请求/秒，各持续 15 分钟。冷启动另测。建议稳态 Feed P95 ≤ 500 ms、5xx < 0.1%。记录连接等待、CPU、I/O、锁等待、快照增长和任务延迟 |
| 一致性 | 同一充值请求重放 100 次只入账一次，最后一次曝光额度在 100 个并发预留中最多成功一次。模拟任务中断、重复回调、主库超时和缓存失效，余额不为负，对账差额为零 |

性能不达标时先定位耗时环节，依次评估 SQL 与索引、减少跨网往返、候选预计算、缓存、连接和实例预算、数据库规格。只读副本可承担允许滞后的候选与统计查询。余额、扣费、投放资格和紧急下架以主库为准。

## 图片和视频

管理员通过 `POST /api/v1/admin/media` 上传 JPG、PNG、WebP 或 MP4。此接口单个文件最大 50 MiB。管理员视频可用 POST /api/v1/admin/video-part 分块上传至 10 GiB，文章视频不设业务时长上限。Worker 通过 MEDIA 绑定写入 yellow-trip-media-dev，返回以 https://media-dev.mewpupu.com/trip-media/ 开头的唯一 URL。图片和首帧公开。新上传视频返回媒体标识，原片分块加密，转码完成后通过签名 HLS 播放，见[视频处理](VIDEO.md)。禁止上传隐私材料。发布时复核数据库记录及视频时长。历史 Supabase 链接保留读取能力，已关闭原上传策略。

测试环境由 R2 自定义域提供 CDN 访问，新文件使用不可变缓存，替换时生成新 URL。App 使用 expo-image 和 expo-video 读取 HTTPS 地址。生产部署需独立配置存储绑定与 MEDIA_CDN。

### 用户治理与地区

- GET /api/v1/admin/users 只读取 trip.app_users，排除已绑定和待授权的后台人员。按昵称、邮箱或 ID 搜索，每页 20 条。GET /api/v1/admin/activity 读取当前点赞、收藏、已发布文章及评论。PUT /api/v1/admin/moderation 通过数据库函数校验权限和目标，写入操作日志。禁言拦截评论与回复。封号后每次验证账号均会拒绝。
- /api/v1/admin/regions 使用 GET、POST、PUT、DELETE 管理国家、城市、区县。地名变更与关联更新使用同一事务。已引用记录由外键保护。GET /api/v1/regions 支持 locale 和配对的 lat、lng，按国家、城市和区县的可见语言取交集，优先完整语言代码，然后回退基础语言和默认名称。PostGIS 按城市半径和距离匹配，未命中时 locatedId 为空。

## 首页专栏、金刚区与文章详情

迁移 202612260011 根据现有启用商户的分类初始化专栏及金刚区，历史文章默认保留推荐资格。trip.channels 管理专栏，trip.shortcuts 存储页码、顺序和目标，trip.placements 关联文章及展示规则。管理接口 /api/v1/admin/navigation 校验 Navigation 权限。自定义图标必须是已登记的图片。

关闭推荐的文章必须关联专栏，仅对应专栏及带匹配 channelId 的详情可展示，普通搜索、关注、附近、收藏、分类和其他推荐均排除。该规则控制分发，专栏公开可访问。商户评分为店铺直评和商品评价中有效星级的平均值，与内部排序分分开。详情附带最多四篇同城推荐，优先同类。

## 文章话题与历史作者

迁移 202612260013 在 trip.placements 保存 topics 数组并建立 GIN 索引。搜索参数 q 以 # 或 ＃ 开头时按话题精确匹配，其他关键词同时匹配话题与正文。城市和专栏可见性规则不变。提交空数组清空话题，旧客户端省略该字段时保留原值。

仅将无作者的历史官方文章关联到已验证的超级管理员。尚未认领的环境在首次认领后补齐。旧官方关注关系按用户去重并排除自关注。后台文章返回 author 和 authorAvatarUrl，App 读取 author 对象，两者均使用发布人的当前资料。

## 店铺和公开主页

迁移 202612260012 增加文章官方标志、公开头像、历史官方账号关注表、店铺管理授权和版本化店铺配置。管理员通过 PUT /api/v1/admin/profile 修改本人资料，头像必须为本人已登记的图片。历史文章按当前仅管理员发文的规则标记，未来用户发文默认不带官方标记。

PUT /api/v1/admin/store-binding 由管理员和超级管理员绑定已注册 App 用户，shopId 为空时撤销。每个账号最多一条有效管理关系，保留历史关联用于推荐反作弊。每次请求重新判断权限，写入店铺时在事务内复核归属和版本。商家仅可读取本店快照、读写本店装修、上传图片、读取翻译语言选项和请求商品翻译。禁止更改平台语言、地区、导航、资金及角色。

GET 和 PUT /api/v1/admin/store 通过 revision 检查并发写入，冲突返回 409。每店最多 100 件商品、20 个板块，每个板块最多 24 个项目。金额使用整数分。POST /api/v1/admin/translate-product 仅翻译文字，保留正文结构和图片。未保存译文不会发布。

公开接口 GET /api/v1/people/{userId} 和 /connections 提供个人动态及关系列表。GET /api/v1/shops/{shopId} 和 /products/{productId} 只返回启用店铺、上架商品及匹配语言的内容。店铺底部通过 GET /api/v1/shops/{shopId}/reviews 分页读取店铺直评及商品评价，商品与自定义条目通过带 itemId 的评论接口读取独立评分。文章评论不进入店铺。评价支持 1 至 5 星、匿名和最多六张本人上传的照片。历史无星评论不参与均分。禁言账号不可发布评价或上传评价照片。PUT /api/v1/shops/{shopId}/favorite 按用户、店铺和可选商品 ID 幂等收藏或取消，GET /api/v1/me/store-favorites 返回可见收藏。公开主页沿用文章分发规则，排除草稿和仅专栏可见的文章。

## 接口性能验收

以响应头 `Server-Timing` 中的 `worker` 为服务端处理时间，目标每次小于 250 ms。单独记录包含网络的往返、数据库和认证时间。不要把含外部服务的耗时从总数里扣掉。运行 `node backend/supabase/benchmark.mjs 10` 串行抽样公开接口，可通过 `BENCH_ORIGIN` 选择测试站点，详情会生成正常浏览凭证。失败、超时及超标都会返回非零退出码。

运行 `TRIP_ASSERT_TIMINGS=1 bash backend/supabase/integration.sh` 在一次性数据库里按 OpenAPI 操作统计成功请求，缺失或超标会失败。该环境模拟了 Supabase Auth、AI 和对象存储，不能替代真实登录、上传和翻译测速。CI 默认输出耗时。

无坐标公开地区字典按实例和语言缓存最多 30 秒，当前实例管理端写入地区、语言、文章后清空，其他实例最多滞后 30 秒。定位、权限、关注、曝光与浏览凭证不共享缓存。每分钟运行结算任务，其他 Serverless 部署也需配置同频调度。

## 删除文章评论

`DELETE /api/v1/comments/{commentId}/thread` 仅允许一级评论作者删除整楼。数据库在同一事务中删除一级评论、所有通过 root_id 关联的回复及相关点赞，不影响其他楼。未登录返回 401，非本人、目标为回复或不存在返回 404。原单条删除接口保留，供删除本人回复和兼容旧版确认提示。

## 互动通知

文章点赞、文章一级评论发给文章作者。评论点赞和楼中楼回复发给被点赞或被直接回复的评论作者。本人互动、取消点赞、重复提交不新增消息。站内信和每台设备的发送任务与互动在同一事务写入，未登记推送也能收站内信。

Android 登录后通过 contract 的 PUT /api/v1/me/push-device 注册 FCM Token。服务端按验证后的登录有效期限制设备绑定，登出解绑，账号切换后按当前设备归属投递。沿用 Worker 每分钟定时任务，从 PostgreSQL 领取最多 20 条，跳过已读和超过一小时的消息。失败退避重试，最多尝试 5 次，FCM 报 UNREGISTERED 清除失效设备。推送仅携带互动类型和消息 ID，不发送评论正文。

dev 环境的 GitHub Actions Secret FCM_SERVICE_ACCOUNT 存放独立测试项目中只用于 FCM 发送的服务账号 JSON，需要 cloudmessaging.messages.create 权限。CI 将其作为 Worker Secret 发布。私钥不能放入 App、仓库或日志。未配置时不调用 Firebase。生产环境使用独立项目和凭证。

## 商家咨询

- 用户端和后台分别通过 `/api/v1/me/chats` 与 `/api/v1/admin/chats` 读写。会话按用户和店铺唯一，用户只能访问自己的会话。客服、管理员和超级管理员共享接待队列，商家按服务端绑定店铺过滤。商家可从人员管理授权或沿用原有 App 用户店铺绑定，保存装修时在事务内复核当前授权。
- 图片消息传 JPEG 的 Base64 字符串，最多 280 万字符。Worker 为每张图生成独立 AES-GCM 密钥，R2 只保存密文。列表返回 `hasImage` 标识，读取图片时 GET 同时传入会话 `id` 和消息 `image`，服务端按当前会话权限校验后解密。
- POST 支持 open、text、image、product、read。发送按会话、发件人和请求 UUID 去重。服务端从本店在售商品生成卡片快照。GET 指定 id 时按序号取最近 50 条，before 指向已加载的最早消息。after 指向本地最新消息，仅返回该会话中严格晚于游标的消息，按序号升序每批最多 50 条。响应回传有效 after 时，more 表示还有更新的消息。游标失效时返回最近一页且不回传 after，客户端据此替换旧缓存。用户和接待方分别确认已读，按 through 截止，接待方共享已读状态。
- Worker 的 CHAT_EVENTS Durable Object 使用一次性凭证，登录后通过 GET 的 listen=1 领取，30 秒有效。客户端通过 `/api/v1/chat-events` 的 WebSocket 子协议提交凭证。只广播刷新信号，正文通过授权 HTTP 接口读取。断线降级轮询，未绑定 Durable Object 的部署可独立使用 HTTP。
- 回复与推送任务在同一数据库事务写入。配置 FCM_SERVICE_ACCOUNT 后优先在 Worker 后台派发，失败由定时任务重试。仅传会话 ID、消息 ID 和事件类型，不传正文。未配置凭证时仍可使用站内会话。

## 开屏广告

`GET /api/v1/home/launch-ad` 仅返回启用且商家有效的单个广告位，否则返回 `{ "ad": null }`。`GET` 和 `PUT /api/v1/admin/launch-ad` 使用 Navigation 权限，保存时校验平台媒体记录、素材类型和商家，时长限定 1–15 秒。新视频使用加密 HLS，转码完成后才能启用。中插广告独立使用 /api/v1/admin/midroll 配置。
