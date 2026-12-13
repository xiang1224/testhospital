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
  phone: "", discordId: "", photo: "", photoDisplayUrl: "", promotionNote: "", active: true,
  departmentQualifications: [], weaponQualifications: [], vehicleQualifications: []
});
const SYSTEM_TABS = [
  { id: "overview", icon: "📊", label: "警務總覽" },
  { id: "roster", icon: "👮", label: "員警名冊" },
  { id: "ranks", icon: "🎖️", label: "職級表" },
  { id: "departments", icon: "🏢", label: "部門管理" },
  { id: "uniforms", icon: "👔", label: "制服資料" },
  { id: "equipment", icon: "🛡️", label: "警用裝備清單" },
  { id: "vehicles", icon: "🚔", label: "警用車輛" },
  { id: "handbook", icon: "📖", label: "員工手冊" },
  { id: "documents", icon: "📁", label: "警務文件" },
  { id: "robbery", icon: "🚨", label: "搶案規則" }
];
const UNIFORM_PARTS = [
  { key: "mask", label: "面具" },
  { key: "neck", label: "項鍊" },
  { key: "outerwear", label: "外套" },
  { key: "shirt", label: "襯衫" },
  { key: "armor", label: "防彈衣" },
  { key: "bag", label: "背包" },
  { key: "arms", label: "手臂" },
  { key: "pants", label: "褲子" },
  { key: "shoes", label: "鞋子" },
  { key: "decals", label: "貼花" },
  { key: "hat", label: "帽子" },
  { key: "glasses", label: "眼鏡" },
  { key: "ears", label: "耳朵" },
  { key: "watch", label: "手錶" },
  { key: "bracelet", label: "手鍊" }
];
function parsePoliceContent(body) {
  const blocks = [];
  let table = null;
  for (const raw of String(body || "").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    if (line.startsWith("|")) {
      if (!table) { table = { t: "tbl", rows: [] }; blocks.push(table); }
      const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
      if (!cells.every(cell => /^:?-{2,}:?$/.test(cell))) table.rows.push(cells);
      continue;
    }
    table = null;
    const text = line.trim();
    const ordered = text.match(/^(\d+)\.\s+(.*)$/);
    if (/^-{3,}$/.test(text)) blocks.push({ t: "hr" });
    else if (text.startsWith("> ")) blocks.push({ t: "q", s: text.slice(2) });
    else if (/^!\[[^\]]*\]\([^)]+\)$/.test(text)) blocks.push({ t: "img", s: text });
    else if (text.startsWith("### ")) blocks.push({ t: "h4", s: text.slice(4) });
    else if (text.startsWith("## ")) blocks.push({ t: "h", s: text.slice(3) });
    else if (text.startsWith("# ")) blocks.push({ t: "h", s: text.slice(2) });
    else if (/^\s+[-*] /.test(line)) blocks.push({ t: "li2", s: text.slice(2) });
    else if (/^[-*] /.test(text)) blocks.push({ t: "li", s: text.slice(2) });
    else if (ordered) blocks.push({ t: "ol", n: ordered[1], s: ordered[2] });
    else blocks.push({ t: "p", s: text });
  }
  return blocks;
}

