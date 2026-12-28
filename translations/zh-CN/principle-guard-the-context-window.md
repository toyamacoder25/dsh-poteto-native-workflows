---
name: principle-guard-the-context-window
description: "上下文快满时使用：大段输出、长文件、重复读取、铺开规划。把大宗内容交给子代理，主线程里只留摘要，不留原始载荷。"
disable-model-invocation: true
---

# 守住上下文窗口（Guard the Context Window）

**为什么：** 上下文溢出会降低推理质量，造成压缩失真，并让工作陷入停滞。

**模式：**
- **按阶段控制规模，给范围设上限。** 限制每个阶段的文件数，设定回合预算，计入机制本身的成本。
