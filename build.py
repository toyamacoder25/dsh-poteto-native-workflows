#!/usr/bin/env python3
"""Assemble the read-only pstack catalogue, the client bundle and the offline HTML."""
import html
from pathlib import Path
import json
import re
import subprocess
import sys

import yaml

HERE = Path(__file__).resolve().parent
UPSTREAM = HERE / 'upstream'
TRANSLATIONS = HERE / 'translations' / 'zh-CN'
EXPECTED_VERSION = '0.15.51'
EXPECTED_SHA = '3f7f415a493a0d5d42c8a178469f0146e8e7f6a1'

LABELS_ZH = {
    'architect': '架构先行',
    'arena': '竞稿场',
    'automate-me': '自动化我的习惯',
    'benchmark-checklist': '性能基准核对清单',
    'blast-radius': '影响半径检查',
    'bro': '说人话',
    'correct': '把纠错变成约束',
    'create-formal-verification-skill': '创建形式化验证技能',
    'create-verification-skill': '创建验证技能',
    'figure-it-out': '自己想办法',
    'how': '它是怎么运作的',
    'in-your-own-words': '用你的话复述',
    'interrogate': '对抗审查',
    'ketchup': '进度速报',
    'ketchup-video': '进度速报视频',
    'maintain-formal-verification-skill': '维护形式化验证技能',
    'maintain-verification-skill': '维护验证技能',
    'make-bot-ui': '给机器人做界面',
    'no-comments': '先把评论清掉',
    'no-prose': '干掉写给 agent 的废话',
    'poteto-help': '土豆姐助手',
    'poteto-mode': '土豆姐模式',
    'recall': '回忆工作近况',
    'reflect': '从会话里复盘',
    'reframe': '用内行话说一遍',
    'setup-pstack': '配置 pstack 模型',
    'sharpen': '把问题再往深推一步',
    'show-me-your-work': '把工作记录摊开',
    'statechart': '状态机建模与检查',
    'swarm': '蜂群并行',
    'tdd': '测试驱动开发',
    'teach': '讲解',
    'technical-writing': '技术写作',
    'typescript-best-practices': 'TypeScript 最佳实践',
    'unslop': '去掉 AI 腔',
    'why': '为什么是这样',
    'principle-laziness-protocol': '懒惰协议',
    'principle-foundational-thinking': '基础性思考',
    'principle-redesign-from-first-principles': '从第一性原理重新设计',
    'principle-attack-the-premise': '质疑前提',
    'principle-subtract-before-you-add': '先做减法再添加',
    'principle-minimize-reader-load': '减少读者负担',
    'principle-outcome-oriented-execution': '结果导向执行',
    'principle-experience-first': '体验优先',
    'principle-exhaust-the-design-space': '穷尽设计空间',
    'principle-build-the-lever': '打造杠杆',
    'principle-model-the-domain': '领域建模',
    'principle-boundary-discipline': '边界纪律',
    'principle-type-system-discipline': '类型系统纪律',
    'principle-make-operations-idempotent': '让操作幂等',
    'principle-migrate-callers-then-delete-legacy-apis': '先迁移调用方，再删旧 API',
    'principle-separate-before-serializing-shared-state': '共享状态先隔离',
    'principle-prove-it-works': '证明它有效',
    'principle-fix-root-causes': '修复根因',
    'principle-sequence-verifiable-units': '拆成可验证的小步',
    'principle-test-behavior-not-implementation': '测行为，不测实现',
    'principle-explain-the-number': '解释数字',
    'principle-guard-the-context-window': '守护上下文窗口',
    'principle-never-block-on-the-human': '不让人干等',
    'principle-encode-lessons-in-structure': '把教训写进结构',
}

PRINCIPLE_GROUPS = [
    {'id': 'core', 'label': '核心', 'latin': 'CORE'},
    {'id': 'architecture', 'label': '架构', 'latin': 'ARCHITECTURE'},
    {'id': 'verification', 'label': '验证', 'latin': 'VERIFICATION'},
    {'id': 'delegation', 'label': '委派', 'latin': 'DELEGATION'},
    {'id': 'meta', 'label': '元原则', 'latin': 'META'},
]

