// 純前端版本：資料全部來自 js/data.js，不需要後端或資料庫
const KEY = 'mb_user';
const store = {
  get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
  set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} }
};

// 讀取檔案（失敗就丟錯）
async function fetchOk(url, opt) {
  const r = await fetch(url, opt);
  if (!r.ok) throw new Error(url + '（' + r.status + '）');
  return r;
}
// 解析 Markdown 章節：開頭 --- title / updated --- 為章節資訊
function parseMd(txt, fname) {
  txt = txt.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const meta = {}; let body = txt;
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    m[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    body = txt.slice(m[0].length);
  }
  return { title: meta.title || fname.replace(/\.md$/, ''), upd: meta.updated || '', body };
}
function parseHandbookHtml(txt, fname) {
  const doc = new DOMParser().parseFromString(txt, 'text/html');
  const content = doc.querySelector('#manual-content');
  if (!content) throw new Error(fname + '（缺少 #manual-content）');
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
    title: doc.querySelector('meta[name="manual-title"]')?.content || fname.replace(/\.html$/, ''),
    upd: doc.querySelector('meta[name="manual-updated"]')?.content || '',
    body: lines.join('\n')
  };
}

// SHA-256（需要 https 或 localhost / 直接開檔案）
async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const pub = u => { const { hash, ...rest } = u; return rest; };   // 不把密碼雜湊放進畫面狀態

// ----- 共用：升遷條件、歷程、任職天數 -----
function promoOf(u) {
  if (!u) return null;
  const ranks = window.RANKS || [], i = ranks.indexOf(u.rank);
  if (i < 0) return null;                                   // 職位不在清單內就不顯示
  const next = ranks[i + 1];
  if (!next) return { top: true, items: [] };
  const done = u.promoDone || [];
  const items = ((window.PROMOTIONS || {})[next] || []).map(x => ({ ...x, ok: done.includes(x.id) }));
  return { next, items, got: items.filter(x => x.ok).length, note: u.promoNote || '' };
}
function timelineOf(u) {
  if (!u) return [];
  const ev = [];
  if (u.hired) ev.push({ date: u.hired, type: '錄取', text: '加入 INIZIO 醫護局' });
  (u.certs || []).forEach(c => ev.push({ date: c.date, type: '證照', text: '取得「' + c.name + '」' }));
  (u.history || []).forEach(h => ev.push(h));
  const ic = window.EVENT_ICONS || {};
  return ev.map(e => ({ ...e, icon: ic[e.type] || '📌' }))
           .sort((x, y) => String(y.date).localeCompare(String(x.date)));
}
function tenureOf(u) {
  if (!u || !u.hired) return '—';
  const d = Math.floor((Date.now() - new Date(u.hired + 'T00:00:00')) / 864e5);
  return d < 0 ? 0 : d;
}

