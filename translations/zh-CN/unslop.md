---
name: unslop
description: "删去任何写作中的 AI 腔。"
disable-model-invocation: true
---

# 去 AI 味（Unslop）

编辑文本，去掉 AI 模式。扫描下面的模式，然后改写。保留原意，匹配预期语气。

规则编号是稳定的 id，其他技能会引用。删掉的规则会留下空号。

3. 不要表示没有增加事实的句尾 “-ing” 短语（“highlighting...”“ensuring...”）。
5. 不要模糊的归因（“experts believe”）。点名来源或删除。
7. 不要 AI 词汇：additionally、crucial、delve、enhance、foster、landscape、pivotal、showcase、testament、underscore、vibrant。
8. 说 “is” 或 “has”，不说 “serves as”“stands as”“boasts”“features”。
9. 不要“不只是 X，而是 Y”（“not just X, but Y”）。直接说出要点。
10. 不要把想法硬凑成三个。
11. 每个事物一个名字。重复使用它。
12. 不要用“from X to Y”，除非 X 和 Y 处在真实的量表上。
13. 不要破折号（em dash、en dash 或用作破折号的连字符），也不要用括号替代它们。用句号或逗号。
14. 冒号只放在列表或示例之前，绝不在句中作连接词。
15. 不要把每个专有名词或缩写都加粗。
16. 不要粗体标签加冒号再复述该行（“**Performance:** Performance improved...”）。以句号结尾并增加新细节的粗体引导语是可以的。
17. 标题用句首大写（sentence case）。
18. 不要装饰性 emoji。
19. 使用直引号。
20. 不要聊天机器人套话（“I hope this helps!”、“Let me know if...”）。
22. 不要用称赞或附和开场。直接回应。
23. 删掉填充语。“In order to” 改成 “to”。删掉 “it is important to note that”。
24. 最多用一个模糊限定词：“may”。
25. 不要泛泛而谈的结论。写出具体的计划或事实。
26. 不要抽象隐喻名词：substrate、wedge、vector、nexus、primitive、harness、surface、scaffolding、paradigm、ratchet、north star、flywheel。用具体的词。
27. 说它做什么，不说它感觉怎样。写出机制或数字。删掉放到别的项目文档里也一字不改就成立的句子。
28. 一句话一个想法。读者需要重读的句子就拆开。
29. 用主动语态。除非施事者未知或无关，否则点名施事者。
30. 删掉副词或用更强的动词。给出数字。
31. 用平实的词：“use”，不用 “utilize” 或 “leverage”。
32. 不要隐喻、格言、拟人化的代码，或在有字面说法时用比喻性的动词。
33. 写完整的句子，带冠词和动词。把箭头和缩写展开成文字。
