# Supabase 資料庫

## 目前階段

`migrations/20261213010000_initial_schema.sql` 建立 EMS 與警局共用資料表、索引和 Row Level Security（RLS）政策。現在尚未建立 Supabase 專案，因此網站尚未連線，現有 Markdown 與 JavaScript 資料也尚未匯入。

此 schema 涵蓋：

- 員工資料、職級與單位管理權限
- 證照、升遷條件與歷程
- 制服、車輛及員工個人制服選擇
- 部門、公告、公開頁面及員工手冊
- 單位設定（例如招募表單網址）

## 登入帳號

員工密碼由 Supabase Auth 管理；`staff_profiles` 只記錄 Auth 使用者 ID，不存密碼或舊的 SHA-256 測試雜湊。員工編號登入預定使用以下 Auth email 對應格式：

```text
員工編號小寫@staff.inizio.invalid
```

例如 `MB001` 對應 `mb001@staff.inizio.invalid`。這是登入用的內部別名，不是可收信地址；建立 Auth 使用者時需停用 email confirmation，並由管理者透過 Supabase Auth 建立或重設密碼。不要開放公開註冊，也不要將 `service_role` key 放入網站。

`staff_profiles.auth_user_id` 必須連到該員工的 Supabase Auth 使用者。未連結或停用的員工資料不會授權登入後的資料存取。

## 員工後台權限

職級的 `can_view_all_staff` 與 `can_manage_staff_data` 是分開設定的：

- 警局：警監（Captain）、副總警監、總警監可查看並編輯員工後台資料；警督及以下不可編輯。
- 醫護局：主任可查看全體員工；只有副院長與院長可編輯員工後台資料。

警局職級按實習警員、一級至三級警員、警長、警督、警監、副總警監、總警監由低至高建立。

## 部署前注意

- `police` 職級權限已依照上述層級建立；建立正式職員帳號時，請確認實際員工的職級資料。
- EMS 的現有員工密碼雜湊是前端測試資料，不應匯入 Auth；建立正式帳號時請重新設定密碼。
- 請先建立 Supabase 專案，再於 SQL Editor 執行 migration。下一階段需匯入現有資料、建立 Auth 使用者並將其 ID 綁定員工資料，最後才設定前端 Project URL 與 publishable/anon key。
- 網站客戶端只使用 publishable/anon key；資料存取由 RLS 限制。任何管理密鑰只能留在受信任的伺服器端。
