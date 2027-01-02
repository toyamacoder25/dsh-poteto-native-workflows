const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const CLIENT = path.join(ROOT, 'client.js');
const SHOTS = process.env.SHOTS_DIR || path.join(ROOT, 'test-results', 'screenshots');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data.json'), 'utf8'));

const THEMES = {
  light: ':root{--dsw-alias-bg-base:#f7f8fa;--dsw-alias-bg-layer-1:#ffffff;--dsw-alias-bg-layer-2:#eef0f3;--dsw-alias-label-primary:#161b22;--dsw-alias-label-secondary:#4d5765;--dsw-alias-label-tertiary:#7d8795;--dsw-alias-border-l2:#d8dde4;--dsw-alias-border-l1:#e8ebef;color-scheme:light}',
  dark: ':root{--dsw-alias-bg-base:#141518;--dsw-alias-bg-layer-1:#1c1e22;--dsw-alias-bg-layer-2:#25282d;--dsw-alias-label-primary:#f0ede7;--dsw-alias-label-secondary:#b3b7be;--dsw-alias-label-tertiary:#858b94;--dsw-alias-border-l2:#3a3e45;--dsw-alias-border-l1:#2b2e34;color-scheme:dark}',
};

const PAGE_CSS = [
  'html,body{margin:0;height:100%;background:var(--dsw-alias-bg-base);}',
  '#mount{height:100%;}',
].join('\n');

