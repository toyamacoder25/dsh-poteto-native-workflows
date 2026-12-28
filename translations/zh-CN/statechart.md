---
name: statechart
description: "用 TLC 检查 TLA+ 模型，或检查 Lean 4 证明，并将结果绘制成 Mermaid。对 TLA+ 报告最短的缺陷路径；对 Lean 4 报告用平实英文表述的引理图、证明树、证明缺口、失败步骤、原生代码和自定义公理。用于 /statechart。"
disable-model-invocation: true
---

# 状态图（Statechart）

用操作者的语言，画出 TLA+ 系统如何在状态之间迁移，或者 Lean 4 证明如何展开。

## 运行

`scripts/statechart` 会调用 `scripts/statechart.ts`，支持 Node 22.18 至 22.x、Node 23.6 或更高版本、Bun 1.1.5 或更高版本，以及 Deno 2.0 或更高版本。在原生 Windows 上，请使用 Node 22.18 至 22.x 或 Node 23.6 或更高版本运行 `node --disable-warning=ExperimentalWarning <skill dir>/scripts/statechart.ts`。第一个位置参数决定采用 TLA+ 还是 Lean 4 模式。两种模式下，`--out DIR` 都必须指向新目录或空目录。

### TLA+ 模型

在仓库之外的临时文件夹中工作，编写 TLA+ 规范和对应配置，然后运行：

```sh
<skill dir>/scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]
```

首次运行 TLA+ 时，会通过 mise 安装 TLC 和 Java，需要网络访问。`--tactics` 只适用于 `.lean` 文件，用于 `.tla` 输入时会以退出码 2 终止。

### Lean 4 证明

对固定使用 Lean `v4.34.1` 的 `.lean` 文件，或没有 `lean-toolchain` 的独立 `.lean` 文件运行：

```sh
<skill dir>/scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]
```

- `THEOREM` 可以是完整声明名，也可以是 `FILE.lean` 中唯一的点分后缀。不安全的声明和非定理定义会以退出码 2 终止。
- 用 `--out` 指向仓库之外的临时文件夹，避免图表留在你的检出目录中。未指定 `--out` 时，输出写入 `FILE.lean` 旁边的 `<short-theorem>-proof` 目录。
- `--view FILE` 会为 `lemmas.mmd` 和 `proof.mmd` 应用一个用平实英文编写的视图模块。
- `--tactics` 会在 `proof.mmd` 的方框内显示 Lean 的原始策略代码行。
- `--config` 只适用于 TLA+ 规范，用于 `.lean` 输入时会以退出码 2 终止。
- 工具链查找会先检查 `LEAN_SYSROOT`，再从包根目录检查 `PATH` 上的 `lean` 和 `lake`，最后检查 `mise` 为 `v4.34.1` 固定安装的 `http:lean`。每个解析到的二进制文件都必须报告版本 `v4.34.1`。任何其他固定版本或版本号都会以退出码 2 终止。
- 在 Lake 包上运行时会就地调用 `lake setup-file`。`lake setup-file` 会写入被 Git 忽略的 `.lake/` 文件夹，并可能在包中没有 `lake-manifest.json` 时创建该文件。请先把 Lake 包复制到临时文件夹，以免 `.lake/` 留在检出目录中。

## TLA+ 工作流

### 编写规范

- 把操作者认可的每条规则都写成 `INVARIANT`。规则可以检查一个界面、一项结果、一个存储值或一条消息。为规则补上所需的变量，绝不能为了让规则成立而削弱它。
- 把 `Next` 写成各动作的析取，例如 `YouPressPlay \/ YouPressStop`。否则 TLC 会把每一步都命名为 `Next`。
- 没有外出步骤的状态会破坏 `NoDeadlock`，即使它是合法的终态。如果某个 `INVARIANT` 或 `PROPERTY` 已经使用了 `NoDeadlock`，规则名就用 `CHECK_DEADLOCK`。在 `Next` 中添加一个原地不动的结束状态动作，例如 `Done == phase \in {"paid", "failed"} /\ UNCHANGED vars`，并在 `step()` 中为它设置标签。

