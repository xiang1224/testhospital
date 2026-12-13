// HTML 解析（規章頁使用）：parseDocHtml / parseBlocks / registerRich
function parseDocHtml(txt, fname) {
  const doc = new DOMParser().parseFromString(txt, 'text/html');
  const content = doc.querySelector('#doc-content');
  if (!content) throw new Error(fname + '（缺少 #doc-content）');
  const inline = node => {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    const children = [...node.childNodes].map(inline).join('');
    if (tag === 'br') return '<br>';
    if (tag === 'strong' || tag === 'b') return '**' + children + '**';
    if (tag === 'code') return '`' + children + '`';
    if (tag === 'a') return '[' + children + '](' + node.getAttribute('href') + ')';
    if (tag === 'img') return '![' + (node.getAttribute('alt') || '') + '](' + node.getAttribute('src') + ')';
    if (tag === 'script' || tag === 'style') return '';
    return children;
  };
  const lines = [];
  [...content.children].forEach(el => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h2' || tag === 'h3') lines.push((tag === 'h2' ? '## ' : '### ') + inline(el));
    else if (tag === 'p') lines.push(inline(el));
    else if (tag === 'ul' || tag === 'ol') {
      const start = Number(el.getAttribute('start')) || 1;
      [...el.children].filter(item => item.tagName.toLowerCase() === 'li').forEach((item, i) => {
        const sub = tag === 'ul' && el.classList.contains('sub');
        lines.push(tag === 'ol' ? (start + i) + '. ' + inline(item) : (sub ? '  ' : '') + '- ' + inline(item));
      });
    } else if (tag === 'table' || (tag === 'div' && el.classList.contains('tbl'))) {
      const table = tag === 'table' ? el : el.querySelector('table');
      const rows = [...table.querySelectorAll('tr')].map(row =>
        [...row.children].map(cell => inline(cell))
      );
      rows.forEach((row, i) => {
        lines.push('| ' + row.join(' | ') + ' |');
        if (i === 0) lines.push('| ' + row.map(() => '---').join(' | ') + ' |');
      });
    } else if (tag === 'blockquote') lines.push('> ' + inline(el));
    else if (tag === 'hr') lines.push('---');
    else lines.push(inline(el));
  });
  return {
    id: fname.replace(/\.html$/, ''),
    title: doc.querySelector('meta[name="manual-title"]')?.content || fname.replace(/\.html$/, ''),
    cat: doc.querySelector('meta[name="manual-category"]')?.content || '',
    upd: doc.querySelector('meta[name="manual-updated"]')?.content || '',
    body: lines.join('\n')
  };
}

function parseBlocks(body) {
  const out = []; let tbl = null;
  for (const raw of String(body).split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;
    if (line.startsWith('|')) {
      if (!tbl) { tbl = { t: 'tbl', rows: [] }; out.push(tbl); }
      const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
      tbl.rows.push(cells); continue;
    }
    tbl = null;
    const s = line.trim(); let m;
    if (/^-{3,}$/.test(s)) out.push({ t: 'hr' });
    else if (s.startsWith('> ')) out.push({ t: 'q', s: s.slice(2) });
    else if (/^!\[[^\]]*\]\([^)]+\)$/.test(s)) out.push({ t: 'img', s });
    else if (s.startsWith('### ')) out.push({ t: 'h4', s: s.slice(4) });
    else if (s.startsWith('## ')) out.push({ t: 'h', s: s.slice(3) });
    else if (s.startsWith('# ')) out.push({ t: 'h', s: s.slice(2) });
    else if (/^\s+[-*] /.test(line)) out.push({ t: 'li2', s: s.slice(2) });
    else if (/^[-*] /.test(s)) out.push({ t: 'li', s: s.slice(2) });
    else if ((m = s.match(/^(\d+)\. +(.*)$/))) out.push({ t: 'ol', n: m[1], s: m[2] });
    else out.push({ t: 'p', s });
  }
  return out;
}

// 行內格式：**粗體**、`程式碼`、[文字](網址)、![圖](路徑)、<br>
function registerRich(app) {
  app.component('rich', {
    props: ['s'],
    computed: {
      parts() {
        const out = [];
        String(this.s).split('<br>').forEach((g, gi) => {
          if (gi) out.push({ br: true });
          g.split(/(`[^`]+`|!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).forEach(t => {
            if (!t) return; let m;
            if ((m = t.match(/^`([^`]+)`$/))) out.push({ code: m[1] });
            else if ((m = t.match(/^!\[([^\]]*)\]\(([^)]+)\)$/))) out.push({ img: m[2], alt: m[1] });
            else if ((m = t.match(/^\*\*([^*]+)\*\*$/))) out.push({ b: m[1].replace(/`/g, '') });
            else if ((m = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) out.push({ href: m[2], s: m[1] });
            else out.push({ s: t });
          });
        });
        return out;
      }
    },
    template: `<template v-for="(g,i) in parts" :key="i"><br v-if="g.br"><img v-else-if="g.img" :src="g.img" :alt="g.alt" loading="lazy"><a v-else-if="g.href" :href="g.href" target="_blank" rel="noopener">{{g.s}}</a><b v-else-if="g.b">{{g.b}}</b><code v-else-if="g.code">{{g.code}}</code><template v-else>{{g.s}}</template></template>`
  });
}