PRINCIPLE_CATEGORY = {
    'principle-laziness-protocol': 'core',
    'principle-foundational-thinking': 'core',
    'principle-redesign-from-first-principles': 'core',
    'principle-attack-the-premise': 'core',
    'principle-subtract-before-you-add': 'core',
    'principle-minimize-reader-load': 'core',
    'principle-outcome-oriented-execution': 'core',
    'principle-experience-first': 'core',
    'principle-exhaust-the-design-space': 'core',
    'principle-build-the-lever': 'core',
    'principle-model-the-domain': 'architecture',
    'principle-boundary-discipline': 'architecture',
    'principle-type-system-discipline': 'architecture',
    'principle-make-operations-idempotent': 'architecture',
    'principle-migrate-callers-then-delete-legacy-apis': 'architecture',
    'principle-separate-before-serializing-shared-state': 'architecture',
    'principle-prove-it-works': 'verification',
    'principle-fix-root-causes': 'verification',
    'principle-sequence-verifiable-units': 'verification',
    'principle-test-behavior-not-implementation': 'verification',
    'principle-explain-the-number': 'verification',
    'principle-guard-the-context-window': 'delegation',
    'principle-never-block-on-the-human': 'delegation',
    'principle-encode-lessons-in-structure': 'meta',
}

STAGES = [
    {
        'id': 'prepare',
        'num': '01',
        'label': '准备',
        'latin': 'PREPARE',
        'question': '要解决的到底是什么问题？',
        'purpose': '先把目标、背景和取舍对齐。弄清楚系统怎么运作、为什么这样设计，再决定往哪里使劲。',
        'exit': '能用一句话复述目标与约束，并知道该去哪里查证。',
        'skills': [
            'in-your-own-words', 'bro', 'reframe', 'sharpen', 'recall',
            'how', 'why', 'teach', 'figure-it-out', 'setup-pstack',
        ],
    },
    {
        'id': 'design',
        'num': '02',
        'label': '设计',
        'latin': 'DESIGN',
        'question': '准备把它做成什么形状？',
        'purpose': '在写代码前先定数据形状、模块边界和状态变化。重要方案先做多个候选互相比较，再让反方来挑毛病。',
        'exit': '关键类型、边界和状态转换写清楚；重要取舍有对比、有反方意见。',
        'skills': ['architect', 'arena', 'statechart', 'reframe', 'interrogate'],
    },
    {
        'id': 'build',
        'num': '03',
        'label': '实现',
        'latin': 'BUILD',
        'question': '怎么把它写出来？',
        'purpose': '按已经定好的形状动手。先让测试失败再修到通过，能并行的分出去；发现重复出错，就把修正变成结构约束。',
        'exit': '实现符合设计，自动化检查通过；新的教训已经写进类型、脚本或检查里。',
        'skills': [
            'tdd', 'swarm', 'correct', 'typescript-best-practices',
            'make-bot-ui', 'no-prose', 'figure-it-out', 'architect',
        ],
    },
    {
        'id': 'verify',
        'num': '04',
        'label': '验证与交付',
        'latin': 'VERIFY & SHIP',
        'question': '凭什么相信它真的好了？',
        'purpose': '用测试、基准和影响面检查证明结果。评审前先清噪音，把可复用的验证方法沉淀成技能，再把结论写清楚。',
        'exit': '每个主张都有可复现的证据；影响面已核查，交付物让人能看懂、能复跑。',
        'skills': [
            'benchmark-checklist', 'blast-radius', 'interrogate', 'no-comments',
            'show-me-your-work', 'create-verification-skill',
            'create-formal-verification-skill', 'maintain-verification-skill',
            'maintain-formal-verification-skill', 'reflect', 'ketchup',
            'ketchup-video', 'unslop', 'technical-writing',
        ],
    },
    {
        'id': 'always',
        'num': '∞',
        'label': '贯穿全程',
        'latin': 'ALWAYS ON',
        'always': True,
        'question': '有什么是每一步都该在身上的？',
        'purpose': '这三项不占据某个固定阶段：土豆姐模式约束语气、准确性与验证底线，助手说明怎么使用这套工作流，自动化把重复做法沉淀下来。',
        'exit': '没有独立的完成时刻；它们体现在前面每一步的选择里。',
        'skills': ['poteto-mode', 'poteto-help', 'automate-me'],
    },
]


