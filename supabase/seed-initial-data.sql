-- Generated from ems/js/data.js. No password hashes or Auth credentials are imported.

begin;

insert into public.staff_profiles (
  id, unit_code, employee_code, full_name, rank_name, gender, hired_on,
  photo_url, promotion_note, active
) values
('8e178010-3789-5b9a-a2e5-b06d7c41c8c1', 'ems', 'MB001', '凱文諾瓦克', '院長', '男', '2025-12-31', null, '', true),
('bc0386e7-cbbb-5a01-aaa9-9f64ca90195f', 'ems', 'MB002', '陳小安', '主治醫師', '女', '2026-01-12', null, '特殊手術（氣血胸、臟器穿刺）建議多跟資深醫師實作。', true),
('1eba9741-242c-583e-ab44-d8ff96fc97bf', 'ems', 'MB003', '張景睿', '副院長', '男', '2025-12-31', null, '', true),
('ae7ddebf-a59c-5de1-ae24-bab64e71c3c9', 'ems', 'MB004', '周沐辰', '資深主治醫師', '男', '2026-01-03', null, '已通過日常觀察，待院長及副院長討論遴選。', true),
('b8c40790-92f8-5724-acb0-570733fe5739', 'ems', 'MB005', '吳雅婷', '主治醫師', '女', '2026-01-05', null, '空勤執照可折抵上班時數；特殊手術（氣血胸、臟器穿刺）能力還需再累積。', true),
('fdd70309-71b2-5212-a3fd-91df9f9dae6f', 'ems', 'MB006', '蔡宗翰', '住院醫師', '男', '2026-01-20', null, '', true),
('13acf9f5-471f-513b-ae9c-a1ff6fc63f30', 'ems', 'MB007', '許佳穎', '救護員', '女', '2026-03-02', null, '', true),
('fbc9ac29-5ddb-5f13-a42a-4f1dd87d03ad', 'ems', 'MB008', '鄭子豪', '救護員', '男', '2026-03-09', null, '先把基礎縫合與止血流程練熟。', true)
on conflict (unit_code, employee_code) do nothing;


insert into public.staff_profiles (
  id, unit_code, employee_code, full_name, rank_name, gender, hired_on,
  photo_url, promotion_note, active
) values
('e33157f6-8bce-56c6-a501-213644731882', 'police', 'PD001', '警局測試帳號', '總警監 Chief of Police', null, null, null, '', true),
('a652aa82-1952-58f5-a1c4-8578c53ed7b7', 'police', 'PD002', '警員測試帳號', '一級警員 Police Officer I', null, null, null, '', true)
on conflict (unit_code, employee_code) do nothing;


insert into public.promotion_criteria (
  id, unit_code, target_rank, criterion_key, description, display_order
) values
('c36a45f4-922c-5519-a415-62e75989ca64', 'ems', '住院醫師', 'stable', '上班時間穩定（日常觀察）', 1),
('eabc5bc8-3efe-5c30-ab2d-e16d30e29acb', 'ems', '住院醫師', 'result', '治療成效（日常觀察）', 2),
('50735245-f691-53ba-a2da-396f9bfb97e1', 'ems', '主治醫師', 'stable', '上班時間穩定（日常觀察）', 1),
('914770e7-c596-5401-aac8-5cbc068a885b', 'ems', '主治醫師', 'trauma', '大部分外傷及基礎手術處理能力（槍傷、骨折、重度燒燙傷等）', 2),
('156b4ff4-7a60-5ac7-ac5e-49be5827a508', 'ems', '主治醫師', 'result', '治療成效（日常觀察）', 3),
('b9074e2c-9c69-5128-a6e1-0de30906ef2a', 'ems', '資深主治醫師', 'hours', '上班時間穩定：總上班天數達 30 天／60 小時（擇一滿足；空勤執照可折抵 5 天／10 小時）', 1),
('33a9d6b7-80d4-5fea-ae47-1358b7268662', 'ems', '資深主治醫師', 'special', '大部分外傷及特殊手術處理能力（氣血胸、臟器穿刺等）', 2),
('101a277b-ca72-5bba-ac6c-f0996e36638e', 'ems', '主任', 'stable', '上班時間穩定（日常觀察）', 1),
('06c1b772-776a-5ecc-adcd-69764632066c', 'ems', '主任', 'lead', '管理能力／領導才能（日常觀察）', 2),
('b03e4759-658c-5256-aca6-682f7c4b1530', 'ems', '主任', 'pick', '院長及副院長親自遴選', 3),
('4634210d-b9a8-542c-a01f-3083ded6547b', 'ems', '副院長', 'appoint', '由院長指派', 1)
on conflict (unit_code, target_rank, criterion_key) do nothing;


