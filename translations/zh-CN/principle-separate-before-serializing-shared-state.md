---
name: principle-separate-before-serializing-shared-state
description: "当多个并发参与者可能写入同一个文件、分支、键或状态对象时适用。先消除共享；只有当单一共享写入方是真正的不变量时，才在结构上串行化。"
disable-model-invocation: true
---

# 先隔离，再串行化共享状态（Separate Before Serializing Shared State）

当多个并发参与者可能写入同一个文件、分支、键或对象时，先问他们是否真的需要同一个共享对象，还是在各自发布独立的事实。默认给每个参与者自己的文件、键、分支或状态目录，只在读取状态的地方合并。两个工作者各自把自己的字段写进同一个 `state.json`，仍然是共享修改。

只有当同一个共享写入目标确实是真正的不变量时，才在结构上串行化访问（锁文件、单一写入方、顺序阶段、compare-and-swap）。指令不是并发控制，而“我们需要一把锁”是一个值得先检查的坏味道。
