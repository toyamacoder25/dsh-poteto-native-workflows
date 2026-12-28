const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const HTML_FILE = path.join(ROOT, 'poteto-native-workflows.html');
const HTML_URL = pathToFileURL(HTML_FILE).href;
const SHOTS = process.env.SHOTS_DIR || path.join(ROOT, 'test-results', 'screenshots');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data.json'), 'utf8'));

const LIGHT = {
  '--dsw-alias-bg-base': '#f7f8fa',
  '--dsw-alias-bg-layer-1': '#ffffff',
  '--dsw-alias-bg-layer-2': '#eef0f3',
  '--dsw-alias-label-primary': '#161b22',
  '--dsw-alias-label-secondary': '#4d5765',
  '--dsw-alias-label-tertiary': '#7d8795',
  '--dsw-alias-border-l2': '#d8dde4',
  '--dsw-alias-border-l1': '#e8ebef',
};
const DARK = {
  '--dsw-alias-bg-base': '#141518',
  '--dsw-alias-bg-layer-1': '#1c1e22',
  '--dsw-alias-bg-layer-2': '#25282d',
  '--dsw-alias-label-primary': '#f0ede7',
  '--dsw-alias-label-secondary': '#b3b7be',
  '--dsw-alias-label-tertiary': '#858b94',
  '--dsw-alias-border-l2': '#3a3e45',
  '--dsw-alias-border-l1': '#2b2e34',
};
const TOKEN_NAMES = Object.keys(LIGHT);

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

async function openStandalone(browser, options = {}) {
  const width = options.width || 1440;
  const height = options.height || 1000;
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: options.colorScheme || 'light' });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  const failed = [];
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('request', (req) => requests.push(req.url()));
  page.on('requestfailed', (req) => failed.push(req.url() + ' ' + ((req.failure() && req.failure().errorText) || '')));
  await page.goto(HTML_URL, { waitUntil: 'load' });
  await page.waitForSelector('.pnw-brand-title', { state: 'attached' });
  return { context, page, errors, requests, failed };
}

async function cardNames(page) {
  return page.locator('.pnw-grid [data-skill]').evaluateAll((els) => els.map((el) => el.dataset.skill));
}

async function normText(locator) {
  return (await locator.textContent()).replace(/\s+/g, ' ').trim();
}

async function themeState(page) {
  return page.evaluate((names) => {
    const root = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    return {
      tokens: Object.fromEntries(names.map((name) => [name, root.getPropertyValue(name).trim()])),
      colorScheme: root.colorScheme,
      htmlBackground: root.backgroundColor,
      bodyBackground: body.backgroundColor,
      bodyMargin: body.margin,
      headingColor: getComputedStyle(document.querySelector('.pnw-hero h1')).color,
      dshFontSize: root.getPropertyValue('--dsh-content-font-size').trim(),
    };
  }, TOKEN_NAMES);
}

async function offlineAudit(page) {
  return page.evaluate(() => {
    const assetSelector = 'script[src], link[href], img, iframe, frame, video, audio, source, track, object, embed, base[href]';
    return {
      assetNodes: Array.from(document.querySelectorAll(assetSelector)).map((el) => el.tagName.toLowerCase() + ':' + (el.getAttribute('src') || el.getAttribute('href') || '')),
      stylesheetHrefs: Array.from(document.styleSheets).map((sheet) => sheet.href),
      inlineStyleCount: document.querySelectorAll('style').length,
      anchorCount: document.querySelectorAll('a[href]').length,
    };
  });
}

async function overflowState(page) {
  return page.evaluate(() => {
    const root = document.querySelector('#poteto-native-workflows');
    return {
      rootClientWidth: root.clientWidth,
      rootScrollWidth: root.scrollWidth,
      documentClientWidth: document.documentElement.clientWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      windowWidth: window.innerWidth,
    };
  });
}

