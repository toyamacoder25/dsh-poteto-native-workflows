---
name: typescript-best-practices
description: "TypeScript 最佳实践。阅读或编辑任何 .ts 或 .tsx 文件时使用。"
paths: ["**/*.ts", "**/*.tsx"]
disable-model-invocation: true
---

# TypeScript 最佳实践（TypeScript best practices）

先应用 **type-system-discipline** 原则技能。

| 规则 | 摘要 |
|------|---------|
| 可辨识联合 | 用 `kind` 字面量判别字段建模各种变体，让不可能的状态无法表示。不要把一堆可选字段塞进同一个类型。 |
| 品牌类型 | 用 `& { readonly __brand: "X" }` 为原始类型加上品牌标记，避免彼此混用。在边界处验证一次。品牌标记必须来自能真正执行验证的类型守卫（`input is AgentId`），绝不能来自 `as`。 |
| 构造式建模 | 把数据结构设计成非法值根本无法构造。用 `[T, ...T[]]` 表示非空，用 `[T, T][]` 表示偶数长度，用 `start` 加 `duration` 表示一个区间。不要靠运行时守卫，也不要寄希望于精化类型。 |
| 最简全函数式类型 | 只要对 `T[]` 的每个操作都能覆盖所有情况，就保留这种数组类型。只有当更宽松的类型迫使你使用 `!`、强制转换，或抛出“绝不可能发生”的错误时，才收紧为 `NonEmpty<T>`。 |
| `unknown` 优于 `any` | 外部数据一律视为 `unknown`。 |
| Schema 优先于类型守卫 | 在手工编写逐属性检查的类型守卫之前，先使用仓库的运行时 schema 库，并从 schema 推断类型，例如 `z.infer`。 |
| 不使用 `as` 强制转换 | 每个 `as` 都是一场迟早会发生的运行时崩溃。只有在验证之后才能转换。 |
| 类型收窄的优先顺序 | 判别字段的 switch > `in` 运算符 > `typeof`/`instanceof` > 用户定义的类型守卫 > `as`。 |
| 类型守卫 | 必须真正验证其断言。撒谎的类型守卫比 `as` 更糟，因为缺陷藏在一个宣称“安全”的名字后面。把类型守卫命名为 `isX` 或 `hasX`。 |
| 穷尽性检查 | 在默认分支中内联 `const _exhaustive: never = x;`，这样新增变体时编译器会报错。 |
| `satisfies` 优于 `as` | 校验值，同时不会拓宽字面量类型。 |
| 边界验证 | 在数据进入系统的边界处解析，将其转换为有名字的领域类型。`Record<string, unknown>`（无论具体怎么写）都止于这次解析。进入内部后，信任类型。参见 **boundary-discipline** 原则技能。 |
| 从 schema 派生类型 | 在声明新接口之前，先用 `Pick`/`Omit`/`Parameters`/`ReturnType`/`Awaited`/`typeof`。 |
| 对象参数 | 传入对象而不是位置参数，让参数顺序不言自明。在热点路径上则不采用这种写法（逐帧渲染、分词器、解析器）。 |
| 真实的测试 | 能实际运行的东西不要 mock。优先使用框架自身的真实测试原语，并配合泄漏检查与可释放资源检查；在运行中的构建里验证界面。只对本地无法运行的部分使用 mock。 |
| 结构化遥测 | 优先使用结构化日志诊断，附带足够的上下文，能凭一个 id 展开排查。随产品发布的代码中不要使用 `console.log`。 |

示例见 `references/patterns.md`。
