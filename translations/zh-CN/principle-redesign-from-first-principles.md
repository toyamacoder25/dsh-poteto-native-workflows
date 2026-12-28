---
name: principle-redesign-from-first-principles
description: "在把新需求融入既有设计时适用。"
disable-model-invocation: true
---

# 从第一性原理重新设计（Redesign From First Principles）

融入一项改动时，不要把它硬焊到既有设计上。把需求当作从一开始就是基础假设，重新设计。

- 阅读所有受影响的文件，理解当前设计
- 问自己：“如果带着这项新需求从零开始写，我们会怎么建？”
- 让改动贯穿每一处引用：类型、文档、示例、理由说明部分
- 先想清楚整套重新设计，再增量交付

这是在把改动融入既有设计时保留选择余地的方法。
