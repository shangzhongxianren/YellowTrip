# Yellow Trip 设计交付

[完整画板](./index.html) · [浅色总览](./preview/board-light.png) · [深色总览](./preview/board-dark.png)

使用浏览器打开画板即可离线查看。点击任意设计稿可打开独立 SVG，文字保留为文本，组件按名称分组。评论状态页是多种状态的对照稿。

| 页面 | 浅色 SVG | 深色 SVG | 设计尺寸 |
| --- | --- | --- | --- |
| 启动屏 | [浅色](./screens/launch-light.svg) | [深色](./screens/launch-dark.svg) | 390 × 844 |
| 首页 | [浅色](./screens/home-light.svg) | [深色](./screens/home-dark.svg) | 390 × 1643 |
| 详情页 | [浅色](./screens/detail-light.svg) | [深色](./screens/detail-dark.svg) | 390 × 1884 |
| 评论状态 | [浅色](./screens/comments-light.svg) | [深色](./screens/comments-dark.svg) | 390 × 1026 |
| 登录入口 | [浅色](./screens/welcome-light.svg) | [深色](./screens/welcome-dark.svg) | 390 × 844 |
| 手机号登录 | [浅色](./screens/login-light.svg) | [深色](./screens/login-dark.svg) | 390 × 844 |
| 国家与地区 | [浅色](./screens/country-light.svg) | [深色](./screens/country-dark.svg) | 390 × 844 |
| 邮箱登录 | [浅色](./screens/email-light.svg) | [深色](./screens/email-dark.svg) | 390 × 844 |
| 短信发送中 | [浅色](./screens/send-sms-light.svg) | [深色](./screens/send-sms-dark.svg) | 390 × 844 |
| 短信倒计时 | [浅色](./screens/verify-light.svg) | [深色](./screens/verify-dark.svg) | 390 × 844 |
| 邮件发送中 | [浅色](./screens/send-email-light.svg) | [深色](./screens/send-email-dark.svg) | 390 × 844 |
| 邮箱倒计时 | [浅色](./screens/verify-email-light.svg) | [深色](./screens/verify-email-dark.svg) | 390 × 844 |
| 协议确认 | [浅色](./screens/consent-light.svg) | [深色](./screens/consent-dark.svg) | 390 × 844 |
| 验证码错误 | [浅色](./screens/invalid-light.svg) | [深色](./screens/invalid-dark.svg) | 390 × 844 |
| 返回确认 | [浅色](./screens/exit-light.svg) | [深色](./screens/exit-dark.svg) | 390 × 844 |
| 注册资料 | [浅色](./screens/register-light.svg) | [深色](./screens/register-dark.svg) | 390 × 844 |
| 发送失败 | [浅色](./screens/failed-light.svg) | [深色](./screens/failed-dark.svg) | 390 × 844 |
| 重新发送 | [浅色](./screens/resend-light.svg) | [深色](./screens/resend-dark.svg) | 390 × 844 |
| 验证码过期 | [浅色](./screens/expired-light.svg) | [深色](./screens/expired-dark.svg) | 390 × 844 |
| 验证中 | [浅色](./screens/checking-light.svg) | [深色](./screens/checking-dark.svg) | 390 × 844 |

## 登录与注册

- 手机输入栏显示所选地区的国旗、国际区号和下拉箭头，读屏名称及选择列表保留地区名称。短信和邮件发送失败时，错误提示紧贴输入框下方左对齐，按钮位置保持不变。登录入口和两种表单的协议区排在最后，靠近底部安全区。勾选框与协议文字作为一行整体居中，下一行注册说明单独居中。小屏或键盘出现时允许随内容滚动。

[浅色流程](./preview/auth-light.png) · [深色流程](./preview/auth-dark.png)

