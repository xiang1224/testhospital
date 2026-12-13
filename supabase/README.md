# Supabase 資料庫

## 目前階段

`migrations/20261213010000_initial_schema.sql` 已建立 EMS 與警局共用資料表、索引和 Row Level Security（RLS）政策。網站使用 Supabase publishable key；初始員工資料及 Auth 帳號仍需依下方步驟匯入與綁定。

警局警務系統另需依序套用 `migrations/20261213020000_police_system.sql`、`migrations/20261213030000_police_equipment_images.sql`、`migrations/20261213040000_police_uniform_configuration.sql` 與 `migrations/20261213050000_police_qualifications.sql`。前者新增警務內容分類、警用裝備目錄與員警領用紀錄，並為職級加入可由管理階層編輯的說明；第二份設定僅供已登入警局員工讀取的圖片儲存空間，並為裝備代碼加入自動產生的預設值；第三份為制服資料代碼加入自動產生的預設值；第四份為員工加入部門、槍枝、車輛資格、手機、Discord ID 與入職日欄位，並允許同單位登入員警讀取完整名冊。制服配置支援男女圖片及各部位編號表。裝備分類提供一級、二級、三級武器；管理者可上傳 10 MB 以內的 PNG、JPG、WEBP 或 GIF 圖片。警用車輛也支援直接上傳圖片，不再要求手動輸入代碼、車牌、類型或圖示文字。管理權限仍由資料庫 RLS 驗證；只有高層可編輯員工資料，所有在職登入員警可查看同單位名冊。

此 schema 涵蓋：

- 員工資料、職級與單位管理權限
- 證照、升遷條件與歷程
- 制服、車輛及員工個人制服選擇
- 部門、公告、公開頁面及員工手冊
- 警局員警名冊、職級說明、制服、裝備與領用紀錄、警務文件及搶案規則
- 單位設定（例如招募表單網址）

## 登入帳號

員工密碼由 Supabase Auth 管理；`staff_profiles` 只記錄 Auth 使用者 ID，不存密碼或舊的 SHA-256 測試雜湊。EMS 與警局登入使用以下 Auth email 對應格式：

```text
3 位數員工編號@staff.inizio.invalid
```

例如員工編號 `001` 對應 `001@staff.inizio.invalid`。編號不得包含 PD、MB 等前綴。這是登入用的內部別名，不是可收信地址；管理者需在 Supabase Auth 建立使用者並確認 email，或透過 Auth 重設密碼。不要開放公開註冊，也不要將 `service_role` key 放入網站。

`staff_profiles.auth_user_id` 必須連到該員工的 Supabase Auth 使用者。未連結或停用的員工資料不會授權登入後的資料存取。

## 初始資料與帳號設定

1. 在 Supabase SQL Editor 執行 `seed-initial-data.sql`，匯入 EMS 與警局初始員工及 EMS 現有相關資料。此檔不含密碼或 Auth 憑證，可重複執行而不重複新增相同 ID。
2. 在 Supabase Dashboard 的 Authentication 使用者管理中，為每位員工建立 3 位數編號帳號。Email 使用編號加上 `@staff.inizio.invalid`，並由管理者設定初始密碼。
3. 建立帳號後，在 SQL Editor 執行 [bind-auth-users.sql](/testhospital/supabase/bind-auth-users.sql)，將三位數員工編號對應的 Auth UUID 綁定到員工資料。

4. 確認每位應啟用的員工都有 Auth 使用者，且 `staff_profiles.auth_user_id` 已綁定。未綁定、停用或密碼未設定的帳號不能登入。
5. 不要將 `supabase/` 目錄（尤其 seed SQL）部署到可公開下載的靜態網站；員工資料匯入後，正式網站僅需提供前端檔案、Supabase URL 與 publishable/anon key。

## 員工後台權限

職級的 `can_view_all_staff` 與 `can_manage_staff_data` 是分開設定的：

- 警局：警監（Captain）、副總警監、總警監可查看並編輯員工後台資料；警督及以下不可編輯。
- 醫護局：主任可查看全體員工；只有副院長與院長可編輯員工後台資料。

警局職級按實習警員、一級至三級警員、警長、警督、警監、副總警監、總警監由低至高建立。

## 部署前注意

- `police` 職級權限已依照上述層級建立；建立正式職員帳號時，請確認實際員工的職級資料。
- 初始資料中的測試員工會使用純 3 位數編號；正式使用前請在後台修改為實際員工資料，並為正確編號建立及綁定 Auth 帳號。
- EMS 舊版前端測試密碼不應匯入 Auth；建立正式帳號時請設定新的密碼。
- 網站客戶端只使用 publishable/anon key；資料存取由 RLS 限制。任何管理密鑰只能留在受信任的伺服器端。
