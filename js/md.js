// Markdown 解析（規章頁使用）：parseMd / parseBlocks / registerRich
function parseMd(txt, fname) {
  txt = txt.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const meta = {}; let body = txt;
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    m[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    body = txt.slice(m[0].length);
  }
  return { id: fname.replace(/\.md$/, ''), title: meta.title || fname, cat: meta.cat || '', upd: meta.updated || '', body };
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
