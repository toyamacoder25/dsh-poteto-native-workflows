# 土豆姐原生工作流 · Poteto Native Workflows

把 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 的 36 个流程技能和 24 条原则，放进 DeepSeek Harness 的侧栏，按一个任务真正发生的顺序慢慢读。

**60 / 60 篇已补齐中文精译**。每篇都能原地切换到英文原文；代码块、命令、路径和模型 slug 原样保留。

![总览](assets/screenshot-01-overview.png)

## 直接打开 HTML

在 DSH 里打开插件，点页面右上角的「在浏览器打开」，系统默认浏览器就会打开完整的离线页面，DSH 可以继续留在旁边聊天。也可以直接双击仓库根目录的 [`poteto-native-workflows.html`](poteto-native-workflows.html)。它离线可用，跟随系统的浅色 / 深色主题，不需要安装 DSH 或联网。它和 DSH 插件由同一份 `src/` 源码、同一次构建生成，内容和交互一致；离线页面里不会出现这个按钮。

## 它做什么

- **按阶段浏览**：准备 → 设计 → 实现 → 验证与交付，另有贯穿全程的 3 个技能。每个阶段说明它在问什么、离开时要带走什么。
- **两种视角**：按阶段看，或按「流程技能 / 原则」看。24 条原则按核心、架构、验证、委派、元原则分组。
- **全文搜索**：能搜中文名称、中文简介、中文正文和英文原文；跨阶段技能在多个阶段出现，但总数不重复计算。
- **对照阅读**：抽屉里默认读你点开的语言，可随时切到另一种语言，滚动位置保留。
- **跟主题走**：使用 DSH 的主题变量，浅色、深色都能读；窄屏下变成适合手机阅读的单列布局。没有外部字体、脚本或图片请求。

它**只读**：不运行这些技能，不读取你的会话或已安装技能，不调用模型，也不改 DSH 配置。内容全部打包在插件自己里面。

## 页面

| 搜索 | 中文精译 / 英文原文对照 |
| --- | --- |
| ![搜索「复述」得到 10 条结果](assets/screenshot-02-search.png) | ![setup-pstack 的中文精译抽屉，右上角可切换到 English 原文](assets/screenshot-03-bilingual-drawer.png) |

| 24 条原则 | 深色主题与原文切换 |
| --- | --- |
| ![按核心、架构、验证、委派、元原则分组的原则视图](assets/screenshot-04-principles.png) | ![深色主题下打开用你的话复述的英文原文](assets/screenshot-05-dark.png) |

![414px 窄屏布局](assets/screenshot-06-mobile.png)

## 内容地图

保留上游顺序的完整中文名称列在下面。**阶段分组是这个浏览插件为了阅读做的编排，并不是上游的硬分类**；一个技能可以服务多个阶段，所以各阶段数量相加大于 36。`poteto-mode`、`poteto-help`、`automate-me` 是贯穿全程的底座。

| 阶段 | 名称 | 数量 | 流程技能（中文名） |
| --- | --- | ---: | --- |
| 01 | 准备 | 10 | 用你的话复述、说人话、用内行话说一遍、把问题再往深推一步、回忆工作近况、它是怎么运作的、为什么是这样、讲解、自己想办法、配置 pstack 模型 |
| 02 | 设计 | 5 | 架构先行、竞稿场、状态机建模与检查、用内行话说一遍、对抗审查 |
| 03 | 实现 | 8 | 测试驱动开发、蜂群并行、把纠错变成约束、TypeScript 最佳实践、给机器人做界面、干掉写给 agent 的废话、自己想办法、架构先行 |
| 04 | 验证与交付 | 14 | 性能基准核对清单、影响半径检查、对抗审查、先把评论清掉、把工作记录摊开、创建验证技能、创建形式化验证技能、维护验证技能、维护形式化验证技能、从会话里复盘、进度速报、进度速报视频、去掉 AI 腔、技术写作 |
| ∞ | 贯穿全程 | 3 | 土豆姐模式、土豆姐助手、自动化我的习惯 |

