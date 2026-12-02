# YugiohDeckRulingIndex

游戏王卡组与单卡裁定索引站，集中整理各系列的裁定、持续适用效果、注意事项、自肃和召唤条件，方便玩家与裁判学习、查阅。

项目由 SRDS 及多位中国大陆裁判共同支持。

> **比赛使用提示：** 本站首页明确提示，在比赛过程中使用本页面可能受到警告以上判罚。请遵守赛事规定。

## 功能介绍

| 功能 | 说明 |
|---|---|
| 卡组索引 | 首页以卡片形式展示各系列入口及更新标记 |
| 卡组裁定 | 按系列整理裁定、效果适用、注意事项、自肃与召唤条件等内容 |
| 单卡裁定 | 提供部分单卡的独立裁定页面，并支持在其他页面引用 |
| 卡组预览 | 展示主卡组、额外卡组与副卡组，支持展开查看分享码卡组 |
| 卡片信息 | 在已接入的页面中，通过悬停或点击查看卡片详情、正文中的卡名效果 |
| MyCard 前排卡组 | 根据排行快照及系列映射，在对应页面展示相关构筑 |
| 实验性效果标记 | 部分页面提供效果状态开关，辅助手动记录；开关本身不进行规则判定 |

各页面的内容与功能接入情况可能不同。

## 技术组成

| 部分 | 使用技术 |
|---|---|
| 页面与样式 | HTML、CSS、Typerite 模板 |
| 页面交互 | 原生 JavaScript、jQuery、模板配套插件 |
| 数据存储 | 静态 JSON 文件 |
| 排行同步 | Python 标准库、GitHub Actions |
| 卡组代理 | Vercel Serverless Function（TypeScript） |

### 卡组裁定接口

卡组页面和外部调用方可以通过统一接口读取五个栏目。`deck` 支持卡组中文名、别名和页面文件名，`section` 可选。

```text
GET /api/deck-rulings?deck=影依&section=ruling
GET /api/deck-rulings?deck=影依&section=裁定&format=json
```

可用的 `section` 值为 `ruling`、`notes`、`continuous-effects`、`restrictions` 和 `summon-conditions`，也支持对应的中文栏目名。省略 `section` 时返回五个栏目。

默认的 `format=html` 保留原有响应结构，`content` 为 HTML 字符串，查询五栏时为按栏目键索引的 HTML 对象。使用 `format=json` 时返回 `version: 2`，单栏的条目位于 `content.groups[].entries[]`，五栏的条目位于 `content[栏目键].groups[].entries[]`。`references` 保存跨页引用的来源和条目 ID，调用方可按需查询来源栏目。`data/deck-rulings.json` 是卡组索引，正文在 `data/deck-rulings/` 下按卡组分别保存。

## 项目结构

```text
YugiohDeckRulingIndex/
├── index.html                    # 首页及卡组索引
├── header.html                   # 公共导航
├── footer.html                   # 公共页脚
├── page-about.html               # 项目介绍与反馈入口
├── decks/                       # 卡组裁定页面与卡组共享片段
│   ├── Maliss.html               # 卡组裁定页示例
│   ├── Magnet.html               # 磁石战士
│   ├── Time_Dark_Magician.html   # 时间黑魔术师
│   ├── Embed_K9.html             # K9 共享片段
│   └── Embed_Magistus.html       # 大贤者共享片段
├── cards/                       # 单卡裁定页面
│   ├── Ars_Magna.html            # 奥艺
│   └── Fydraulis Harmonia.html   # 调和之天救龙
├── css/                          # 网站、卡组预览与标记工具样式
├── images/                       # 页面图片与卡组封面
├── js/
│   ├── main.js                   # 公共组件与页面交互
│   ├── deck-names.js             # 从页面标题读取名称并设置封面
│   ├── deck-cards.js             # 首页卡组卡片渲染
│   ├── deck-viewer.js            # 卡组渲染与卡片信息展示
│   ├── mc-deck-previews.js        # MyCard 快照匹配与展示
│   └── judge-tool.js             # 实验性效果状态开关
├── data/
│   ├── mc-leaderboard.json       # MyCard 排行快照
│   └── mc-series-pages.json      # 系列名称与裁定页映射
├── scripts/
│   └── sync-mc-leaderboard.py    # 排行快照同步脚本
├── api/
│   └── deck-proxy.ts             # 外部卡组页面代理
├── .github/workflows/
│   └── sync-mc.yml               # 定时同步工作流
└── readme.txt                    # 原始模板说明与授权条款
```