### 选择 TLA+ 图表

把操作者使用的状态标签、箭头标签、阶段、颜色和标题放进 `--view FILE` 模块。它的 `state(vars)` 导出决定图表形态：

- 返回字符串时绘制单层图：`export const state = (v) => (v.paid ? "Paid" : "Paying");`
- 返回数组时绘制父状态：`export const state = (v) => v.main.split(".");`
- 返回对象时，每个键绘制一个并行区域：`export const state = (v) => ({ Playback: v.playback, Volume: v.volume });`

用操作者看得到或关心的内容来标注状态，例如“正在支付”或“已持有租约，等待写入”，不要使用变量名。在 `vars` 中，TLA+ 序列是键从 1 开始的对象，所以 `v.pc[1]` 就是 `pc[1]`。集合则是数组。

导出 `step(action, from, to)`，根据 TLC 动作名以及迁移前后的 `vars` 为箭头设置标签。写明操作者看到发生了什么，例如“你按下播放”或“连接失败”，不要写代码或 TLA+ 动作名。当两个动作产生相同的图表迁移时，给它们相同的标签，让它们共用一条箭头。

当某一步需要满足条件时，用方括号把操作者会说的话附在后面，例如 `you press play [while the file loads]`。在包含区域的图表中，不要为其他区域写方括号条件。命令会自动添加其他区域的条件，例如 `[when Offline]`，而自定义方括号会覆盖这些自动条件。当某个未标注的值决定目标状态时，要在标签中写明结果，例如“名册读取失败”。

视图模块还可以导出三个可选属性：

- `group(vars)` 返回阶段名。当图表状态背后的多个模型状态属于不同分组时，该图表状态不设颜色。
- `colors` 将每个分组名映射到 `blue`、`orange`、`purple`、`yellow`、`teal`、`tan` 或 `pink`。
- `title` 设置图表标题。

让 `state()`、`group()` 和 `step()` 只依赖各自的参数。命令对每个模型状态最多调用一次 `state()` 和 `group()`，对每一步最多调用一次 `step()`，并将这些返回值同时复用于图表和 `report.md`。

如果某些步骤始终落在同一个状态标签内，图表会省略它们。当操作者必须看到这类步骤时，请拆分状态标签。

力求不超过 20 条箭头。先粗化 `state()` 的标签。合并行为相似的值，去掉操作者不需要的细节，例如一次进行中的调用，其返回值不改变任何东西。保留每条缺陷路径上的所有状态和所有标记。绝不要把 `breaks` 状态变成 `mayBreak`，也不要合并违反不同规则的状态。如果图表仍然过于繁杂，就让 `step()` 对不需要的步骤返回 `null`，例如通用重置或重复的箭头。隐藏步骤时，遵循四条规则：

- 确保每个图表状态都能沿箭头从某个起始状态到达。
- 确保模型中还能继续迁移的每个图表状态都至少保留一条外出箭头。
- 要么隐藏某条箭头背后的全部步骤，要么一个也不隐藏，以免收窄这条箭头的条件。
- 在交付说明中列出被隐藏的步骤。

### 阅读 TLA+ 报告

