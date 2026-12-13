// ============================================================
//  資料檔：醫護局職級、首頁部門與公告
//  員工手冊以 HTML 章節維護：請到 handbook/ 資料夾編輯 .html 檔（說明見 handbook/README.md）
// ============================================================

// ---------- 職位（由低到高）----------
window.RANKS = ["救護員", "住院醫師", "主治醫師", "資深主治醫師", "主任", "副院長", "院長"];


// ---------- 升遷條件：依「目標職位」填寫（內容取自員工手冊「職位說明及升職條件」） ----------
// 員工資料裡的 promoDone 填「已達成」的條件 id，個人資料頁就會自動打勾
window.PROMOTIONS = {
  "住院醫師": [
    { id: "stable",  t: "上班時間穩定（日常觀察）" },
    { id: "result",  t: "治療成效（日常觀察）" }
  ],
  "主治醫師": [
    { id: "stable",  t: "上班時間穩定（日常觀察）" },
    { id: "trauma",  t: "大部分外傷及基礎手術處理能力（槍傷、骨折、重度燒燙傷等）" },
    { id: "result",  t: "治療成效（日常觀察）" }
  ],
  "資深主治醫師": [
    { id: "hours",   t: "上班時間穩定：總上班天數達 30 天／60 小時（擇一滿足；空勤執照可折抵 5 天／10 小時）" },
    { id: "special", t: "大部分外傷及特殊手術處理能力（氣血胸、臟器穿刺等）" }
  ],
  "主任": [
    { id: "stable",  t: "上班時間穩定（日常觀察）" },
    { id: "lead",    t: "管理能力／領導才能（日常觀察）" },
    { id: "pick",    t: "院長及副院長親自遴選" }
  ],
  "副院長": [
    { id: "appoint", t: "由院長指派" }
  ],
  "院長": []
};

// ---------- 車輛使用權限 ----------
// 車輛清單來自「EMS list - Vehicle list」。minRank＝最低可使用的職位（高階可用所有低階車輛）。
// ⚠ 目前各車輛的職位門檻是「範例」，請依實際規定修改 minRank。
// 欄位：name 車名、code 代碼（遊戲內生成用）、type 類型、minRank 最低職位（省略＝不限）、
//       cert 需要的證照名稱（省略＝不需證照，員工證照裡要有這個名稱）、note 備註、img 圖片、icon 沒圖時的圖示
window.VEHICLES = [
  { id: "speedo",    type: "救護車", name: "Speedo Ambulance",   code: "HVEMSNSpeedo",   minRank: "救護員",       icon: "🚑", img: "img/vehicles/speedo.jpg" },
  { id: "scout",     type: "公務車", name: "Vapid Scout",        code: "HVSAMSSCOUT",    minRank: "救護員",       icon: "🚙", img: "img/vehicles/scout.jpg",    note: "公務車禁止運送病患，也不得私用" },
  { id: "sandstorm", type: "救護車", name: "Sandstorm Ambulance", code: "HVSANDBULANCE", minRank: "住院醫師",     icon: "🚑", img: "img/vehicles/sandstorm.jpg" },
  { id: "aleutian",  type: "公務車", name: "Vapid Aleutian",     code: "HVSAMSALEUTIAN", minRank: "住院醫師",     icon: "🚙", img: "img/vehicles/aleutian.jpg", note: "公務車禁止運送病患，也不得私用" },
  { id: "alamo",     type: "公務車", name: "Declasse Alamo",     code: "HVSAMSALAMO",    minRank: "主治醫師",     icon: "🚙", img: "img/vehicles/alamo.jpg",    note: "公務車禁止運送病患，也不得私用" },
  { id: "buffalo",   type: "公務車", name: "Buffalo STX",        code: "HVSAMSBUFF4",    minRank: "主治醫師",     icon: "🚗", img: "img/vehicles/buffalo.jpg",  note: "公務車禁止運送病患，也不得私用" },
  { id: "terminus",  type: "公務車", name: "Canis Terminus",     code: "HVSAMSTERMINUS", minRank: "資深主治醫師", icon: "🚙", img: "img/vehicles/terminus.jpg", note: "公務車禁止運送病患，也不得私用" },
  { id: "caracara",  type: "公務車", name: "Vapid Caracara",     code: "HVSAMSCARA",     minRank: "資深主治醫師", icon: "🛻", img: "img/vehicles/caracara.jpg", note: "公務車禁止運送病患，也不得私用" },
  { id: "nagski",    type: "機車",   name: "Nagski Motobike",    code: "HVSAMSNAG",      minRank: "資深主治醫師", icon: "🏍️", img: "img/vehicles/nagski.jpg",  note: "禁止用機車載送倒地的患者" },
  { id: "heli",      type: "直升機", name: "直升機",             code: "HVCONADA",       cert: "空勤執照",         icon: "🚁", img: "img/vehicles/heli.jpg",     note: "需持有空勤執照" }
];

// ---------- 制服背後文字（男女相同，依職位）----------
window.BACK_TEXT = {
  "救護員": "EMERGENCY RESPONDER", "住院醫師": "EMERGENCY RESPONDER",
  "主治醫師": "PARAMEDIC",         "資深主治醫師": "PARAMEDIC",
  "主任": "COMMAND", "副院長": "COMMAND", "院長": "COMMAND"
};

