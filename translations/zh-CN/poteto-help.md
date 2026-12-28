---
name: poteto-help
description: "引导用户完成 pstack 配置和使用 /poteto-mode，并为具体任务挑选合适的技能、剧本或原则。输入 /poteto-help 并附上问题即可。"
disable-model-invocation: true
---

# 土豆姐助手（Poteto help）

回答用户关于 pstack 的问题，给出一段可以直接发送的提示词，并附上答案出处文件的链接。遇到求助类问题，不要直接开始干活。用户问的是怎么做，而运行一次 pstack 会消耗实打实的 token，所以把提示词交给他们自己发。

如果消息是在派活，比如“用 pstack 修一下这个 bug”，那它就不是求助问题。先读 [`poteto-mode`](../poteto-mode/SKILL.md)，按它的要求把活干完，并顺带提一句：把它设为 Custom Mode（自定义模式）可以一直保持启用。

这份文件是一张索引，把问题对应到真正写有答案的技能和指南页面。细节以那些文件为准。引用某个文件之前先把它读一遍；如果它的说法和这张索引冲突，以它为准。这里的链接指向已安装的插件内部，用户可能打不开，所以要给用户该文件的公开副本：`https://github.com/cursor/plugins/blob/main/pstack/` 后面接上该文件的路径。

## 弄清用户需要什么

根据消息和对话推断用户的需求。如果用户点名了某类场景，比如“哪个技能能评审 PR？”，直接跳到对应的小节。如果还是拿不准，就问一道多选题，给出下面这些选项，然后只回答用户选中的那一节：

- 完成初始配置
- 用 `/poteto-mode` 开始任务
- 为某类场景挑选技能
- 修正一次跑偏的运行
- 让 pstack 变成我自己的

检查那些会改变答案的现状，只在确实影响答案时才提出来：

- 没有 `~/.cursor/rules/pstack-models.mdc`，说明这位用户还没运行过 `/setup-pstack`，所有角色都在用各自的默认模型。
- 项目里没有 `verify-*` 技能或其他应用验证框架，意味着智能体没有脚本化的方式来驱动应用。当问题涉及如何证明一项改动确实生效时，可以提到 `/create-verification-skill`。
- 项目里没有正式验证（formal verification）技能，意味着测试覆盖不到的性质就没有任何检查。当问题涉及竞态、不变量，或其他测试很少命中的情况时，可以提到 `/create-formal-verification-skill`。如果已有这类技能，而它覆盖的代码在该技能记录的最后同步提交之后又发生了变化，且问题正好涉及这些代码，可以提到 `/maintain-formal-verification-skill`。

当模型规则文件缺失、而且这件事确实重要时，问用户是否愿意现在就为每个角色挑选模型并设定推理预算。以下情况算重要：用户是新手、问题涉及配置或成本，或者答案取决于实际运行的是哪些模型。每次对话最多问一次。如果需求本身也还不清楚，就把两个问题合在一起问。给出两个选择：

- 现在：把 `/setup-pstack` 给用户去输入，同时也回答他们的问题。
- 稍后：先回答他们的问题，再补一句：在他们运行 `/setup-pstack` 之前，每个角色都沿用默认模型。

## 完成初始配置

1. 在聊天框里输入 `/add-plugin pstack` 安装，或者从侧边栏的 Customize 安装。
2. 运行 [`/setup-pstack`](../setup-pstack/SKILL.md)。它会询问推理预算，为每个角色映射一个模型，并写入一条规则。这条规则会在新对话中生效。之后，它还会各询问一次是否为该项目生成验证技能和正式验证技能，除非项目里已经有了。
3. 用 `/poteto-mode` 搭配一个明确的目标和一项能判定通过与不通过的检查，开始一项真实任务。

安装本身不会带来任何变化，直到用户调用某个技能。只有 `/setup-pstack` 会根据用户的原话自动加载。详情见 [README](../../README.md) 和[指南第 1 页](../../docs/guide/01-setup.md)。可以主动提出陪用户一起推敲第一段提示词，做法参见 [`references/prompting.md`](references/prompting.md)。

如果用户担心成本，就说明 token 花在哪里，以及怎么少花。pstack 的额外 token 主要花在子代理和评审组上。重新运行 `/setup-pstack`，选择更小的预算或更便宜的模型。设为 `auto` 或 `inherit-parent` 的角色会使用当前对话的模型；当对话本身运行在 Auto 或更便宜的模型上时，这能省下 token。评审组名单越短，启动的子代理越少，名单里每一条对应一个子代理。把 `/poteto-mode` 留给真正需要严谨的工作。

