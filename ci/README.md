# GitHub Actions 发布手册

仓库统一从 [Deploy dev](../.github/workflows/dev.yml) 发布。禁止从个人电脑发包，关闭 Cloudflare Git 自动部署和其他重复发布入口。当前只实现测试发布。生产也必须走受保护的 GitHub Actions，生产工作流、账号、域名与审批另行配置，dev 无权发布生产。

## 触发规则

当前暂停 iOS 发布。推送 dev、手动运行、公共依赖变更和 `[deploy all]` 均跳过 iOS 原生包、模拟器和 OTA，不更新 dev-ios 检查点。恢复时将 [工作流](../.github/workflows/dev.yml) 扫描步骤的 `ENABLE_IOS_RELEASE` 改为 `"true"`，从上次成功发布继续扫描。

在 dev 最新提交的标题中加入 `[deploy all]` 可显式触发所有已启用目标发布。仍按各平台的原生变更和基线选择打包或 OTA。缺少 REVOPUSH_ACCESS_KEY 时仅构建测试包。未注册基线的记录不包含基线标识，恢复凭证后下次发布将重新打包并注册基线。

iOS 需要原生构建但缺少签名配置时，CI 生成与 macOS runner 同架构的模拟器 Release 包，保留 30 天，禁用 OTA，不注册真机基线。从 Artifacts 下载 yellow-trip-ios-simulator 开头的压缩包，解压外层后在 Mac 执行 `ditto -x -k YellowTrip.app.zip .`，启动模拟器并执行 `xcrun simctl install booted YellowTrip.app`。真机 IPA 需要下表的三项签名凭据。配齐后可通过 `[deploy all]` 触发重建。

同一个测试 APK 支持 ARM64、ARMv7 手机和 Windows 上使用 x86_64 系统镜像的 Android 模拟器。打开 GitHub Actions → Deploy dev → 对应运行的 Summary → Artifacts，下载 yellow-trip-android 开头的压缩包并解压安装。保留 30 天，下载需要仓库读取权限。仅 OTA 的更新不重新生成 APK。测试签名仅用于开发环境，勿用于商店发布。

每次推送 dev 都会扫描。首次接入时每个没有成功记录的目标全量构建一次。之后按目标比较上次发布的 SHA 和当前 HEAD，包含新增、删除和重命名。规则见 [changes.mjs](./changes.mjs)。

| 变更 | 触发目标 |
| --- | --- |
| admin/ | Cloudflare Pages |
| backend/ | Cloudflare Workers 测试环境 |
| app/ 业务代码、普通图片 | Android 和 iOS 各自判断 OTA |
| app/android/ 或 app/ios/ 中已跟踪的原生文件 | 对应平台重打包 |
| app/ 原生配置、插件、依赖清单、图标或启动图 | Android 和 iOS 都重打包 |
| contract/、shared/、packages/、assets/、根依赖清单、pnpm 工作区配置和锁文件 | **Admin、Backend、Android、iOS 全部重新发版**。App 遇到依赖清单、锁文件或原生代码改动重打包，纯契约代码变更可走 OTA |
| 仅 Markdown 文档或设计稿 | 已有成功记录时跳过 |

新增公共依赖目录时同步更新 [公共路径规则](./changes.mjs) 和 [全端测试](./release.test.mjs)。同一 dev 工作流串行，四个目标可并行，局部失败不取消其他目标。每个目标在外部发布完成后才写入 [GitHub Deployments](https://docs.github.com/en/rest/deployments/deployments)，task 为 yellow-trip-dev，环境分别为 dev-admin、dev-backend、dev-android、dev-ios。保留这些记录供后续扫描使用。GitHub 的 dev 环境单独用于凭证和分支限制。

## 首次配置

1. 将整个 Monorepo 放在同一个 GitHub 仓库，包含 .github、各模块和 pnpm-workspace.yaml 和 pnpm-lock.yaml。保护 dev 分支，限制推送权限，要求审核工作流和发布脚本。允许 Actions 读取 contents、读取和写入 deployments。
2. 创建 GitHub Environment **dev**，仅允许 dev 分支部署。按下表填写 Variables 和 Secrets。签名文件以单行 Base64 存储，禁止提交私钥。各目标独立配置，可先接通其中一个。
3. 创建独立的 [Pages Direct Upload](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) 测试项目，主分支设为 dev。为测试 Worker 开通 workers.dev，确认 [Wrangler 配置](../backend/wrangler.jsonc) 中的服务名。令牌分别限制在目标测试账户的 Pages 编辑和 Workers Scripts 编辑权限。[Workers CI 指南](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
4. 在 Revopush 为 Android、iOS 分别创建应用，分别取 Staging 部署键。iOS 需要匹配 Bundle ID 的 Apple Distribution 证书和包含测试设备的 Ad Hoc profile。Android 使用固定签名密钥，后续版本保持一致。
5. 推送 dev，检查 Actions 日志及签名包 Artifacts。安装新包后再推送一次纯 JS 改动，验证两端命中对应构建号、冷启动更新和回退。检查 Pages 页面、Worker 的 GET /health。纯 contract 源码提交应有四个发布任务。未部署的新提交可以在 dev 最新提交上重跑工作流，旧提交会被拒绝。

| 范围 | Variables | Secrets |
| --- | --- | --- |
| Admin | CLOUDFLARE_ACCOUNT_ID、CF_PAGES_PROJECT | CF_PAGES_TOKEN |
| Backend | CLOUDFLARE_ACCOUNT_ID | CF_WORKERS_TOKEN |
| App 共用 | APP_IDENTIFIER，默认 com.yellowtrip.app | REVOPUSH_ACCESS_KEY |
| Android | REVOPUSH_ANDROID_APP = YellowTrip-Android | REVOPUSH_ANDROID_STAGING_KEY、ANDROID_KEYSTORE_BASE64、ANDROID_STORE_PASSWORD、ANDROID_KEY_ALIAS、ANDROID_KEY_PASSWORD |
| iOS | REVOPUSH_IOS_APP = YellowTrip-IOS | REVOPUSH_IOS_STAGING_KEY、IOS_P12_BASE64、IOS_P12_PASSWORD、IOS_PROFILE_BASE64 |

以上配置可使用仓库级 Actions Variables 和 Secrets。dev 仅取当前平台的 Staging 键。生产键 REVOPUSH_ANDROID_PRODUCTION_KEY 和 REVOPUSH_IOS_PRODUCTION_KEY 预留给生产工作流。四个部署键均不能代替 REVOPUSH_ACCESS_KEY。

## 失败恢复

- 修复配置或服务后，在最新 dev 提交上重新运行完整工作流。某目标失败时不会推进该目标的发布记录。若远端已成功但写入 GitHub 记录失败，应先核对远端状态，重试可能产生新的原生包。
- 仅修改 GitHub 变量不会产生代码差异。更换应用标识、签名或部署键时同步提升 app/package.json 版本并更新锁文件，重新安装新包。不要重置本工作流的运行编号。
- 本地只做验证。在根目录执行 `pnpm install --frozen-lockfile` 和 `pnpm -C ci test`。测试使用临时 Git 仓库和模拟 API，无需真实部署凭证。