def load_skill(path: Path, group: str) -> dict:
    raw = path.read_text(encoding='utf-8')
    match = re.match(r'^---\r?\n(.*?)\r?\n---\r?\n', raw, re.S)
    if not match:
        raise SystemExit(f'No frontmatter in {path}')
    front = yaml.safe_load(match.group(1)) or {}
    name = front['name']
    if name != path.parent.name:
        raise SystemExit(f'Name mismatch in {path}: {name}')
    body = raw[match.end():]
    heading = re.match(r'^\s*# ([^\r\n]+?)[ \t]*(?:\r?\n|$)', body)
    if heading:
        title = heading.group(1).strip()
        render_body = body[heading.end():].lstrip('\r\n')
    else:
        title = ' '.join(word.capitalize() for word in name.split('-'))
        render_body = body.lstrip('\r\n')
    desc = ' '.join(str(front.get('description', '')).split())
    return {
        'name': name,
        'group': group,
        'title': title,
        'labelZh': LABELS_ZH[name],
        'description': desc,
        'manual': bool(front.get('disable-model-invocation', False)),
        'raw': raw,
        'renderMd': render_body,
        'lineCount': len(raw[:-1].split('\n')) if raw.endswith('\n') else len(raw.split('\n')),
        'path': f'skills/{name}/SKILL.md',
        'sourceUrl': f'https://github.com/cursor/plugins/blob/{EXPECTED_SHA}/pstack/skills/{name}/SKILL.md',
    }


def load_translation(name: str) -> tuple[str, str]:
    path = TRANSLATIONS / f'{name}.md'
    if not path.exists():
        raise SystemExit(f'Missing translation: {path}')
    raw = path.read_text(encoding='utf-8')
    match = re.match(r'^---\r?\n(.*?)\r?\n---\r?\n', raw, re.S)
    if not match:
        raise SystemExit(f'No frontmatter in {path}')
    front = yaml.safe_load(match.group(1)) or {}
    if front.get('name') != name:
        raise SystemExit(f'Name mismatch in {path}: {front.get("name")}')
    body = raw[match.end():]
    heading = re.match(r'^\s*# ([^\r\n]+?)[ \t]*(?:\r?\n|$)', body)
    if heading:
        body = body[heading.end():].lstrip('\r\n')
    desc = ' '.join(str(front.get('description', '')).split())
    return desc, body