async function mountApp(browser, options = {}) {
  const width = options.width || 1440;
  const height = options.height || 1000;
  const theme = options.theme || 'light';
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${THEMES[theme]}\n${PAGE_CSS}</style></head><body><div id="mount"></div></body></html>`);
  await page.evaluate(() => {
    window.__definition = null;
    window.__ModuleLoader__ = { load(def) { window.__definition = def; } };
  });
  await page.addScriptTag({ path: CLIENT });
  const init = await page.evaluate((remoteConfig) => {
    const mount = document.getElementById('mount');
    mount.className = 'pnw-page';
    const ReactShim = {
      createElement(type, props, ...children) { return { type, props: { ...(props || {}), children } }; },
      useRef() { return { current: mount }; },
      useEffect(fn) { const cleanup = fn(); return cleanup; },
    };
    const mod = window.__definition.factory((id) => { if (id === 'react') return ReactShim; throw new Error('unknown require ' + id); });
    window.__mod = mod;
    let registeredMain = null;
    const registrations = [];
    const pageCtx = {
      slots: {
        inject(name, cb) { return cb(); },
        register(opts, Comp) {
          registrations.push(opts);
          if (opts.name === 'main') registeredMain = Comp;
          return () => {};
        },
      },
    };
    const applyDeps = [];
    const desktopCalls = { canOpen: [], open: [] };
    window.__desktopCalls = desktopCalls;
    const remote = remoteConfig ? {
      desktopFiles: {
        async canOpen() {
          desktopCalls.canOpen.push(null);
          if (remoteConfig.canOpen === 'throw') throw new Error('desktop unavailable');
          return remoteConfig.canOpen;
        },
        async open(request) {
          desktopCalls.open.push(request);
          if (remoteConfig.openDelay) await new Promise((resolve) => setTimeout(resolve, remoteConfig.openDelay));
          if (remoteConfig.open === 'throw') throw new Error('desktop unavailable');
          return remoteConfig.open;
        },
      },
    } : undefined;
    mod.apply({ remote, inject(deps, cb) { applyDeps.push(deps); cb(pageCtx); } });
    const sheet = window.__definition.meta().stylesheets['styles.css'];
    if (!sheet || typeof sheet.text !== 'function') throw new Error('meta() does not expose styles.css');
    const style = document.createElement('style');
    style.textContent = sheet.text();
    document.head.appendChild(style);
    window.__registered = registrations;
    registeredMain();
    return { applyDeps, inject: mod.inject, registrations: registrations.map((r) => {
      const out = { name: r.name };
      for (const field of ['key', 'id', 'order']) if (r[field] !== undefined) out[field] = r[field];
      if (r.label) out.label = r.label();
      return out;
    }) };
  }, options.remote || null);
  return { context, page, errors, init };
}

async function cardNames(page) {
  return page.locator('.pnw-grid [data-skill]').evaluateAll((els) => els.map((el) => el.dataset.skill));
}

async function viewTitle(page) {
  return (await page.locator('.pnw-view .pnw-kicker').first().textContent()).replace(/\s+/g, ' ').trim();
}

async function normText(locator) {
  return (await locator.textContent()).replace(/\s+/g, ' ').trim();
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const launchOptions = { headless: true, args: ['--no-sandbox'] };
  const browserBin = process.env.BROWSER_BIN || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((candidate) => fs.existsSync(candidate));
  if (browserBin) launchOptions.executablePath = browserBin;
  const browser = await chromium.launch(launchOptions);
  const results = [];
  const pass = (name, detail = '') => { results.push('PASS ' + name + (detail ? ' — ' + detail : '')); };

  // ── Desktop functional flow ────────────────────────────────────────────────
  const app = await mountApp(browser);
  const { page, errors, init } = app;

  assert.equal(init.registrations.length, 2, 'registers exactly two UI pieces');
  assert.deepEqual(init.applyDeps, [['layout']]);
  assert.deepEqual(init.inject, ['slots', 'remote', 'remote:desktopFiles']);
  assert.deepEqual(init.registrations[0], { name: 'main', key: 'poteto-native-workflows' });
  assert.deepEqual(init.registrations[1], { name: 'sidebar.panellist', id: 'poteto-native-workflows', order: 40, label: '土豆姐原生工作流' });
  pass('slot registration', 'main + sidebar.panellist order 40');

  assert.equal(await page.locator('.pnw-open-browser').count(), 0, 'without a desktop remote, no host-only browser button is rendered');

  assert.equal(await page.locator('.pnw-brand-title').innerText(), '土豆姐原生工作流');
  assert.equal(await page.locator('.pnw-brand-sub').innerText(), 'PSTACK · 0.15.51 · 只读');
  assert.equal(await page.locator('.pnw-hero h1').innerText(), '土豆姐原生工作流');
  assert.equal(await page.locator('.pnw-tab').count(), 3);
  assert.equal(await page.locator('.pnw-tab[aria-pressed="true"]').innerText(), '按阶段');
  assert.ok((await page.locator('.pnw-count-note').innerText()).includes('36 个流程技能 + 24 条原则，共 60 篇原文'));
  assert.ok((await page.locator('.pnw-statline.is-gold').innerText()).includes('60/60'));
  assert.equal(DATA.meta.translatedCount, 60);
  assert.equal(DATA.skills.filter((s) => s.translated).length, 60);
  pass('initial shell', 'brand, hero, tabs, 60/60 fully translated, counting note');

  // Typography follows DSH's content font-size setting instead of staying at fixed px.
  const fontSizes = (selectors) => page.evaluate((list) => Object.fromEntries(
    list.map((selector) => [selector, Number.parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)]),
  ), selectors);
  const fontSelectors = ['.pnw-page', '.pnw-brand-title', '.pnw-brand-sub', '.pnw-card-zh', '.pnw-card-desc'];
  const baseFontSizes = { '.pnw-page': 14, '.pnw-brand-title': 13.5, '.pnw-brand-sub': 9.5, '.pnw-card-zh': 19, '.pnw-card-desc': 13.2 };
  const atDefault = await fontSizes(fontSelectors);
  for (const selector of fontSelectors) {
    assert.ok(Math.abs(atDefault[selector] - baseFontSizes[selector]) < 0.02, `${selector} default size`);
  }
  await page.evaluate(() => document.body.style.setProperty('--dsh-content-font-size', '22px'));
  const atLarge = await fontSizes(fontSelectors);
  for (const selector of fontSelectors) {
    const expected = baseFontSizes[selector] * 22 / 14;
    assert.ok(Math.abs(atLarge[selector] - expected) < 0.02, `${selector} scales with DSH content font size`);
  }
  await page.evaluate(() => document.body.style.removeProperty('--dsh-content-font-size'));
  pass('content font size follows DSH setting', '14px → 22px scales page, headings, labels, card titles');

  const stageOrder = DATA.stages.map((s) => s.id);
  assert.deepEqual(stageOrder, ['prepare', 'design', 'build', 'verify', 'always']);
  assert.equal(await page.locator('[data-stage]').count(), 5);
  assert.equal(await page.locator('.pnw-step[aria-pressed="true"]').getAttribute('data-stage'), 'prepare');
  assert.deepEqual(await cardNames(page), DATA.stages[0].skills);
  assert.equal(await page.locator('.pnw-view h3').innerText(), '准备 · 10 个流程技能');
  assert.equal(await page.locator('.pnw-view h2').innerText(), '要解决的到底是什么问题？');
  assert.equal(await page.locator('.pnw-progress-track').getAttribute('aria-valuenow'), '10');
  assert.equal(await page.locator('.pnw-progress-track').getAttribute('aria-valuemax'), '10');
  assert.equal(await page.locator('.pnw-list-note').innerText(), '本阶段列出的 10 个流程技能均已精译；点开可在中文与英文原文之间切换。');
  assert.equal(await page.locator('.pnw-card .pnw-pill-translated').count(), 10);
  for (const s of DATA.stages[0].skills) {
    const card = page.locator(`.pnw-card[data-skill="${s}"]`);
    assert.ok((await card.locator('.pnw-card-desc').innerText()).length > 4, s + ' has Chinese description');
    assert.ok(!/\bthe\b|\bwith\b|\bfor\b|\bto\b/.test(await card.locator('.pnw-card-desc').innerText()), s + ' description is Chinese');
  }
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-initial.png') });
  pass('prepare stage initial render', '10 / 10 translated, progress 10');

  // Every stage button, count, card membership and progress label.
  for (const stage of DATA.stages) {
    await page.locator(`[data-stage="${stage.id}"]`).click();
    assert.equal(await page.locator('.pnw-step[aria-pressed="true"]').getAttribute('data-stage'), stage.id);
    assert.deepEqual(await cardNames(page), stage.skills, 'cards for ' + stage.id);
    assert.equal(await page.locator('.pnw-view h3').innerText(), `${stage.label} · ${stage.skills.length} 个流程技能`);
    assert.equal(await page.locator('.pnw-view h2').innerText(), stage.question);
    const expectedTranslated = stage.skills.length;
    assert.equal(await page.locator('.pnw-progress-track').getAttribute('aria-valuenow'), String(expectedTranslated));
    assert.equal(await page.locator('.pnw-progress-track').getAttribute('aria-valuemax'), String(stage.skills.length));
    assert.equal(await page.locator('.pnw-card .pnw-pill-translated').count(), expectedTranslated);
    assert.equal(await page.locator('.pnw-card .pnw-pill-raw').count(), 0);
    assert.equal(await page.locator('.pnw-card').count(), stage.skills.length);
    pass('stage ' + stage.id, `${stage.skills.length} cards, ${expectedTranslated}/${stage.skills.length} translated`);
  }
  await page.locator('[data-stage="design"]').click();
  assert.equal(await page.locator('.pnw-view h2').innerText(), '准备把它做成什么形状？');
  assert.equal(await viewTitle(page), 'Stage 02 · DESIGN');
  await page.locator('[data-stage="always"]').click();
  assert.equal(await page.locator('.pnw-view h2').innerText(), DATA.stages.find((s) => s.id === 'always').question);
  assert.equal(await viewTitle(page), 'Stage ∞ · ALWAYS ON');
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-always.png') });
  await page.locator('[data-stage="prepare"]').click();
  pass('stage copy / hero changes', 'design and always hero verified');

  // Principles.
  await page.locator('[data-tab="principles"]').click();
  assert.equal(await normText(page.locator('.pnw-tab[aria-pressed="true"]')), '原则 24 条');
  assert.equal(await page.locator('.pnw-card').count(), 24);
  assert.equal(await page.locator('.pnw-card .pnw-pill-translated').count(), 24);
  assert.equal(await page.locator('.pnw-chip').count(), DATA.principleGroups.length + 1);
  assert.equal(await page.locator('.pnw-chip[aria-pressed="true"]').getAttribute('data-principle-cat'), 'all');
  for (const group of DATA.principleGroups) {
    const chip = page.locator(`[data-principle-cat="${group.id}"]`);
    assert.ok((await chip.innerText()).startsWith(group.label));
    await chip.click();
    assert.equal(await chip.getAttribute('aria-pressed'), 'true');
    const names = await cardNames(page);
    assert.equal(names.length, group.count, 'principle group count ' + group.id);
    for (const name of names) assert.equal(DATA.skills.find((s) => s.name === name).category, group.id);
    pass('principle filter ' + group.id, group.count + ' cards');
  }
  await page.locator('[data-principle-cat="all"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 24);
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-principles.png') });
  pass('principles restored', '24 cards');

  // Full index.
  await page.locator('[data-tab="index"]').click();
  assert.equal(await normText(page.locator('.pnw-tab[aria-pressed="true"]')), '全部篇目 60 篇');
  assert.equal(await page.locator('.pnw-card').count(), 60);
  assert.equal(await page.locator('.pnw-card .pnw-pill-translated').count(), 60);
  assert.equal(await page.locator('.pnw-chip').count(), 3);
  const indexNames = await cardNames(page);
  assert.equal(indexNames.length, new Set(indexNames).size);
  await page.locator('[data-group="workflow"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 36);
  await page.locator('[data-group="principle"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 24);
  await page.locator('[data-group="all"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 60);
  pass('full index and group filters', '60 / 36 / 24 / 60');

  // Drawer for a principle: Chinese by default, full toggle, no raw notice.
  await page.locator('[data-group="principle"]').click();
  const principle = DATA.skills.find((s) => s.group === 'principle');
  await page.locator(`.pnw-card[data-skill="${principle.name}"]`).click();
  assert.equal(await page.locator('[role="dialog"]').count(), 1);
  assert.equal(await page.locator('.pnw-drawer .pnw-lang').count(), 1);
  assert.equal(await page.locator('.pnw-notice').count(), 0);
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'zh-CN');
  assert.equal(await page.locator('.pnw-drawer .pnw-drawer-desc').innerText(), principle.descriptionZh);
  assert.ok((await page.locator('.pnw-prose').innerText()).length > 50);
  assert.ok(/[\u4e00-\u9fff]/.test(await page.locator('.pnw-prose').innerText()));
  await page.locator('.pnw-lang [data-lang="en"]').click();
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'en');
  assert.equal(await page.locator('.pnw-drawer .pnw-drawer-desc').innerText(), principle.description);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[role="dialog"]').count(), 0);
  pass('translated principle drawer', principle.name + ' opens in Chinese, toggles to English');

  // Table wrapping inside a long English workflow page.
  await page.locator('[data-group="workflow"]').click();
  await page.locator('[data-search]').fill('typescript');
  await page.locator('.pnw-card[data-skill="typescript-best-practices"]').click();
  assert.equal(await page.locator('.pnw-prose table').count() >= 1, true);
  assert.equal(await page.locator('.pnw-prose table').evaluateAll((tables) => tables.every((t) => t.parentElement.classList.contains('pnw-table-wrap') && t.parentElement.parentElement.classList.contains('pnw-prose'))), true);
  await page.keyboard.press('Escape');
  await page.locator('[data-search]').fill('');
  pass('markdown table wrapping', 'all tables wrapped');

  // Search: keyboard shortcut, Chinese phrase, multi-token, English raw, clear actions.
  await page.locator('.pnw-brand').click();
  assert.equal(await page.locator('.pnw-tab[aria-pressed="true"]').innerText(), '按阶段');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('[data-search]')), true);
  await page.keyboard.type('复述');
  assert.equal(await page.locator('.pnw-view h2').innerText(), '搜索 “复述”');
  assert.equal(await page.locator('.pnw-tab[aria-pressed="true"]').count(), 0);
  let names = await cardNames(page);
  assert.ok(names.includes('in-your-own-words'));
  assert.ok(names.includes('bro'));
  assert.ok(names.length >= 2 && names.length < 60, 'search narrows results');
  const resultHead = await page.locator('.pnw-view .pnw-kicker').innerText();
  assert.ok(resultHead.includes(String(names.length) + ' 条结果'));
  assert.equal(await page.locator('.pnw-search-clear').isVisible(), true);
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-search.png') });
  pass('Chinese search', `“复述” → ${names.length} hits incl. in-your-own-words, bro`);

  await page.locator('[data-search]').fill('复述 用户');
  names = await cardNames(page);
  assert.ok(names.includes('in-your-own-words'));
  for (const n of names) assert.ok(['in-your-own-words', 'bro'].includes(n) || names.length >= 1);
  assert.ok(names.length <= 34, 'AND tokens narrow further');
  pass('multi-token Chinese search', `“复述 用户” → ${names.length} hits`);

  await page.locator('[data-search]').fill('IN-YOUR-OWN-WORDS');
  const slugHits = await cardNames(page);
  assert.ok(slugHits.includes('in-your-own-words'));
  assert.ok(slugHits.length <= 4, 'slug query stays narrow');
  pass('case-insensitive English search', 'finds in-your-own-words by slug (' + slugHits.join(', ') + ')');

  await page.locator('[data-search]').fill('zzzz-no-such-skill');
  assert.equal(await page.locator('.pnw-card').count(), 0);
  assert.ok((await page.locator('.pnw-empty').innerText()).includes('没有找到“zzzz-no-such-skill”'));
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-empty.png') });
  await page.locator('.pnw-empty [data-action="clear-search"]').click();
  assert.equal(await page.locator('[data-search]').inputValue(), '');
  assert.equal(await page.locator('.pnw-view h3').innerText(), '准备 · 10 个流程技能');
  pass('empty state and clear button', 'returns to prepare stage');

  await page.locator('[data-search]').fill('复述');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[data-search]').inputValue(), '');
  assert.equal(await page.locator('.pnw-view h3').innerText(), '准备 · 10 个流程技能');
  pass('Escape in search clears query');

  // Drawer from prepared stage: Chinese -> English -> next/prev, scroll retention, focus.
  await page.locator('.pnw-card[data-skill="in-your-own-words"]').click();
  assert.equal(await page.locator('.pnw-drawer h2').innerText(), '用你的话复述\nIn Your Own Words');
  assert.equal(await page.locator('.pnw-drawer .pnw-drawer-desc').innerText(), DATA.skills.find((s) => s.name === 'in-your-own-words').descriptionZh);
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'zh-CN');
  assert.equal(await page.locator('.pnw-prose').innerText(), '用自己的话复述你认为用户的目标是什么，以及他们想解决什么问题。');
  assert.equal(await page.locator('.pnw-lang [data-lang="zh"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.pnw-page').evaluate((el) => el.classList.contains('pnw-modal-open')), true);
  await page.waitForTimeout(420);
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-drawer-zh.png') });
  pass('translated drawer opens in Chinese', 'in-your-own-words');

  await page.locator('.pnw-lang [data-lang="en"]').click();
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'en');
  assert.equal(await page.locator('.pnw-prose').innerText(), 'Restate in your own words what you think the user\'s goals are and what problem they\'re trying to solve.');
  assert.equal(await page.locator('.pnw-drawer .pnw-drawer-desc').innerText(), 'Restate in your own words what you think the user\'s goals are and what problem they\'re trying to solve. Use for /in-your-own-words.');
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-drawer-en.png') });
  pass('language toggle English original', 'restores raw description and paragraph');

  const pager = page.locator('.pnw-drawer [data-step]');
  assert.equal(await pager.nth(0).isDisabled(), true, 'first item has disabled prev');
  assert.ok((await pager.nth(1).innerText()).includes('说人话'));
  await pager.nth(1).click();
  assert.equal(await page.locator('.pnw-drawer h2').innerText(), '说人话\nBro');
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'zh-CN', 'next translated resets to zh');
  assert.ok((await pager.nth(0).innerText()).includes('用你的话复述'));
  await pager.nth(0).click();
  assert.equal(await page.locator('.pnw-drawer h2').innerText(), '用你的话复述\nIn Your Own Words');
  pass('drawer prev/next navigation', 'zh → en → next resets to zh → prev');

  // Focus trap wraps from last to first.
  await page.locator('.pnw-drawer [data-step="1"]').focus();
  const lastFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-step'));
  await page.keyboard.press('Tab');
  const wrapped = await page.evaluate(() => ({ inDrawer: !!document.activeElement?.closest('.pnw-drawer'), text: document.activeElement?.textContent?.trim() }));
  assert.equal(lastFocus, '1');
  assert.equal(wrapped.inDrawer, true);
  assert.ok(/中文精译|English/.test(wrapped.text));
  pass('focus trap', 'Tab from last wraps into drawer');

  // Close with Escape restores opener focus.
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[role="dialog"]').count(), 0);
  assert.equal(await page.locator('.pnw-page').evaluate((el) => el.classList.contains('pnw-modal-open')), false);
  const focusAfter = await page.evaluate(() => ({ skill: document.activeElement?.getAttribute('data-skill'), cls: document.activeElement?.className }));
  assert.equal(focusAfter.skill, 'in-your-own-words');
  pass('Escape closes drawer and restores focus', 'opener card refocused');

  // Backdrop click closes as well.
  await page.locator('.pnw-card[data-skill="bro"]').click();
  await page.waitForTimeout(380);
  await page.locator('.pnw-backdrop').click({ position: { x: 30, y: 200 } });
  assert.equal(await page.locator('[role="dialog"]').count(), 0);
  pass('backdrop click closes drawer');

  // Long page scroll retention across language switch, plus real last-item pager state.
  await page.locator('.pnw-card[data-skill="figure-it-out"]').click();
  await page.waitForTimeout(380);
  const scroller = page.locator('.pnw-drawer-scroll');
  await scroller.evaluate((el) => { el.scrollTop = 300; });
  const beforeScroll = await scroller.evaluate((el) => el.scrollTop);
  assert.ok(beforeScroll > 100, 'figure-it-out is long enough to scroll');
  await page.locator('.pnw-lang [data-lang="en"]').click();
  const afterScroll = await scroller.evaluate((el) => el.scrollTop);
  assert.ok(Math.abs(afterScroll - beforeScroll) <= 2, 'language switch keeps scroll position');
  pass('drawer scroll retained on language switch', beforeScroll + ' → ' + afterScroll);
  await page.keyboard.press('Escape');

  // Last card: next disabled. Setup-pstack is 10th in prepare.
  await page.locator('.pnw-card[data-skill="setup-pstack"]').click();
  await page.waitForTimeout(380);
  assert.equal(await page.locator('.pnw-drawer [data-step="1"]').isDisabled(), true);
  assert.ok((await page.locator('.pnw-drawer [data-step="1"]').innerText()).includes('已经是最后一篇'));
  assert.ok((await page.locator('.pnw-prose').innerText()).length > 500);
  assert.equal(await page.locator('.pnw-prose pre').count() > 0, true);
  await page.screenshot({ path: path.join(SHOTS, 'desktop-light-drawer-long.png') });
  await page.keyboard.press('Escape');
  pass('last skill pager state and long translated page', 'setup-pstack with code block');

  assert.deepEqual(errors, [], 'no console or page errors in desktop flow');
  pass('desktop runtime errors', 'none');
  await app.context.close();

  // ── Mobile layout ──────────────────────────────────────────────────────────
  const mobile = await mountApp(browser, { width: 414, height: 896 });
  await mobile.page.screenshot({ path: path.join(SHOTS, 'mobile-light-initial.png') });
  const mobileMetrics = await mobile.page.evaluate(() => {
    const root = document.querySelector('.pnw-page');
    const tabs = document.querySelector('.pnw-tabs').getBoundingClientRect();
    const search = document.querySelector('.pnw-search-wrap').getBoundingClientRect();
    return { clientWidth: root.clientWidth, scrollWidth: root.scrollWidth, innerWidth: innerWidth, tabs: { left: tabs.left, right: tabs.right }, search: { left: search.left, right: search.right } };
  });
  assert.ok(mobileMetrics.scrollWidth <= mobileMetrics.clientWidth + 1, 'mobile has no horizontal overflow');
  assert.ok(mobileMetrics.tabs.left >= 0 && mobileMetrics.tabs.right <= 414, 'tabs fit inside 414px');
  assert.ok(mobileMetrics.search.left >= 0 && mobileMetrics.search.right <= 414, 'search fits inside 414px');
  assert.equal(await mobile.page.locator('[data-stage]').count(), 5);
  assert.equal(await mobile.page.locator('.pnw-card').count(), 10);
  pass('mobile 414px layout', 'no horizontal overflow; tabs/search fit');

  await mobile.page.locator('.pnw-card[data-skill="in-your-own-words"]').click();
  await mobile.page.waitForTimeout(420);
  const drawerBox = await mobile.page.locator('.pnw-drawer').boundingBox();
  assert.ok(Math.abs(drawerBox.width - 414) <= 1, 'mobile drawer is full-width');
  const mobileOverflow = await mobile.page.evaluate(() => {
    const scroller = document.querySelector('.pnw-drawer-scroll');
    return { clientWidth: scroller.clientWidth, scrollWidth: scroller.scrollWidth };
  });
  assert.ok(mobileOverflow.scrollWidth <= mobileOverflow.clientWidth + 1, 'mobile drawer has no horizontal overflow');
  await mobile.page.screenshot({ path: path.join(SHOTS, 'mobile-light-drawer.png') });
  pass('mobile drawer', 'full-width at 414px; no overflow');
  await mobile.page.locator('.pnw-lang [data-lang="en"]').click();
  assert.equal(await mobile.page.locator('.pnw-prose').getAttribute('lang'), 'en');
  pass('mobile language toggle');
  assert.deepEqual(mobile.errors, [], 'no mobile runtime errors');
  await mobile.context.close();

  // ── Open the standalone page in the desktop browser ───────────────────────
  const htmlPath = path.join(ROOT, 'poteto-native-workflows.html');
  const hosted = await mountApp(browser, {
    remote: { canOpen: { ok: true, value: true }, open: { ok: true }, openDelay: 120 },
  });
  const hostedButton = hosted.page.locator('.pnw-open-browser');
  await hostedButton.waitFor({ state: 'visible' });
  assert.equal((await hostedButton.innerText()).trim(), '在浏览器打开');
  assert.equal(await hosted.page.locator('.pnw-open-browser-label').isVisible(), true);
  await hosted.page.screenshot({ path: path.join(SHOTS, 'desktop-light-open-browser.png') });
  await hostedButton.click();
  assert.equal(await hostedButton.isDisabled(), true, 'button locks while the host opens the page');
  assert.equal((await hostedButton.innerText()).trim(), '正在打开…');
  assert.equal(await hostedButton.getAttribute('aria-busy'), 'true');
  await hosted.page.waitForFunction(() => document.querySelector('.pnw-open-status').textContent.includes('已在默认浏览器中打开'));
  assert.equal((await hostedButton.innerText()).trim(), '已打开');
  assert.equal(await hostedButton.getAttribute('aria-busy'), null);
  const hostCalls = await hosted.page.evaluate(() => window.__desktopCalls);
  assert.equal(hostCalls.canOpen.length, 1);
  assert.deepEqual(hostCalls.open, [{ path: htmlPath }], 'opens the generated standalone file, not the plugin bundle');
  await hosted.page.waitForTimeout(1750);
  assert.equal((await hostedButton.innerText()).trim(), '在浏览器打开');
  assert.equal(await hostedButton.isDisabled(), false);
  assert.deepEqual(hosted.errors, [], 'no runtime errors while opening the browser');
  pass('open in browser', 'visible when supported; one click asks the desktop host to open the generated HTML; busy and done states settle');
  await hosted.context.close();

  const unavailable = await mountApp(browser, {
    remote: { canOpen: { ok: false, value: false }, open: { ok: true } },
  });
  await unavailable.page.waitForTimeout(30);
  assert.equal(await unavailable.page.locator('.pnw-open-browser').count(), 1);
  assert.equal(await unavailable.page.locator('.pnw-open-browser').isVisible(), false, 'stays hidden when the host cannot open a browser');
  assert.deepEqual(await unavailable.page.evaluate(() => window.__desktopCalls.open), []);
  assert.deepEqual(unavailable.errors, []);
  pass('open in browser availability', 'hidden when canOpen resolves false');
  await unavailable.context.close();

  const failing = await mountApp(browser, {
    remote: { canOpen: { ok: true, value: true }, open: 'throw' },
  });
  const failingButton = failing.page.locator('.pnw-open-browser');
  await failingButton.waitFor({ state: 'visible' });
  await failingButton.click();
  await failing.page.waitForFunction(() => !document.querySelector('.pnw-open-browser').disabled);
  assert.equal((await failingButton.innerText()).trim(), '重试打开');
  assert.equal(await failingButton.isDisabled(), false);
  assert.ok((await failing.page.locator('.pnw-open-status').textContent()).includes('没能打开默认浏览器'));
  assert.equal(await failingButton.getAttribute('title'), '没能打开默认浏览器，点此重试');
  await failingButton.click();
  await failing.page.waitForFunction(() => window.__desktopCalls.open.length === 2);
  assert.equal((await failingButton.innerText()).trim(), '重试打开');
  assert.deepEqual(failing.errors, [], 'failed opens are handled in the UI');
  pass('open in browser failure', 'host failure restores the button, announces the problem and retries');
  await failing.context.close();

  const narrowHosted = await mountApp(browser, {
    width: 414, height: 896,
    remote: { canOpen: { ok: true, value: true }, open: { ok: true } },
  });
  await narrowHosted.page.locator('.pnw-open-browser').waitFor({ state: 'visible' });
  const narrowMetrics = await narrowHosted.page.evaluate(() => {
    const root = document.querySelector('.pnw-page');
    const button = document.querySelector('.pnw-open-browser').getBoundingClientRect();
    const search = document.querySelector('.pnw-search-wrap').getBoundingClientRect();
    const label = getComputedStyle(document.querySelector('.pnw-open-browser-label')).display;
    return { clientWidth: root.clientWidth, scrollWidth: root.scrollWidth, button: { left: button.left, right: button.right, width: button.width }, search: { left: search.left, right: search.right }, label };
  });
  assert.ok(narrowMetrics.scrollWidth <= narrowMetrics.clientWidth + 1, 'hosted mobile has no horizontal overflow');
  assert.ok(narrowMetrics.button.left >= 0 && narrowMetrics.button.right <= 414, 'browser button fits inside 414px');
  assert.ok(narrowMetrics.button.width <= 37 && narrowMetrics.label === 'none', 'browser button collapses to its icon on narrow screens');
  assert.ok(narrowMetrics.search.left >= 0 && narrowMetrics.search.right <= 414, 'search still fits beside the browser button');
  await narrowHosted.page.screenshot({ path: path.join(SHOTS, 'mobile-light-open-browser.png') });
  assert.deepEqual(narrowHosted.errors, [], 'no mobile host-button runtime errors');
  pass('open in browser narrow layout', 'icon-only at 414px; no overflow');
  await narrowHosted.context.close();

  // ── Dark theme smoke + screenshot ──────────────────────────────────────────
  const dark = await mountApp(browser, { theme: 'dark' });
  const darkBg = await dark.page.evaluate(() => getComputedStyle(document.querySelector('.pnw-page')).backgroundColor);
  assert.ok(darkBg !== 'rgb(247, 247, 248)' && darkBg !== 'rgba(0, 0, 0, 0)', 'dark token applied');
  const darkInk = await dark.page.evaluate(() => getComputedStyle(document.querySelector('.pnw-hero h1')).color);
  assert.ok(darkInk !== 'rgb(31, 35, 41)', 'heading uses dark-theme ink');
  await dark.page.screenshot({ path: path.join(SHOTS, 'desktop-dark-initial.png') });
  await dark.page.locator('.pnw-card[data-skill="in-your-own-words"]').click();
  await dark.page.waitForTimeout(420);
  await dark.page.screenshot({ path: path.join(SHOTS, 'desktop-dark-drawer.png') });
  assert.deepEqual(dark.errors, [], 'no dark runtime errors');
  pass('dark tokens applied', 'root bg ' + darkBg + ', heading ' + darkInk);
  await dark.context.close();

  await browser.close();
  console.log(results.join('\n'));
  console.log(`\n${results.length} checks passed. Screenshots: ${SHOTS}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
