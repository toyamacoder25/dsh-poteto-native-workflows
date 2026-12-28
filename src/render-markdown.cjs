// Build-time Markdown renderer. Runs on Node; the browser bundle contains only HTML.
const fs = require('fs');
const path = require('path');
const { marked } = require('./vendor/marked.min.cjs');

const [, , inputPath, outputPath] = process.argv;
if (!inputPath || !outputPath) {
  console.error('usage: node render-markdown.cjs <input.json> <output.json>');
  process.exit(2);
}

marked.use({
  gfm: true,
  breaks: false,
  renderer: {
    // Keep raw paths visible in code spans; only linkify explicit http(s) links.
    link(token) {
      const href = token.href || '';
      const text = this.parser.parseInline(token.tokens);
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${href.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      }
      if (href.startsWith('#')) return `<a href="${href}">${text}</a>`;
      return text;
    },
  },
});

const data = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
for (const skill of data.skills) {
  skill.htmlEn = marked.parse(skill.renderMd || '');
  if (skill.translated) {
    skill.htmlZh = marked.parse(skill.renderMdZh || '');
  }
}
fs.writeFileSync(outputPath, JSON.stringify(data), 'utf8');
console.log(`rendered ${data.skills.length} skills (${data.meta.translatedCount} translated)`);
