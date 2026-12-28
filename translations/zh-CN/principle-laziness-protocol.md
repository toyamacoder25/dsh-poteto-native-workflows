---
name: principle-laziness-protocol
description: "适用于重构、评估 diff 大小时，或忍不住想添加抽象、分层、信号透传时。倾向删除，选择解决问题的最小改动。"
disable-model-invocation: true
---

# 懒人协议（Laziness Protocol）

- **收拢决策。** 不要在多个地方重复同一个选择。把它放在唯一的事实来源之后，以简单的标志传递结果。
- **最小化 diff。** 用能解决问题的最小改动。行数更少胜过“优雅”的模板代码。
