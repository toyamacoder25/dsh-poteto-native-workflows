(() => {
  let registeredStylesheets;
  window.__ModuleLoader__.load({
    id: "@local/poteto-native-workflows",
    meta: () => ({ stylesheets: registeredStylesheets }),
    factory: (require) => {
      var module = { exports: {} };
      var exports = module.exports;
      Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
      const React = require("react");
      const h = React.createElement;
      const DATA = /*__POTETO_DATA__*/null;

      const KEY = "poteto-native-workflows";
      const POTATO_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M12.2 3.5c4.1-.6 8.4 2.1 9.1 6.4.8 4.7-2.4 9.5-7.2 11-4 1.4-8.4-1-9.3-5.2-1.2-4.8 3-11.2 7.4-12.2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10.3" cy="9.5" r="1" fill="currentColor"/><circle cx="14.4" cy="11.6" r="1" fill="currentColor"/><circle cx="10.7" cy="13.5" r=".8" fill="currentColor"/><path d="M12.7 15.7c1 .1 1.9.5 2.5 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
      const SEARCH_SVG = '<svg class="pnw-search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true" focusable="false"><circle cx="8.8" cy="8.8" r="5.3"/><path d="m12.8 12.8 3.7 3.7" stroke-linecap="round"/></svg>';
      const X_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>';
      const EXTERNAL_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.5 2.5h4v4M13.5 2.5l-6 6M6.5 3.5h-3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3"/></svg>';
      const STANDALONE_PATH = /*__POTETO_STANDALONE_PATH__*/null;

      function SidebarIcon({ size = 16 } = {}) {
        return h(
          "svg",
          {
            className: "pnw-sidebar-icon",
            width: size,
            height: size,
            viewBox: "0 0 24 24",
            fill: "none",
            "aria-hidden": true,
            focusable: false,
          },
          h("path", {
            d: "M12.2 3.5c4.1-.6 8.4 2.1 9.1 6.4.8 4.7-2.4 9.5-7.2 11-4 1.4-8.4-1-9.3-5.2-1.2-4.8 3-11.2 7.4-12.2Z",
            stroke: "currentColor",
            strokeWidth: 1.6,
            strokeLinejoin: "round",
          }),
          h("circle", { cx: 10.3, cy: 9.5, r: 1.05, fill: "currentColor" }),
          h("circle", { cx: 14.4, cy: 11.6, r: 1.05, fill: "currentColor" }),
          h("circle", { cx: 10.7, cy: 13.5, r: 0.8, fill: "currentColor" }),
          h("path", {
            d: "M12.7 15.7c1 .1 1.9.5 2.5 1.3",
            stroke: "currentColor",
            strokeWidth: 1.5,
            strokeLinecap: "round",
          })
        );
      }

      function makePage(desktopFiles) {
        return function Page() {
          const hostRef = React.useRef(null);
          React.useEffect(() => createApp(hostRef.current, desktopFiles ? { desktopFiles } : undefined), []);
          return h("div", { className: "pnw-page", ref: hostRef });
        };
      }

      const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      function esc(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
      }

      function createApp(root, options = {}) {
        if (!root) return () => {};

        const desktopFiles = options.desktopFiles;
        const byName = new Map(DATA.skills.map((skill) => [skill.name, skill]));
        const stageById = new Map(DATA.stages.map((stage) => [stage.id, stage]));
        const categoryLabel = new Map(DATA.principleGroups.map((group) => [group.id, group.label]));
        const haystacks = new Map();

        const state = {
          tab: "stages",
          stage: "prepare",
          principleCategory: "all",
          group: "all",
          query: "",
          currentName: null,
          lang: null,
          order: [],
          opener: null,
        };

        function heroHtml() {
          const m = DATA.meta;
          const total = m.workflowCount + m.principleCount;
          return `
            <div class="pnw-hero">
              <div>
                <div class="pnw-eyebrow">
                  <span class="is-gold">Pstack ${esc(m.version)}</span>
                  <span class="pnw-dot" aria-hidden="true">·</span>
                  <span>原生技能与原则目录</span>
                  <span class="pnw-dot" aria-hidden="true">·</span>
                  <span>只读</span>
                </div>
                <h1>土豆姐原生工作流</h1>
                <p class="pnw-hero-lede">把 ${m.workflowCount} 个流程技能和 ${m.principleCount} 条原则放回它们出现的时刻。跟着一个任务从<strong>准备</strong>、<strong>设计</strong>、<strong>实现</strong>到<strong>验证与交付</strong>，看清每一步该在什么时候、为什么、用什么。</p>
                <p class="pnw-count-note">计数口径：${m.workflowCount} 个流程技能 + ${m.principleCount} 条原则，共 ${total} 篇原文。跨阶段技能会在多个阶段重复出现，所以各阶段数量相加不等于总数。</p>
              </div>
              <div class="pnw-hero-side">
                <div class="pnw-statline"><b>${m.workflowCount}</b><span>个流程技能</span></div>
                <div class="pnw-statline"><b>${m.principleCount}</b><span>条原则</span></div>
                <div class="pnw-statline is-gold"><b>${m.translatedCount}/${total}</b><span>篇中文精译 · 全部完成</span></div>
                <a class="pnw-sourcelink" href="${esc(m.sourceRepo)}" target="_blank" rel="noopener noreferrer">上游原版 · cursor/plugins ↗</a>
              </div>
            </div>`;
        }

        function shellHtml() {
          const m = DATA.meta;
          return `
            <div class="pnw-topbar" role="banner">
              <div class="pnw-topbar-inner">
                <button class="pnw-brand" type="button" data-action="home" aria-label="土豆姐原生工作流，回到按阶段浏览">
                  <span class="pnw-brand-mark">${POTATO_SVG}</span>
                  <span class="pnw-brand-copy">
                    <span class="pnw-brand-title">土豆姐原生工作流</span>
                    <span class="pnw-brand-sub">PSTACK · ${esc(m.version)} · 只读</span>
                  </span>
                </button>
                <nav class="pnw-tabs" aria-label="浏览方式">
                  <button class="pnw-tab" type="button" data-tab="stages">按阶段</button>
                  <button class="pnw-tab" type="button" data-tab="principles">原则 <span class="pnw-tab-count">${m.principleCount} 条</span></button>
                  <button class="pnw-tab" type="button" data-tab="index">全部篇目 <span class="pnw-tab-count">${m.workflowCount + m.principleCount} 篇</span></button>
                </nav>
                <div class="pnw-search-wrap">
                  ${SEARCH_SVG}
                  <input class="pnw-search" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="搜索名称、简介或正文…" aria-label="搜索全部篇目" data-search>
                  <kbd class="pnw-kbd" aria-hidden="true">/</kbd>
                  <button class="pnw-search-clear" type="button" data-action="clear-search" aria-label="清空搜索" hidden>${X_SVG}</button>
                </div>
                ${desktopFiles ? `<button class="pnw-open-browser" type="button" data-action="open-browser" aria-label="在默认浏览器中打开独立页面" title="在默认浏览器中打开独立页面" hidden><span class="pnw-open-browser-icon">${EXTERNAL_SVG}</span><span class="pnw-open-browser-label" data-open-label>在浏览器打开</span></button><span class="pnw-open-status" role="status" aria-live="polite" data-open-status></span>` : ""}
              </div>
            </div>
            <main class="pnw-main">
              ${heroHtml()}
              <div class="pnw-view" data-view></div>
            </main>
            <div data-drawer-root></div>`;
        }

        root.classList.remove("pnw-modal-open");
        root.innerHTML = shellHtml();
        const viewEl = root.querySelector("[data-view]");
        const searchInput = root.querySelector("[data-search]");
        const searchWrap = root.querySelector(".pnw-search-wrap");
        const clearButton = root.querySelector(".pnw-search-clear");
        const drawerRoot = root.querySelector("[data-drawer-root]");
        const openButton = root.querySelector(".pnw-open-browser");
        const openLabel = root.querySelector("[data-open-label]");
        const openStatus = root.querySelector("[data-open-status]");
        let alive = true;
        let openBusy = false;
        let openResetTimer = null;

        function setOpenLabel(text) {
          if (openLabel) openLabel.textContent = text;
        }

        function resetOpenButton() {
          if (!openButton || !alive) return;
          openResetTimer = null;
          openBusy = false;
          openButton.disabled = false;
          openButton.classList.remove("is-done", "is-error");
          openButton.removeAttribute("aria-busy");
          openButton.title = "在默认浏览器中打开独立页面";
          setOpenLabel("在浏览器打开");
        }

        async function openStandalone() {
          if (!openButton || !desktopFiles || openBusy || !STANDALONE_PATH) return;
          if (openResetTimer) {
            clearTimeout(openResetTimer);
            openResetTimer = null;
          }
          openBusy = true;
          openButton.disabled = true;
          openButton.classList.remove("is-done", "is-error");
          openButton.setAttribute("aria-busy", "true");
          openButton.title = "正在默认浏览器中打开独立页面";
          setOpenLabel("正在打开…");
          openStatus.textContent = "正在打开浏览器。";
          let result = null;
          try {
            result = await desktopFiles.open({ path: STANDALONE_PATH });
          } catch (error) {
            result = null;
          }
          if (!alive) return;
          openButton.removeAttribute("aria-busy");
          if (result && result.ok === true) {
            openButton.classList.add("is-done");
            openButton.title = "已在默认浏览器中打开";
            setOpenLabel("已打开");
            openStatus.textContent = "已在默认浏览器中打开。";
            openResetTimer = setTimeout(resetOpenButton, 1600);
            return;
          }
          openBusy = false;
          openButton.disabled = false;
          openButton.classList.add("is-error");
          openButton.title = "没能打开默认浏览器，点此重试";
          setOpenLabel("重试打开");
          openStatus.textContent = "没能打开默认浏览器。请确认独立页面还在，然后再试一次。";
        }

        async function checkOpenAvailability() {
          if (!openButton || !desktopFiles || typeof desktopFiles.canOpen !== "function") return;
          let result = null;
          try {
            result = await desktopFiles.canOpen();
          } catch (error) {
            result = null;
          }
          if (alive && result && result.ok === true && result.value === true) openButton.hidden = false;
        }

        function statusPill(skill) {
          return skill.translated
            ? '<span class="pnw-pill pnw-pill-translated">已精译</span>'
            : '<span class="pnw-pill pnw-pill-raw">原文 · 待翻译</span>';
        }

        function workflowStageNames(skill) {
          return skill.stageIds.map((id) => stageById.get(id).label);
        }

        function skillCard(skill, options = {}) {
          const translated = skill.translated;
          const desc = translated ? skill.descriptionZh : skill.description;
          let indexLabel = options.indexLabel;
          if (!indexLabel) {
            indexLabel = skill.group === "principle" ? `原则 · ${categoryLabel.get(skill.category)}` : "流程技能";
          }
          let tags = "";
          if (skill.group === "workflow") {
            if (options.context === "stage") {
              const currentLabel = stageById.get(state.stage).label;
              const others = workflowStageNames(skill).filter((label) => label !== currentLabel);
              tags = others.map((label) => `<span class="pnw-tag is-cross">也用于 ${esc(label)}</span>`).join("");
            } else {
              tags = workflowStageNames(skill).map((label) => `<span class="pnw-tag">${esc(label)}</span>`).join("");
            }
          } else {
            tags = '<span class="pnw-tag is-cross">贯穿各阶段</span>';
          }
          return `
            <button class="pnw-card" type="button" data-skill="${esc(skill.name)}" aria-label="阅读 ${esc(skill.labelZh)}（${translated ? "中文精译，可切换英文原文" : "英文原文，尚未翻译"}）">
              <span class="pnw-card-top">
                <span class="pnw-card-index${skill.group === "principle" ? " is-category" : ""}">${esc(indexLabel)}</span>
                <span class="pnw-card-badges">${skill.manual ? '<span class="pnw-pill pnw-pill-manual">仅手动调用</span>' : ""}${statusPill(skill)}</span>
              </span>
              <span class="pnw-card-title-row">
                <span class="pnw-card-zh">${esc(skill.labelZh)}</span>
                <span class="pnw-card-en">${esc(skill.title)}</span>
              </span>
              <span class="pnw-card-desc${translated ? "" : " is-en"}">${esc(desc)}</span>
              <span class="pnw-card-foot">
                <span class="pnw-card-tags">${tags}</span>
                <span class="pnw-card-arrow" aria-hidden="true">→</span>
              </span>
            </button>`;
        }

        function stagesView() {
          const stage = stageById.get(state.stage) || DATA.stages[0];
          const skills = stage.skills.map((name) => byName.get(name));
          const translatedCount = skills.filter((skill) => skill.translated).length;
          const percent = skills.length ? Math.round((translatedCount / skills.length) * 100) : 0;
          const steps = DATA.stages.map((item) => `
            <button class="pnw-step" type="button" data-stage="${esc(item.id)}" aria-pressed="${item.id === stage.id}">
              <span class="pnw-step-num" aria-hidden="true">${esc(item.num)}</span>
              <span class="pnw-step-copy"><strong>${esc(item.label)}</strong><small>${item.count} 个流程技能</small></span>
            </button>`).join("");
          const note = `本阶段列出的 ${skills.length} 个流程技能均已精译；点开可在中文与英文原文之间切换。`;
          const cards = skills.map((skill, i) => skillCard(skill, {
            context: "stage",
            indexLabel: String(i + 1).padStart(2, "0"),
          })).join("");
          return `
            <section aria-label="阶段导航">
              <div class="pnw-stepper">${steps}</div>
              <div class="pnw-stage-hero">
                <div class="pnw-stage-main">
                  <div class="pnw-kicker">Stage ${esc(stage.num)} <span aria-hidden="true">·</span> ${esc(stage.latin)}</div>
                  <h2>${esc(stage.question)}</h2>
                  <p>${esc(stage.purpose)}</p>
                </div>
                <div class="pnw-stage-side">
                  <div>
                    <div class="pnw-side-label">${stage.always ? "处于什么位置" : "离开本阶段时"}</div>
                    <p class="pnw-exit">${esc(stage.exit)}</p>
                  </div>
                  <div class="pnw-progress">
                    <div class="pnw-progress-top"><span>中文精译</span><strong>${translatedCount} / ${skills.length}</strong></div>
                    <div class="pnw-progress-track" role="progressbar" aria-label="本阶段中文精译进度" aria-valuemin="0" aria-valuemax="${skills.length}" aria-valuenow="${translatedCount}"><div class="pnw-progress-fill" style="width:${percent}%"></div></div>
                  </div>
                </div>
              </div>
              <div class="pnw-list-head">
                <div>
                  <div class="pnw-kicker is-muted">Skills in this stage</div>
                  <h3>${esc(stage.label)} · ${skills.length} 个流程技能</h3>
                </div>
                <div class="pnw-list-note">${esc(note)}</div>
              </div>
              <div class="pnw-grid">${cards}</div>
            </section>`;
        }

        function principlesView() {
          const m = DATA.meta;
          const categories = [{ id: "all", label: "全部", count: m.principleCount }].concat(DATA.principleGroups);
          const chips = categories.map((cat) => `
            <button class="pnw-chip" type="button" data-principle-cat="${esc(cat.id)}" aria-pressed="${state.principleCategory === cat.id}">${esc(cat.label)} <span>${cat.count} 条</span></button>`).join("");
          const items = DATA.skills.filter((skill) => skill.group === "principle" && (state.principleCategory === "all" || skill.category === state.principleCategory));
          const cards = items.map((skill) => skillCard(skill, { context: "principles" })).join("");
          return `
            <section>
              <div class="pnw-viewhero">
                <div class="pnw-kicker is-muted">Principles <span aria-hidden="true">·</span> ${m.principleCount} 条原则</div>
                <h2>无论走到哪一步，往哪里靠。</h2>
                <p>原则不单独占用一个阶段，它们是判断的底座：做设计、改代码、验收结果时，都能回到这里。当前 ${m.principleCount} 条已全部精译，可切换查看上游英文原文。</p>
              </div>
              <div class="pnw-filters" role="group" aria-label="按原则分类筛选">${chips}</div>
              <div class="pnw-grid">${cards}</div>
            </section>`;
        }

        function indexView() {
          const m = DATA.meta;
          const total = m.workflowCount + m.principleCount;
          const groups = [
            { id: "all", label: "全部", count: total, unit: "篇" },
            { id: "workflow", label: "流程技能", count: m.workflowCount, unit: "个" },
            { id: "principle", label: "原则", count: m.principleCount, unit: "条" },
          ];
          const chips = groups.map((group) => `
            <button class="pnw-chip" type="button" data-group="${esc(group.id)}" aria-pressed="${state.group === group.id}">${esc(group.label)} <span>${group.count} ${group.unit}</span></button>`).join("");
          const items = DATA.skills.filter((skill) => state.group === "all" || skill.group === state.group);
          const cards = items.map((skill) => skillCard(skill, { context: "index" })).join("");
          return `
            <section>
              <div class="pnw-viewhero">
                <div class="pnw-kicker is-muted">Full index <span aria-hidden="true">·</span> ${total} 篇</div>
                <h2>全部篇目，一处查。</h2>
                <p>${m.workflowCount} 个流程技能 + ${m.principleCount} 条原则，共 ${total} 篇，已全部精译。按流程技能或原则筛选，也可直接搜索中英文名称、简介和正文；点开可在中文与英文原文之间切换。</p>
              </div>
              <div class="pnw-filters" role="group" aria-label="按技能类型筛选">${chips}</div>
              <div class="pnw-grid">${cards}</div>
            </section>`;
        }

        function searchBlob(skill) {
          let blob = haystacks.get(skill.name);
          if (!blob) {
            blob = [skill.name, skill.title, skill.labelZh, skill.description, skill.descriptionZh, skill.raw, skill.renderMdZh].join("\n").toLowerCase();
            haystacks.set(skill.name, blob);
          }
          return blob;
        }

        function searchView(query) {
          const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
          const items = DATA.skills.filter((skill) => {
            const blob = searchBlob(skill);
            return tokens.every((token) => blob.includes(token));
          });
          const cards = items.map((skill) => skillCard(skill, { context: "search" })).join("");
          const body = items.length
            ? `<div class="pnw-grid">${cards}</div>`
            : `<div class="pnw-empty">
                <div class="pnw-empty-mark">${SEARCH_SVG.replace('class="pnw-search-icon" ', "")}</div>
                <h3>没有找到“${esc(query)}”</h3>
                <p>试试更短的关键词，或者换一个中文名、英文原名或简介里的词。当前收录 pstack 的 ${DATA.meta.workflowCount} 个流程技能和 ${DATA.meta.principleCount} 条原则，共 ${DATA.skills.length} 篇。</p>
                <button class="pnw-btn" type="button" data-action="clear-search">清空搜索</button>
              </div>`;
          return `
            <section>
              <div class="pnw-viewhero">
                <div class="pnw-kicker is-muted">Search <span aria-hidden="true">·</span> ${items.length} 条结果</div>
                <h2>搜索 <span class="pnw-query">“${esc(query)}”</span></h2>
                <p>在全部 ${DATA.skills.length} 篇的中文名称、简介与中英文正文里查找；包含 ${DATA.meta.workflowCount} 个流程技能和 ${DATA.meta.principleCount} 条原则。</p>
              </div>
              ${body}
            </section>`;
        }

        function syncChrome() {
          const searching = state.query.trim().length > 0;
          root.querySelectorAll("[data-tab]").forEach((button) => {
            const active = !searching && button.dataset.tab === state.tab;
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", active ? "true" : "false");
          });
          const hasValue = state.query.length > 0;
          searchWrap.classList.toggle("has-value", hasValue);
          clearButton.hidden = !hasValue;
        }

        function renderView() {
          const query = state.query.trim();
          if (query) {
            viewEl.innerHTML = searchView(query);
          } else if (state.tab === "principles") {
            viewEl.innerHTML = principlesView();
          } else if (state.tab === "index") {
            viewEl.innerHTML = indexView();
          } else {
            viewEl.innerHTML = stagesView();
          }
          syncChrome();
        }

        function wrapTables(container) {
          container.querySelectorAll(".pnw-prose table").forEach((table) => {
            if (table.parentElement && table.parentElement.classList.contains("pnw-table-wrap")) return;
            const wrap = document.createElement("div");
            wrap.className = "pnw-table-wrap";
            table.parentNode.insertBefore(wrap, table);
            wrap.appendChild(table);
          });
        }

        function drawerHtml(skill, isStatic) {
          const lang = skill.translated ? state.lang : "en";
          const useZh = lang === "zh" && skill.translated;
          const desc = useZh ? skill.descriptionZh : skill.description;
          const crumb = skill.group === "workflow"
            ? `流程技能 · ${workflowStageNames(skill).join(" / ")}`
            : `原则 · ${categoryLabel.get(skill.category)}`;
          const toggle = skill.translated
            ? `<div class="pnw-lang" role="group" aria-label="正文语言"><button type="button" data-lang="zh" aria-pressed="${lang === "zh"}">中文精译</button><button type="button" data-lang="en" aria-pressed="${lang === "en"}">English 原文</button></div>`
            : "";
          const notice = !skill.translated
            ? `<div class="pnw-notice"><strong>原文</strong><span>这篇尚未中文精译。下面显示上游 pstack ${esc(DATA.meta.version)} 的英文原文，保留原有标题、列表与代码块。</span></div>`
            : "";
          const stageTags = skill.stageIds.length
            ? skill.stageIds.map((id) => `<span class="pnw-tag">${esc(stageById.get(id).label)}</span>`).join("")
            : '<span class="pnw-tag is-cross">贯穿各阶段</span>';
          const idx = state.order.indexOf(skill.name);
          const prev = idx > 0 ? byName.get(state.order[idx - 1]) : null;
          const next = idx >= 0 && idx < state.order.length - 1 ? byName.get(state.order[idx + 1]) : null;
          return `
            <div class="pnw-backdrop${isStatic ? " is-static" : ""}" data-action="close-drawer" aria-hidden="true"></div>
            <aside class="pnw-drawer${isStatic ? " is-static" : ""}" role="dialog" aria-modal="true" aria-labelledby="pnw-drawer-title" tabindex="-1">
              <div class="pnw-drawer-bar">
                <div class="pnw-drawer-crumb"><span>${esc(crumb)}</span><span class="pnw-slash" aria-hidden="true">/</span><code>${esc(skill.name)}</code></div>
                <div class="pnw-drawer-actions">
                  ${toggle}
                  <button class="pnw-iconbtn" type="button" data-action="close-drawer" aria-label="关闭阅读面板" title="关闭 (Esc)">${X_SVG}</button>
                </div>
              </div>
              <div class="pnw-drawer-scroll" data-drawer-scroll>
                <div class="pnw-drawer-head">
                  <div class="pnw-kicker is-muted">${skill.group === "workflow" ? "Workflow skill" : "Principle"} <span aria-hidden="true">·</span> ${esc(skill.name)}</div>
                  <h2 class="pnw-drawer-title" id="pnw-drawer-title"><span class="zh">${esc(skill.labelZh)}</span><span class="en">${esc(skill.title)}</span></h2>
                  <div class="pnw-drawer-meta">
                    ${statusPill(skill)}
                    ${skill.manual ? '<span class="pnw-pill pnw-pill-manual">仅手动调用</span>' : ""}
                    ${stageTags}
                    <code class="pnw-meta-code">${esc(skill.path)}</code>
                    <span>${skill.lineCount} 行</span>
                  </div>
                  <p class="pnw-drawer-desc${useZh ? "" : " is-en"}">${esc(desc)}</p>
                </div>
                ${notice}
                <article class="pnw-prose" lang="${useZh ? "zh-CN" : "en"}">${useZh ? skill.htmlZh : skill.htmlEn}</article>
                <div class="pnw-drawer-foot">
                  <div class="pnw-source-line">来源：上游 <a href="${esc(skill.sourceUrl)}" target="_blank" rel="noopener noreferrer">cursor/plugins · pstack ${esc(DATA.meta.version)} · ${esc(skill.path)} ↗</a></div>
                  <div class="pnw-pager">
                    <button class="pnw-pagebtn" type="button" data-step="-1" ${prev ? "" : "disabled"}><small>← 上一篇</small><strong>${prev ? esc(prev.labelZh) : "已经是第一篇"}</strong></button>
                    <button class="pnw-pagebtn is-next" type="button" data-step="1" ${next ? "" : "disabled"}><small>下一篇 →</small><strong>${next ? esc(next.labelZh) : "已经是最后一篇"}</strong></button>
                  </div>
                </div>
              </div>
            </aside>`;
        }

        function renderDrawer(animate, scrollTop = 0, focusSelector = null) {
          const skill = byName.get(state.currentName);
          if (!skill) {
            closeDrawer();
            return;
          }
          drawerRoot.innerHTML = drawerHtml(skill, !animate);
          wrapTables(drawerRoot);
          const scroller = drawerRoot.querySelector("[data-drawer-scroll]");
          if (scroller) scroller.scrollTop = scrollTop;
          let target = focusSelector ? drawerRoot.querySelector(focusSelector) : null;
          if (!target && animate) target = drawerRoot.querySelector(".pnw-iconbtn");
          if (!target) target = drawerRoot.querySelector(".pnw-drawer");
          if (target) target.focus({ preventScroll: true });
        }

        function openSkill(name) {
          const skill = byName.get(name);
          if (!skill) return;
          state.order = Array.from(viewEl.querySelectorAll("[data-skill]")).map((node) => node.dataset.skill);
          if (!state.order.includes(name)) state.order = [name];
          state.currentName = name;
          state.lang = skill.translated ? "zh" : "en";
          state.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          root.classList.add("pnw-modal-open");
          renderDrawer(true);
        }

        function closeDrawer() {
          const opener = state.opener;
          state.currentName = null;
          state.lang = null;
          state.order = [];
          state.opener = null;
          drawerRoot.innerHTML = "";
          root.classList.remove("pnw-modal-open");
          if (opener && opener.isConnected) opener.focus({ preventScroll: true });
        }

        function setLanguage(lang) {
          const skill = byName.get(state.currentName);
          if (!skill || !skill.translated || !["zh", "en"].includes(lang) || state.lang === lang) return;
          const scroller = drawerRoot.querySelector("[data-drawer-scroll]");
          const top = scroller ? scroller.scrollTop : 0;
          state.lang = lang;
          renderDrawer(false, top, `[data-lang="${lang}"]`);
        }

        function stepDrawer(delta) {
          if (!state.currentName) return;
          const idx = state.order.indexOf(state.currentName);
          const nextName = state.order[idx + delta];
          if (!nextName) return;
          const skill = byName.get(nextName);
          if (!skill) return;
          state.currentName = nextName;
          state.lang = skill.translated ? "zh" : "en";
          renderDrawer(false, 0);
        }

        function scrollToTop() {
          root.scrollTo({ top: 0, behavior: "auto" });
        }

        function clearSearch(refocus) {
          state.query = "";
          searchInput.value = "";
          renderView();
          if (refocus) searchInput.focus({ preventScroll: true });
        }

        function onRootClick(event) {
          const el = event.target && event.target.closest ? event.target.closest("[data-stage], [data-tab], [data-skill], [data-principle-cat], [data-group], [data-lang], [data-step], [data-action]") : null;
          if (!el || !root.contains(el)) return;
          if (el.dataset.skill) {
            openSkill(el.dataset.skill);
            return;
          }
          if (el.dataset.lang) {
            setLanguage(el.dataset.lang);
            return;
          }
          if (el.dataset.step) {
            stepDrawer(Number(el.dataset.step));
            return;
          }
          if (el.dataset.stage) {
            state.stage = el.dataset.stage;
            renderView();
            scrollToTop();
            const nextFocus = viewEl.querySelector(`[data-stage="${state.stage}"]`);
            if (nextFocus) nextFocus.focus({ preventScroll: true });
            return;
          }
          if (el.dataset.tab) {
            state.tab = el.dataset.tab;
            state.query = "";
            searchInput.value = "";
            renderView();
            scrollToTop();
            return;
          }
          if (el.dataset.principleCat) {
            state.principleCategory = el.dataset.principleCat;
            renderView();
            const nextFocus = viewEl.querySelector(`[data-principle-cat="${state.principleCategory}"]`);
            if (nextFocus) nextFocus.focus({ preventScroll: true });
            return;
          }
          if (el.dataset.group) {
            state.group = el.dataset.group;
            renderView();
            const nextFocus = viewEl.querySelector(`[data-group="${state.group}"]`);
            if (nextFocus) nextFocus.focus({ preventScroll: true });
            return;
          }
          const action = el.dataset.action;
          if (action === "home") {
            state.tab = "stages";
            state.stage = "prepare";
            state.principleCategory = "all";
            state.group = "all";
            state.query = "";
            searchInput.value = "";
            renderView();
            scrollToTop();
          } else if (action === "clear-search") {
            clearSearch(true);
          } else if (action === "close-drawer") {
            if (el.closest("[data-drawer-root]")) closeDrawer();
          } else if (action === "open-browser") {
            openStandalone();
          }
        }

        function onSearchInput() {
          state.query = searchInput.value;
          renderView();
        }

        function onSearchKeydown(event) {
          if (event.key === "Escape") {
            event.stopPropagation();
            if (state.query) {
              state.query = "";
              searchInput.value = "";
              renderView();
            } else {
              searchInput.blur();
            }
          }
        }

        function trapFocus(event) {
          const drawer = drawerRoot.querySelector(".pnw-drawer");
          if (!drawer) return;
          const focusables = Array.from(drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((node) => node.getClientRects().length > 0);
          if (!focusables.length) {
            event.preventDefault();
            drawer.focus({ preventScroll: true });
            return;
          }
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          const active = document.activeElement;
          if (event.shiftKey && (active === first || !drawer.contains(active))) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (active === last || !drawer.contains(active))) {
            event.preventDefault();
            first.focus();
          }
        }

        function onDocKeydown(event) {
          if (state.currentName) {
            if (event.key === "Escape") {
              event.preventDefault();
              closeDrawer();
              return;
            }
            if (event.key === "Tab") trapFocus(event);
            return;
          }
          const target = event.target;
          const editable = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
          if (editable) return;
          if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
            event.preventDefault();
            searchInput.focus();
            searchInput.select();
          }
        }

        root.addEventListener("click", onRootClick);
        searchInput.addEventListener("input", onSearchInput);
        searchInput.addEventListener("keydown", onSearchKeydown);
        document.addEventListener("keydown", onDocKeydown);
        renderView();
        if (openButton) checkOpenAvailability();

        return function destroy() {
          alive = false;
          if (openResetTimer) clearTimeout(openResetTimer);
          root.removeEventListener("click", onRootClick);
          searchInput.removeEventListener("input", onSearchInput);
          searchInput.removeEventListener("keydown", onSearchKeydown);
          document.removeEventListener("keydown", onDocKeydown);
          root.classList.remove("pnw-modal-open");
          root.innerHTML = "";
        };
      }

      function apply(ctx) {
        const desktopFiles = ctx.remote && ctx.remote.desktopFiles;
        const Page = makePage(desktopFiles);
        ctx.inject(["layout"], (pageCtx) => pageCtx.slots.inject("main", () => {
          const unregisterPage = pageCtx.slots.register({
            name: "main",
            key: KEY,
            inject: () => ({}),
          }, Page);
          const stopSidebar = pageCtx.slots.inject("sidebar.panellist", () => pageCtx.slots.register({
            name: "sidebar.panellist",
            id: KEY,
            order: 40,
            label: () => "土豆姐原生工作流",
          }, SidebarIcon));
          return () => {
            stopSidebar();
            unregisterPage();
          };
        }));
      }

      exports.apply = apply;
      exports.createApp = createApp;
      exports.inject = ["slots", "remote", "remote.desktopFiles"];
      const stylesheets = { "styles.css": { text: () => /*__POTETO_STYLES__*/null } };
      exports.stylesheets = stylesheets;
      registeredStylesheets = module.exports.stylesheets;
      return module.exports;
    },
  });
})();