pstack 是为 Cursor 打造的，但也能装进 Claude Code：先执行 `/plugin marketplace add cursor/plugins`，再执行 `/plugin install pstack@cursor-plugins`。在那里，每条命令都要加 `pstack:` 前缀，例如 `/pstack:poteto-mode`。[Claude Code 适配层](../../docs/harness/claude-code.md) 会映射 Cursor 的名称；某个步骤如果需要 Bugbot 或 Automations 这类 Cursor 独有的功能，就会被跳过，并附上一行说明。

其他工具也能读取这些技能，因为它们采用 Agent Skills 格式。但包括 `/poteto-mode`、`/how` 和 `/teach` 在内的大多数工作流技能都会启动 Cursor 子代理，其中一些还按角色指定模型；而 Custom Modes 和 `/loop` 属于 Cursor 的功能，所以在别处这些部分可能无法工作。

## 用 `/poteto-mode` 开始任务

`/poteto-mode` 会把任务匹配到一个剧本，把剧本里的步骤复制进待办清单，并在需要时按步骤调用其他技能。一段好的提示词会说清目标，以及怎么判断任务已经完成；它不会列出技能，因为手写的流程往往会把剧本原本保留的步骤弄丢或打乱顺序。帮忙措辞之前，先读 [`references/prompting.md`](references/prompting.md)。示例见[指南第 2 页](../../docs/guide/02-poteto-mode.md)。

`/poteto-mode` 是否持续生效，取决于用户怎么启动它：

- 在 `/poteto-mode` 上按 Enter，只会把技能附加到当前这一条消息上，随着对话往下进行就会失效。
- 在 Mac 上按 Option+Enter、在 Windows 上按 Alt+Enter，或者在技能条目里选 Use as Mode，就会把它变成 Custom Mode（自定义模式）。在用户退出该模式之前，它每一轮都留在上下文中；而闲聊轮次则不会带上它。
- Cursor 的文档列出了支持 Custom Modes 的界面：Agents Window 和 CLI。其他场景下，每开始一项新任务都要重新输入 `/poteto-mode`。

