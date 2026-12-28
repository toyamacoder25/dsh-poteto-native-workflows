---
name: principle-migrate-callers-then-delete-legacy-apis
description: "在旧调用方仍然存在时引入新的内部 API 适用。在同一轮里迁移调用方并删除旧 API，而不是保留兼容层。"
disable-model-invocation: true
---

# 先迁移调用方，再删除旧 API（Migrate Callers Then Delete Legacy APIs）

- 更新测试，让它们断言新的契约，并删除那些只保护重构前实现细节的测试

**适用范围：**
- 没有外部用户依赖向后兼容
- 项目能够承受协同的破坏性改动
- 新 API 属于一项简化或重构计划
