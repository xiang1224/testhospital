# 員工手冊（HTML）

每個章節是一個獨立的 `.html` 檔，網站依 `index.json` 的順序載入，並顯示在側邊目錄。章節 HTML 也可直接在 GitHub Pages 開啟。

## 新增或修改章節
1. 編輯或新增 `.html` 檔，檔名使用英文、數字或 `-`。
2. 在 `<head>` 設定 `manual-title`、`manual-updated` 兩個 meta 欄位。
3. 把檔名加進 `index.json`；陣列順序就是網站目錄順序。
4. 內容放在 `<div id="manual-content">` 裡，使用標準 HTML 標題、段落、清單、表格、圖片和連結。
5. 圖片路徑以 `../img/` 開頭。更新後存檔並推送，網站就會更新。

手冊頁面由網站讀取 HTML 後安全地轉成內容區塊顯示，不會直接執行章節中的腳本。