- 当某个图表状态背后的所有模型状态都违反规则时，该状态标记为 `breaks`；只有其中一部分违反时，标记为 `mayBreak`。图例会按标记列出被违反的规则，并把多条规则合并到同一个标记上，因此要在交付说明中写明哪个状态违反了哪条规则。在区域图表中，只要包含某个状态的每一种区域状态组合都能违反规则，该状态就会得到一个标记。如果某种组合能够违反规则，而组合中的任何一个状态原本都没有标记，那么这个组合里的每个状态都会得到标记。
- TLC 会越过已经违反规则的状态继续探索，所以图表会包含缺陷发生之后的状态，且无界模型可能永远运行下去。请把常量设小，或者添加一个 `CONSTRAINT`。
- 启用 `VIEW` 或 `SYMMETRY` 时，TLC 会把等价状态折叠为一个代表状态。箭头可能指向该代表状态，而不是这一步实际到达的状态；发生这种情况时，`report.md` 会注明。
- TLC 会对越过 `CONSTRAINT` 或 `ACTION_CONSTRAINT` 的状态检查规则，但不会继续探索这些状态，也不会对它们做死锁检查。只有当最短缺陷路径终止于某个越过边界的状态时，图表才会画出该状态，`report.md` 会给出这条路径。对于被 `ACTION_CONSTRAINT` 排除的步骤，TLC 在步骤执行后仍会检查规则，即使另一个路径也能到达下一个状态。只有当最短缺陷路径以某个被排除的步骤结束时，图表才会画出这个步骤。
- 命令按配置文件原样以单个工作进程运行 TLC。某条规则被违反时，命令会移除该规则并重新运行 TLC，直到没有规则被违反。第一次发现规则被违反后的重跑，会在 100,000 个不同状态处停止。如果重跑达到该上限或因错误中止，`report.md` 会在“Rules not checked”一节下列出被跳过的规则，图表也不会给这些规则对应的状态加标记。这些规则可能成立，也可能被违反。若要检查它们，请从配置中移除已被违反的规则，或缩小模型规模。由于上限模块会改变 TLC 的变量顺序，`PROPERTY` 的重跑可能返回不同的反例。
- `tlc.out` 保存 TLC 按配置原样运行的输出。当图表省略了某条被违反规则的缺陷路径时，`tlc-RULE.out` 保存发现该缺陷的那次运行输出。当 Java 使用 `-XX:+UseParallelGC` 运行且 TLC 重复输出第一条警告时，`tlc.out` 只记录一次该警告，因为 TLC 会从 `-tool` 输出中省略重复项。

## Lean 4 工作流

每次运行对 `FILE.lean` 展开一次，最多向 `--out` 写入四个文件：

- `lemmas.mmd` 绘制定理依赖图 `flowchart TD`，最多 60 个节点。每个引理节点的最上方是文档字符串摘要，按单词或从句边界截断，摘要下方是简短名称；图例注明 `Arrows mean uses`。实线边只跨越编译器辅助项。点状的 `via def` 边跨越用户定义、不透明定义或归纳类型。粗边追踪最短的未证明路径。
- `proof.mmd` 在定理包含策略步骤时绘制证明树 `flowchart TD`，最多 40 个块。方框省略类型和绑定变量的前置声明，并去掉嵌套分支中重复的父级前缀，例如 `mp.`。它们会把 Lean 的标准案例标签 `mp`、`mpr`、`inl`、`inr`、`zero`、`succ`、`nil`、`cons`、`true` 和 `false` 转换成平实英文。未指定 `--tactics` 时，方框省略原始策略脚本，改为显示命题、新的局部假设、调用的引理和结果：`Proven`、`Unproven gap (sorry)`、`Failing step`、`Open goal` 或 `Depends on unproven gap`。
- `report.md` 会列出审计结论、最短未证明路径、完整公理列表、每个块未经截断的假设、目标和策略脚本、引理陈述，以及限定在目标定理范围内的 Lean 诊断信息。
- `facts.json` 保存来自 `scripts/lean/Extract.lean` 的 `format: 1` JSON。

### 编写 Lean 4 视图

把用平实英文写的标题、命题摘要、分组名和分支描述放进 `--view FILE` 模块：