const app = Vue.createApp({
  data() {
    return {
      depts: DEPTS, news: NEWS, joinUrl: JOIN_URL, page: "home", user: null, viewUser: null,
      f: { id: "", pw: "" }, err: "", busy: false, shake: false, scrolled: false, prog: 0,
      staffRecords: [], employeeRanks: [], promotionCriteria: [], promotionProgress: [],
      sq: "", rankFilter: "", sortBy: "rank",
      systemTabs: SYSTEM_TABS, systemTab: "overview", departments: [], outfits: [], vehicles: [],
      equipment: [], assignments: [], staffPages: [],
      systemBusy: false, systemErr: "", systemNotice: "", systemEditorType: "", systemEditingId: "",
      systemDraft: {}, systemImageFile: null, systemImageUrl: "", selectedSystemPage: null,
      selectedUniformId: "", uniformImageFiles: { male: null, female: null },
      uniformImagePaths: { male: "", female: "" },
      staffPhotoFile: null, staffPhotoUrl: "",
      editForm: EMPTY_EMPLOYEE_FORM(), certDraft: { name: "", date: "", note: "", icon: "" },
      historyDraft: { date: "", type: "升遷", text: "" },
      editingCertId: "", editingHistoryId: "", editBusy: false, editErr: "", editNotice: ""
    };
  },
  computed: {
    isManager() { return !!this.user && this.user.canViewAllStaff; },
    canManageStaff() { return !!this.user && this.user.canManageStaffData; },
    departmentQualificationOptions() {
      return this.departments.map(item => ({ value: item.name, label: item.name }));
    },
    weaponQualificationOptions() {
      return this.equipment
        .filter(item => /武器|槍/.test(item.category + item.name))
        .map(item => ({ value: item.name, label: item.name }));
    },
    vehicleQualificationOptions() {
      return this.vehicles.map(item => ({ value: item.id, label: item.name }));
    },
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
    },
    activeStaffCount() { return this.staffRecords.filter(employee => employee.active).length; },
    rankCountsByName() {
      return Object.fromEntries(this.employeeRanks.map(rank => [
        rank.rank_name,
        this.staffRecords.filter(employee => employee.active && employee.rank === rank.rank_name).length
      ]));
    },
    systemTitle() {
      const tab = this.systemTabs.find(item => item.id === this.systemTab);
      return tab ? tab.label : "警務系統";
    },
    isContentTab() { return ["handbook", "documents", "robbery"].includes(this.systemTab); },
    systemContentType() {
      return { handbook: "handbook", documents: "document", robbery: "robbery" }[this.systemTab] || "";
    },
    systemPageBlocks() {
      return this.selectedSystemPage ? parsePoliceContent(this.selectedSystemPage.markdown_body) : [];
    },
    selectedUniform() {
      return this.outfits.find(item => item.id === this.selectedUniformId) || this.outfits[0] || null;
    },
    uniformParts() { return UNIFORM_PARTS; },
    uniformDetailRows() {
      const details = this.selectedUniform && this.selectedUniform.details || {};
      return UNIFORM_PARTS.map(part => ({
        ...part,
        male: details.male && details.male[part.key] != null ? details.male[part.key] : "",
        female: details.female && details.female[part.key] != null ? details.female[part.key] : ""
      }));
    },
    systemRows() {
      const normalized = (items, mapper) => items.map((record, index) => mapper(record, index));
      if (this.systemTab === "departments") return normalized(this.departments, item => ({
        key: item.id, id: item.id, type: "department", title: (item.icon || "🏢") + " " + item.name,
        summary: item.description, status: item.published ? "已發布" : "未發布", record: item
      }));
      if (this.systemTab === "ranks") return normalized(this.employeeRanks, (item, index) => ({
        key: item.rank_name, id: item.rank_name, type: "rank", title: item.rank_name,
        summary: item.description || "尚未設定職級說明", status: "第 " + (index + 1) + " 階", record: item
      }));
      if (this.systemTab === "uniforms") return normalized(this.outfits, item => ({
        key: item.id, id: item.id, type: "uniform", title: item.name,
        summary: [item.gender, item.min_rank, item.description].filter(Boolean).join("｜"),
        status: item.min_rank || "制服", record: item
      }));
      if (this.systemTab === "equipment") return normalized(this.equipment, item => ({
        key: item.id, id: item.id, type: "equipment", title: item.name,
        summary: [item.category, item.description].filter(Boolean).join("｜"),
        status: item.available ? "可領用" : "停用", imageUrl: item.image_display_url || item.image_url, record: item
      }));
      if (this.systemTab === "issued") return normalized(this.assignments, item => {
        const employee = this.staffRecords.find(person => person.profileId === item.staff_profile_id);
        const equipment = this.equipment.find(entry => entry.id === item.equipment_id);
        return {
          key: item.id, id: item.id, type: "assignment",
          title: (employee ? employee.name + "（" + employee.id + "）" : "員警資料不可見") + "｜" + (equipment ? equipment.name : "裝備已刪除"),
          summary: "數量：" + item.quantity + "｜領用日期：" + item.issued_on + (item.note ? "｜" + item.note : ""),
          status: { issued: "已領用", returned: "已歸還", lost: "遺失", repair: "送修" }[item.status] || item.status,
          record: item
        };
      });
      if (this.systemTab === "vehicles") return normalized(this.vehicles, item => ({
        key: item.id, id: item.id, type: "vehicle", title: item.name,
        summary: [item.min_rank, item.note].filter(Boolean).join("｜"),
        status: item.min_rank ? "最低職級：" + item.min_rank : "不限職級",
        imageUrl: item.image_display_url || item.image_url, record: item
      }));
      if (this.isContentTab) return normalized(this.staffPages.filter(page => page.content_type === this.systemContentType), item => ({
        key: item.id, id: item.id, type: "page", title: item.title,
        summary: item.slug + (item.updated_on ? "｜更新：" + item.updated_on : ""),
        status: item.published ? "已發布" : "草稿", record: item
      }));
      return [];
    },
    systemEditorTitle() {
      const titles = {
        department: "部門資料", rank: "職級說明", uniform: "制服資料",
        equipment: "裝備資料", assignment: "員警領用紀錄", vehicle: "警用車輛",
        page: "警務內容"
      };
      return (this.systemEditingId ? "編輯" : "新增") + (titles[this.systemEditorType] || "資料");
    },
    systemEditorFields() {
      const rankOptions = this.employeeRanks.map(rank => ({ value: rank.rank_name, label: rank.rank_name }));
      if (this.systemEditorType === "department") return [
        { key: "name", label: "部門名稱", required: true },
        { key: "icon", label: "圖示／Emoji" },
        { key: "description", label: "部門職責", type: "textarea" },
        { key: "display_order", label: "顯示順序", type: "number" },
        { key: "published", label: "發布給員工", type: "checkbox" }
      ];
      if (this.systemEditorType === "rank") return [
        { key: "rank_name", label: "職級", readonly: true },
        { key: "description", label: "職級說明", type: "textarea" }
      ];
      if (this.systemEditorType === "equipment") return [
        { key: "category", label: "裝備分類", type: "select", required: true, options: [
          { value: "一級武器", label: "一級武器" },
          { value: "二級武器", label: "二級武器" },
          { value: "三級武器", label: "三級武器" }
        ] },
        { key: "name", label: "裝備名稱", required: true },
        { key: "description", label: "用途說明", type: "textarea" },
        { key: "image_url", label: "裝備圖片", type: "file" },
        { key: "display_order", label: "顯示順序", type: "number" },
        { key: "available", label: "可供領用", type: "checkbox" }
      ];
      if (this.systemEditorType === "assignment") return [
        { key: "staff_profile_id", label: "員警", type: "select", required: true, options: this.staffRecords.map(person => ({ value: person.profileId, label: person.name + "（" + person.id + "）" })) },
        { key: "equipment_id", label: "裝備", type: "select", required: true, options: this.equipment.map(item => ({ value: item.id, label: item.name + "（" + item.category + "）" })) },
        { key: "quantity", label: "數量", type: "number", required: true },
        { key: "issued_on", label: "領用日期", type: "date", required: true },
        { key: "status", label: "狀態", type: "select", required: true, options: [{ value: "issued", label: "已領用" }, { value: "returned", label: "已歸還" }, { value: "lost", label: "遺失" }, { value: "repair", label: "送修" }] },
        { key: "note", label: "備註", type: "textarea" }
      ];
      if (this.systemEditorType === "vehicle") return [
        { key: "name", label: "車輛名稱", required: true },
        { key: "min_rank", label: "最低職級", type: "select", options: rankOptions, allowEmpty: true },
        { key: "image_url", label: "車輛圖片", type: "file" },
        { key: "note", label: "使用備註", type: "textarea" },
        { key: "display_order", label: "顯示順序", type: "number" }
      ];
      if (this.systemEditorType === "page") return [
        { key: "slug", label: "資料識別碼（英文）", required: true },
        { key: "title", label: "標題", required: true },
        { key: "markdown_body", label: "內容", type: "textarea", rows: 12 },
        { key: "updated_on", label: "更新日期", type: "date" },
        { key: "display_order", label: "顯示順序", type: "number" },
        { key: "published", label: "發布給員工", type: "checkbox" }
      ];
      return [];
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
      const [data, system] = await Promise.all([
        window.staffData.loadUnit("police"),
        window.staffData.loadPoliceSystem("police")
      ]);
      this.user = data.user;
      this.staffRecords = data.employees;
      this.employeeRanks = data.ranks;
      this.promotionCriteria = data.criteria;
      this.promotionProgress = data.progress;
      this.outfits = data.outfits;
      this.vehicles = data.vehicles;
      this.departments = system.departments;
      this.equipment = system.equipment;
      this.assignments = system.assignments;
      this.staffPages = system.pages;
    },
    switchSystemTab(tab) {
      this.systemTab = tab;
      this.selectedSystemPage = null;
      this.closeSystemEditor();
      this.systemErr = "";
      this.systemNotice = "";
    },
    selectUniform(item) {
      if (!item) return;
      this.closeSystemEditor();
      this.selectedUniformId = item.id;
    },
    contentTypeLabel(type) {
      return { handbook: "員工手冊", document: "警務文件", robbery: "搶案規則" }[type] || type;
    },
    async refreshSystem() {
      this.systemBusy = true;
      this.systemErr = "";
      this.systemNotice = "";
      try {
        await this.loadStaffData();
        this.systemNotice = "警務資料已同步";
      } catch (e) {
        this.systemErr = "同步警務資料失敗：" + e.message;
      } finally {
        this.systemBusy = false;
      }
    },
    newSystemRecord() {
      if (!this.canManageStaff) return;
      const defaults = {
        department: { name: "", icon: "", description: "", display_order: this.departments.length + 1, published: true },
        uniform: { gender: "通用", name: "", min_rank: "", description: "", image_url: "", details: { male: {}, female: {} }, display_order: this.outfits.length + 1 },
        equipment: { category: "一級武器", name: "", description: "", image_url: "", display_order: this.equipment.length + 1, available: true },
        assignment: { staff_profile_id: this.user.profileId, equipment_id: this.equipment[0] && this.equipment[0].id, quantity: 1, issued_on: new Date().toISOString().slice(0, 10), status: "issued", note: "" },
        vehicle: { name: "", min_rank: "", image_url: "", note: "", display_order: this.vehicles.length + 1 },
        page: { slug: this.systemContentType + "-" + Date.now(), title: "", markdown_body: "", updated_on: new Date().toISOString().slice(0, 10), display_order: this.staffPages.length + 1, published: true }
      };
      const type = this.isContentTab ? "page" : this.systemTab === "departments" ? "department" : this.systemTab === "uniforms" ? "uniform" : this.systemTab === "equipment" ? "equipment" : this.systemTab === "issued" ? "assignment" : this.systemTab === "vehicles" ? "vehicle" : "";
      if (!type) return;
      this.systemEditorType = type;
      this.systemEditingId = "";
      this.systemDraft = { ...defaults[type] };
      this.systemImageFile = null;
      this.systemImageUrl = "";
      this.uniformImageFiles = { male: null, female: null };
      this.uniformImagePaths = { male: "", female: "" };
      if (type === "uniform") this.selectedUniformId = "";
      if (type === "page") this.systemDraft.content_type = this.systemContentType;
      this.selectedSystemPage = null;
      this.systemErr = "";
      this.systemNotice = "";
    },
    editSystemRecord(row) {
      if (!this.canManageStaff || !row || !row.record) return;
      const item = row.record;
      this.systemEditorType = row.type;
      this.systemEditingId = row.type === "rank" ? item.rank_name : item.id;
      this.systemDraft = { ...item };
      this.systemImageFile = null;
      this.systemImageUrl = "";
      this.uniformImageFiles = { male: null, female: null };
      this.uniformImagePaths = { male: "", female: "" };
      if (row.type === "uniform") {
        const details = item.details && typeof item.details === "object" && !Array.isArray(item.details) ? item.details : {};
        const legacyImage = item.image_display_url || item.image_url || "";
        this.systemDraft.details = {
          ...details,
          male: { ...(details.male || {}) },
          female: { ...(details.female || {}) },
          male_image_url: details.male_image_url || (item.gender !== "女" ? item.image_url || "" : ""),
          female_image_url: details.female_image_url || (item.gender === "女" ? item.image_url || "" : ""),
          male_image_display_url: details.male_image_display_url || (item.gender !== "女" ? legacyImage : ""),
          female_image_display_url: details.female_image_display_url || (item.gender === "女" ? legacyImage : "")
        };
        this.selectedUniformId = item.id;
      }
      if (row.type === "page") this.systemDraft.content_type = item.content_type;
      this.selectedSystemPage = null;
      this.systemErr = "";
      this.systemNotice = "";
    },
    closeSystemEditor() {
      this.systemEditorType = "";
      this.systemEditingId = "";
      this.systemDraft = {};
      this.systemImageFile = null;
      this.systemImageUrl = "";
      this.uniformImageFiles = { male: null, female: null };
      this.uniformImagePaths = { male: "", female: "" };
    },
    selectSystemImage(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      this.systemImageFile = file;
      event.target.value = "";
      this.systemImageUrl = "";
      this.systemErr = "";
      this.systemNotice = "圖片將在儲存資料時上傳";
    },
    selectUniformImage(event, gender) {
      const file = event.target.files && event.target.files[0];
      if (!file || !["male", "female"].includes(gender)) return;
      this.uniformImageFiles[gender] = file;
      this.uniformImagePaths[gender] = "";
      event.target.value = "";
      this.systemErr = "";
      this.systemNotice = "制服圖片將在儲存資料時上傳";
    },
    selectStaffPhoto(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      this.staffPhotoFile = file;
      this.staffPhotoUrl = "";
      event.target.value = "";
      this.editForm.photoDisplayUrl = URL.createObjectURL(file);
      this.editErr = "";
      this.editNotice = "員工照片將在儲存資料時上傳";
    },
    openSystemPage(page) {
      this.selectedSystemPage = page;
      this.closeSystemEditor();
      this.systemErr = "";
      this.systemNotice = "";
    },
    async saveSystemRecord() {
      if (!this.canManageStaff || !this.systemEditorType) return;
      this.systemBusy = true;
      this.systemErr = "";
      this.systemNotice = "";
      try {
        let saved;
        const type = this.systemEditorType;
        const id = this.systemEditingId || null;
        if (type === "department") saved = await window.staffData.saveDepartment("police", id, this.systemDraft);
        else if (type === "rank") saved = await window.staffData.saveRankDescription("police", this.systemDraft.rank_name, this.systemDraft.description);
        else if (type === "uniform") {
          const details = {
            ...(this.systemDraft.details || {}),
            male: { ...((this.systemDraft.details && this.systemDraft.details.male) || {}) },
            female: { ...((this.systemDraft.details && this.systemDraft.details.female) || {}) }
          };
          for (const gender of ["male", "female"]) {
            const file = this.uniformImageFiles[gender];
            if (file && !this.uniformImagePaths[gender]) {
              this.uniformImagePaths[gender] = await window.staffData.uploadPoliceImage(file, "uniforms");
            }
            if (this.uniformImagePaths[gender]) details[gender + "_image_url"] = this.uniformImagePaths[gender];
          }
          saved = await window.staffData.saveOutfit("police", id, { ...this.systemDraft, details });
        }
        else if (type === "equipment") {
          if (this.systemImageFile && !this.systemImageUrl) {
            this.systemImageUrl = await window.staffData.uploadPoliceImage(this.systemImageFile, "equipment");
          }
          saved = await window.staffData.saveEquipment("police", id, {
            ...this.systemDraft,
            image_url: this.systemImageUrl || this.systemDraft.image_url
          });
        } else if (type === "assignment") saved = await window.staffData.saveEquipmentAssignment("police", id, this.systemDraft);
        else if (type === "vehicle") {
          if (this.systemImageFile && !this.systemImageUrl) {
            this.systemImageUrl = await window.staffData.uploadPoliceImage(this.systemImageFile, "vehicles");
          }
          saved = await window.staffData.saveVehicle("police", id, {
            ...this.systemDraft,
            image_url: this.systemImageUrl || this.systemDraft.image_url
          });
        }
        else if (type === "page") saved = await window.staffData.saveStaffPage("police", id, this.systemDraft);
        else throw new Error("不支援的資料類型");
        await this.loadStaffData();
        if (type === "uniform") this.selectedUniformId = saved.id;
        this.closeSystemEditor();
        if (type === "page" && saved.published) this.selectedSystemPage = this.staffPages.find(page => page.id === saved.id) || null;
        this.systemNotice = "資料已儲存";
      } catch (e) {
        this.systemErr = "儲存資料失敗：" + e.message;
      } finally {
        this.systemBusy = false;
      }
    },
    async deleteSystemRecord(row) {
      if (!this.canManageStaff || !row || !confirm("確定刪除「" + row.title + "」？")) return;
      this.systemBusy = true;
      this.systemErr = "";
      this.systemNotice = "";
      try {
        const item = row.record;
        if (row.type === "department") await window.staffData.deleteDepartment("police", item.id);
        else if (row.type === "uniform") await window.staffData.deleteOutfit("police", item.id);
        else if (row.type === "equipment") await window.staffData.deleteEquipment("police", item.id);
        else if (row.type === "assignment") await window.staffData.deleteEquipmentAssignment("police", item.id);
        else if (row.type === "vehicle") await window.staffData.deleteVehicle("police", item.id);
        else if (row.type === "page") await window.staffData.deleteStaffPage("police", item.id);
        else return;
        await this.loadStaffData();
        this.systemNotice = "資料已刪除";
      } catch (e) {
        this.systemErr = "刪除資料失敗：" + e.message;
      } finally {
        this.systemBusy = false;
      }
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
        phone: employee.phone || "", discordId: employee.discordId || "",
        photo: employee.photo, photoDisplayUrl: employee.photoDisplayUrl || employee.photo,
        promotionNote: employee.promotionNote || "", active: employee.active,
        departmentQualifications: employee.departmentQualifications || [],
        weaponQualifications: employee.weaponQualifications || [],
        vehicleQualifications: employee.vehicleQualifications || []
      };
      this.resetChildDrafts();
      this.staffPhotoFile = null;
      this.staffPhotoUrl = "";
      location.hash = "staff-edit";
    },
    newStaff() {
      if (!this.canManageStaff) return;
      this.editForm = { ...EMPTY_EMPLOYEE_FORM(), rank: this.employeeRanks[0] && this.employeeRanks[0].rank_name };
      this.resetChildDrafts();
      this.staffPhotoFile = null;
      this.staffPhotoUrl = "";
      location.hash = "staff-edit";
    },
    async deleteEmployee(employee) {
      if (!this.canManageStaff || !employee) return;
      if (employee.profileId === this.user.profileId) {
        alert("不能刪除目前登入的管理員帳號");
        return;
      }
      if (!confirm("確定要刪除「" + employee.name + "（" + employee.id + "）」的完整員警資料？此操作無法復原。")) return;
      this.editBusy = true;
      this.systemBusy = true;
      this.editErr = "";
      this.systemErr = "";
      try {
        await window.staffData.deleteProfile("police", employee.profileId);
        await this.loadStaffData();
        this.editNotice = "員警資料已刪除";
        this.systemNotice = "員警資料已刪除";
        if (this.page === "staff-edit") location.hash = "staff";
      } catch (e) {
        this.editErr = "刪除員警資料失敗：" + e.message;
        this.systemErr = "刪除員警資料失敗：" + e.message;
      } finally {
        this.editBusy = false;
        this.systemBusy = false;
      }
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
        if (this.staffPhotoFile && !this.staffPhotoUrl) {
          this.staffPhotoUrl = await window.staffData.uploadPoliceImage(this.staffPhotoFile, "staff");
        }
        const form = {
          ...this.editForm,
          photo: this.staffPhotoUrl || this.editForm.photo
        };
        const saved = await window.staffData.saveProfile("police", this.editForm.profileId, form);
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

app.component("police-rich", {
  props: ["text"],
  computed: {
    parts() {
      const out = [];
      const linkPattern = /^\[([^\]]+)\]\(([^)]+)\)$/;
      const imagePattern = /^!\[([^\]]*)\]\(([^)]+)\)$/;
      const safeHref = value => {
        try {
          const url = new URL(value, location.href);
          return ["http:", "https:", "mailto:"].includes(url.protocol) ? value : "";
        } catch {
          return "";
        }
      };
      String(this.text).split(/(`[^`]+`|!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).forEach(part => {
        if (!part) return;
        let match = part.match(imagePattern);
        if (match) {
          const src = safeHref(match[2]);
          if (src) out.push({ image: src, alt: match[1] });
          else out.push({ text: match[1] });
        } else if ((match = part.match(linkPattern))) {
          const href = safeHref(match[2]);
          out.push(href ? { href, text: match[1] } : { text: match[1] });
        } else if ((match = part.match(/^\*\*([^*]+)\*\*$/))) out.push({ bold: match[1] });
        else if ((match = part.match(/^`([^`]+)`$/))) out.push({ code: match[1] });
        else out.push({ text: part });
      });
      return out;
    }
  },
  template: `<template v-for="(part,index) in parts" :key="index"><img v-if="part.image" :src="part.image" :alt="part.alt" loading="lazy"><a v-else-if="part.href" :href="part.href" target="_blank" rel="noopener">{{part.text}}</a><b v-else-if="part.bold">{{part.bold}}</b><code v-else-if="part.code">{{part.code}}</code><template v-else>{{part.text}}</template></template>`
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
