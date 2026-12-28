# Yellow Trip 商家地图

## 范围与交互

- 在首页与消息之间增加地图，游客可用。保留原消息和个人页的内部编号，以免推送跳错页。
- 进入地图时沿用 App 前台定位与约三位小数精度。重新定位按钮重新请求，无法再询问时打开设置。拒绝、超时、关闭定位时按所选城市浏览，不显示虚构距离。无附近结果时显式切换到城市。
- GET /api/v1/map/shops 接收 regionId 和可选的成对 lat、lng。PostGIS 按 20 km 直线半径筛选，最多 60 家，优先近距离，同距离优先高评分。无坐标时按城市选取。响应禁止共享缓存。
- 使用平台现有可用商家及已发布文章，不采购 Places 数据。店铺表缺独立坐标，取范围内最新可见关联文章的坐标，每店一条。未关联坐标的店不显示。若文章坐标与门店入口不一致，需要运营核对。评价取自店铺评价，营业时间按商家填写内容展示。
- 关键词、分类仅筛选已返回的商家。密集处优先展示选中店与靠前推荐，全部结果均能从列表选取。点击点位或列表弹出图片与摘要，点上拉条、摘要或上滑会从底部展开现有 Shop 页，返回保留卡片。到这去使用 Google Maps 路线链接，仅传终点。

## 地图接入

- 使用 WebView 加载 Maps JavaScript API，双端共享 OverlayView 标记。模拟器没有 Google Play 服务。新增原生依赖后需新的 Android 基础包。Web 预览通过 iframe 复用地图。
- Google Cloud 账号已核对，测试环境选择 Yellow Trip Dev（yellow-trip-dev-7c32b），不改 YellowTrip。已在 API 库复核 Maps JavaScript API 已启用。未关联结算账号，未创建凭据或提交支付资料。
- 浏览器密钥会下发客户端，必须使用专用公开密钥，限制为 Maps JavaScript API 和允许的来源，设置配额。禁止使用服务端凭据。原生 WebView 的 baseUrl 取 App 的 apiOrigin，正式使用前需验证设备发送的 Referer。开发测试可使用 Google Maps Demo Key，禁止用于生产。
- 配置优先级为 Worker 的 PUBLIC_GOOGLE_MAPS_JS_KEY、App 的 EXPO_PUBLIC_GOOGLE_MAPS_KEY（Actions 由 dev 环境 GOOGLE_MAPS_JS_KEY 注入）。Worker 配置后可退出地图重进获取，不必替换基础包。未配置、鉴权失败或超时会明确显示位置示意，仅展示真实坐标相对分布，继续支持选店、详情和导航。

## 验证

- pnpm -C app run test:mock 覆盖坐标校验、距离、去重、详情关联。backend/supabase/integration.test.mjs 在 CI 的隔离 PostGIS 数据库验证真实查询。
- 设置 EXPO_PUBLIC_MOCK_API=1 运行 pnpm -C app run preview，再设置 MAP_ONLY=1 运行 pnpm -C app run test:preview，检查选点、卡片、详情、返回、搜索和空结果。
- Android 在深圳南头古城附近使用模拟位置 113.923,22.545，验证定位、重叠点、上滑及返回。底图成功的验收条件是可缩放的 Google 道路图和署名，位置示意不算通过。