def standalone_html(client: str, version: str) -> str:
    """Wrap the generated client in one offline HTML document with its own theme tokens."""
    if not client.strip():
        raise ValueError('standalone_html needs the generated client')
    bundle = re.sub(r'</script', lambda match: '<\\/' + match.group(0)[2:], client, flags=re.I)
    if re.search(r'</script', bundle, re.I):
        raise ValueError('Client bundle still contains a closing script tag')
    title = html.escape(f'土豆姐原生工作流 · Pstack {version}', quote=False)
    document = """<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>__POTETO_TITLE__</title>
  <style>
    :root {
      color-scheme: light;
      --dsw-alias-bg-base: #f7f8fa;
      --dsw-alias-bg-layer-1: #ffffff;
      --dsw-alias-bg-layer-2: #eef0f3;
      --dsw-alias-label-primary: #161b22;
      --dsw-alias-label-secondary: #4d5765;
      --dsw-alias-label-tertiary: #7d8795;
      --dsw-alias-border-l2: #d8dde4;
      --dsw-alias-border-l1: #e8ebef;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        color-scheme: dark;
        --dsw-alias-bg-base: #141518;
        --dsw-alias-bg-layer-1: #1c1e22;
        --dsw-alias-bg-layer-2: #25282d;
        --dsw-alias-label-primary: #f0ede7;
        --dsw-alias-label-secondary: #b3b7be;
        --dsw-alias-label-tertiary: #858b94;
        --dsw-alias-border-l2: #3a3e45;
        --dsw-alias-border-l1: #2b2e34;
      }
    }
    html, body { margin: 0; height: 100%; background: var(--dsw-alias-bg-base); }
    #poteto-native-workflows { height: 100%; }
    .pnw-standalone-noscript {
      margin: 0;
      padding: 24px;
      color: var(--dsw-alias-label-primary);
      font: 15px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .pnw-standalone-error {
      margin: 24px;
      padding: 16px 18px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: 10px;
      background: var(--dsw-alias-bg-layer-1);
      color: var(--dsw-alias-label-primary);
      font: 13px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  </style>
</head>
<body>
  <div id="poteto-native-workflows" class="pnw-page"><noscript><div class="pnw-standalone-noscript" role="alert">土豆姐原生工作流需要启用 JavaScript 才能显示。请在浏览器设置中允许本页运行 JavaScript，然后刷新。</div></noscript></div>
  <script>
    (function () {
      "use strict";
      var mount = document.getElementById("poteto-native-workflows");
      function showFailure(error) {
        var message = "离线页面启动失败：" + (error && error.message ? error.message : String(error));
        if (mount) {
          mount.innerHTML = "";
          var box = document.createElement("pre");
          box.className = "pnw-standalone-error";
          box.setAttribute("role", "alert");
          box.textContent = message;
          mount.appendChild(box);
        }
        if (window.console && console.error) console.error(message, error);
      }
      try {
        var definition = null;
        window.__ModuleLoader__ = {
          load: function (def) { definition = def; },
        };
/*__POTETO_CLIENT__*/
        if (!definition || typeof definition.factory !== "function") {
          throw new Error("client bundle did not call __ModuleLoader__.load");
        }
        var mod = definition.factory(function (id) {
          if (id === "react") return {};
          throw new Error("unexpected module request: " + id);
        });
        if (!mod || typeof mod.createApp !== "function") {
          throw new Error("client bundle does not export createApp");
        }
        var sheet = mod.stylesheets && mod.stylesheets["styles.css"];
        if (!sheet || typeof sheet.text !== "function") {
          throw new Error("client bundle does not expose styles.css");
        }
        var style = document.createElement("style");
        style.textContent = sheet.text();
        document.head.appendChild(style);
        mod.createApp(mount);
      } catch (error) {
        showFailure(error);
        throw error;
      }
    })();
  </script>
</body>
</html>
"""
    return document.replace('__POTETO_TITLE__', title).replace('/*__POTETO_CLIENT__*/', bundle)


