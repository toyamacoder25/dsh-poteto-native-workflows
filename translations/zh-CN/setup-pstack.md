---
name: setup-pstack
description: "配置 pstack 为每个角色使用哪个模型，以及推理预算用多少。检测你可用的模型，并写入一条始终生效的规则，用来覆盖技能里的默认配置。用于 /setup-pstack、“configure pstack models”、“pstack budget”，或调整 pstack 的模型选择。"
---

# 配置 pstack（Setup pstack）

写入 `~/.cursor/rules/pstack-models.mdc`，这是一条始终应用的规则，用于设置 pstack 各角色使用的模型。

## 步骤

### 1. 检测可用模型

列出你当前会话中能传给 `Task` 子代理的模型 slug。这是最可靠的数据来源。如果 Cursor 还提供了模型 API 或 CLI，可以列出用户有权限使用的模型，为求完整应优先使用它。如果什么也检测不到，请用户粘贴他们有权限使用的 slug。绝不要写入任何你尚未确认可用的真实 slug。别名 `inherit-parent` 和 `auto` 始终有效，尽管它们不是检测出来的 slug。

### 2. 加载当前配置

默认的角色到模型映射就是下面第 5 步展示的规则格式。如果 `~/.cursor/rules/pstack-models.mdc` 已经存在，读取它，把其中的 `# budget` 行和各角色取值当作当前的选择。否则从那些默认值开始。如果某行的角色不在第 5 步里，比如 `hardest tasks`、`architect runners`、`reflect tooling` 或 `why investigators`，说明它来自已经废弃的角色，删掉该行。

更早的默认值在评审组席位上先放过另一个 Gemini 模型，之后才用 `gemini-4-neon-high`。因此，在任何规则里，只要评审组角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）出现 `gemini-4-neon-high`，或出现除 `gemini-4-neon-*` 之外的 `gemini-4-*` 条目，那都是旧默认值。每一个都改成 `gemini-4-neon-xhigh`。如果 Gemini 4 Neon 条目用的是其他推理强度档位，那是用户的选择，保留不动。告诉用户你替换了哪些条目。

没有 `# defaults: 3` 行的规则来自旧版配置。旧版会为每个角色都写一行，所以其中有些值其实是旧默认值，而不是用户选择。在执行第 3 步之前，先替换下面这些值：

- 如果 `arena cross-judge pool` 列表恰好包含一个 `claude-fable-*` 条目、一个 `claude-opus-*` 条目和一个 `gemini-*` 条目（顺序任意），就改成该角色在第 5 步中的列表。Fable 和 Opus 属于同一家供应商，所以 Fable 条目能参与评审的场合，Opus 条目同样能参与。
- `# budget: unlimited` 这一行改为 `large`，因为任何角色都不会高于 `xhigh`。
- 如果该规则也没有 `# defaults: 2` 行，那么凡是匹配 `grok-*` 的 slug 都是旧 slug。如果旧 slug 出现在 `feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb` 或 `swarm workers` 中，就改用该角色在第 5 步的默认值。在评审组角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）中，如果列表恰好包含一个 `claude-opus-*` 条目和一个旧 slug（顺序任意），就改用该角色在第 5 步的列表。在任何其他列表中，每个旧 slug 都改成 `claude-opus-5-5-high-fast`。

其他所有取值都是用户的选择，保持不变，包括出现在其他任何角色中的旧 slug，以及所有 `inherit-parent` 或 `auto`。告诉用户你替换了哪些值。

### 3. 选择预算、应用映射并确认

**（a）询问预算。** 优先用 AskQuestion 而不是自由文本。提供下面三个选项，标签按原文逐字给出，并在规则已记录预算时说明当前预算。如果还没有规则，就说明 `large` 与技能默认值一致。

- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`

**（b）应用预算。** 从技能默认值构建工作映射表；重新运行时，保留用户按模型家族、列表或别名（`inherit-parent`、`auto`）改过的任何角色。模型家族的划分见 **arena** 技能的 Phase A，Fable 自成一个家族。每个角色都有一个目标推理强度，由其默认强度按预算移动得到。`large` 保持不变，`medium` 在 `xhigh` > `high` > `medium` > `low` 的阶梯上降一档，`small` 降两档。任何角色都不高于 `xhigh`，已经处在阶梯底端的保持不动。大多数默认值都在 `xhigh`，每个预算标签的名称就对应这些默认值会落在哪一档。把角色中每个真实 slug（包括评审组中的条目）的推理强度 token 设成该角色的目标强度。这个 token 是最后一个 token，或者在结尾是 `fast` 时，是 `fast` 前面的那个 token。如果结果不在检测到的 slug 集合中，就取同一家族里检测到的、强度不高于目标强度的最高档 slug；如果找不到，就把该角色标记为需要选择。`inherit-parent` 和 `auto` 不做改动。因此，`medium` 会把 `claude-opus-5-5-xhigh-fast` 变成 `claude-opus-5-5-high-fast`，把 `claude-opus-5-5-high-fast` 变成 `claude-opus-5-5-medium-fast`；`small` 会把它们分别变成 `claude-opus-5-5-medium-fast` 和 `claude-opus-5-5-low-fast`。Opus 5.5 始终使用带 `-fast` 的 slug，所以任何 Opus 5.5 的取值都以 `-fast` 结尾。Fable 5.2 和 Gemini 没有 fast slug，因此绝不要给它们写 `-fast`。Gemini 4 Neon 的 slug 从 `low` 到 `xhigh`，没有 `max` 或 `fast`，所以它的席位运行在 `gemini-4-neon-xhigh`，也就是最高档 slug。评审组角色中的 Gemini 4 Neon 条目采用自己的目标强度，即 `xhigh` 按预算移动后的档位：`large` 保留 `gemini-4-neon-xhigh`，`medium` 写成 `gemini-4-neon-high`，`small` 写成 `gemini-4-neon-medium`。

**（c）展示角色并确认。** 展示每个角色及其模型，把检测集合中不存在的真实 slug 标为需要选择。同时列出第 2 步删掉的每一行。询问用户是按原样接受还是修改特定角色，给出可选模型：检测到的 `xhigh` 及以下模型，加上 `inherit-parent` 和 `auto`（两者都表示该角色运行在父对话使用的模型上，Auto 用户就是这样保持在 Auto 上的）。优先用 AskQuestion，而不是自由文本。对于评审组角色（arena runners、interrogate reviewers），取值是一个列表，每个条目对应一个子代理，别名条目也算，所以列表长度决定数量。`arena cross-judge pool` 也是列表，但 Arena 只运行一名裁判。它只会按列表顺序尝试与父模型供应商不同的候选值，所以按偏好排好顺序。Fable 和其他 Claude 模型属于同一家供应商。`inherit-parent` 或 `auto` 永远不会担任裁判。除非某个竞速分支或对比任务给各分支单独指定了模型，否则 `swarm workers` 是所有工作者的默认模型。

### 4. 校验

写入的每个真实 slug 都必须位于检测到的集合中，并且不高于 `xhigh`。`inherit-parent` 和 `auto` 始终通过。如果选中的真实 slug 不可用，停下来重新询问。

### 5. 写入规则

写入 `~/.cursor/rules/pstack-models.mdc`，包含 `alwaysApply: true`、`# defaults: 3` 这一行、一行写明所选标签及该标签对应强度的 `# budget`，再为每个角色写一行，角色名称与 poteto-mode 使用的相同。整份文件覆盖写入，这样重复运行也能保持幂等。格式如下：

```
---
description: pstack per-role model choices (overrides skill defaults)
alwaysApply: true
---
# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit Task `model` and spawn `generalPurpose`). Alias entries in a panel list still count toward its fan-out.
# defaults: 3
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
bug-fix: claude-opus-5-5-xhigh-fast
perf-issue: claude-opus-5-5-xhigh-fast
hillclimb: claude-opus-5-5-xhigh-fast
judgment and prose: claude-opus-5-5-xhigh-fast
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
swarm workers: claude-opus-5-5-high-fast
interrogate reviewers: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

### 6. 确认

告诉用户规则已经写入，新会话会生效。重复运行这个技能会更新它。

### 7. 可选：提供验证技能

检查项目是否已有驱动真实应用以取得证据的方式（例如 `verify-*` 技能或现成的验证框架）。如果没有，最多提议一次：“要不要一个项目本地的验证技能，让代理能像用户一样驱动应用并证明改动确实有效？我可以用 `/create-verification-skill` 生成一个。”如果用户同意，就调用 `/create-verification-skill`（无论 pstack 安装在工作区、用户目录还是插件中，都能解析到它）。如果不同意，就继续往下，不要推销。

### 8. 可选：提供形式化验证技能

检查项目是否已有形式化验证技能（一种项目本地技能，能对代码运行模型检查器、证明器或其他验证工具）。如果没有，最多提议一次：“要不要一个形式化验证技能，让代理能证明代码的某个关键性质在范围内的所有情况下都成立，而不只是测试覆盖到的情况？我可以用 `/create-formal-verification-skill` 生成一个。”如果用户同意，就调用 `/create-formal-verification-skill`（安装位置无关）。如果不同意，就继续往下，不要强推。
