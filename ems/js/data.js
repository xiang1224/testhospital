// ============================================================
//  資料檔：員工名單、首頁部門與公告
//  員工手冊已改為 Markdown：請到 handbook/ 資料夾編輯 .md 檔（說明見 handbook/README.md）
// ============================================================

// 密碼不直接寫明碼，而是 SHA-256 雜湊，算法：sha256( 員工編號大寫 + ":" + 密碼 )
// 產生新帳號雜湊：終端機執行  printf 'MB003:密碼' | sha256sum
// ---------- 職位（由低到高）----------
window.RANKS = ["救護員", "住院醫師", "主治醫師", "資深主治醫師", "主任", "副院長", "院長"];

// ---------- 高層（可看「員工總覽」頁）----------
window.MANAGER_RANKS = ["院長", "副院長", "主任"];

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

// ---------- 員工名單 ----------
// 密碼雜湊：sha256( 員工編號大寫 + ":" + 密碼 )，產生方式：printf 'MB003:密碼' | sha256sum
// 「錄取」與「證照」會自動出現在歷程紀錄；history 只需要填 升遷／嘉獎／警告／其他
window.USERS = [
  {
    id: "MB001", hash: "431b3e2a8a634ec0bc220e7907f67ed977d030414cd46dd8a97183572fc4cb9c",
    name: "凱文諾瓦克", rank: "院長",
    gender: "男",   // 角色性別：男 / 女（決定「我的制服」預設顯示男款或女款）
    hired: "2025-12-31",
    photo: "",
    certs: [
      { name: "空勤執照", date: "2026-01-10", note: "直升機駕駛資格", icon: "🚁" },
      { name: "高級心臟救命術 ACLS", date: "2026-01-15", icon: "🫀" },
      { name: "手術執刀資格", date: "2026-01-20", note: "可獨立進行手術", icon: "🩺" }
    ],
    promoDone: [],
    promoNote: "",
    history: [
      { date: "2026-01-02", type: "升遷", text: "升任副院長" },
      { date: "2026-01-05", type: "升遷", text: "升任院長" }
    ]
  },
  {
    id: "MB002", hash: "8ebaf13bf2b33d4788c210e9e95b4c36a5cc1b744beae6993e6e814b7b41e134",
    name: "陳小安", rank: "主治醫師",
    gender: "女",
    hired: "2026-01-12",
    photo: "",
    certs: [
      { name: "基礎救命術 BLS", date: "2026-01-13", icon: "❤️" },
      { name: "救護車駕駛資格", date: "2026-01-14", icon: "🚑" }
    ],
    promoDone: ["hours"],
    promoNote: "特殊手術（氣血胸、臟器穿刺）建議多跟資深醫師實作。",
    history: [
      { date: "2026-01-20", type: "升遷", text: "救護員 → 住院醫師" },
      { date: "2026-02-01", type: "嘉獎", text: "出勤表現優異，獲院長口頭嘉獎" },
      { date: "2026-02-15", type: "升遷", text: "住院醫師 → 主治醫師" }
    ]
  },
  {
    id: "MB003", hash: "5ec304644ea4cede7753234ae38aa64bea383164f9e3fe195932ff7f35b5593f",
    name: "張景睿", rank: "副院長",
    gender: "男",
    hired: "2025-12-31",
    photo: "",
    certs: [
      { name: "空勤執照", date: "2026-01-08", note: "直升機駕駛資格", icon: "🚁" },
      { name: "高級心臟救命術 ACLS", date: "2026-01-12", icon: "🫀" },
      { name: "手術執刀資格", date: "2026-01-18", note: "可獨立進行手術", icon: "🩺" }
    ],
    promoDone: [],
    promoNote: "",
    history: [
      { date: "2026-01-06", type: "升遷", text: "由院長指派，升任副院長" },
      { date: "2026-02-10", type: "其他", text: "負責督導全體醫護人員考核" }
    ]
  },
  {
    id: "MB004", hash: "21fcb9e975d9dbded86a246ca3319d86d26ba152be957470ac6937d8e2d18efe",
    name: "周沐辰", rank: "資深主治醫師",
    gender: "男",
    hired: "2026-01-03",
    photo: "",
    certs: [
      { name: "基礎救命術 BLS", date: "2026-01-05", icon: "❤️" },
      { name: "救護車駕駛資格", date: "2026-01-06", icon: "🚑" },
      { name: "手術執刀資格", date: "2026-02-10", note: "可獨立進行手術", icon: "🩺" }
    ],
    promoDone: ["stable", "lead"],
    promoNote: "已通過日常觀察，待院長及副院長討論遴選。",
    history: [
      { date: "2026-01-15", type: "升遷", text: "救護員 → 住院醫師" },
      { date: "2026-02-01", type: "升遷", text: "住院醫師 → 主治醫師" },
      { date: "2026-03-01", type: "升遷", text: "主治醫師 → 資深主治醫師" },
      { date: "2026-03-15", type: "嘉獎", text: "協助調整排班制度，獲副院長嘉獎" }
    ]
  },
  {
    id: "MB005", hash: "73fae6cce2b98ab3ec3c79b719dd3c343fe24c21a6baadea0ec8d4441cbf306c",
    name: "吳雅婷", rank: "主治醫師",
    gender: "女",
    hired: "2026-01-05",
    photo: "",
    certs: [
      { name: "基礎救命術 BLS", date: "2026-01-06", icon: "❤️" },
      { name: "救護車駕駛資格", date: "2026-01-07", icon: "🚑" },
      { name: "空勤執照", date: "2026-02-20", note: "直升機駕駛資格", icon: "🚁" }
    ],
    promoDone: ["hours"],
    promoNote: "空勤執照可折抵上班時數；特殊手術（氣血胸、臟器穿刺）能力還需再累積。",
    history: [
      { date: "2026-01-18", type: "升遷", text: "救護員 → 住院醫師" },
      { date: "2026-02-14", type: "升遷", text: "住院醫師 → 主治醫師" },
      { date: "2026-02-28", type: "嘉獎", text: "大量傷患事件現場調度表現優異" }
    ]
  },
  {
    id: "MB006", hash: "70c09706c275fea57c43151993fae92a38656ba59d6e442fde12633a098d74f9",
    name: "蔡宗翰", rank: "住院醫師",
    gender: "男",
    hired: "2026-01-20",
    photo: "",
    certs: [
      { name: "基礎救命術 BLS", date: "2026-01-21", icon: "❤️" },
      { name: "救護車駕駛資格", date: "2026-01-22", icon: "🚑" }
    ],
    promoDone: ["stable"],
    promoNote: "",
    history: [
      { date: "2026-02-05", type: "升遷", text: "救護員 → 住院醫師" },
      { date: "2026-02-20", type: "其他", text: "擔任新進人員訓練官" }
    ]
  },
  {
    id: "MB007", hash: "4c33631f89484ba4961263532ff98233d3b906944512c1ae89031057ae67aaf0",
    name: "許佳穎", rank: "救護員",
    gender: "女",
    hired: "2026-03-02",
    photo: "",
    certs: [
      { name: "基礎救命術 BLS", date: "2026-03-03", icon: "❤️" }
    ],
    promoDone: ["stable"],
    promoNote: "",
    history: [
      { date: "2026-03-10", type: "嘉獎", text: "積極學習，主動協助整理醫療器材" }
    ]
  },
  {
    id: "MB008", hash: "6c18ba8a4c36a9b4cad0c043a0b9e13dd8e90f2cfc699f0e0efa451da78cdc94",
    name: "鄭子豪", rank: "救護員",
    gender: "男",
    hired: "2026-03-09",
    photo: "",
    certs: [],
    promoDone: [],
    promoNote: "先把基礎縫合與止血流程練熟。",
    history: [
      { date: "2026-03-12", type: "警告", text: "出勤時未回報無線電狀態，口頭警告一次" }
    ]
  }
];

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
