(() => {
  const config = window.SUPABASE_CONFIG;
  if (!config || !window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("Supabase SDK 或專案設定未載入");
  }

  const client = window.supabase.createClient(config.url, config.publishableKey);
  window.staffSupabase = client;

  const unwrap = result => {
    if (result.error) throw result.error;
    return result.data;
  };
  const optionalText = value => String(value || "").trim() || null;
  const saveUnitRow = async (table, id, values) => {
    const query = client.from(table)
      .upsert({ ...values, ...(id ? { id } : {}) })
      .select("*")
      .single();
    return unwrap(await query);
  };
  const deleteUnitRow = async (table, unitCode, id) => {
    const rows = unwrap(await client.from(table).delete().eq("unit_code", unitCode).eq("id", id).select("id"));
    if (!rows.length) throw new Error("資料不存在或沒有管理權限");
  };
  const resolvePoliceImageUrl = async imageUrl => {
    if (!imageUrl || /^https?:\/\//i.test(imageUrl) || !/^(equipment|uniforms|vehicles|staff)\//.test(imageUrl)) return imageUrl || "";
    const signed = unwrap(await client.storage.from("police-equipment").createSignedUrl(imageUrl, 3600));
    return signed.signedUrl;
  };
  const normalizeEmployeeCode = employeeCode => {
    const code = String(employeeCode || "").trim();
    if (!/^\d{3}$/.test(code)) throw new Error("員工編號必須是 3 位數字，例如 001");
    return code;
  };
  const loginEmail = employeeCode => normalizeEmployeeCode(employeeCode) + "@staff.inizio.invalid";
  const rankPermissions = (ranks, profile) =>
    ranks.find(rank => rank.rank_name === profile.rank_name) || {};

  window.staffData = {
    client,
    loginEmail,
    async signIn(employeeCode, password) {
      return unwrap(await client.auth.signInWithPassword({
        email: loginEmail(employeeCode),
        password
      }));
    },
    async signOut() {
      unwrap(await client.auth.signOut());
    },
    async getSession() {
      return unwrap(await client.auth.getSession());
    },
    async loadUnit(unitCode) {
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("請先登入員工帳號");

      const profiles = unwrap(await client.from("staff_profiles")
        .select("*")
        .eq("unit_code", unitCode)
        .order("employee_code"));
      const ranks = unwrap(await client.from("unit_ranks")
        .select("*")
        .eq("unit_code", unitCode)
        .order("sort_order"));
      const own = profiles.find(profile => profile.auth_user_id === authData.user.id);
      if (!own) throw new Error("此登入帳號尚未綁定本單位員工資料，請聯絡管理員");
      if (!own.active) throw new Error("此員工帳號已停用，請聯絡管理員");

      const profileIds = profiles.map(profile => profile.id);
      const fetchChildren = async table => {
        if (!profileIds.length) return [];
        return unwrap(await client.from(table).select("*").in("staff_profile_id", profileIds));
      };
      const [certifications, history, progress, criteria, vehicles, outfits, outfitPreferences] = await Promise.all([
        fetchChildren("staff_certifications"),
        fetchChildren("staff_history"),
        fetchChildren("staff_promotion_progress"),
        client.from("promotion_criteria").select("*").eq("unit_code", unitCode).order("display_order").then(unwrap),
        client.from("vehicle_catalog").select("*").eq("unit_code", unitCode).order("display_order").then(unwrap),
        client.from("outfit_catalog").select("*").eq("unit_code", unitCode).order("display_order").then(unwrap),
        client.from("staff_outfit_preferences").select("*").eq("unit_code", unitCode).then(unwrap)
      ]);
      const outfitsWithImages = await Promise.all(outfits.map(async outfit => {
        const details = outfit.details && typeof outfit.details === "object" ? outfit.details : {};
        return {
          ...outfit,
          image_display_url: await resolvePoliceImageUrl(outfit.image_url),
          details: {
            ...details,
            male_image_display_url: await resolvePoliceImageUrl(details.male_image_url),
            female_image_display_url: await resolvePoliceImageUrl(details.female_image_url)
          }
        };
      }));
      const vehiclesWithImages = await Promise.all(vehicles.map(async vehicle => ({
        ...vehicle,
        image_display_url: await resolvePoliceImageUrl(vehicle.image_url)
      })));

      const employees = await Promise.all(profiles.map(async profile => {
        const permissions = rankPermissions(ranks, profile);
        const certs = certifications
          .filter(item => item.staff_profile_id === profile.id)
          .map(item => ({ dbId: item.id, name: item.name, date: item.acquired_on, note: item.note, icon: item.icon }));
        const events = history
          .filter(item => item.staff_profile_id === profile.id)
          .map(item => ({ dbId: item.id, date: item.happened_on, type: item.event_type, text: item.description }));
        const currentRankIndex = ranks.findIndex(rank => rank.rank_name === profile.rank_name);
        const nextRank = ranks[currentRankIndex + 1];
        const promoDone = progress
          .filter(item => item.staff_profile_id === profile.id && nextRank && item.target_rank === nextRank.rank_name && item.completed)
          .map(item => item.criterion_key);
        return {
          profileId: profile.id,
          id: profile.employee_code,
          name: profile.full_name,
          rank: profile.rank_name,
          gender: profile.gender || "",
          hired: profile.hired_on || "",
          phone: profile.phone || "",
          discordId: profile.discord_id || "",
          photo: profile.photo_url || "",
          photoDisplayUrl: await resolvePoliceImageUrl(profile.photo_url),
          promotionNote: profile.promotion_note || "",
          promoNote: profile.promotion_note || "",
          departmentQualifications: Array.isArray(profile.department_qualifications) ? profile.department_qualifications : [],
          weaponQualifications: Array.isArray(profile.weapon_qualifications) ? profile.weapon_qualifications : [],
          vehicleQualifications: Array.isArray(profile.vehicle_qualifications) ? profile.vehicle_qualifications : [],
          promoDone,
          certs,
          history: events,
          active: profile.active,
          canViewAllStaff: !!permissions.can_view_all_staff,
          canManageStaffData: !!permissions.can_manage_staff_data,
          unitCode: profile.unit_code
        };
      }));

      return {
        user: employees.find(employee => employee.id === own.employee_code),
        employees,
        ranks,
        certifications,
        history,
        progress,
        criteria,
        vehicles: vehiclesWithImages,
        outfits: outfitsWithImages,
        outfitPreferences
      };
    },
    async saveProfile(unitCode, profileId, form) {
      const values = {
        unit_code: unitCode,
        employee_code: normalizeEmployeeCode(form.employeeCode),
        full_name: form.name.trim(),
        rank_name: form.rank,
        gender: form.gender || null,
        hired_on: form.hired || null,
        phone: form.phone.trim(),
        discord_id: form.discordId.trim(),
        photo_url: form.photo.trim() || null,
        promotion_note: form.promotionNote.trim(),
        department_qualifications: Array.isArray(form.departmentQualifications) ? form.departmentQualifications : [],
        weapon_qualifications: Array.isArray(form.weaponQualifications) ? form.weaponQualifications : [],
        vehicle_qualifications: Array.isArray(form.vehicleQualifications) ? form.vehicleQualifications : [],
        active: !!form.active
      };
      const query = profileId
        ? client.from("staff_profiles").update(values).eq("id", profileId)
        : client.from("staff_profiles").insert(values);
      return unwrap(await query.select("*").single());
    },
    async deleteProfile(unitCode, profileId) {
      const rows = unwrap(await client.from("staff_profiles")
        .delete()
        .eq("unit_code", unitCode)
        .eq("id", profileId)
        .select("id"));
      if (!rows.length) throw new Error("員工資料不存在或沒有管理權限");
    },
    async saveCertification(profileId, form, dbId) {
      const values = {
        staff_profile_id: profileId,
        name: form.name.trim(),
        acquired_on: form.date || null,
        note: form.note.trim(),
        icon: form.icon.trim() || null
      };
      const query = dbId
        ? client.from("staff_certifications").update(values).eq("id", dbId)
        : client.from("staff_certifications").insert(values);
      return unwrap(await query.select("*").single());
    },
    async deleteCertification(dbId) {
      unwrap(await client.from("staff_certifications").delete().eq("id", dbId));
    },
    async saveHistory(profileId, form, dbId) {
      const values = {
        staff_profile_id: profileId,
        happened_on: form.date,
        event_type: form.type.trim(),
        description: form.text.trim()
      };
      const query = dbId
        ? client.from("staff_history").update(values).eq("id", dbId)
        : client.from("staff_history").insert(values);
      return unwrap(await query.select("*").single());
    },
    async deleteHistory(dbId) {
      unwrap(await client.from("staff_history").delete().eq("id", dbId));
    },
    async savePromotionProgress(profileId, unitCode, targetRank, criterionKey, completed) {
      return unwrap(await client.from("staff_promotion_progress").upsert({
        staff_profile_id: profileId,
        unit_code: unitCode,
        target_rank: targetRank,
        criterion_key: criterionKey,
        completed
      }, { onConflict: "staff_profile_id,target_rank,criterion_key" }).select("*").single());
    },
    async loadPoliceSystem(unitCode) {
      const [departments, equipment, assignments, pages] = await Promise.all([
        client.from("unit_departments").select("*").eq("unit_code", unitCode).order("display_order").then(unwrap),
        client.from("unit_equipment").select("*").eq("unit_code", unitCode).order("display_order").then(unwrap),
        client.from("staff_equipment_assignments").select("*").eq("unit_code", unitCode).order("issued_on", { ascending: false }).then(unwrap),
        client.from("content_pages").select("*").eq("unit_code", unitCode).eq("audience", "staff").order("content_type").order("display_order").then(unwrap)
      ]);
      const equipmentWithImages = await Promise.all(equipment.map(async item => ({
        ...item,
        image_display_url: await resolvePoliceImageUrl(item.image_url)
      })));
      return { departments, equipment: equipmentWithImages, assignments, pages };
    },
    async saveRankDescription(unitCode, rankName, description) {
      return unwrap(await client.from("unit_ranks").update({ description })
        .eq("unit_code", unitCode).eq("rank_name", rankName).select("*").single());
    },
    async saveDepartment(unitCode, id, form) {
      return saveUnitRow("unit_departments", id, {
        unit_code: unitCode,
        name: form.name.trim(),
        icon: optionalText(form.icon),
        description: form.description.trim(),
        display_order: Number(form.display_order) || 0,
        published: !!form.published
      });
    },
    async deleteDepartment(unitCode, id) {
      return deleteUnitRow("unit_departments", unitCode, id);
    },
    async saveOutfit(unitCode, id, form) {
      let details;
      try {
        details = typeof form.details === "string" ? JSON.parse(form.details || "{}") : form.details;
      } catch {
        throw new Error("制服細節必須是有效的 JSON 格式");
      }
      if (!details || Array.isArray(details) || typeof details !== "object") {
        throw new Error("制服細節必須是 JSON 物件");
      }
      details = { ...details };
      delete details.male_image_display_url;
      delete details.female_image_display_url;
      const values = {
        unit_code: unitCode,
        gender: form.gender || null,
        name: form.name.trim(),
        min_rank: form.min_rank || null,
        description: form.description.trim(),
        image_url: optionalText(form.image_url),
        details,
        display_order: Number(form.display_order) || 0
      };
      const query = id
        ? client.from("outfit_catalog").update(values).eq("unit_code", unitCode).eq("id", id)
        : client.from("outfit_catalog").insert(values);
      return unwrap(await query.select("*").single());
    },
    async deleteOutfit(unitCode, id) {
      return deleteUnitRow("outfit_catalog", unitCode, id);
    },
    async saveVehicle(unitCode, id, form) {
      return saveUnitRow("vehicle_catalog", id, {
        unit_code: unitCode,
        name: form.name.trim(),
        min_rank: form.min_rank || null,
        image_url: optionalText(form.image_url),
        note: form.note.trim(),
        display_order: Number(form.display_order) || 0
      });
    },
    async deleteVehicle(unitCode, id) {
      return deleteUnitRow("vehicle_catalog", unitCode, id);
    },
    async saveEquipment(unitCode, id, form) {
      const values = {
        unit_code: unitCode,
        category: form.category.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        image_url: optionalText(form.image_url),
        display_order: Number(form.display_order) || 0,
        available: !!form.available
      };
      const query = id
        ? client.from("unit_equipment").update(values).eq("unit_code", unitCode).eq("id", id)
        : client.from("unit_equipment").insert(values);
      return unwrap(await query.select("*").single());
    },
    async uploadPoliceImage(file, folder) {
      const extensions = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif"
      };
      if (!file || !extensions[file.type]) {
        throw new Error("請選擇 PNG、JPG、WEBP 或 GIF 圖片");
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("圖片不可超過 10 MB");
      }
      if (!["equipment", "uniforms", "vehicles", "staff"].includes(folder)) {
        throw new Error("不支援的警局圖片類型");
      }
      const id = window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
      const path = folder + "/" + id + "." + extensions[file.type];
      unwrap(await client.storage.from("police-equipment").upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false
      }));
      return path;
    },
    async deleteEquipment(unitCode, id) {
      return deleteUnitRow("unit_equipment", unitCode, id);
    },
    async saveEquipmentAssignment(unitCode, id, form) {
      const values = {
        unit_code: unitCode,
        staff_profile_id: form.staff_profile_id,
        equipment_id: form.equipment_id,
        quantity: Number(form.quantity) || 1,
        issued_on: form.issued_on,
        status: form.status,
        note: form.note.trim()
      };
      const query = id
        ? client.from("staff_equipment_assignments").update(values).eq("id", id)
        : client.from("staff_equipment_assignments").insert(values);
      return unwrap(await query.select("*").single());
    },
    async deleteEquipmentAssignment(unitCode, id) {
      return deleteUnitRow("staff_equipment_assignments", unitCode, id);
    },
    async saveStaffPage(unitCode, id, form) {
      return saveUnitRow("content_pages", id, {
        unit_code: unitCode,
        audience: "staff",
        content_type: form.content_type,
        slug: form.slug.trim(),
        title: form.title.trim(),
        markdown_body: form.markdown_body,
        updated_on: form.updated_on || null,
        display_order: Number(form.display_order) || 0,
        published: !!form.published
      });
    },
    async deleteStaffPage(unitCode, id) {
      return deleteUnitRow("content_pages", unitCode, id);
    }
  };
})();
