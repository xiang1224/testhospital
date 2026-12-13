# 城市規章與世界觀（HTML）

每篇規章是一個獨立的 `.html` 檔，網站依 `index.json` 的順序載入，並依檔案中的分類顯示。HTML 文件也可直接透過 GitHub Pages 開啟。

## 新增或修改規章
1. 編輯或新增 `docs/` 裡的 `.html` 檔，檔名使用英文、數字或 `-`。
2. 在 `<head>` 設定 `manual-title`、`manual-category`，有更新日期時一併設定 `manual-updated`。
3. 把檔名加進 `docs/index.json`，陣列順序就是網站目錄順序。
4. 內容放在 `<div id="doc-content">` 裡，使用標準 HTML 標題、段落、清單與提醒框。
5. 分類名稱必須和 `js/city.js` 的 `CATS` 名稱完全一致。

網站讀取 HTML 後會轉成內容區塊呈現，不會直接執行章節中的腳本。
