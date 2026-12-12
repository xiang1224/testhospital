// ============================================================
//  INIZIO 警局官網（基本骨架）：內容都是範例，請依實際情況修改
// ============================================================
const DEPTS = [
  { icon: "🚔", name: "巡邏隊", desc: "（範例）負責市區日常巡邏與治安維護。" },
  { icon: "🕵️", name: "刑事組", desc: "（範例）負責案件偵辦與證據蒐集。" },
  { icon: "🚦", name: "交通隊", desc: "（範例）負責交通管制與事故處理。" }
];
const NEWS = [
  { d: "2026-12-13", t: "警局官方網站籌備中，內容將陸續開放", hot: true }
];
const JOIN_URL = "";   // 警局招募表單網址，填入後「加入我們」按鈕就會啟用
const USERS = [
  { id: "PD001", hash: "e7f19a1e3c01fc09205cb83f0fb738bb6e6e610035f19254e65d70b8f790088f", name: "警局測試帳號", rank: "總警監 Chief of Police" },
  { id: "PD002", hash: "03ec9b915725da8dfa0d40cb2f9f405c01359f9db61d62624dc567c1c5123b7d", name: "警員測試帳號", rank: "一級警員 Police Officer I" }
];
const USER_KEY = "pd_user";
const store = {
  get() { try { return localStorage.getItem(USER_KEY); } catch (e) { return null; } },
  set(id) {
    try {
      if (id) localStorage.setItem(USER_KEY, id);
      else localStorage.removeItem(USER_KEY);
    } catch (e) {}
  }
};

async function sha256(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const publicUser = user => {
  const { hash, ...details } = user;
  return details;
};

const app = Vue.createApp({
  data() {
    return {
      depts: DEPTS, news: NEWS, joinUrl: JOIN_URL, page: "home", user: null,
      f: { id: "", pw: "" }, err: "", busy: false, shake: false, scrolled: false, prog: 0
    };
  },
  methods: {
    route() {
      const requested = location.hash.slice(1);
      if (requested === "login" && this.user) {
        location.hash = "portal";
        return;
      }
      if (requested === "portal" && !this.user) {
        location.hash = "login";
        return;
      }
      this.page = requested === "login" || requested === "portal" ? requested : "home";
      window.scrollTo(0, 0);
    },
    async login() {
      this.busy = true;
      this.err = "";
      try {
        const id = this.f.id.trim().toUpperCase();
        const hash = await sha256(id + ":" + this.f.pw);
        const user = USERS.find(candidate => candidate.id === id && candidate.hash === hash);
        if (!user) {
          this.err = "員工編號或密碼錯誤";
          this.shake = true;
          setTimeout(() => { this.shake = false; }, 500);
        } else {
          this.user = publicUser(user);
          store.set(user.id);
          this.f = { id: "", pw: "" };
          location.hash = "portal";
        }
      } catch (e) {
        this.err = "此環境不支援加密功能，請使用 https 或 localhost 開啟";
      } finally {
        this.busy = false;
      }
    },
    logout() {
      store.set(null);
      this.page = "login";
      this.user = null;
      location.hash = "login";
    },
    onScroll() {
      const y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      this.scrolled = y > 60; this.prog = h > 0 ? Math.min(100, y / h * 100) : 0;
    }
  },
  mounted() {
    const saved = store.get();
    const user = USERS.find(candidate => candidate.id === saved);
    if (user) this.user = publicUser(user);
    window.addEventListener("hashchange", this.route);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.route();
    this.onScroll();
  }
});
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
