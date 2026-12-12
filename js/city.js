// ============================================================
//  INIZIO 城市官網：單位、公告、招募、規章分類都在這裡改
//  規章內容在 docs/ 資料夾（Markdown），說明見 docs/README.md
// ============================================================
const UNITS = [
  { icon: "🚑", name: "醫護局", en: "MEDICAL BUREAU", desc: "緊急救護、院內醫療與公共衛生。市民須知、收費標準與員工專區。", href: "ems/" },
  { icon: "🚓", name: "警局",   en: "POLICE DEPARTMENT", desc: "維護城市治安與市民安全。", href: "police/" }
  // 之後新增單位：複製一行，改名稱與 href；href 留空會顯示「敬請期待」
];

// 規章分類（順序＝首頁卡片與側邊目錄的順序；name 要和 docs/*.md 開頭的 cat 一致）
const CATS = [
  { name: "社群與一般規範", icon: "🏛️", desc: "Discord 社群、持槍許可、著裝、公共空間、中立保護區與醫護扮演" },
  { name: "犯罪與搶劫規範", icon: "🚨", desc: "搶劫分級與人數限制、共通鐵則、人質準則與警匪交戰" },
  { name: "幫派與勢力規範", icon: "🏴‍☠️", desc: "幫派人數上限、鬥毆爭奪、街區地盤與警方介入" },
  { name: "城市世界觀",     icon: "🌍", desc: "警局與街區的灰線默契、警方進入街區與物品合法性分級" }
];

const NEWS = [
  { d: "2026-12-13", t: "城市規章與世界觀已公開，請所有市民詳閱「城市規章」", hot: true },
  { d: "2026-12-13", t: "INIZIO 城市官方網站上線，各單位官網請從入口進入" },
  { d: "2026-12-13", t: "醫護局人員招募開跑，歡迎填寫應徵表單" },
  { d: "2026-12-13", t: "警局官網籌備中，敬請期待" }
];

// 招募入口：href 留空會顯示「準備中」
const JOINS = [
  { unit: "醫護局", label: "人員招募應徵表單", href: "https://docs.google.com/forms/d/e/1FAIpQLSePYkFm9gZYrxJL3xX9u2oda2bChwkp9vbJXpzsowY4toR15g/viewform?usp=dialog" },
  { unit: "警局",   label: "人員招募", href: "" }
];

// ---------------- 程式 ----------------
const FILE_HINT = '規章是 .md 檔案，無法直接雙擊 index.html 開啟。請改用 GitHub Pages，或在專案資料夾執行「python3 -m http.server」後開啟 http://localhost:8000';
const app = Vue.createApp({
  data() {
    return { units: UNITS, news: NEWS, joins: JOINS, cats: CATS, scrolled: false, prog: 0,
             page: 'home', docs: [], st: 'idle', err: '', cur: '', q: '', open: false };
  },
  computed: {
    catCards() {
      return this.cats.map(c => {
        const list = this.docs.filter(d => d.cat === c.name);
        return { ...c, n: list.length, href: list.length ? '#docs-' + list[0].id : '#docs' };
      });
    },
    groups() {
      const k = this.q.trim().toLowerCase();
      return this.cats.map(c => ({ ...c, items: this.docs.filter(d => d.cat === c.name && (!k || (d.title + d.body).toLowerCase().includes(k))) }))
        .filter(g => g.items.length);
    },
    idx() { return this.docs.findIndex(d => d.id === this.cur); },
    doc() { return this.docs[this.idx >= 0 ? this.idx : 0] || null; },
    prev() { const i = this.idx >= 0 ? this.idx : 0; return i > 0 ? this.docs[i - 1] : null; },
    next() { const i = this.idx >= 0 ? this.idx : 0; return i < this.docs.length - 1 ? this.docs[i + 1] : null; },
    blocks() { return this.doc ? parseBlocks(this.doc.body) : []; }
  },
  methods: {
    onScroll() {
      const y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      this.scrolled = y > 60; this.prog = h > 0 ? Math.min(100, y / h * 100) : 0;
    },
    route() {
      const h = location.hash.slice(1);
      if (h === 'docs' || h.startsWith('docs-')) {
        this.page = 'docs'; this.cur = h.slice(5); this.open = false; window.scrollTo(0, 0);
      } else {
        const was = this.page; this.page = 'home';
        setTimeout(() => {
          const el = h && document.getElementById(h);
          el ? el.scrollIntoView({ behavior: 'smooth' }) : (was === 'docs' && window.scrollTo(0, 0));
        }, was === 'docs' ? 380 : 0);
      }
    },
    async loadDocs() {
      this.st = 'loading'; this.err = '';
      try {
        const get = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u + '（' + r.status + '）'); return r; };
        const list = await (await get('docs/index.json')).json();
        const texts = await Promise.all(list.map(f => get('docs/' + encodeURIComponent(f)).then(r => r.text())));
        this.docs = texts.map((t, i) => parseMd(t, list[i]));
        this.st = 'ok';
      } catch (e) {
        this.st = 'err';
        this.err = location.protocol === 'file:' ? FILE_HINT : '讀取失敗：' + e.message;
      }
    }
  },
  mounted() {
    window.addEventListener('scroll', this.onScroll, { passive: true }); this.onScroll();
    window.addEventListener('hashchange', this.route);
    this.route(); this.loadDocs();
  }
});
registerRich(app);
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 })
  : null;
app.directive('reveal', {
  mounted(el, b) {
    el.classList.add('rv');
    if (typeof b.value === 'number') el.style.setProperty('--d', b.value * 90 + 'ms');
    io ? io.observe(el) : el.classList.add('in');
  }
});
app.mount('#app');