- **流程技能**：36 篇。每张卡片保留是否仅手动调用、所属阶段和上游路径。
- **原则**：24 篇。核心 10、架构 6、验证 5、委派 2、元原则 1。它们不独占某个阶段，属于设计、写代码、验收时的判断底座。
- 每篇详情底部都指向精确到 commit 的上游原文；原出处是 [cursor/plugins 的 pstack 目录](https://github.com/cursor/plugins/tree/main/pstack)，版本 `0.15.51`，commit `3f7f415a493a0d5d42c8a178469f0146e8e7f6a1`。

## 安装

需要 DeepSeek Harness，已在 **0.3.0-rc.3** 上实际安装并验证。

- **从插件市场**：收录后，在 DSH 的插件市场搜索「土豆姐原生工作流」或仓库名 `dsh-poteto-native-workflows` 安装。收录状态以市场为准。
- **从本地目录**：克隆或下载本仓库，在 DSH 的插件管理里添加本地插件目录，指向仓库根目录；启用后左侧栏出现金色土豆图标。命令行安装 GitHub 源码的方式以你所用的 DSH 版本说明为准。
- 插件是纯前端只读页面，没有运行时依赖，也没有安装脚本。

安装后，点左侧栏的「土豆姐原生工作流」，从「准备」开始读；想挪到独立浏览器窗口时，点右上角的「在浏览器打开」。

## 翻译说明

- 60 篇中文译文位于 [`translations/zh-CN/`](translations/zh-CN/)；与上游一一对应，不是合并改写。
- 这是**社区中文精译**，由 AI 辅助翻译并做结构与代码校验，**不是上游作者发布的官方中译**。术语（如 `Task`、`slug`、`Worktree`）和命令保持原样；有疑问时切到英文原文，两者都在。
- 每篇自动检查 frontmatter 的键、标题层级、列表与表格数量、fenced code 逐字一致、行内代码中的命令与路径没有丢失，见 [`scripts/verify-translations.py`](scripts/verify-translations.py)。这不等于人工逐句审校了 60 篇的每一处措辞；发现误译欢迎开 issue 或 PR。
- 上游快照原样保存在 [`upstream/`](upstream/)，包括 LICENSE、README 和它引用的配套文件。

## 开发

```bash
npm install
npm run build     # 重新生成 src/data.json、client.js 和 poteto-native-workflows.html
npm run verify    # 校验 60 篇译文与上游的结构、代码、链接
npm test          # 构建后跑 DSH 插件 41 项 + 离线 HTML 13 项真实浏览器回归
```

- 运行时零依赖。`npm install` 只安装测试用的 `playwright-core`；Python 构建只用标准库。
- `npm test` 会优先使用本机已有的 Chrome / Brave / Edge，也可以用 `BROWSER_BIN=/path/to/chrome npm test` 指定。机器上都没有时先执行 `npx playwright-core install chromium`。测试截图输出到 `test-results/screenshots/`（不提交）。
- `client.js` 和 `poteto-native-workflows.html` 都是已提交的构建产物；修改页面样式或文案请改 `src/` 下的源文件再构建，不要直接改它们。
- `client.js` 的「在浏览器打开」记录构建时离线 HTML 的绝对路径；移动仓库目录后重新执行 `npm run build`。
- 构建与检查只读本仓库内的上游快照和译文，不依赖工作区外路径。

```text
.
├── client.js                 # 构建产物：DSH 客户端入口，含全部内容、样式与交互
├── poteto-native-workflows.html # 构建产物：可双击打开的离线单文件页面
├── index.js                  # DSH 插件入口
├── cordis.patch.yml          # DSH bundle 声明
├── icon.svg                  # 侧栏图标源文件
├── locale/                   # 中英文插件名称与简介
├── src/
│   ├── client.template.js    # React 零依赖 UI 源码
│   ├── styles.css            # 页面样式
│   ├── render-markdown.cjs   # Markdown 渲染与表格、代码块包装
│   └── vendor/               # marked 及其许可证
├── translations/zh-CN/       # 60 篇中文精译
├── upstream/                 # pstack 0.15.51 上游快照
├── scripts/verify-translations.py
├── tests/plugin.test.cjs     # 37 项 DSH 插件浏览器回归
├── tests/standalone.test.cjs # 13 项离线 HTML 浏览器回归
└── assets/                   # 截图与 PNG 图标
```

## English

**Poteto Native Workflows** is a read-only DeepSeek Harness plugin that turns pstack 0.15.51 into a staged, searchable library in the sidebar. It ships all 36 workflow skills and 24 engineering principles from [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack) with a complete Chinese translation (60/60), toggled side by side with the original English. The stage view is an editorial reading order, not an upstream hard classification. Runtime has zero dependencies and makes no network requests. The same build also emits `poteto-native-workflows.html`, a self-contained single-file offline copy that follows the system light/dark scheme. Built and verified on DSH 0.3.0-rc.3.

## 许可与致谢

- 本插件代码与界面以 MIT License 发布，见 [LICENSE](LICENSE)。
- pstack 技能、原则与上游 README 来自 [poteto](https://x.com/poteto) 的 [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack)，MIT License，Copyright (c) 2026 Lauren Tan；原许可证保留在 [`upstream/LICENSE`](upstream/LICENSE)。中文译文是对这些 MIT 文本的衍生翻译，同样按 MIT 分发并保留署名。
- Markdown 渲染使用 [marked](https://github.com/markedjs/marked)，许可证见 [`src/vendor/marked.LICENSE.md`](src/vendor/marked.LICENSE.md)。
- 更完整的归属与修改说明见 [NOTICE.md](NOTICE.md)。