// ----- 共用：文件內容轉為區塊 -----
function parseBlocks(body) {
  const out = []; let tbl = null;
  for (const raw of String(body).split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;
    if (line.startsWith('|')) {                       // 表格：第一列為表頭
      if (!tbl) { tbl = { t: 'tbl', rows: [] }; out.push(tbl); }
      const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;     // Markdown 表頭分隔列
      tbl.rows.push(cells);
      continue;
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
const FILE_HINT = '資料無法直接雙擊 index.html 開啟。請改用 GitHub Pages，或在專案資料夾執行「python3 -m http.server」後開啟 http://localhost:8000';

const app = Vue.createApp({
  data() {
    return {
      page: 'home', vOnly: false, ptab: 'outfit', tipId: '', outfitSel: {}, pages: {}, pgErr: '', viewUser: null, sq: '', sb: 'rank', rf: '', photoErr: false, toolOpen: false, toolLoaded: false, toolMax: false, scrolled: false, prog: 0, shake: false, user: null, f: { id: '', pw: '' }, err: '', busy: false,
      chapters: [], hb: 'idle', hbErr: '', depts: window.DEPTS, news: window.NEWS,
      cur: 0, q: '', open: false
    };
  },
  computed: {
    outfits() {
      const u = this.pu; if (!u) return [];
      const ranks = window.RANKS || [], ri = ranks.indexOf(u.rank), sel = this.outfitSel[u.id];
      const og = this.og;
      return (window.OUTFITS || []).filter(o => !og || !o.gender || o.gender === '通用' || o.gender === og).map(o => {
        const need = ranks.indexOf(o.minRank);
        const D = window.OUTFIT_DEFAULTS || {};
        const fmt = v => typeof v === 'string' ? v : (v.no || '—') + (v.color ? '（' + v.color + '）' : '');
        const tips = [['外套編號', o.jacket ?? D.jacket], ['襯衫編號', o.shirt ?? D.shirt], ['手套編號', o.gloves ?? D.gloves],
                      ['褲子', o.pants ?? D.pants], ['鞋子', o.shoes ?? D.shoes]]
          .filter(x => x[1] != null).map(([k, v]) => ({ k, v: fmt(v) }));
        return { ...o, tips, ok: ri >= 0 && need >= 0 && ri >= need, on: !this.viewUser && sel === o.id };
      });
    },
    og() { return (this.pu && this.pu.gender) || ''; },     // 只顯示符合該員工性別的款式（沒填性別才全部顯示）
    backText() { return (window.BACK_TEXT || {})[this.pu && this.pu.rank] || ''; },
    vehicles() {
      const u = this.pu; if (!u) return [];
      const ranks = window.RANKS || [], ri = ranks.indexOf(u.rank), have = (u.certs || []).map(c => c.name);
      return (window.VEHICLES || []).map(v => {
        const rankOk = !v.minRank || (ri >= 0 && ri >= ranks.indexOf(v.minRank));
        const certOk = !v.cert || have.some(n => n.includes(v.cert));
        return { ...v, rankOk, certOk, ok: rankOk && certOk };
      });
    },
    ptabs() {
      const p = this.promo;
      const t = [
        { k: 'outfit', i: '👔', n: '制服',     c: this.outfitOk + '/' + this.outfits.length },
        { k: 'veh',    i: '🚗', n: '車輛權限', c: this.vehicleOk + '/' + this.vehicles.length },
        { k: 'cert',   i: '🎓', n: '證照',     c: String(this.certs.length) }
      ];
      if (p) t.push({ k: 'promo', i: '🎯', n: '升遷條件', c: p.top || !p.items.length ? '' : p.got + '/' + p.items.length });
      t.push({ k: 'time', i: '🕘', n: '歷程', c: String(this.timeline.length) });
      return t;
    },
    curTab() { return this.ptabs.some(t => t.k === this.ptab) ? this.ptab : 'outfit'; },
    vList() { return this.vOnly ? this.vehicles.filter(v => v.ok) : this.vehicles; },
    vehicleOk() { return this.vehicles.filter(v => v.ok).length; },
    outfitOk() { return this.outfits.filter(o => o.ok).length; },
    isManager() { return !!this.user && (window.MANAGER_RANKS || []).includes(this.user.rank); },
    pu() { return this.viewUser || this.user; },            // 個人資料頁顯示的對象（高層可檢視別人）
    promo() { return promoOf(this.pu); },
    timeline() { return timelineOf(this.pu); },
    certs() { return (this.pu && this.pu.certs) || []; },
    tenure() { return tenureOf(this.pu); },
    // ----- 員工總覽 -----
    staffAll() {
      return (window.USERS || []).map(u => {
        const p = pub(u), pr = promoOf(p);
        return { ...p, tenure: tenureOf(p), certN: (p.certs || []).length,
          warnN: (p.history || []).filter(h => h.type === '警告').length,
          top: !!(pr && pr.top), got: pr && !pr.top ? pr.got : 0, total: pr && !pr.top ? pr.items.length : 0 };
      });
    },
    staffList() {
      const k = this.sq.trim().toLowerCase(), ranks = window.RANKS || [];
      const rk = s => ranks.indexOf(s.rank);
      const by = {
        rank: (x, y) => rk(y) - rk(x) || x.id.localeCompare(y.id),
        hired: (x, y) => String(x.hired).localeCompare(String(y.hired)),
        tenure: (x, y) => (+y.tenure || 0) - (+x.tenure || 0),
        name: (x, y) => x.name.localeCompare(y.name, 'zh-Hant')
      };
      return this.staffAll
        .filter(s => (!this.rf || s.rank === this.rf) && (!k || (s.name + s.id).toLowerCase().includes(k)))
        .sort(by[this.sb] || by.rank);
    },
    rankChips() {
      return (window.RANKS || []).slice().reverse()
        .map(r => ({ r, n: this.staffAll.filter(s => s.rank === r).length })).filter(x => x.n);
    },
    certTotal() { return this.staffAll.reduce((n, s) => n + s.certN, 0); },
    warnTotal() { return this.staffAll.reduce((n, s) => n + s.warnN, 0); },
    avgTenure() {
      const t = this.staffAll.map(s => +s.tenure).filter(n => !isNaN(n));
      return t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : 0;
    },
    filtered() {
      const k = this.q.toLowerCase();
      return this.chapters.map((c, i) => ({ ...c, i }))
        .filter(c => !k || (c.title + c.body).toLowerCase().includes(k));
    },
    chapter() { return this.chapters[this.cur] || null; },
    blocks() { return this.chapter ? parseBlocks(this.chapter.body) : []; },
    pg() { return this.pages[this.page] || null; },
    pageBlocks() { return this.pg ? parseBlocks(this.pg.body) : []; }
  },
  methods: {
    route() {
      const h = location.hash.slice(1);
      this.page = ['login', 'portal', 'profile', 'staff', 'rules', 'prices'].includes(h) ? h : 'home';
      if (this.page === 'login' && this.user) location.hash = 'portal';
      if (this.page !== 'profile') this.viewUser = null;
      if (this.page === 'rules' || this.page === 'prices') this.loadPage(this.page);
      if (this.page === 'portal' && this.user && this.hb === 'idle') this.loadHandbook();
      window.scrollTo(0, 0);
    },
    // 載入 handbook/ 資料夾的 HTML 章節
    async loadHandbook() {
      this.hb = 'loading'; this.hbErr = '';
      try {
        const opt = { cache: 'no-cache' };
        const list = await (await fetchOk('handbook/index.json', opt)).json();
        const texts = await Promise.all(list.map(f => fetchOk('handbook/' + encodeURIComponent(f), opt).then(r => r.text())));
        this.chapters = texts.map((t, i) => parseHandbookHtml(t, list[i]));
        this.cur = 0; this.hb = 'ok';
      } catch (e) {
        this.hb = 'err';
        this.hbErr = location.protocol === 'file:'
          ? FILE_HINT
          : '讀取失敗：' + e.message;
      }
    },
    // 公開頁面（不需登入）：pages/*.md
    async loadPage(name) {
      if (this.pages[name]) return;
      this.pgErr = '';
      try {
        const t = await (await fetchOk('pages/' + name + '.md', { cache: 'no-cache' })).text();
        this.pages = { ...this.pages, [name]: parseMd(t, name + '.md') };
      } catch (e) {
        this.pgErr = location.protocol === 'file:' ? FILE_HINT : '讀取失敗：' + e.message;
      }
    },
    // 制服：只能標記自己的款式，記錄在這個瀏覽器
    readOutfit(id) { try { return localStorage.getItem('mb_outfit_' + id) || ''; } catch (e) { return ''; } },
    pickOutfit(o) {
      if (!o.ok || this.viewUser || !this.user) return;
      const id = this.user.id, v = this.outfitSel[id] === o.id ? '' : o.id;
      this.outfitSel = { ...this.outfitSel, [id]: v };
      try { v ? localStorage.setItem('mb_outfit_' + id, v) : localStorage.removeItem('mb_outfit_' + id); } catch (e) {}
    },
    openStaff(id) {
      const u = (window.USERS || []).find(x => x.id === id);
      if (!u || !this.isManager) return;
      this.viewUser = pub(u); this.photoErr = false; location.hash = 'profile';
    },
    go(p) { location.hash = p; },
    scrollTo(id) {
      const run = () => { const el = document.getElementById(id); el && el.scrollIntoView({ behavior: 'smooth' }); };
      this.page === 'home' ? run() : (location.hash = 'home', setTimeout(run, 60));
    },
    async login() {
      this.busy = true; this.err = '';
      try {
        const id = this.f.id.trim().toUpperCase();
        const h = await sha256(id + ':' + this.f.pw);
        const u = window.USERS.find(x => x.id === id && x.hash === h);
        if (!u) { this.err = '員工編號或密碼錯誤'; this.shake = true; setTimeout(() => this.shake = false, 500); }
        else { this.user = pub(u); this.photoErr = false; store.set(u.id); this.outfitSel = { [u.id]: this.readOutfit(u.id) }; this.f = { id: '', pw: '' }; location.hash = 'portal'; }
      } catch (e) { this.err = '此環境不支援加密功能，請使用 https 或 localhost 開啟'; }
      this.busy = false;
    },
    logout() { store.set(null); this.toolOpen = false; this.toolLoaded = false; this.toolMax = false; this.user = null; location.hash = 'login'; },
    onScroll() {
      const y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      this.scrolled = y > 60; this.prog = h > 0 ? Math.min(100, y / h * 100) : 0;
    },
    toggleTool() { this.toolOpen = !this.toolOpen; if (this.toolOpen) this.toolLoaded = true; },
    toTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); },
    select(i) { this.cur = i; this.open = false; window.scrollTo(0, 0); }
  },
  mounted() {
    const saved = store.get();
    const u = saved && window.USERS.find(x => x.id === saved);
    if (u) { this.user = pub(u); this.outfitSel = { [u.id]: this.readOutfit(u.id) }; }
    this.route();
    window.addEventListener('hashchange', this.route);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && this.toolOpen) this.toolOpen = false; });
    this.onScroll();
  }
});

// 行內格式元件：**粗體**、[文字](網址)、![說明](圖片)、<br> 換行
app.component('rich', {
  props: ['s'],
  computed: {
    parts() {
      const out = [];
      String(this.s).split('<br>').forEach((g, gi) => {
        if (gi) out.push({ br: true });
        g.split(/(`[^`]+`|!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).forEach(t => {
          if (!t) return;
          let m;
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

// 捲動進場動畫：加上 v-reveal（可帶數字當延遲順序）
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 })
  : null;
app.directive('reveal', {
  mounted(el, b) {
    el.classList.add('rv');
    if (typeof b.value === 'number') el.style.setProperty('--d', b.value * 90 + 'ms');
    io ? io.observe(el) : el.classList.add('in');
  }
});
app.mount('#app');
