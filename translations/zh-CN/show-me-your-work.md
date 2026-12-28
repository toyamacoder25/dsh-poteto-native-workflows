---
name: show-me-your-work
description: "为长时间运行或无人值守的工作保留一条可供评审的决策轨迹：一个 TSV 日志，每条决策一行（做了什么、为什么、证据、结果）。默认留在本地；当审阅者需要这条轨迹才能信任结果时再提交。用于 /show-me-your-work、自主运行或多阶段运行，或人类离开一段时间后回来评审的工作。"
disable-model-invocation: true
---

# 展示你的工作（Show me your work）

只保留一份权威日志。

## 格式

一个 TSV 文件，每条决策一行。单元格保持单行。证据是指针，不是散文。

复制 `references/decision-log-template.tsv`（表头行）来开始一份干净日志。列：

- **ts。** ISO8601 时间戳。
- **phase。** 阶段或工作流。
- **decision。** 选了或做了什么，一行。
- **why。** 用平实的话说明原因。如果是某条原则驱动的，就直白说出来，不要只贴一个术语标签。
- **evidence。** 能证明它的链接或路径：提交 SHA、PR 编号、`file:line`，或某个产物、轨迹、截图的路径。绝不写成一整段。
- **result。** 结果或谓词状态：`tests green`、`reverted`、`pixel-diff 0`、`INCONCLUSIVE`、`open`。

一个示例，用平实的话写，审阅者一眼就能读懂。

```
ts	phase	decision	why	evidence	result
2026-05-24T09:02:00Z	frame	counted the work first, about 100 components and roughly 75 hours	wanted to know the size before starting a long run	commit 3a9f1c2	found 5 things to sort out before starting
2026-05-24T09:40:00Z	harness	took screenshots of the old version before changing anything	so we can compare old against new and catch any visual change	scripts/snapshot.sh, baseline/	saved 120 reference screenshots
2026-05-24T11:15:00Z	widget	moved the widget styles over without changing how it looks	keep the change small and the result identical	commit 7c21e0a, pixel-diff 0	looks identical, tests pass
2026-05-24T12:30:00Z	widget	threw out a helper's work because its screenshots were blank	checked the real files instead of trusting its summary	worktree reset	reverted, tightened the instructions for next time
```

## 记录一行

每条记录都像你跟同事讲述自己做了什么那样写。用平实的话、具体的动作，不要 AI 腔或抽象黑话（**unslop** 技能也适用于日志文本）。

使用辅助脚本 `scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`。它会填上 `ts`，首次使用时写入表头，去掉多余的制表符和换行，并给任何以 `=`、`+`、`-` 或 `@` 开头的单元格加一个单引号前缀。直接用 `printf` 追加一行也可以，但如果单元格来自生成的文本或用户提供的文本，就要注意同样这些字节。

记录决策点和检查点，而不是每个动作：选定的分叉、完成并验证过的单元、带触发原因的转向或回退、浮出水面的阻塞、修好的关卡。循环运行时，每次迭代一行。跳过琐碎和显而易见的内容。

一次运行是一个代理会话，包括它后续的轮次和它的任何摘要。接手、替换代理或新开聊天都算一次新运行。当一次运行向已有行的日志追加内容时，它的第一行 phase 为 `start`；在另一次运行的 `start` 行之后，它的第一行也一样。所以一次运行如果在后续轮次回到某份日志，先读日志最后几行，看看期间是否有别的运行写过。`start` 行要写明它之前那些不是本次运行所写的行的 `ts` 范围，其 evidence 要指明本次运行，比如它的 agent id。phase `start` 只用于这一种情况。

## 存放位置

默认情况下日志是工作产物，不提交。放在工作目录的 `decisions.tsv`，或者多个任务并行时放在 `.audit/<task-slug>.tsv`，并把它排除在 git 之外。

只有当工作规模大到审阅者需要这条轨迹才能信任结果时，才提交它。

## 规则

- 只追加。错误的决策用一行新的记录去取代它。绝不编辑或删除历史。
- 优先用已提交脚本生成的证据，而不是手工的一次性产物（**encode-lessons-in-structure** 原则技能）。

## 用会话记录审计日志

运行结束时，在交回之前，检查日志是否说了实话。读取当前工作区 `agent-transcripts/` 目录下本次运行的会话记录（系统提示会给出路径）。不要用 glob 扫 `~/.cursor/projects/*/`。那会读到无关的私人聊天。把本次运行的每一行与实际发生的事逐一对照。本次运行的连续行段要么从本次运行的某个 `start` 行开始，要么从本次运行创建日志时的第一行开始，到另一次运行的下一个 `start` 行结束：

- 检查每一行是否都对应一个真实的决策或动作。
- 检查每一行的证据是否能解析，并显示出该行声称的内容。
- 影响了工作却未记录的分叉、转向或被放弃的方案，是一个缺口。补上它。

改日志，不改故事。审计从不编辑或删除任何一行，哪怕是编造的行。当某一行既没记录真实决策也没记录真实动作，或者它的声称、证据有误，就新增一行取代它，写明实际发生了什么，并给出可以解析的指针。本次审计不检查本次运行行段之外的行。如果本次运行自己的工作表明其中某行是错的，就像对待任何错误决策一样取代它。

## 跨模型评审轨迹

交回之前，用一个与完成工作的模型不同厂商的模型启动一个子代理。自我评审不能替代它。子代理阅读审计轨迹和本次运行的会话记录，然后标记用户应当注意的地方。不是重做工作，而是扫描次优或有风险之处。按 **poteto-mode** 技能的 Subagents 一节，为每个子代理选择适合该任务的推理强度。

- 证据微弱或缺失的已记录决策。
- 跳过的验证步骤，或在会话记录中没有证据就被声称完成的验证。
- 事后看有风险的选择（过早、扩大范围、掩盖症状）。
- 用户随意扫一眼时否则会错过的缺口。

凡是产生了轨迹的运行，每条回复都以“注意事项（Attention）”一节结尾。先用单独一行写出评审者的模型（`reviewed by <model>`），然后逐条列出每个标记，指向具体的行或时刻。“没有标记”是有效的结果；省略模型名不是。

## 评审轨迹

从头读到尾，顺着证据指针走，抽查。GitHub 会把已提交的 TSV 渲染成表格。`column -s$'\t' -t decisions.tsv` 可以在终端里渲染它。

## 与其他技能的配合

其他技能把审计轨迹交给这里，而不是自己另造一套。用名字引用它，让它拥有格式。不要复述各列。
