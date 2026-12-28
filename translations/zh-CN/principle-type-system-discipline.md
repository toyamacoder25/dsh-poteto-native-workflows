---
name: principle-type-system-discipline
description: "在设计类型、评审函数签名，或用任何静态类型语言写代码时适用。让非法状态无法表示，为语义原始值加品牌类型，在边界解析外部数据，穷举变体，从权威 schema 派生。"
disable-model-invocation: true
---

# 类型系统纪律（Type System Discipline）

让编译器拒绝不可能的状态、类型不匹配的原始值，以及没有处理完的变体。

- **为语义原始值加品牌。** 如果两个参数共享同一种原始类型，但含义不同，就给各自一个独立的类型。创建时校验一次。
- **外部数据在解析之前都是无类型的。** JSON、RPC 负载、CLI 参数、配置、环境变量和数据库行，都要在边界处经过解析函数，返回类型化的模型。
- **从权威 schema 派生类型。** 当某个 schema 文件拥有一种形状时，从它派生类型，而不是手写一个并行版本。

TypeScript 语法参见 **typescript-best-practices** 技能。