// ---------- 制服搭配細節（滑鼠移到款式上會顯示）----------
// 預設值：每個款式沒有另外寫時，就用這裡的內容。XXX 請換成實際編號／顏色。
// 款式可在自己的資料裡覆寫，例如 jacket: { no: "12", color: "3號色~5號色" }
// 格式：{ no: 編號, color: 顏色（可省略） }，褲子、鞋子直接寫文字
window.OUTFIT_DEFAULTS = {
  jacket: { no: "XXX", color: "XXX色~XXX色" },   // 外套編號
  shirt:  { no: "XXX", color: "7號色" },          // 襯衫編號
  gloves: { no: "XX" },                           // 手套編號
  pants:  "隨意（避開禁忌）",                     // 褲子
  shoes:  "隨意（避開禁忌）"                      // 鞋子
};

// ---------- 制服款式：共 6 款（男、女各一套）----------
// 5 款依職位（基層救護員／住院醫師／資深主治與主治／高層主任／高層院長與副院長）＋ 1 款手術服
// 職位越高可選越多，高階可用所有低階款式：
//   救護員 1 款 → 住院醫師 3 款（含手術服）→ 資深主治／主治 4 款 → 主任 5 款 → 院長／副院長 6 款
// gender：「男」或「女」（男女穿的不一樣，所以各自一筆）；不寫或寫「通用」＝男女都會顯示
// minRank：最低可使用的職位；img：款式圖片（放在 img/outfits/），留空會顯示預設圖示
// 也可以單獨覆寫搭配細節：jacket / shirt / gloves / pants / shoes（沒寫就用上面的 OUTFIT_DEFAULTS）
window.OUTFITS = [
  { id: "l1-m", gender: "男", name: "基層（救護員）", minRank: "救護員", desc: "適用職位：救護員", img: "img/outfits/l1-m.jpg" },
  { id: "l2-m", gender: "男", name: "基層（住院醫師）", minRank: "住院醫師", desc: "適用職位：住院醫師", img: "img/outfits/l2-m.jpg" },
  { id: "scrub-m", gender: "男", name: "手術服", minRank: "住院醫師", desc: "住院醫師（含）以上可選，執行手術時穿著", img: "img/outfits/scrub-m.jpg" },
  { id: "l3-m", gender: "男", name: "基層（資深主治／主治）", minRank: "主治醫師", desc: "適用職位：資深主治醫師、主治醫師", img: "img/outfits/l3-m.jpg" },
  { id: "l4-m", gender: "男", name: "高層（主任）", minRank: "主任", desc: "適用職位：主任", img: "img/outfits/l4-m.jpg" },
  { id: "l5-m", gender: "男", name: "高層（院長／副院長）", minRank: "副院長", desc: "適用職位：院長、副院長", img: "img/outfits/l5-m.jpg" },
  { id: "l1-f", gender: "女", name: "基層（救護員）", minRank: "救護員", desc: "適用職位：救護員", img: "" },
  { id: "l2-f", gender: "女", name: "基層（住院醫師）", minRank: "住院醫師", desc: "適用職位：住院醫師", img: "" },
  { id: "scrub-f", gender: "女", name: "手術服", minRank: "住院醫師", desc: "住院醫師（含）以上可選，執行手術時穿著", img: "" },
  { id: "l3-f", gender: "女", name: "基層（資深主治／主治）", minRank: "主治醫師", desc: "適用職位：資深主治醫師、主治醫師", img: "" },
  { id: "l4-f", gender: "女", name: "高層（主任）", minRank: "主任", desc: "適用職位：主任", img: "" },
  { id: "l5-f", gender: "女", name: "高層（院長／副院長）", minRank: "副院長", desc: "適用職位：院長、副院長", img: "" }
];

// ---------- 歷程紀錄的類型與圖示 ----------
window.EVENT_ICONS = { "錄取": "🎉", "升遷": "⬆️", "證照": "🎓", "嘉獎": "🏅", "警告": "⚠️", "其他": "📌" };



// 招募應徵表單（Google 表單）
window.JOIN_URL = "https://docs.google.com/forms/d/e/1FAIpQLSePYkFm9gZYrxJL3xX9u2oda2bChwkp9vbJXpzsowY4toR15g/viewform?usp=dialog";

// 首頁內容
window.DEPTS = [
  { i: "🚑", n: "緊急醫療處", d: "負責 119 救護派遣與到院前急救。" },
  { i: "🏥", n: "醫院管理處", d: "統籌各醫療院所運作與床位調度。" },
  { i: "💊", n: "藥政處",     d: "管理藥品與醫療器材，確保用藥安全。" },
  { i: "🧪", n: "公共衛生處", d: "疫情監控、疫苗接種與衛教推廣。" }
];
window.NEWS = [
  { d: "2026-02-05", t: "員工手冊已更新（最後修改：2026/02/05），請至員工專區查閱", hot: true },
  { d: "2026-12-03", t: "醫護員招募中，歡迎點選「加入我們」填寫應徵表單" },
  { d: "2026-12-01", t: "冬季流感防治宣導開跑" }
];
