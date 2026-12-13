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
  const loginEmail = employeeCode => employeeCode.trim().toLowerCase() + "@staff.inizio.invalid";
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

      const employees = profiles.map(profile => {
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
          photo: profile.photo_url || "",
          promotionNote: profile.promotion_note || "",
          promoNote: profile.promotion_note || "",
          promoDone,
          certs,
          history: events,
          active: profile.active,
          canViewAllStaff: !!permissions.can_view_all_staff,
          canManageStaffData: !!permissions.can_manage_staff_data,
          unitCode: profile.unit_code
        };
      });

      return {
        user: employees.find(employee => employee.id === own.employee_code),
        employees,
        ranks,
        certifications,
        history,
        progress,
        criteria,
        vehicles,
        outfits,
        outfitPreferences
      };
    },
    async saveProfile(unitCode, profileId, form) {
      const values = {
        unit_code: unitCode,
        employee_code: form.employeeCode.trim().toUpperCase(),
        full_name: form.name.trim(),
        rank_name: form.rank,
        gender: form.gender || null,
        hired_on: form.hired || null,
        photo_url: form.photo.trim() || null,
        promotion_note: form.promotionNote.trim(),
        active: !!form.active
      };
      const query = profileId
        ? client.from("staff_profiles").update(values).eq("id", profileId)
        : client.from("staff_profiles").insert(values);
      return unwrap(await query.select("*").single());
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
    }
  };
})();
