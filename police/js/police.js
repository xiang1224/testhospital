const DEPTS = [
  { icon: "🚔", name: "巡邏隊", desc: "（範例）負責市區日常巡邏與治安維護。" },
  { icon: "🕵️", name: "刑事組", desc: "（範例）負責案件偵辦與證據蒐集。" },
  { icon: "🚦", name: "交通隊", desc: "（範例）負責交通管制與事故處理。" }
];
const NEWS = [
  { d: "2026-12-13", t: "警局官方網站籌備中，內容將陸續開放", hot: true }
];
const JOIN_URL = "";
const EMPTY_EMPLOYEE_FORM = () => ({
  profileId: "", employeeCode: "", name: "", rank: "", gender: "", hired: "",
  photo: "", promotionNote: "", active: true
});

const app = Vue.createApp({
  data() {
    return {
      depts: DEPTS, news: NEWS, joinUrl: JOIN_URL, page: "home", user: null, viewUser: null,
      f: { id: "", pw: "" }, err: "", busy: false, shake: false, scrolled: false, prog: 0,
      staffRecords: [], employeeRanks: [], promotionCriteria: [], promotionProgress: [],
      sq: "", rankFilter: "", sortBy: "rank",
      editForm: EMPTY_EMPLOYEE_FORM(), certDraft: { name: "", date: "", note: "", icon: "" },
      historyDraft: { date: "", type: "升遷", text: "" },
      editingCertId: "", editingHistoryId: "", editBusy: false, editErr: "", editNotice: ""
    };
  },
  computed: {
    isManager() { return !!this.user && this.user.canViewAllStaff; },
    canManageStaff() { return !!this.user && this.user.canManageStaffData; },
    pu() { return this.viewUser || this.user; },
    tenure() {
      if (!this.pu || !this.pu.hired) return "—";
      const days = Math.floor((Date.now() - new Date(this.pu.hired + "T00:00:00")) / 864e5);
      return Math.max(days, 0);
    },
    editTarget() {
      return this.staffRecords.find(employee => employee.profileId === this.editForm.profileId) || null;
    },
    nextRank() {
      if (!this.pu) return null;
      const index = this.employeeRanks.findIndex(rank => rank.rank_name === this.pu.rank);
      return index >= 0 ? this.employeeRanks[index + 1] || null : null;
    },
    profilePromotionItems() {
      if (!this.pu || !this.nextRank) return [];
      return this.promotionCriteria.filter(item => item.target_rank === this.nextRank.rank_name)
        .map(item => ({
          ...item,
          completed: this.promotionProgress.some(progress =>
            progress.staff_profile_id === this.pu.profileId &&
            progress.target_rank === item.target_rank &&
            progress.criterion_key === item.criterion_key &&
            progress.completed
          )
        }));
    },
    editPromoItems() {
      if (!this.editForm.profileId) return [];
      const index = this.employeeRanks.findIndex(rank => rank.rank_name === this.editForm.rank);
      const next = index >= 0 ? this.employeeRanks[index + 1] : null;
      if (!next) return [];
      return this.promotionCriteria.filter(item => item.target_rank === next.rank_name)
        .map(item => ({
          ...item,
          completed: this.promotionProgress.some(progress =>
            progress.staff_profile_id === this.editForm.profileId &&
            progress.target_rank === item.target_rank &&
            progress.criterion_key === item.criterion_key &&
            progress.completed
          )
        }));
    },
    staffList() {
      const key = this.sq.trim().toLowerCase();
      const rankIndex = employee => this.employeeRanks.findIndex(rank => rank.rank_name === employee.rank);
      return this.staffRecords
        .filter(employee =>
          (!this.rankFilter || employee.rank === this.rankFilter) &&
          (!key || (employee.name + employee.id).toLowerCase().includes(key))
        )
        .slice()
        .sort((a, b) => {
          if (this.sortBy === "name") return a.name.localeCompare(b.name, "zh-Hant");
          if (this.sortBy === "hired") return String(a.hired || "9999").localeCompare(String(b.hired || "9999"));
          if (this.sortBy === "tenure") return String(a.hired || "9999").localeCompare(String(b.hired || "9999"));
          return rankIndex(b) - rankIndex(a) || a.id.localeCompare(b.id);
        });
    },
    rankCounts() {
      return this.employeeRanks.slice().reverse()
        .map(rank => ({ name: rank.rank_name, count: this.staffRecords.filter(employee => employee.rank === rank.rank_name).length }))
        .filter(rank => rank.count);
    }
  },
  methods: {
    route() {
      const requested = location.hash.slice(1);
      const allowed = ["login", "portal", "profile", "staff", "staff-edit"];
      this.page = allowed.includes(requested) ? requested : "home";
      if (this.page === "login" && this.user) {
        location.hash = "portal";
        return;
      }
      if (["portal", "profile", "staff", "staff-edit"].includes(this.page) && !this.user) {
        location.hash = "login";
        return;
      }
      if (this.page === "staff-edit" && !this.canManageStaff) {
        location.hash = this.isManager ? "staff" : "portal";
        return;
      }
      if (this.page !== "profile") this.viewUser = null;
      window.scrollTo(0, 0);
    },
    goStaff() { location.hash = "staff"; },
    resetCertificateDraft() {
      this.certDraft = { name: "", date: "", note: "", icon: "" };
      this.editingCertId = "";
    },
    resetHistoryDraft() {
      this.historyDraft = { date: "", type: "升遷", text: "" };
      this.editingHistoryId = "";
    },
    async loadStaffData() {
      const data = await window.staffData.loadUnit("police");
      this.user = data.user;
      this.staffRecords = data.employees;
      this.employeeRanks = data.ranks;
      this.promotionCriteria = data.criteria;
      this.promotionProgress = data.progress;
    },
    loginEmail(employeeCode) { return window.staffData.loginEmail(employeeCode); },
    openStaff(employeeCode) {
      const employee = this.staffRecords.find(item => item.id === employeeCode);
      if (!employee || !this.isManager) return;
      this.viewUser = employee;
      location.hash = "profile";
    },
    editStaff(employeeCode) {
      if (!this.canManageStaff) return;
      const employee = this.staffRecords.find(item => item.id === employeeCode);
      if (!employee) return;
      this.editForm = {
        profileId: employee.profileId, employeeCode: employee.id, name: employee.name,
        rank: employee.rank, gender: employee.gender, hired: employee.hired,
        photo: employee.photo, promotionNote: employee.promotionNote || "", active: employee.active
      };
      this.resetChildDrafts();
      location.hash = "staff-edit";
    },
    newStaff() {
      if (!this.canManageStaff) return;
      this.editForm = { ...EMPTY_EMPLOYEE_FORM(), rank: this.employeeRanks[0] && this.employeeRanks[0].rank_name };
      this.resetChildDrafts();
      location.hash = "staff-edit";
    },
    resetChildDrafts() {
      this.certDraft = { name: "", date: "", note: "", icon: "" };
      this.historyDraft = { date: "", type: "升遷", text: "" };
      this.editingCertId = "";
      this.editingHistoryId = "";
      this.editErr = "";
      this.editNotice = "";
    },
    async saveEmployee() {
      if (!this.canManageStaff) return;
      this.editBusy = true; this.editErr = ""; this.editNotice = "";
      try {
        const saved = await window.staffData.saveProfile("police", this.editForm.profileId, this.editForm);
        this.editForm.profileId = saved.id;
        this.editForm.employeeCode = saved.employee_code;
        await this.loadStaffData();
        if (!this.canManageStaff) {
          this.cancelEdit();
          return;
        }
        this.editNotice = "員工基本資料已儲存";
      } catch (e) {
        this.editErr = "儲存員工資料失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    editCertificate(cert) {
      this.certDraft = { name: cert.name, date: cert.date || "", note: cert.note || "", icon: cert.icon || "" };
      this.editingCertId = cert.dbId; this.editErr = ""; this.editNotice = "";
    },
    async saveCertificate() {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true; this.editErr = ""; this.editNotice = "";
      try {
        await window.staffData.saveCertification(this.editTarget.profileId, this.certDraft, this.editingCertId);
        await this.loadStaffData();
        this.certDraft = { name: "", date: "", note: "", icon: "" }; this.editingCertId = "";
        this.editNotice = "證照資料已儲存";
      } catch (e) {
        this.editErr = "儲存證照失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async deleteCertificate(cert) {
      if (!this.canManageStaff || !confirm("確定刪除此證照？")) return;
      this.editBusy = true; this.editErr = "";
      try {
        await window.staffData.deleteCertification(cert.dbId);
        await this.loadStaffData();
        if (this.editingCertId === cert.dbId) this.editingCertId = "";
        this.editNotice = "證照已刪除";
      } catch (e) {
        this.editErr = "刪除證照失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    editHistory(entry) {
      this.historyDraft = { date: entry.date, type: entry.type, text: entry.text };
      this.editingHistoryId = entry.dbId; this.editErr = ""; this.editNotice = "";
    },
    async saveHistory() {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true; this.editErr = ""; this.editNotice = "";
      try {
        await window.staffData.saveHistory(this.editTarget.profileId, this.historyDraft, this.editingHistoryId);
        await this.loadStaffData();
        this.historyDraft = { date: "", type: "升遷", text: "" }; this.editingHistoryId = "";
        this.editNotice = "歷程資料已儲存";
      } catch (e) {
        this.editErr = "儲存歷程失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async deleteHistory(entry) {
      if (!this.canManageStaff || !confirm("確定刪除此歷程紀錄？")) return;
      this.editBusy = true; this.editErr = "";
      try {
        await window.staffData.deleteHistory(entry.dbId);
        await this.loadStaffData();
        if (this.editingHistoryId === entry.dbId) this.editingHistoryId = "";
        this.editNotice = "歷程已刪除";
      } catch (e) {
        this.editErr = "刪除歷程失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    async togglePromotion(item) {
      if (!this.canManageStaff || !this.editTarget) return;
      this.editBusy = true; this.editErr = ""; this.editNotice = "";
      try {
        await window.staffData.savePromotionProgress(
          this.editTarget.profileId, "police", item.target_rank, item.criterion_key, !item.completed
        );
        await this.loadStaffData();
        this.editNotice = "升遷條件已更新";
      } catch (e) {
        this.editErr = "更新升遷條件失敗：" + e.message;
      } finally {
        this.editBusy = false;
      }
    },
    cancelEdit() {
      this.editErr = ""; this.editNotice = "";
      location.hash = this.isManager ? "staff" : "portal";
    },
    async login() {
      this.busy = true; this.err = "";
      try {
        await window.staffData.signIn(this.f.id.trim().toUpperCase(), this.f.pw);
        await this.loadStaffData();
        this.f = { id: "", pw: "" };
        location.hash = "portal";
      } catch (e) {
        this.err = e.message || "員工編號或密碼錯誤";
        this.shake = true;
        setTimeout(() => { this.shake = false; }, 500);
        try {
          const { data, error } = await window.staffSupabase.auth.getSession();
          if (error) throw error;
          if (data.session && !this.user) {
            const { error: signOutError } = await window.staffSupabase.auth.signOut();
            if (signOutError) this.err += "；登出失敗：" + signOutError.message;
          }
        } catch (sessionError) {
          this.err += "；確認登入狀態失敗：" + sessionError.message;
        }
      } finally {
        this.busy = false;
      }
    },
    async logout() {
      try {
        await window.staffData.signOut();
        this.user = null; this.staffRecords = []; this.viewUser = null;
        location.hash = "login";
      } catch (e) {
        this.err = "登出失敗：" + e.message;
      }
    },
    onScroll() {
      const y = window.scrollY, height = document.documentElement.scrollHeight - window.innerHeight;
      this.scrolled = y > 60; this.prog = height > 0 ? Math.min(100, y / height * 100) : 0;
    }
  },
  async mounted() {
    window.addEventListener("hashchange", this.route);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    try {
      const session = await window.staffData.getSession();
      if (session.session) {
        try {
          await this.loadStaffData();
        } catch (e) {
          this.err = e.message || "載入員工資料失敗";
          try {
            await window.staffData.signOut();
          } catch (signOutError) {
            this.err += "；登出失敗：" + signOutError.message;
          }
        }
      }
    } catch (e) {
      this.err = "讀取登入狀態失敗：" + e.message;
    }
    this.route();
    this.onScroll();
  }
});

const io = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
  }), { threshold: 0.12 })
  : null;
app.directive("reveal", {
  mounted(el, binding) {
    el.classList.add("rv");
    if (typeof binding.value === "number") el.style.setProperty("--d", binding.value * 90 + "ms");
    io ? io.observe(el) : el.classList.add("in");
  }
});
app.mount("#app");