def main() -> None:
    plugin = json.loads((UPSTREAM / '.cursor-plugin' / 'plugin.json').read_text(encoding='utf-8'))
    if plugin['version'] != EXPECTED_VERSION:
        raise SystemExit(f'Unexpected upstream version: {plugin["version"]}')
    paths = sorted((UPSTREAM / 'skills').glob('*/SKILL.md'))
    skills = []
    for path in paths:
        group = 'principle' if path.parent.name.startswith('principle-') else 'workflow'
        skills.append(load_skill(path, group))
    workflows = [s for s in skills if s['group'] == 'workflow']
    principles = [s for s in skills if s['group'] == 'principle']
    if len(workflows) != 36 or len(principles) != 24:
        raise SystemExit(f'Unexpected counts: workflows={len(workflows)}, principles={len(principles)}')

    by_name = {s['name']: s for s in skills}
    if len(by_name) != 60:
        raise SystemExit('Duplicate skill names')
    expected_label_names = {s['name'] for s in skills}
    if set(LABELS_ZH) != expected_label_names:
        raise SystemExit(f'Label mismatch: {set(LABELS_ZH) ^ expected_label_names}')
    if set(PRINCIPLE_CATEGORY) != {s['name'] for s in principles}:
        raise SystemExit('Principle category mismatch')

    workflow_stage = {}
    for stage in STAGES:
        for name in stage['skills']:
            if name not in by_name or by_name[name]['group'] != 'workflow':
                raise SystemExit(f'Invalid workflow in stage {stage["id"]}: {name}')
            workflow_stage.setdefault(name, []).append(stage['id'])
    missing = {s['name'] for s in workflows} - set(workflow_stage)
    if missing:
        raise SystemExit(f'Workflows missing from stages: {sorted(missing)}')

    translated = []
    for s in skills:
        if s['group'] == 'workflow':
            s['stageIds'] = workflow_stage[s['name']]
        else:
            s['stageIds'] = []
            s['category'] = PRINCIPLE_CATEGORY[s['name']]
        desc_zh, zh_body = load_translation(s['name'])
        s['translated'] = True
        s['descriptionZh'] = desc_zh
        s['renderMdZh'] = zh_body
        translated.append(s['name'])
    if len(translated) != len(skills):
        raise SystemExit(f'Expected {len(skills)} translations, found {len(translated)}')

    workflows.sort(key=lambda s: (0 if s['name'] == 'poteto-mode' else 1, 0 if s['name'] == 'poteto-help' else 1, s['name']))
    principles.sort(key=lambda s: (
        [g['id'] for g in PRINCIPLE_GROUPS].index(s['category']), s['name'],
    ))
    ordered = workflows + principles

    group_counts = {g['id']: 0 for g in PRINCIPLE_GROUPS}
    for s in principles:
        group_counts[s['category']] += 1
    stages = []
    for stage in STAGES:
        st = {k: v for k, v in stage.items() if k != 'skills'}
        st['skills'] = stage['skills']
        st['count'] = len(stage['skills'])
        stages.append(st)
    data = {
        'meta': {
            'version': EXPECTED_VERSION,
            'sourceSha': EXPECTED_SHA,
            'sourceRepo': 'https://github.com/cursor/plugins/tree/main/pstack',
            'sourceLabel': 'cursor/plugins · pstack',
            'workflowCount': len(workflows),
            'principleCount': len(principles),
            'translatedCount': len(translated),
            'translatedNames': translated,
        },
        'principleGroups': [{**g, 'count': group_counts[g['id']]} for g in PRINCIPLE_GROUPS],
        'stages': stages,
        'skills': ordered,
    }

    src = HERE / 'src'
    raw_path = src / 'render-input.json'
    data_path = src / 'data.json'
    raw_path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    subprocess.run(['node', str(src / 'render-markdown.cjs'), str(raw_path), str(data_path)], check=True)
    rendered = json.loads(data_path.read_text(encoding='utf-8'))

    template = (src / 'client.template.js').read_text(encoding='utf-8')
    styles = (src / 'styles.css').read_text(encoding='utf-8')
    data_js = json.dumps(rendered, ensure_ascii=False, separators=(',', ':'))
    data_js = data_js.replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    css_js = json.dumps(styles, ensure_ascii=False)
    html_path = (HERE / 'poteto-native-workflows.html').resolve()
    path_js = json.dumps(str(html_path), ensure_ascii=False)
    bundle = template.replace('/*__POTETO_DATA__*/null', data_js).replace('/*__POTETO_STYLES__*/null', css_js)
    for marker in ('/*__POTETO_DATA__*/null', '/*__POTETO_STYLES__*/null'):
        if marker in bundle:
            raise SystemExit(f'Unreplaced marker: {marker}')
    path_marker = '/*__POTETO_STANDALONE_PATH__*/null'
    if path_marker not in bundle:
        raise SystemExit(f'Missing marker: {path_marker}')
    client = bundle.replace(path_marker, path_js)
    standalone = standalone_html(bundle.replace(path_marker, 'null'), EXPECTED_VERSION)
    (HERE / 'client.js').write_text(client, encoding='utf-8')
    html_path.write_text(standalone, encoding='utf-8')

    print(f'upstream pstack {EXPECTED_VERSION} · {len(workflows)} workflows + {len(principles)} principles')
    print(f'translated: {len(translated)}/{len(skills)}')
    print(f'stages: ' + ', '.join(f'{s["label"]}={s["count"]}' for s in stages))
    print(f'client.js: {(HERE / "client.js").stat().st_size:,} bytes')
    print(f'{html_path.name}: {html_path.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