- `title` 可以是字符串，也可以是 `{ lemmas?: string, proof?: string }`。
- `lemma(info)` 可以返回一个平实英文的字符串、一个 `{ label, group?, hide? }` 对象、`null`（用于隐藏无问题的辅助引理）或 `undefined`。
- `group(info)` 返回一个平实英文的子图标题（用来替代原始模块名）、`null` 或 `undefined`。
- `branch(info)` 为证明树节点返回一个平实英文的字符串，或返回 `{ label, detail? }`。`info` 带有稳定的 `id` 值，例如 `"root"` 和 `"root.0"`，还带有 `goal`、`newHyps`、`tactics`、`lemmas`、`status`、`caseTag`、`rawCaseTag`、`depth`、`isRoot`、`isLeaf` 和 `times`。当 `times > 1` 把目标不同的分支折叠在一起时，`info.goal` 为 `""`，`info.newHyps` 为空。
- `caseLabel(tag, info)` 为拆分出的分支返回一个平实英文的边标签，或返回 `undefined`。

编译器强制执行三条健全性规则：

- 视图绝不能隐藏目标定理，也不能隐藏任何包含 `sorry` 或失败步骤的节点、任何自定义公理、任何原生计算节点，或任何依赖未证明缺口或公理的引理。如果视图试图隐藏其中任何一项，命令会以退出码 2 终止。
- 视图绝不能改变信任类别，也不能把未证明的分支标成绿色。状态类别、红色或琥珀色的形状、粗边和信任徽章始终来自 Lean 的事实。
- 当视图隐藏一个无问题的辅助引理时，编译器会跨过该引理把传递依赖边接续起来，保留所有公理，使 `checkAxioms` 仍与 `Lean.collectAxioms` 一致，并把隐藏的数量记录到图表图例和 `report.md` 中。

### 退出码与信任边界

- 退出码 `0` 表示证明已闭合，且最多只用了 `propext`、`Classical.choice` 和 `Quot.sound`。
- 退出码 `1` 表示审计发现问题：存在 `sorry`、目标定理中有失败步骤、存在未完成目标、存在未经检查的原生代码（例如 `native_decide` 或 `Lean.ofReduceBool`），或者使用了自定义公理。
- 退出码 `2` 表示参数无效、`--view` 导出有误或违反健全性、Lean 版本固定值不受支持、文件带有 `module` 头、找不到定理或定理指代不唯一，或者 `checkAxioms` 或 `checkTree` 的某个不变量检查失败。
- 退出码 `130` 或 `143` 表示 `SIGINT` 或 `SIGTERM` 中止了运行，终止了工作进程组，且没有写入任何内容。

策略提取会展开并处理包中的代码，因此 Lean 图表用于解释证明，不能替代独立构建或公理验证关卡。

## 展示图表

对 TLA+ 展示 `chart.mmd`；对 Lean 4 先展示 `lemmas.mmd`，并把 `proof.mmd` 作为可选的下钻内容。两者都以 `mermaid` 代码块呈现。

对 TLA+，图表的预算是按配置原样由 TLC 计数的 500 个状态。超过 500 个状态时，命令只绘制缺陷路径；如果没有规则被违反，则不写出 `chart.mmd`。它仍然会检查每条规则，`report.md` 会给出状态数量和每条缺陷路径。若要绘制整张图，请缩小模型。

当操作者要求提供图片，或图表过大、难以直接以文本阅读时，按照 `references/render.md` 使用 Pele 渲染图表。除非操作者要求，否则不要使用其他渲染器。

## 交付

把每张图表、对应的 Mermaid 文本，以及把文件重新生成到新 `--out` 文件夹的命令交给操作者。

- 对 TLA+，为每个缺陷各加一行，写明规则、操作者对该规则的一句话表述，以及 `report.md` 中带编号的路径。说明模型省略了什么，以及 `--view` 隐藏了哪些步骤。
- 对 Lean 4，先展示用平实英文表述的引理图 `lemmas.mmd`，并将 `proof.mmd` 作为可选的下钻内容附上。列出每条未证明路径和 `report.md` 给出的退出判定，并注明 `--view` 隐藏了哪些辅助引理。

当 TLA+ 模型描述的是代码时，要把每条缺陷路径作为测试或实时复现，在真实代码上重放，每个动作对应一步。如果缺陷没有出现，就把模型视为有误，除非你能另有证明。