## 内容维护

### 更新已有卡组

打开 `data/deck-rulings/页面名.json`，例如 `data/deck-rulings/Albaz.json`。根据 `sections` 下的栏目键找到对应的 `groups`，在该组的 `entries` 数组中新增或编辑条目。普通条目只需填写 `text`，确定的日期写入 `date`，效果原文逐条写入 `quotes`。正文中的 `\n` 显示为换行，`[文字](https://…)` 显示为链接。

```json
{
  "id": "unique-entry-id",
  "text": "裁定说明。",
  "date": "2026-01-01",
  "quotes": ["相关效果的完整原文。"]
}
```

已有 `id` 的条目应保留原 ID。跨页引用在分组的 `references` 中维护，填写 `page`（相对于 `decks/`）、`section` 和来源分组的 `groupId`。填写 `entryIds` 可指定条目，省略则引用来源分组的全部条目。按需更新 `index.html` 中该卡组的 `data-updated` 标记。单卡裁定在 `cards/` 中维护。

MyCard 构筑由同步脚本自动维护首页日期：按系列比较同步前后的构筑码集合，仅在构筑新增、删除或卡组码变化时，将对应卡组的 `data-updated` 更新为同步当天的北京时间日期（`YYYY-MM-DD`）。排名、积分、排列顺序或相同构筑的重复次数变化不会触发日期更新。首次同步没有旧快照时，按空构筑集合比较。

同步后有 JSON 构筑的页面会清空 `div#deck-raw` 内部内容，保留 DIV 本身及其他属性。系列退出前排时，从上一份快照保留第一份有效构筑到 `old_decks`（按页面名索引），页面显示 `old`，并在连续空缺的同步中继续保留；重新出现当前构筑时删除该历史记录。历史构筑不计入当前前排的 `players` 和 `total`。

没有 JSON 历史但仍有静态构筑的页面，只保留 `deck-raw` 中第一份构筑，并添加 `data-old="true"`，页面显示 `old · 历史构筑`。如果原本没有任何可用构筑，不生成虚构的历史记录。静态构筑清理或 old 标记变化也会更新首页日期。

页面名称由 `<title>` 提供，导航名称与首页卡片名称会读取对应页面标题。

首页和公共导航会读取 MyCard 快照及系列映射，按源站“前100名 · 卡组分布”的主系列人数降序排列，同人数按中文名称排序。首页的码丽丝始终置顶，导航中的码丽丝正常参与排序。一个页面映射多个系列时，取其中最靠前的位置；未上榜、未映射的卡组及空链接占位项排在后面，保留原有相对顺序。数据加载失败时保留原顺序。排序只调整浏览器中的显示顺序，不修改 HTML 中的入口排列或 `data-updated` 日期。

### 新增卡组

1. 参考已有卡组页面，在 `decks/` 中创建新的 HTML 文件，填写标题并保留五栏的 `data-ruling-content` 容器。在 `data/deck-rulings/` 下创建该卡组的 JSON，再在 `data/deck-rulings.json` 的 `decks` 中登记页面路径、名称和 JSON 文件名。页面中的公共样式、脚本和图标使用 `../css/`、`../js/` 等相对路径。
2. 在 `index.html` 中添加 `<deck-card data-page="decks/页面名.html">` 入口。
3. 在 `header.html` 的卡组列表中添加 `decks/页面名.html` 链接。公共脚本按导航文件的位置解析链接，兼容根目录与子目录页面。
4. 添加封面图片；按默认规则使用以下路径：
   - 首页封面：`images/thumbs/masonry/页面名-600.jpg`
   - 详情封面：`images/thumbs/single/standard/页面名-2000.jpg`
5. 如需展示 MyCard 前排构筑，在 `data/mc-series-pages.json` 中维护系列名称映射。映射键使用不带目录的文件名（例如 `Magnet.html`），同步脚本从 `decks/` 读取页面；历史构筑标识保持不变。

默认图片路径中的“页面名”指 HTML 文件名去掉 `.html` 后的部分。

### 共享单卡裁定

单卡裁定页面统一放在 `cards/`，导航链接使用 `cards/页面名.html`。卡组页通过 `.ruling-include` 元素的 `data-ruling-source` 指定来源页面与内容选择器，例如 `../cards/Ars_Magna.html #ars-magna-ruling > p`。公共脚本负责加载引用内容，便于集中维护多页共用的裁定。含空格的文件名在 URL 中使用 `%20`。