insert into public.staff_certifications (id, staff_profile_id, name, acquired_on, note, icon) values
('4aa74e05-9752-529a-a270-37de6a12bac2', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB001'), '空勤執照', '2026-01-10', '直升機駕駛資格', '🚁'),
('09019a96-6f38-54a9-adb1-275c2df56a10', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB001'), '高級心臟救命術 ACLS', '2026-01-15', '', '🫀'),
('19d475de-ed9c-510a-af8a-824377e21737', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB001'), '手術執刀資格', '2026-01-20', '可獨立進行手術', '🩺'),
('34df20f6-46e9-599e-aaaf-d0c86e776716', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), '基礎救命術 BLS', '2026-01-13', '', '❤️'),
('65501bc6-671c-5268-a689-b9bf70e8600f', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), '救護車駕駛資格', '2026-01-14', '', '🚑'),
('987bec2d-3205-5f40-ab3e-7da9f5ed62fe', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB003'), '空勤執照', '2026-01-08', '直升機駕駛資格', '🚁'),
('fbc400ff-447a-5e28-a2d2-90f7ae5e0b31', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB003'), '高級心臟救命術 ACLS', '2026-01-12', '', '🫀'),
('e1b9ebfe-c533-5eec-ac68-f6721bd82dc5', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB003'), '手術執刀資格', '2026-01-18', '可獨立進行手術', '🩺'),
('3a338879-81b3-5a01-a1a7-b62eb86095c7', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '基礎救命術 BLS', '2026-01-05', '', '❤️'),
('ae27218f-4810-57bc-a22d-7498381caf70', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '救護車駕駛資格', '2026-01-06', '', '🚑'),
('f2943a35-d369-57c4-a8c6-fcc4f4425924', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '手術執刀資格', '2026-02-10', '可獨立進行手術', '🩺'),
('ccfeb48c-a57c-5dca-a89a-10a77aeca24d', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '基礎救命術 BLS', '2026-01-06', '', '❤️'),
('ff75af38-75b9-523f-a7fc-8995ee78da44', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '救護車駕駛資格', '2026-01-07', '', '🚑'),
('0f7b8c77-3460-5f79-af31-4a1fd1deecdc', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '空勤執照', '2026-02-20', '直升機駕駛資格', '🚁'),
('148ba612-8d8a-5720-ad04-bbf0c06bcdde', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB006'), '基礎救命術 BLS', '2026-01-21', '', '❤️'),
('e056c6ea-06f4-5dd3-a070-e575f91bacb1', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB006'), '救護車駕駛資格', '2026-01-22', '', '🚑'),
('475304f8-062e-5e61-aab5-0645d7322ece', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB007'), '基礎救命術 BLS', '2026-03-03', '', '❤️')
on conflict (id) do nothing;


insert into public.staff_history (id, staff_profile_id, happened_on, event_type, description) values
('db504de7-ff8f-5f25-a8f6-a814e989cf0b', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB001'), '2026-01-02', '升遷', '升任副院長'),
('7e6784bc-99c5-5d6b-a1a4-47b7de899bfe', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB001'), '2026-01-05', '升遷', '升任院長'),
('90add5b9-7cb7-5756-aa14-27ae50e1a431', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), '2026-01-20', '升遷', '救護員 → 住院醫師'),
('d59b15fd-21fb-598b-ada3-e5bef740a64f', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), '2026-02-01', '嘉獎', '出勤表現優異，獲院長口頭嘉獎'),
('7cb1152e-5c5d-5df3-abea-8d247d9e02d3', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), '2026-02-15', '升遷', '住院醫師 → 主治醫師'),
('fbf7b493-577f-5eee-a3e5-290dc43d449b', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB003'), '2026-01-06', '升遷', '由院長指派，升任副院長'),
('37dc05df-a51c-5ac4-af65-1f296a5d30c2', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB003'), '2026-02-10', '其他', '負責督導全體醫護人員考核'),
('3e2ac82b-4ee3-56ba-a2a7-9b23930ea1c3', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '2026-01-15', '升遷', '救護員 → 住院醫師'),
('94e02b7a-4931-5399-ad1f-39b08b55c63c', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '2026-02-01', '升遷', '住院醫師 → 主治醫師'),
('2a3e2ab7-8d79-5ba6-a358-6303b87c0dee', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '2026-03-01', '升遷', '主治醫師 → 資深主治醫師'),
('4ba3c507-f5eb-5327-aa68-2ba5e101c579', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), '2026-03-15', '嘉獎', '協助調整排班制度，獲副院長嘉獎'),
('6358d7be-f3f2-561f-a246-f609af075f64', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '2026-01-18', '升遷', '救護員 → 住院醫師'),
('cb672f5f-434c-526f-a41a-28c1b83922ee', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '2026-02-14', '升遷', '住院醫師 → 主治醫師'),
('2a462782-1bc9-501b-a3a6-e05ae8c89b0d', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), '2026-02-28', '嘉獎', '大量傷患事件現場調度表現優異'),
('74cbcf20-35e0-5fdb-a0f1-c4ecd8763d13', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB006'), '2026-02-05', '升遷', '救護員 → 住院醫師'),
('db75d314-aab0-5f77-aaa7-dc75caf9c476', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB006'), '2026-02-20', '其他', '擔任新進人員訓練官'),
('7913ff91-d862-5664-aafb-a47b639df986', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB007'), '2026-03-10', '嘉獎', '積極學習，主動協助整理醫療器材'),
('ee5008a5-a0a5-5535-acf8-076976545cdf', (select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB008'), '2026-03-12', '警告', '出勤時未回報無線電狀態，口頭警告一次')
on conflict (id) do nothing;


insert into public.staff_promotion_progress (
  staff_profile_id, unit_code, target_rank, criterion_key, completed, note
) values
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB002'), 'ems', '資深主治醫師', 'hours', true, '特殊手術（氣血胸、臟器穿刺）建議多跟資深醫師實作。'),
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), 'ems', '主任', 'stable', true, '已通過日常觀察，待院長及副院長討論遴選。'),
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB004'), 'ems', '主任', 'lead', true, '已通過日常觀察，待院長及副院長討論遴選。'),
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB005'), 'ems', '資深主治醫師', 'hours', true, '空勤執照可折抵上班時數；特殊手術（氣血胸、臟器穿刺）能力還需再累積。'),
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB006'), 'ems', '主治醫師', 'stable', true, ''),
((select id from public.staff_profiles where unit_code = 'ems' and employee_code = 'MB007'), 'ems', '住院醫師', 'stable', true, '')
on conflict (staff_profile_id, target_rank, criterion_key) do nothing;


insert into public.unit_departments (
  id, unit_code, name, icon, description, display_order, published
) values
('a4317fa8-e771-5af3-a8a3-5571cf1cff6c', 'ems', '緊急醫療處', '🚑', '負責 119 救護派遣與到院前急救。', 1, true),
('a4317fa8-e771-5af3-a8a3-5571cf1cff6c', 'ems', '醫院管理處', '🏥', '統籌各醫療院所運作與床位調度。', 2, true),
('a4317fa8-e771-5af3-a8a3-5571cf1cff6c', 'ems', '藥政處', '💊', '管理藥品與醫療器材，確保用藥安全。', 3, true),
('a4317fa8-e771-5af3-a8a3-5571cf1cff6c', 'ems', '公共衛生處', '🧪', '疫情監控、疫苗接種與衛教推廣。', 4, true)
on conflict (unit_code, name) do nothing;


insert into public.unit_departments (
  id, unit_code, name, icon, description, display_order, published
) values
('d45cb9d4-615a-54e2-aabe-fbe5886f28a3', 'police', '巡邏隊', '🚔', '負責市區日常巡邏與治安維護。', 1, true),
('a1f35598-d6a1-57f4-aa8f-a07aaaae6c12', 'police', '刑事組', '🕵️', '負責案件偵辦與證據蒐集。', 2, true),
('84cf9d56-770a-5195-abc1-a2aca5b98836', 'police', '交通隊', '🚦', '負責交通管制與事故處理。', 3, true)
on conflict (unit_code, name) do nothing;


insert into public.announcements (
  id, unit_code, published_on, title, important, display_order, published
) values
('780a2cf1-9141-59c2-af68-b0d78df77962', 'ems', '2026-02-05', '員工手冊已更新（最後修改：2026/02/05），請至員工專區查閱', true, 1, true),
('fbcf0822-2452-56d5-a134-cc423d1ac6df', 'ems', '2026-12-03', '醫護員招募中，歡迎點選「加入我們」填寫應徵表單', false, 2, true),
('c8b1f54c-ef5f-5a70-a84b-f5319f100d9f', 'ems', '2026-12-01', '冬季流感防治宣導開跑', false, 3, true)
on conflict (id) do nothing;


insert into public.announcements (
  id, unit_code, published_on, title, important, display_order, published
) values
('14be1fe7-da61-55a7-a078-e77f61433c95', 'police', '2026-12-13', '警局官方網站籌備中，內容將陸續開放', true, 1, true)
on conflict (id) do nothing;


insert into public.vehicle_catalog (
  id, unit_code, vehicle_key, name, code, vehicle_type, min_rank,
  required_certification, icon, image_url, note, display_order
) values
('855f1a85-74e0-5b8f-a28d-a897e3cabf2f', 'ems', 'speedo', 'Speedo Ambulance', 'HVEMSNSpeedo', '救護車', '救護員', null, '🚑', 'img/vehicles/speedo.jpg', '', 1),
('52f2b253-8642-5af3-ad20-a26ac973d275', 'ems', 'scout', 'Vapid Scout', 'HVSAMSSCOUT', '公務車', '救護員', null, '🚙', 'img/vehicles/scout.jpg', '公務車禁止運送病患，也不得私用', 2),
('272b4e9d-bc56-5ffc-aacd-65427b64d418', 'ems', 'sandstorm', 'Sandstorm Ambulance', 'HVSANDBULANCE', '救護車', '住院醫師', null, '🚑', 'img/vehicles/sandstorm.jpg', '', 3),
('9ff9d86a-7cd8-5c08-af9c-80c1f77c95a8', 'ems', 'aleutian', 'Vapid Aleutian', 'HVSAMSALEUTIAN', '公務車', '住院醫師', null, '🚙', 'img/vehicles/aleutian.jpg', '公務車禁止運送病患，也不得私用', 4),
('4208236e-2bc7-5e14-a322-69fdfdd5ed8c', 'ems', 'alamo', 'Declasse Alamo', 'HVSAMSALAMO', '公務車', '主治醫師', null, '🚙', 'img/vehicles/alamo.jpg', '公務車禁止運送病患，也不得私用', 5),
('7bb38d55-45b3-5d8d-aa29-d5b208adc833', 'ems', 'buffalo', 'Buffalo STX', 'HVSAMSBUFF4', '公務車', '主治醫師', null, '🚗', 'img/vehicles/buffalo.jpg', '公務車禁止運送病患，也不得私用', 6),
('8bd5b256-270b-523e-aa83-adb0d1821c71', 'ems', 'terminus', 'Canis Terminus', 'HVSAMSTERMINUS', '公務車', '資深主治醫師', null, '🚙', 'img/vehicles/terminus.jpg', '公務車禁止運送病患，也不得私用', 7),
('e2990ce7-da6a-505f-abbf-ee7c9ab77dc3', 'ems', 'caracara', 'Vapid Caracara', 'HVSAMSCARA', '公務車', '資深主治醫師', null, '🛻', 'img/vehicles/caracara.jpg', '公務車禁止運送病患，也不得私用', 8),
('fe72fd51-639c-57a9-abdf-898cc332dc18', 'ems', 'nagski', 'Nagski Motobike', 'HVSAMSNAG', '機車', '資深主治醫師', null, '🏍️', 'img/vehicles/nagski.jpg', '禁止用機車載送倒地的患者', 9),
('cbadc6fd-c89a-5415-a08c-a15782f82de4', 'ems', 'heli', '直升機', 'HVCONADA', '直升機', null, '空勤執照', '🚁', 'img/vehicles/heli.jpg', '需持有空勤執照', 10)
on conflict (unit_code, vehicle_key) do nothing;


insert into public.outfit_catalog (
  id, unit_code, outfit_key, gender, name, min_rank, description, image_url, details, display_order
) values
('dde7eb9f-78cc-5c2e-a876-5e33dd8bef37', 'ems', 'l1-m', '男', '基層（救護員）', '救護員', '適用職位：救護員', 'img/outfits/l1-m.jpg', '{}'::jsonb, 1),
('0e5a392e-3a6e-55a7-aa19-46cec60c4c81', 'ems', 'l2-m', '男', '基層（住院醫師）', '住院醫師', '適用職位：住院醫師', 'img/outfits/l2-m.jpg', '{}'::jsonb, 2),
('3921a803-5897-5c8c-aec4-772c36e1ca51', 'ems', 'scrub-m', '男', '手術服', '住院醫師', '住院醫師（含）以上可選，執行手術時穿著', 'img/outfits/scrub-m.jpg', '{}'::jsonb, 3),
('8977dd1c-ce6a-535a-a44c-2dcdf0288af7', 'ems', 'l3-m', '男', '基層（資深主治／主治）', '主治醫師', '適用職位：資深主治醫師、主治醫師', 'img/outfits/l3-m.jpg', '{}'::jsonb, 4),
('40d13fa0-986b-5c7e-ab31-555e1edc711c', 'ems', 'l4-m', '男', '高層（主任）', '主任', '適用職位：主任', 'img/outfits/l4-m.jpg', '{}'::jsonb, 5),
('4b8231d0-2174-5d02-add9-667cbb411ae5', 'ems', 'l5-m', '男', '高層（院長／副院長）', '副院長', '適用職位：院長、副院長', 'img/outfits/l5-m.jpg', '{}'::jsonb, 6),
('f1fb2582-de3f-50d3-a9e8-8d61c8384dde', 'ems', 'l1-f', '女', '基層（救護員）', '救護員', '適用職位：救護員', null, '{}'::jsonb, 7),
('5487676f-9723-5db8-aeb3-29f5070a0959', 'ems', 'l2-f', '女', '基層（住院醫師）', '住院醫師', '適用職位：住院醫師', null, '{}'::jsonb, 8),
('06b03cca-3f26-55ae-a8cd-a39dff331086', 'ems', 'scrub-f', '女', '手術服', '住院醫師', '住院醫師（含）以上可選，執行手術時穿著', null, '{}'::jsonb, 9),
('0cebbab8-41bf-5f4c-ae97-a314303946b4', 'ems', 'l3-f', '女', '基層（資深主治／主治）', '主治醫師', '適用職位：資深主治醫師、主治醫師', null, '{}'::jsonb, 10),
('75a866fb-abd2-5636-a59a-20b7360f9fe8', 'ems', 'l4-f', '女', '高層（主任）', '主任', '適用職位：主任', null, '{}'::jsonb, 11),
('ea4ff26f-99bc-54a2-a17b-e14aca68c870', 'ems', 'l5-f', '女', '高層（院長／副院長）', '副院長', '適用職位：院長、副院長', null, '{}'::jsonb, 12)
on conflict (unit_code, outfit_key) do nothing;


insert into public.unit_settings (unit_code, setting_key, setting_value)
values ('ems', 'join_url', '"https://docs.google.com/forms/d/e/1FAIpQLSePYkFm9gZYrxJL3xX9u2oda2bChwkp9vbJXpzsowY4toR15g/viewform?usp=dialog"'::jsonb)
on conflict (unit_code, setting_key) do nothing;
insert into public.unit_settings (unit_code, setting_key, setting_value)
values ('ems', 'back_text', '{"救護員":"EMERGENCY RESPONDER","住院醫師":"EMERGENCY RESPONDER","主治醫師":"PARAMEDIC","資深主治醫師":"PARAMEDIC","主任":"COMMAND","副院長":"COMMAND","院長":"COMMAND"}'::jsonb)
on conflict (unit_code, setting_key) do nothing;
insert into public.unit_settings (unit_code, setting_key, setting_value)
values ('ems', 'outfit_defaults', '{"jacket":{"no":"XXX","color":"XXX色~XXX色"},"shirt":{"no":"XXX","color":"7號色"},"gloves":{"no":"XX"},"pants":"隨意（避開禁忌）","shoes":"隨意（避開禁忌）"}'::jsonb)
on conflict (unit_code, setting_key) do nothing;
insert into public.unit_settings (unit_code, setting_key, setting_value)
values ('ems', 'event_icons', '{"錄取":"🎉","升遷":"⬆️","證照":"🎓","嘉獎":"🏅","警告":"⚠️","其他":"📌"}'::jsonb)
on conflict (unit_code, setting_key) do nothing;
insert into public.unit_settings (unit_code, setting_key, setting_value)
values ('police', 'join_url', '""'::jsonb)
on conflict (unit_code, setting_key) do nothing;

commit;