- 入口页并列提供手机号和邮箱。短信页按名称或区号搜索支持的国家和地区，按所选地区校验本地号码。协议默认不勾选，未同意时提示用户阅读并确认。Google 和 iOS 上的 Apple 入口仅预留。接入后，第三方授权成功即可跳过验证码。取消授权保留当前输入。第三方按钮为示意，开发时使用各平台的官方资源。
- 短信与邮箱共用六位验证码页面，按渠道展示脱敏地址和修改入口。六格共用一个输入框，支持粘贴与系统自动填充。倒计时以服务端为准，验证码错误或过期时就地提示。
- 未勾选时点获取验证码或第三方入口，弹出协议确认框，拒绝则不发送。发送中锁定目标和按钮，成功后才进入验证码页。失败保留输入并允许重试。短信和邮件共用重试规则。
- 按渠道与接收地址保存重发截止时间，切后台或返回后按剩余时间恢复。到期可重发，重发成功清空旧码并重新计时。重发等待时间和验证码有效期独立。
- 六位填满自动验证，验证中避免重复提交。返回时确认是否中断，继续验证保留输入，确认返回清空验证码并保留账号。
- 老用户验证成功后返回发起登录的页面。新用户填写昵称，可选头像，点击完成注册后返回。关闭登录不执行此前待确认的操作。
- 小屏或键盘弹出时压缩留白并允许滚动，保持输入项和主按钮可见。协议文本可换行，验证码格均分可用宽度。

## 启动屏与字标

[深浅色并排预览](./preview/launch-pair.png) · [浅底字标](../assets/brand/wordmark-light.svg) · [深底字标](../assets/brand/wordmark-dark.svg)

Yellow Trip 使用专门绘制的矢量字形，前倾 9°，字母 i 的圆点沿用品牌黄。使用相应背景版本的 SVG，保持 230∶44 宽高比，保留可访问名称 Yellow Trip。启动屏上的标志宽 96，字标宽 184，二者间隔 21。城市插画贴底，按宽度等比缩放。

## AI 读取顺序

1. 读取 [manifest.json](./manifest.json) 选择画板和主题。所有路径包含各图层的 `uri` 均从该清单所在目录解析。
2. 读取 [tokens.json](./tokens.json) 和 [components.json](./components.json) 获取颜色、字体、布局、状态转换和交互约定。合并 `base` 与对应主题的颜色。排版数组依次表示字号、字重、行高。
3. 读取所选画板同名 JSON。按 `component` 和 `children` 建立组件层级，按 `id` 对照 SVG 分组。坐标以画布左上角为原点，文字按 `centerY` 垂直居中。长图尺寸仅供校对，实际内容按可用宽度、文本和图片比例排版。
4. 图标引用 [assets/icons](../assets/icons/)，线性图标沿用图层的描边与填充，分类图标保留渐变。照片为 AI 生成的示例素材，使用 3 × 3 图集，`tile` 从 0 起按行排列，每格 418 × 418。原始 Logo 见 [品牌原图](../assets/yellow-trip-logo.jpg)，[矢量稿](../assets/brand/yellow-trip.svg) 依照原图描绘。
5. 按相同主题对照 `preview/` 的两倍分辨率长图检查。系统状态栏和底部手势条仅表示安全区，运行时交给系统绘制。平台字体差异可能导致文字换行变化。

## 行为与边界

- 启动屏根据系统或已保存的主题显示，品牌居中，城市插画贴底。内容就绪后进入首页，不设置额外等待。
- 首页和详情页的固定栏在长图底部各展示一次。各自的滚动容器预留底栏与安全区空间，列表末尾和最后一条评论始终可以完整滚出。
- 点击首页封面时匹配详情页的共享元素标识。返回后恢复列表位置。系统开启减弱动态效果时改用淡入淡出。
- 详情右上角调起系统分享，内容包含标题、封面和文章链接。平台负责分享面板的外观。
- 详情示例共 8 条评论与回复，包含 4 条主评论、2 条展开回复和 2 条收起回复。回复他人的回复时显示目标昵称，最多缩进一级。
- 评论状态稿展示加载、空列表、加载失败、编辑回复、发送中、发送失败与已发布。失败时保留内容并允许重试。点赞、收藏和折叠同时提供可访问名称与选中状态。
- 设计稿中的城市、人物、店铺、地址、评分和数字均为示例。