聊到这个话题时，附上 [Cursor 的技能文档](https://cursor.com/docs/skills)。在对话中途，说一句“new task”（新任务），模式就会重新匹配一份新剧本。`/poteto-mode` 的剧本步骤所启动的子代理，本来就用 `poteto-agent`。如果你想让自己启动的子代理也保持同样的风格，就用 `subagent_type: "poteto-agent"` 来启动它。

## 挑选技能

默认答案是 `/poteto-mode`：它会在步骤需要时运行大多数其他技能。如果用户想要的东西比剧本给的更多或更少，就直接点名某个技能。推荐之前先读一遍该技能，并给出一个示例提示词。

| 用户想要 | 技能 |
|---|---|
| 以严谨的方式完成任何非琐碎任务 | [`/poteto-mode`](../poteto-mode/SKILL.md) |
| 在动手之前，确认智能体已经理解自己的目标和问题 | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| 在发送提示词之前，把它改得更有深度而不是更长：补上顶尖专业人士会添加的内容、原始素材和方法，以及一次外部核查。它只返回改写后的提示词，不执行任务 | [`/sharpen`](../sharpen/SKILL.md) |
| 学会描述自己正在构建之物的专业词汇，包括从邻近领域借来的词，所有引用来源都会核实；再用这些词重写自己的描述 | [`/reframe`](../reframe/SKILL.md) |
| 弄清代码现在如何工作，或者新代码应该放在哪里 | [`/how`](../how/SKILL.md) |
| 弄清代码为什么是现在这个样子，或者某个数字从何而来 | [`/why`](../why/SKILL.md) |
| 用通俗的话理解一项改动或一个子系统 | [`/teach`](../teach/SKILL.md) |
| 回顾自己最近在某个主题上的工作 | [`/recall`](../recall/SKILL.md) |
| 了解自上次发言以来这个对话里发生了什么，用大白话和小图示呈现，所有等待自己处理的事项逐条列出，光看回复就能做决定 | [`/ketchup`](../ketchup/SKILL.md) |
| 像 `/ketchup` 那样补进度，但换成一段带字幕的幻灯片短视频，待办的决定以文字列在下方 | [`/ketchup-video`](../ketchup-video/SKILL.md) |
| 了解一个小 diff 可能影响到自身之外的哪些地方 | [`/blast-radius`](../blast-radius/SKILL.md) |
| 在写跨函数边界的代码之前，先敲定类型和模块形态 | [`/architect`](../architect/SKILL.md) |
| 针对同一份需求做多次尝试，再合并成最好的一版 | [`/arena`](../arena/SKILL.md) |
| 以云代理的方式对切片并行检查，或者让多个工作者赛跑 | [`/swarm`](../swarm/SKILL.md) |
| 让不同模型评审一个 diff，并尝试找出它的破绽 | [`/interrogate`](../interrogate/SKILL.md) |
| 当存在低成本的本地测试时，以测试先行的方式修 bug | [`/tdd`](../tdd/SKILL.md) |
| 在 `.ts` 或 `.tsx` 的工作中应用 TypeScript 规则 | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| 在评审之前先删除注释，并交给没有写过这些代码的评审者 | [`/no-comments`](../no-comments/SKILL.md) |
| 清除文字里的 AI 腔 | [`/unslop`](../unslop/SKILL.md) |
| 按标准撰写文档、RFC、README、PR 描述或提交信息 | [`/technical-writing`](../technical-writing/SKILL.md) |
| 用大白话再听一遍上一条回复 | [`/bro`](../bro/SKILL.md) |
| 给智能体一套脚本化的方式来驱动应用并证明行为 | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| 让验证技能及其功能映射重新与应用保持一致 | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| 对竞态、不变量或其他测试很少触及的性质做正式验证 | [`/create-formal-verification-skill`](../create-formal-verification-skill/SKILL.md) |
| 在正式验证所覆盖的代码改动之后，让验证重新对齐，并判断失败是漂移还是 bug | [`/maintain-formal-verification-skill`](../maintain-formal-verification-skill/SKILL.md) |
| 用 Mermaid 图表展示 TLA+ 模型或 Lean 4 证明，并标出通往每处规则破坏或未证明缺口的最短路径 | [`/statechart`](../statechart/SKILL.md) |
| 在汇报或依据某个性能数字行动之前，先把它审一遍 | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| 执行大型或横跨多个部分的改动，或者暂离一段时间后需要复审的工作 | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| 在运行过程中保留决策日志，并在事后复盘 | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| 为每个角色挑选模型并设定推理预算 | [`/setup-pstack`](../setup-pstack/SKILL.md) |
| 把自己的工作习惯变成一个个人模式技能 | [`/automate-me`](../automate-me/SKILL.md) |
| 把一项完成的任务带来的经验转化为技能修改 | [`/reflect`](../reflect/SKILL.md) |
| 阻止智能体在这个仓库里重复犯同样的错误 | [`/correct`](../correct/SKILL.md) |
| 审计面向智能体的文字，把能强制执行的规定换成代码和检查，其余部分通过盲法消融决定去留 | [`/no-prose`](../no-prose/SKILL.md) |
| 做一个页面，让页面上的按钮能通过 webhook 唤醒 Grok Bot | [`/make-bot-ui`](../make-bot-ui/SKILL.md) |
| 在 pstack 里找到方向 | `/poteto-help` |

如果同级目录里还有某个技能没有出现在这张表里，就读它的 frontmatter，按它的 description 来路由。`principle-*` 目录在下文的 principles 部分另有说明。

容易混淆的选择：

- `/how` 讲代码做了什么，`/why` 讲背后的原因，`/teach` 会运行其中之一或两者，再把结果用通俗的话讲清楚。
- `/arena` 给每个工作者同一份需求，再合并各自最好的部分；`/swarm` 把工作切成多片或让工作者赛跑，最后只返回一份报告。
- `/interrogate` 评审 diff；`/blast-radius` 则寻找 diff 之外可能被弄坏的地方，并证明那个能说明改动安全的关键事实。
- `/recall` 跨最近的多次对话重建上下文；`/ketchup` 只覆盖本对话中自用户上次发言以来的内容。要恢复某一次具体的对话或分支，用的是 Session pickup 剧本。
- `/figure-it-out` 为一次运行设计完整的严谨流程；Autonomous run 剧本则负责把一个任务推进到完成条件。
- `/correct` 从智能体反复犯的错误出发，把修正固化成规则；`/no-prose` 自顶向下审计已有的文档、规则和技能，删除通不过盲法消融的文字。

不属于 pstack 的内容：

- `/deslop`、`control-cli` 和 `control-ui` 由 `cursor-team-kit` 插件提供。
- `/loop` 和 `/create-skill` 是 Cursor 的内置功能。
- pstack 没有 `/orchestrate` 技能。如果斜杠菜单里出现了 `/orchestrate`，那是其他插件提供的。

## 剧本与原则

剧本是 `/poteto-mode` 内部的步骤清单，不是技能，所以没有对应的斜杠命令。在 `/poteto-mode` 下，描述任务就会自动挑一个剧本；下面这些短语则直接点名某个剧本：

- “babysit this pr”或“check on pr 123”会运行 Babysit。它把 PR 推进到可合并状态就停下；除非用户明确要求合并、落地或发布，否则不会自行合并。
- “land the stack”会运行 Shipping。
- “take over this branch”会运行 Session pickup。
- “pause safely”会运行 Pause safely。
- “full autopilot on this queue”会运行 Autopilot-full；“autopilot, don't merge”会运行 Autopilot-stack。
- “run the eval playbook”会运行 Eval。

没有 `/poteto-mode` 时，像“babysit this pr”这样的短语可能会改为启动 Cursor 自带的同类技能。[`poteto-mode`](../poteto-mode/SKILL.md) 的 Playbooks 一节列出了全部剧本。[指南第 6 页](../../docs/guide/06-verify-and-ship.md) 介绍了如何开启、跟进和落地一个 PR。

pstack 没有专门的规划技能，Cursor 的 Plan Mode 可以和它配合使用。对于跨阶段或涉及堆叠 PR 的工作，向 `/poteto-mode` 要一份计划会运行 [Multi-phase plan 剧本](../poteto-mode/playbooks/multi-phase-plan.md)，它只写计划，不做实现。如果是设计问题，用 Prototype 剧本或 `/architect` 先在代码层面定下来。

原则是每条只讲一条规则的技能，`/poteto-mode` 会读取它们并在回复中引用。用户很少直接调用原则，而是用名字来指挥，比如“apply prove it works. show me the real output.”（应用 prove it works，给我看真实输出）。手动输入 `/principle-<name>` 也能按需加载某一条。[指南第 8 页](../../docs/guide/08-principles.md) 列出了全部原则。

## 修正跑偏的运行

| 症状 | 修正办法 |
|---|---|
| 模式用了几轮之后失效了 | 之前是按 Enter 启动的。请改成 Custom Mode 启动，或者每项任务都用 `/poteto-mode` 开头。 |
| 一个提问被当成了上一个任务的下一步 | 说一声“new task”（新任务），或者说明这一轮不需要该模式。 |
| 新选的模型没有生效 | `/setup-pstack` 写下的规则只对新对话生效。开一个新对话。 |
| 运行开销超出预期 | 见“完成初始配置”一节里关于成本的段落。 |
| 某个技能没有自行加载 | 只有 `/setup-pstack` 会根据用户的话自动加载。其他技能要等用户输入，或者由 `/poteto-mode` 调用，而它并不会运行每一个技能。 |
| 并行运行的智能体互相覆盖了对方的改动 | 给每个智能体一个独立的工作树，或者把它们作为云代理运行，每个云代理都有自己的机器。 |
| 通宵跑了一晚，有进展但什么也没完成 | `/loop` 需要的是一个能判定通过与不通过的检查，而不是一段持续时长。见[指南第 7 页](../../docs/guide/07-overnight.md)。 |
| 回复仅凭构建通过就宣称成功 | 要求给出真实命令、实际流程、存储的数值或性能剖析结果。这正是 prove-it-works 原则的要求。 |

如果运行跑偏了，[`references/prompting.md`](references/prompting.md) 里有一句话的纠偏指令。[指南第 10 页](../../docs/guide/10-recipes-and-pitfalls.md) 还有更多坑和值得照抄的配方。

## 让 pstack 变成我自己的

- [`/automate-me`](../automate-me/SKILL.md) 会根据用户自己的使用历史起草一个个人模式技能，与 `/poteto-mode` 搭配使用。
- 在会话结束后运行 [`/reflect`](../reflect/SKILL.md)，把这次会话的经验变成技能修改，交由用户批准。
- `/poteto-mode write a skill for <workflow>` 会运行编写技能剧本。eval 剧本则用盲测的方式检验一处技能改动。
- 如果某个技能行为不对，要在它自己的 PR 里修，而不是在它出问题的那个功能改动里顺手修。

以上每一项都在[指南第 9 页](../../docs/guide/09-make-it-yours.md)里有详细说明。

## 回复

先给答案。最多给一个放在代码块里的示例提示词；如果有合适的，可以改写自 [`references/recipes.md`](references/recipes.md)，然后附上该文件的链接。除非用户想看完整的全景图，否则保持简短。
