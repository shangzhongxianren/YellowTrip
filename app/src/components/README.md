# Yellow Trip 公共组件索引

下列组件已在 [index.tsx](./index.tsx) 导出。遵循[移动端 UI 开发规范](../../README.md#移动端-ui-开发规范)，从页面入口按以下方式导入。按钮尺寸随屏宽调整，图标按钮保留至少 44 × 44 的触控区。提交期间请将 pending 状态传给 loading 或 disabled。

```tsx
import { Button, IconButton, Tap, Icon, Label, Avatar, Photo, ListEnd, Spinner } from '../../components'
```

## 详情页通用组件

- [SlidePage](./SlidePage.tsx) 统一处理常规详情页的 Reanimated 入场和退出。
- Portrait 用于紧凑头像，缺图时显示昵称首字。OfficialBadge 通过 compact 切换到文章导航栏的小尺寸。
- [Skeleton](./Skeleton.tsx) 默认延迟 300 毫秒绘制，个人主页和店铺首屏使用 immediate。

## 操作组件

### Skeleton

从 `../../components/Skeleton` 导入。请求开始立即挂载，300 ms 后才绘制占位色，内容就绪时卸载。默认使用主题分隔色，圆角 5，宽高由实际容器提供。示例 `<Skeleton style={{ width: 40, height: 40, borderRadius: 20 }} />`，可选的 `style` 为 ViewStyle。评论用 `<CommentSkeleton />`，回复传 `reply`（默认 false）。首页用 `<FeedSkeleton single={false} />`，必传 single 指定单列或双列。首次加载按屏幕高度和卡片行高计算 rows，铺满可视区域。分页加载默认仅展示一排。Photo 的远程图片自动在原容器显示同尺寸骨架。

### Spinner

`<Spinner size={20} color="#121316" />` 使用 SVG 圆弧和 Reanimated 旋转，Android、iOS 共用同一实现。可选的 `size` 为直径，默认 20。可选的 `color` 为描边色，默认使用当前主题正文色。组件提供进度指示器无障碍角色，卸载时停止动画。

### Button

```tsx
<Button label="发送" loading={isSending} disabled={!canSend} onPress={sendComment} />
```

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| label | string | 是 | — | 按钮文案，同时作为默认无障碍名称 |
| variant | `'primary' \| 'secondary' \| 'text'` | 否 | primary | 主按钮使用品牌黄 |
| size | `'sm' \| 'md' \| 'lg'` | 否 | md | 控制字号、内边距和最小高度 |
| onPress | `() => void` | 是 | — | 可操作时触发 |
| disabled | boolean | 否 | false | 禁用交互 |
| loading | boolean | 否 | false | 显示 Spinner 并阻止重复提交，加载时保留原始对比度。lg 尺寸同时保留加载文案 |

### IconButton

```tsx
<IconButton icon="share" accessibilityLabel="分享文章" onPress={sharePost} />
```

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| icon | IconName | 是 | — | 取自[公共图标库](../../../assets/icons/)的受支持图标名 |
| accessibilityLabel | string | 是 | — | 描述操作，例如「分享文章」 |
| onPress | `() => void` | 是 | — | 可操作时触发 |
| size | `'sm' \| 'md' \| 'lg'` | 否 | md | 调整图标视觉尺寸，保留最小触控区域 |
| selected | boolean | 否 | false | 表示选中状态，如已收藏 |
| disabled | boolean | 否 | false | 禁用交互 |
| loading | boolean | 否 | false | 显示 Spinner 并阻止重复触发 |
| caption | string | 否 | 不显示 | 图标旁显示的计数或描述 |

## 其他公共组件

参数名后的 `?` 表示可选，无默认值的可选参数默认为 undefined。图标名以 [artwork.ts](../artwork.ts) 生成的联合类型为准。

| 组件 | 用途与示例 | Props |
| --- | --- | --- |
| Tap | 复合点击区域，封装按下与禁用反馈。`<Tap onPress={open}><Label>查看</Label></Tap>` | 必填 `children: ReactNode`，其余透传 PressableProps，如 `onPress`、`disabled`、`accessibilityLabel`。静态样式用 `style?: StyleProp<ViewStyle>`，支持 className |
| Label | 跟随主题和屏幕字号。`<Label bold>评论</Label>` | `children: ReactNode`、`size?: number = 14`、`bold?: boolean = false`、`muted?: boolean = false`、`color?: string` 覆盖默认颜色、`lines?: number` 限制行数、`style?: StyleProp<TextStyle>` |
| Icon | 公共 SVG 图标。`<Icon name="pin" size={16} />` | `name: IconName`、`size?: number = 22`、`color?: string` 默认主题正文色、`fill?: string` 默认无填充。分类图标保留原色 |
| Avatar | 圆形头像。`<Avatar uri={post.author.avatarUrl} />` | `uri: string \| null`，空值显示用户图标。可选 `size?: number = 24` |
| Photo | 用 expo-image 显示封面或图集。`<Photo uri={post.cover.url} />` | `uri: string`、`ratio?: number = 1`，Mock 图集按高宽比裁切，父容器提供尺寸 |
| ListEnd | 列表结束提示。`<ListEnd label="暂无更多评论" />` | `label?: string` 默认“暂无更多” |

商家信息、首页频道与评论编辑器当前由各页面独占，放在对应的 screens 目录。评论弹窗通过 [useComments](../screens/PostDetail/hooks/useComments.tsx) 打开，业务页面调用 `compose()` 或 `compose(reply)`。

## 维护要求

1. 新增公共组件时，登记组件名、用途、状态、源码链接、导入方式和最小可用示例。每个 Prop 写明类型、必填性、默认值和作用，事件注明回调参数。
2. 修改 Props、默认行为、主题或适配规则时，同步更新表格与示例。重命名或迁移要修正链接并说明替代用法，删除时移除失效条目。
3. 页面私有组件在各自的 `screens/<页面名>/components/` 管理。提升为公共组件时，在同次变更中加入本索引。
4. 提交前对照源码核对示例、Props 和导入路径，确认深浅色、小屏、大字号及交互状态符合移动端规范。