async function main() {
  assert.ok(fs.existsSync(HTML_FILE), 'generated standalone HTML exists; run npm run build');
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

  const assertOffline = (app, label) => {
    assert.deepEqual(app.errors, [], `no runtime errors (${label})`);
    assert.deepEqual(app.failed, [], `no failed requests (${label})`);
    assert.ok(app.requests.length >= 1, `${label} loaded the document`);
    assert.ok(app.requests.every((url) => url.startsWith('file://')), `${label} only file:// requests: ${app.requests.join(', ')}`);
    assert.equal(app.requests[0], HTML_URL, `${label} loaded the real generated HTML`);
    assert.equal(app.requests.length, 1, `${label} fetches no subresources`);
  };

  // ── Desktop, light system scheme ──────────────────────────────────────────
  const light = await openStandalone(browser, { colorScheme: 'light' });
  const { page } = light;

  const standaloneSource = fs.readFileSync(HTML_FILE, 'utf8');
  assert.equal(standaloneSource.includes(ROOT), false, 'portable HTML does not bake in the build machine path');
  assert.equal(standaloneSource.includes('__POTETO_STANDALONE_PATH__'), false, 'build markers are resolved');
  assert.equal(await page.title(), '土豆姐原生工作流 · Pstack 0.15.51');
  assert.equal(await page.locator('#poteto-native-workflows.pnw-page').count(), 1);
  assert.equal(await page.locator('.pnw-brand-title').innerText(), '土豆姐原生工作流');
  assert.equal(await page.locator('.pnw-brand-sub').innerText(), 'PSTACK · 0.15.51 · 只读');
  assert.equal(await page.locator('.pnw-hero h1').innerText(), '土豆姐原生工作流');
  assert.ok((await page.locator('.pnw-statline.is-gold').innerText()).includes('60/60'));
  assert.equal(await page.locator('.pnw-card').count(), 10);
  assert.equal(await page.locator('[data-stage]').count(), 5);
  assert.equal(await page.locator('.pnw-tab[aria-pressed="true"]').innerText(), '按阶段');
  assert.equal(await page.locator('.pnw-open-browser').count(), 0, 'offline page has no DSH-only browser-open button');
  const mountGeometry = await page.locator('#poteto-native-workflows').evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { top: box.top, height: box.height, viewportHeight: innerHeight, overflowY: getComputedStyle(el).overflowY };
  });
  assert.equal(mountGeometry.top, 0);
  assert.equal(mountGeometry.height, 1000);
  assert.equal(mountGeometry.viewportHeight, 1000);
  assert.equal(mountGeometry.overflowY, 'auto');
  pass('offline standalone shell', 'real generated file:// page boots createApp; title, brand, hero, 60/60, mount fills viewport');

  const desktopOverflow = await overflowState(page);
  assert.ok(desktopOverflow.rootScrollWidth <= desktopOverflow.rootClientWidth + 1, 'desktop root has no horizontal overflow');
  assert.ok(desktopOverflow.documentScrollWidth <= desktopOverflow.documentClientWidth + 1, 'desktop document has no horizontal overflow');
  pass('desktop 1440x1000 layout', `root ${desktopOverflow.rootScrollWidth}/${desktopOverflow.rootClientWidth}px, document ${desktopOverflow.documentScrollWidth}/${desktopOverflow.documentClientWidth}px`);

  const assetAudit = await offlineAudit(page);
  assert.deepEqual(assetAudit.assetNodes, [], 'no external asset elements');
  assert.ok(assetAudit.stylesheetHrefs.every((href) => href === null), 'all stylesheets are inline');
  assert.equal(assetAudit.inlineStyleCount, 2, 'theme tokens + appended app stylesheet are inline');
  assert.ok(assetAudit.anchorCount > 0, 'content links stay plain anchors, not loaded assets');
  pass('no external assets', `0 asset nodes, ${assetAudit.inlineStyleCount} inline style elements, ${assetAudit.anchorCount} plain anchors`);

  const lightState = await themeState(page);
  assert.deepEqual(lightState.tokens, LIGHT, 'light tokens are the exact defaults');
  assert.equal(lightState.colorScheme, 'light');
  assert.equal(lightState.htmlBackground, rgb(LIGHT['--dsw-alias-bg-base']));
  assert.equal(lightState.bodyBackground, rgb(LIGHT['--dsw-alias-bg-base']));
  assert.equal(lightState.bodyMargin, '0px');
  assert.equal(lightState.headingColor, rgb(LIGHT['--dsw-alias-label-primary']));
  assert.equal(lightState.dshFontSize, '', 'no DSH host variable injected');
  await page.screenshot({ path: path.join(SHOTS, 'standalone-light-initial.png') });
  pass('light theme without DSH', `body ${lightState.bodyBackground}, heading ${lightState.headingColor}, color-scheme ${lightState.colorScheme}`);

  await page.locator('[data-stage="design"]').click();
  assert.equal(await page.locator('.pnw-step[aria-pressed="true"]').getAttribute('data-stage'), 'design');
  assert.deepEqual(await cardNames(page), DATA.stages.find((s) => s.id === 'design').skills);
  assert.equal(await page.locator('.pnw-view h2').innerText(), '准备把它做成什么形状？');
  await page.locator('[data-stage="prepare"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 10);
  pass('stage switch', 'design shows its 5 cards and hero; back to prepare');

  await page.locator('[data-tab="principles"]').click();
  assert.equal(await normText(page.locator('.pnw-tab[aria-pressed="true"]')), '原则 24 条');
  assert.equal(await page.locator('.pnw-card').count(), 24);
  assert.equal(await page.locator('.pnw-chip[aria-pressed="true"]').getAttribute('data-principle-cat'), 'all');
  await page.locator('[data-principle-cat="core"]').click();
  assert.equal(await page.locator('.pnw-card').count(), DATA.principleGroups.find((g) => g.id === 'core').count);
  for (const name of await cardNames(page)) {
    assert.equal(DATA.skills.find((s) => s.name === name).category, 'core');
  }
  await page.locator('[data-principle-cat="all"]').click();
  assert.equal(await page.locator('.pnw-card').count(), 24);
  pass('principles navigation', 'all 24, core 10, restored to all 24');

  await page.locator('[data-tab="stages"]').click();
  await page.locator('[data-search]').fill('复述');
  assert.equal(await page.locator('.pnw-view h2').innerText(), '搜索 “复述”');
  const hits = await cardNames(page);
  assert.equal(hits.length, 10, '复述 yields exactly 10 results');
  assert.ok(hits.includes('in-your-own-words'));
  assert.ok((await page.locator('.pnw-view .pnw-kicker').innerText()).includes('10 条结果'));
  pass('Chinese search in file page', `复述 → ${hits.length} results incl. in-your-own-words`);

  await page.locator('.pnw-card[data-skill="in-your-own-words"]').click();
  assert.equal(await page.locator('[role="dialog"]').count(), 1);
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'zh-CN');
  assert.equal((await page.locator('.pnw-prose').innerText()).trim(), '用自己的话复述你认为用户的目标是什么，以及他们想解决什么问题。');
  assert.equal(await page.locator('.pnw-lang [data-lang="zh"]').getAttribute('aria-pressed'), 'true');
  await page.waitForTimeout(420);
  await page.screenshot({ path: path.join(SHOTS, 'standalone-drawer-zh.png') });
  pass('drawer opens in Chinese', 'in-your-own-words, lang=zh-CN');

  await page.locator('.pnw-lang [data-lang="en"]').click();
  assert.equal(await page.locator('.pnw-prose').getAttribute('lang'), 'en');
  assert.equal((await page.locator('.pnw-prose').innerText()).trim(), "Restate in your own words what you think the user's goals are and what problem they're trying to solve.");
  pass('language toggle to English', 'original paragraph shown, lang=en');

  await page.keyboard.press('Escape');
  assert.equal(await page.locator('[role="dialog"]').count(), 0);
  assert.equal(await page.locator('#poteto-native-workflows').evaluate((el) => el.classList.contains('pnw-modal-open')), false);
  pass('Escape closes drawer');

  assertOffline(light, 'light desktop');
  await light.context.close();

  // ── Desktop, dark system scheme ───────────────────────────────────────────
  const dark = await openStandalone(browser, { colorScheme: 'dark' });
  await dark.page.waitForSelector('.pnw-brand-title', { state: 'attached' });
  assert.equal(await dark.page.title(), '土豆姐原生工作流 · Pstack 0.15.51');
  const darkState = await themeState(dark.page);
  assert.deepEqual(darkState.tokens, DARK, 'dark tokens follow prefers-color-scheme');
  assert.equal(darkState.colorScheme, 'dark');
  assert.equal(darkState.htmlBackground, rgb(DARK['--dsw-alias-bg-base']));
  assert.equal(darkState.bodyBackground, rgb(DARK['--dsw-alias-bg-base']));
  assert.equal(darkState.headingColor, rgb(DARK['--dsw-alias-label-primary']));
  assert.equal(darkState.dshFontSize, '', 'no DSH host variable injected');
  assert.equal(await dark.page.locator('.pnw-card').count(), 10);
  await dark.page.screenshot({ path: path.join(SHOTS, 'standalone-dark-initial.png') });
  pass('dark theme without DSH', `body ${darkState.bodyBackground}, heading ${darkState.headingColor}, color-scheme ${darkState.colorScheme}`);
  assertOffline(dark, 'dark desktop');
  await dark.context.close();

  // ── Mobile viewport ───────────────────────────────────────────────────────
  const mobile = await openStandalone(browser, { width: 414, height: 896, colorScheme: 'light' });
  await mobile.page.waitForSelector('.pnw-brand-title', { state: 'attached' });
  assert.equal(await mobile.page.locator('[data-stage]').count(), 5);
  assert.equal(await mobile.page.locator('.pnw-card').count(), 10);
  const mobileOverflow = await overflowState(mobile.page);
  assert.ok(mobileOverflow.rootScrollWidth <= mobileOverflow.rootClientWidth + 1, 'mobile root has no horizontal overflow');
  assert.ok(mobileOverflow.documentScrollWidth <= mobileOverflow.documentClientWidth + 1, 'mobile document has no horizontal overflow');
  const mobileBoxes = await mobile.page.evaluate(() => {
    const tabs = document.querySelector('.pnw-tabs').getBoundingClientRect();
    const search = document.querySelector('.pnw-search-wrap').getBoundingClientRect();
    return { tabsLeft: tabs.left, tabsRight: tabs.right, searchLeft: search.left, searchRight: search.right, width: innerWidth };
  });
  assert.ok(mobileBoxes.tabsLeft >= 0 && mobileBoxes.tabsRight <= mobileBoxes.width, 'tabs fit inside 414px');
  assert.ok(mobileBoxes.searchLeft >= 0 && mobileBoxes.searchRight <= mobileBoxes.width, 'search fits inside 414px');
  await mobile.page.screenshot({ path: path.join(SHOTS, 'standalone-mobile-initial.png') });
  pass('mobile 414x896 layout', `no horizontal overflow; root ${mobileOverflow.rootScrollWidth}/${mobileOverflow.rootClientWidth}px, tabs and search fit`);
  assertOffline(mobile, 'mobile');
  await mobile.context.close();

  await browser.close();
  pass('runtime errors and requests', 'no console errors/pageerrors; every request stayed on the local file');
  console.log(results.join('\n'));
  console.log(`\n${results.length} checks passed. HTML: ${HTML_FILE} (${fs.statSync(HTML_FILE).size.toLocaleString('en-US')} bytes). Screenshots: ${SHOTS}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