卡组页还会根据构筑名称自动引用单卡资料：先按 `data/mc-series-pages.json` 的主系列映射收集本页的全部有效前排构筑，无前排构筑时使用本页 `old_decks` 历史构筑。任一构筑的完整名称包含 `data/card-ruling-pages.json` 中某项 `aliases` 的名称，就从其 `page` 页面引入对应栏目。时间黑魔术师兼容“时间之黑魔术师”“城之内”，奥艺兼容“大艺术”，调和之天救龙按本名匹配；仅有卡号、没有名称的静态 YDK 不据此推断。

自动引用保留裁定、注意、持续适用的效果、自肃、召唤条件及待核实的栏目归属、完整效果和来源链接；缺失栏目会自动补建，已有同来源、同栏目手工引用不会重复添加。此功能在浏览器加载时生效，读取配置指定的来源原文，不将正文复制写入引用方文件。新增来源时，在 `data/card-ruling-pages.json` 的 `cards` 数组中配置 `page`（相对站点根目录的路径）和非空名称数组 `aliases`；`cards/` 源页面栏目使用紧邻 `<h2>` 的带唯一 `id` 的 `.auto-number` 容器。时间黑魔术师的正文在 `data/deck-rulings/Time_Dark_Magician.json` 中维护。标记为 `own: true` 且带有 `id` 的分组，可供其他卡组自动引用。

`Embed_K9.html` 与 `Embed_Magistus.html` 是卡组共享片段，保存在 `decks/`，由同目录的页面加载。图片继续保存在根目录的 `images/`。页面迁移后的访问地址为 `decks/页面名.html` 或 `cards/页面名.html`。

## MyCard 数据同步

同步脚本从以下接口分页读取排行数据，目标范围为前 100 名：

```text
https://ygo.xyk.one/mc/api/leaderboard?page={page}
```

处理结果保存到 `data/mc-leaderboard.json`。前端依据
`data/mc-series-pages.json`，将卡组主系列匹配到对应裁定页面。

### 手动同步

推荐使用与工作流一致的 Python 3.12。脚本仅使用标准库，无需额外安装 Python 依赖。

```bash
# 拉取最新排行并更新本地 JSON 快照
python scripts/sync-mc-leaderboard.py
```

### 自动同步

GitHub Actions 工作流配置为每天北京时间 **06:00** 触发，也支持在 Actions 页面手动运行。

工作流会在快照发生变化时自动提交并推送更新，同时提交构筑变化所对应的 `index.html` 日期更新及系列 HTML 中的静态构筑清理，需要仓库允许 Actions 写入内容。手动运行同步脚本也会更新这些页面。实际运行与数据更新情况可在工作流记录中查看。

前端展示的是最近同步的快照，更新时间可与源站实时排行存在差异。卡组详情页在可见时每分钟检查本站快照，切回页面时立即补查；检测到构筑后自动移除相关卡片兜底，改为展示构筑。

首页和公共导航的卡组排序也跟随这份定时同步的快照，不直接请求源站实时接口；刷新页面后读取最新同步结果。

## 外部资源

| 来源 | 用途 |
|---|---|
| [百鸽](https://ygocdb.com/) | 卡片资料与详情页面 |
| 卡图 CDN | 卡组预览图片及备用图片 |
| [MyCard 前排数据](https://ygo.xyk.one/mc) | 排行与构筑快照来源 |
| `deck.ourygo.top` | 外部卡组页面 |
| [Styleshout](https://www.styleshout.com/) | Typerite 页面模板 |

外部服务的可用性会影响对应图片、资料或预览功能。

## 反馈与贡献

欢迎反馈裁定错误、提出新增卡组需求，或提供整理好的资料。

可通过项目关于页面提供的
[腾讯文档](https://docs.qq.com/sheet/DSFBKTEtGRWNaV0Fr)
提交反馈。

建议附上相关页面、具体问题、修正建议及裁定出处，方便维护者核对。

## 致谢与授权

感谢梅洛、蹦蹦、米吕及参与资料整理和维护的中国大陆裁判，感谢 SRDS 的支持，网站由水橋パルスィ提供。

网站基于 Styleshout 的 Typerite 模板开发。模板授权与署名要求详见
[readme.txt](readme.txt)，使用和再发布时请遵守其中的条款，并保留所需署名链接。

模板授权不代表项目内全部资料及第三方资源使用相同许可；相关内容应遵循各自的授权条件。
