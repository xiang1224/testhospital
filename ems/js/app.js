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
const EMPTY_EMPLOYEE_FORM = () => ({
  profileId: '', employeeCode: '', name: '', rank: '', gender: '', hired: '',
  photo: '', promotionNote: '', active: true
});

const app = Vue.createApp({
  data() {
    return {
      page: 'home', joinUrl: window.JOIN_URL || '', vOnly: false, ptab: 'outfit', tipId: '', outfitSel: {}, pages: {}, pgErr: '', viewUser: null, sq: '', sb: 'rank', rf: '', photoErr: false, toolOpen: false, toolLoaded: false, toolMax: false, scrolled: false, prog: 0, shake: false, user: null, f: { id: '', pw: '' }, err: '', busy: false,
      chapters: [], hb: 'idle', hbErr: '', depts: window.DEPTS, news: window.NEWS,
      cur: 0, q: '', open: false, staffRecords: [], employeeRanks: [], promotionCriteria: [],
      promotionProgress: [], vehiclesDb: [], outfitsDb: [], staffLoading: false, staffLoadErr: '',
      editForm: EMPTY_EMPLOYEE_FORM(), certDraft: { name: '', date: '', note: '', icon: '' },
      historyDraft: { date: '', type: '升遷', text: '' }, editingCertId: '', editingHistoryId: '',
      editBusy: false, editErr: '', editNotice: ''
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
    isManager() { return !!this.user && this.user.canViewAllStaff; },
    canManageStaff() { return !!this.user && this.user.canManageStaffData; },
    pu() { return this.viewUser || this.user; },            // 個人資料頁顯示的對象（高層可檢視別人）
    promo() { return promoOf(this.pu); },
    timeline() { return timelineOf(this.pu); },
    certs() { return (this.pu && this.pu.certs) || []; },
    tenure() { return tenureOf(this.pu); },
    editTarget() {
      return this.staffRecords.find(employee => employee.profileId === this.editForm.profileId) || null;
    },
    editPromoItems() {
      if (!this.editForm.profileId) return [];
      const currentIndex = this.employeeRanks.findIndex(rank => rank.rank_name === this.editForm.rank);
      const nextRank = this.employeeRanks[currentIndex + 1];
      if (!nextRank) return [];
      return this.promotionCriteria
        .filter(item => item.target_rank === nextRank.rank_name)
        .map(item => ({
          ...item,
          completed: this.promotionProgress.some(progress =>
            progress.staff_profile_id === this.editForm.profileId &&
            progress.target_rank === nextRank.rank_name &&
            progress.criterion_key === item.criterion_key &&
            progress.completed
          )
        }));
    },
    // ----- 員工總覽 -----
    staffAll() {
      return this.staffRecords.map(p => {
        const pr = promoOf(p);
        return { ...p, tenure: tenureOf(p), certN: (p.certs || []).length,
          warnN: (p.history || []).filter(h => h.type === '警告').length,
          top: !!(pr && pr.top), got: pr && !pr.top ? pr.got : 0, total: pr && !pr.top ? pr.items.length : 0 };
      });
    },
    staffList() {
      const k = this.sq.trim().toLowerCase();
      const rk = s => this.employeeRanks.findIndex(rank => rank.rank_name === s.rank);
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
      return this.employeeRanks.slice().reverse()
        .map(rank => ({ r: rank.rank_name, n: this.staffAll.filter(s => s.rank === rank.rank_name).length }))
        .filter(x => x.n);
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
    loginEmail(employeeCode) { return window.staffData.loginEmail(employeeCode); },
    route() {
      const h = location.hash.slice(1);
      this.page = ['login', 'portal', 'profile', 'staff', 'staff-edit', 'rules', 'prices'].includes(h) ? h : 'home';
      if (this.page === 'login' && this.user) location.hash = 'portal';
      if (['portal', 'profile', 'staff', 'staff-edit'].includes(this.page) && !this.user) {
        location.hash = 'login';
        return;
      }
      if (this.page !== 'profile') this.viewUser = null;
      if (this.page === 'staff-edit' && !this.canManageStaff) location.hash = this.isManager ? 'staff' : 'portal';
      if (this.page === 'rules' || this.page === 'prices') this.loadPage(this.page);
      if (this.page === 'portal' && this.user && this.hb === 'idle') this.loadHandbook();
      window.scrollTo(0, 0);
    },
    async loadStaffData() {
      this.staffLoading = true;
      this.staffLoadErr = '';
      try {
        const data = await window.staffData.loadUnit('ems');
        this.user = data.user;
        this.staffRecords = data.employees;
        this.employeeRanks = data.ranks;
        this.promotionCriteria = data.criteria;
        this.promotionProgress = data.progress;
        this.vehiclesDb = data.vehicles;
        this.outfitsDb = data.outfits;
        this.outfitSel = Object.fromEntries(data.outfitPreferences.map(preference => {
          const outfit = data.outfits.find(item => item.id === preference.outfit_id);
          const employee = data.employees.find(item => item.profileId === preference.staff_profile_id);
          return employee && outfit ? [employee.id, outfit.outfit_key] : null;
        }).filter(Boolean));
      } catch (e) {
        this.staffLoadErr = e.message || '載入員工資料失敗';
        throw e;
      } finally {
        this.staffLoading = false;
      }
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
    async pickOutfit(o) {
      if (!o.ok || this.viewUser || !this.user) return;
      const current = this.outfitSel[this.user.id];
      const selected = current === o.id ? null : this.outfitsDb.find(item => item.outfit_key === o.id);
      if (current !== o.id && !selected) {
        this.err = '找不到制服資料，請重新載入頁面';
        return;
      }
      try {
        if (selected) {
          const { error } = await window.staffSupabase.from('staff_outfit_preferences').upsert({
            staff_profile_id: this.user.profileId,
            unit_code: 'ems',
            outfit_id: selected.id
          }, { onConflict: 'staff_profile_id' });
          if (error) throw error;
          this.outfitSel = { ...this.outfitSel, [this.user.id]: o.id };
        } else {
          const { error } = await window.staffSupabase.from('staff_outfit_preferences')
            .delete().eq('staff_profile_id', this.user.profileId);
          if (error) throw error;
          const updated = { ...this.outfitSel };
          delete updated[this.user.id];
          this.outfitSel = updated;
        }
      } catch (e) {
        this.err = '更新制服選擇失敗：' + e.message;
      }
    },
    openStaff(id) {
      const u = this.staffRecords.find(x => x.id === id);
      if (!u || !this.isManager) return;
      this.viewUser = u; this.photoErr = false; location.hash = 'profile';
    },
    editStaff(id) {
      if (!this.canManageStaff) return;
      const employee = this.staffRecords.find(item => item.id === id);
      if (!employee) return;
      this.editForm = {
        profileId: employee.profileId, employeeCode: employee.id, name: employee.name,
        rank: employee.rank, gender: employee.gender, hired: employee.hired,
        photo: employee.photo, promotionNote: employee.promotionNote || '', active: employee.active
      };
      this.certDraft = { name: '', date: '', note: '', icon: '' };
      this.historyDraft = { date: '', type: '升遷', text: '' };
      this.editingCertId = '';
      this.editingHistoryId = '';
      this.editErr = '';
      this.editNotice = '';
      location.hash = 'staff-edit';
    },
    newStaff() {
      if (!this.canManageStaff) return;
      this.editForm = { ...EMPTY_EMPLOYEE_FORM(), rank: this.employeeRanks[0] && this.employeeRanks[0].rank_name };
      this.certDraft = { name: '', date: '', note: '', icon: '' };
      this.historyDraft = { date: '', type: '錄取', text: '' };
      this.editingCertId = '';
      this.editingHistoryId = '';
      this.editErr = '';
      this.editNotice = '';
      location.hash = 'staff-edit';
    },
    async saveEmployee() {
      if (!this.canManageStaff) return;
      this.editBusy = true;
      this.editErr = '';
      this.editNotice = '';
      try {
        const saved = await window.staffData.saveProfile('ems', this.editForm.profileId, this.editForm);
        this.editForm.profileId = saved.id;
        this.editForm.employeeCode = saved.employee_code;
        await this.loadStaffData();
        if (!this.canManageStaff) {
          this.cancelEdit();
          return;
        }
        this.editNotice = '員工基本資料已儲存';
      } catch (e) {
        this.editErr = '儲存員工資料失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    editCertificate(cert) {
      this.certDraft = { name: cert.name, date: cert.date || '', note: cert.note || '', icon: cert.icon || '' };
      this.editingCertId = cert.dbId;
      this.editErr = '';
      this.editNotice = '';
    },
    async saveCertificate() {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true;
      this.editErr = '';
      this.editNotice = '';
      try {
        await window.staffData.saveCertification(this.editTarget.profileId, this.certDraft, this.editingCertId);
        await this.loadStaffData();
        this.certDraft = { name: '', date: '', note: '', icon: '' };
        this.editingCertId = '';
        this.editNotice = '證照資料已儲存';
      } catch (e) {
        this.editErr = '儲存證照失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async deleteCertificate(cert) {
      if (!this.canManageStaff || !confirm('確定刪除此證照？')) return;
      this.editBusy = true;
      this.editErr = '';
      try {
        await window.staffData.deleteCertification(cert.dbId);
        await this.loadStaffData();
        if (this.editingCertId === cert.dbId) this.editingCertId = '';
        this.editNotice = '證照已刪除';
      } catch (e) {
        this.editErr = '刪除證照失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    editHistory(entry) {
      this.historyDraft = { date: entry.date, type: entry.type, text: entry.text };
      this.editingHistoryId = entry.dbId;
      this.editErr = '';
      this.editNotice = '';
    },
    async saveHistory() {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true;
      this.editErr = '';
      this.editNotice = '';
      try {
        await window.staffData.saveHistory(this.editTarget.profileId, this.historyDraft, this.editingHistoryId);
        await this.loadStaffData();
        this.historyDraft = { date: '', type: '升遷', text: '' };
        this.editingHistoryId = '';
        this.editNotice = '歷程資料已儲存';
      } catch (e) {
        this.editErr = '儲存歷程失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async deleteHistory(entry) {
      if (!this.canManageStaff || !confirm('確定刪除此歷程紀錄？')) return;
      this.editBusy = true;
      this.editErr = '';
      try {
        await window.staffData.deleteHistory(entry.dbId);
        await this.loadStaffData();
        if (this.editingHistoryId === entry.dbId) this.editingHistoryId = '';
        this.editNotice = '歷程已刪除';
      } catch (e) {
        this.editErr = '刪除歷程失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async togglePromotion(item) {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true;
      this.editErr = '';
      this.editNotice = '';
      try {
        const updated = await window.staffData.savePromotionProgress(
          this.editTarget.profileId, 'ems', item.target_rank, item.criterion_key, !item.completed
        );
        this.promotionProgress = [
          ...this.promotionProgress.filter(progress =>
            !(progress.staff_profile_id === updated.staff_profile_id &&
              progress.target_rank === updated.target_rank &&
              progress.criterion_key === updated.criterion_key)
          ),
          updated
        ];
        await this.loadStaffData();
        this.editNotice = '升遷條件已更新';
      } catch (e) {
        this.editErr = '更新升遷條件失敗：' + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    cancelEdit() {
      this.editErr = '';
      this.editNotice = '';
      location.hash = this.isManager ? 'staff' : 'portal';
    },
    resetCertificateDraft() {
      this.certDraft = { name: '', date: '', note: '', icon: '' };
      this.editingCertId = '';
    },
    resetHistoryDraft() {
      this.historyDraft = { date: '', type: '升遷', text: '' };
      this.editingHistoryId = '';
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
        await window.staffData.signIn(id, this.f.pw);
        await this.loadStaffData();
        this.photoErr = false;
        this.f = { id: '', pw: '' };
        location.hash = 'portal';
      } catch (e) {
        this.err = e.message || '員工編號或密碼錯誤';
        this.shake = true;
        setTimeout(() => this.shake = false, 500);
        try {
          const { data, error } = await window.staffSupabase.auth.getSession();
          if (error) throw error;
          if (data.session && !this.user) {
            const { error: signOutError } = await window.staffSupabase.auth.signOut();
            if (signOutError) this.err += '；登出失敗：' + signOutError.message;
          }
        } catch (sessionError) {
          this.err += '；確認登入狀態失敗：' + sessionError.message;
        }
      } finally {
        this.busy = false;
      }
    },
    async logout() {
      try {
        await window.staffData.signOut();
        this.toolOpen = false; this.toolLoaded = false; this.toolMax = false; this.user = null;
        this.staffRecords = []; this.viewUser = null; location.hash = 'login';
      } catch (e) {
        this.err = '登出失敗：' + e.message;
      }
    },
    onScroll() {
      const y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      this.scrolled = y > 60; this.prog = h > 0 ? Math.min(100, y / h * 100) : 0;
    },
    toggleTool() { this.toolOpen = !this.toolOpen; if (this.toolOpen) this.toolLoaded = true; },
    toTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); },
    select(i) { this.cur = i; this.open = false; window.scrollTo(0, 0); }
  },
  async mounted() {
    window.addEventListener('hashchange', this.route);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && this.toolOpen) this.toolOpen = false; });
    try {
      const session = await window.staffData.getSession();
      if (session.session) {
        try {
          await this.loadStaffData();
        } catch (e) {
          this.err = e.message || '載入員工資料失敗';
          try {
            await window.staffData.signOut();
          } catch (signOutError) {
            this.err += '；登出失敗：' + signOutError.message;
          }
        }
      }
    } catch (e) {
      this.err = '讀取登入狀態失敗：' + e.message;
    }
    this.route();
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
