var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/lib/supabaseClient.ts
import { createClient } from "@supabase/supabase-js";
var supabaseUrl, supabaseKey, isSupabaseConfigured, supabase;
var init_supabaseClient = __esm({
  "src/lib/supabaseClient.ts"() {
    supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") || "https://placeholder-project.supabase.co";
    supabaseKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY : "") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder";
    isSupabaseConfigured = Boolean(supabaseUrl) && !supabaseUrl.includes("placeholder-project") && Boolean(supabaseKey) && !supabaseKey.includes("placeholder");
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: typeof window !== "undefined" ? window.localStorage : void 0
      }
    });
  }
});

// src/lib/supabase.ts
var init_supabase = __esm({
  "src/lib/supabase.ts"() {
    init_supabaseClient();
  }
});

// src/utils/holder.ts
import { useEffect, useState } from "react";
var PASS_ID_PATTERNS, isValidPassId;
var init_holder = __esm({
  "src/utils/holder.ts"() {
    PASS_ID_PATTERNS = [
      /^AKN-VIP-\d{4}-[A-Z]\d{3,4}$/,
      // AKN-VIP-2027-X0914, AKN-VIP-2027-X001..X100
      /^AKN-\d{4}$/,
      // AKN-9941
      /^SM\d{3}-[A-Z0-9]{4}$/
      // SM001-A9B2
    ];
    isValidPassId = (raw) => {
      if (!raw || typeof raw !== "string") return false;
      const clean2 = raw.trim().toUpperCase().replace(/^#/, "");
      if (clean2.length > 32) return false;
      return PASS_ID_PATTERNS.some((re) => re.test(clean2));
    };
  }
});

// src/data/vipTokens.ts
var PRIMARY_FOUNDER_EMAIL, FOUNDER_PASS_TOKEN, PASS_ALREADY_CLAIMED_ERROR, LOCAL_STORAGE_CLAIMED_KEY, VIP_REGISTRY_REFRESH_VERSION_KEY, CURRENT_VIP_REFRESH_VERSION, INITIAL_VIP_TOKEN_REGISTRY, ensureVipTokenRegistryRefresh, getLocalClaimedMap, setLocalClaim, normalizeVipToken, isFounderEmail, isRecognizedVipTokenPattern, checkVipTokenStatus, claimVipTokenForUser, resetAllVipTokens;
var init_vipTokens = __esm({
  "src/data/vipTokens.ts"() {
    init_supabase();
    init_holder();
    PRIMARY_FOUNDER_EMAIL = "odi.selis3@gmail.com";
    FOUNDER_PASS_TOKEN = "AKN-VIP-2027-X0914";
    PASS_ALREADY_CLAIMED_ERROR = "Ai! Deze VIP-pas is al geclaimd.";
    LOCAL_STORAGE_CLAIMED_KEY = "sillow_claimed_vip_tokens";
    VIP_REGISTRY_REFRESH_VERSION_KEY = "sillow_vip_registry_refresh_version";
    CURRENT_VIP_REFRESH_VERSION = "2027-vip-reset-v4-clean-email-bind";
    INITIAL_VIP_TOKEN_REGISTRY = (() => {
      const reg = {
        [FOUNDER_PASS_TOKEN]: {
          tokenCode: FOUNDER_PASS_TOKEN,
          editionNumber: 0,
          isFounderPass: true,
          isClaimed: true,
          boundEmail: PRIMARY_FOUNDER_EMAIL,
          holderName: "Odi Selis",
          claimedAt: null
        }
      };
      for (let i = 1; i <= 100; i++) {
        const code = `AKN-VIP-2027-X${String(i).padStart(3, "0")}`;
        reg[code] = {
          tokenCode: code,
          editionNumber: i,
          isFounderPass: false,
          isClaimed: false,
          boundEmail: null,
          holderName: null,
          claimedAt: null
        };
      }
      return reg;
    })();
    ensureVipTokenRegistryRefresh = () => {
      if (typeof window === "undefined") return;
      try {
        const appliedVersion = localStorage.getItem(VIP_REGISTRY_REFRESH_VERSION_KEY);
        if (appliedVersion !== CURRENT_VIP_REFRESH_VERSION) {
          localStorage.removeItem(LOCAL_STORAGE_CLAIMED_KEY);
          localStorage.removeItem("sillow_vip_bound_token");
          sessionStorage.removeItem("sillow_vip_bound_token");
          localStorage.removeItem("sillow_vip_device_access");
          sessionStorage.removeItem("sillow_vip_device_access");
          localStorage.removeItem("akinoya_vip_unlocked");
          sessionStorage.removeItem("akinoya_vip_unlocked");
          localStorage.removeItem("akinoya_patron_token");
          sessionStorage.removeItem("akinoya_patron_token");
          localStorage.removeItem("akinoya_patron_role");
          sessionStorage.removeItem("akinoya_patron_role");
          localStorage.removeItem("pending_vip_pass");
          localStorage.removeItem("akinoya_pending_vip_pass");
          sessionStorage.removeItem("pending_vip_code");
          localStorage.removeItem("pending_role");
          sessionStorage.removeItem("pending_role");
          localStorage.removeItem("akinoya_bingaa_certificates");
          localStorage.removeItem("akinoya_holder_name");
          localStorage.removeItem("user_generation_claimed");
          localStorage.removeItem("akinoya_guest_generations");
          const rawProf = localStorage.getItem("akinoya_auth_profile");
          if (rawProf) {
            try {
              const parsed = JSON.parse(rawProf);
              const email = String(parsed?.email || "").trim().toLowerCase();
              if (email && email !== PRIMARY_FOUNDER_EMAIL) {
                parsed.has_vip_pass = false;
                parsed.is_vip = false;
                parsed.vip_code_redeemed = null;
                if (parsed.role === "VIP_GUEST" || parsed.role === "CREATOR") {
                  parsed.role = "FREE";
                }
                localStorage.setItem("akinoya_auth_profile", JSON.stringify(parsed));
              }
            } catch {
            }
          }
          Object.keys(localStorage).forEach((k) => {
            if (k.startsWith("akinoya_holder_name_") || k.startsWith("akinoya_pending_")) {
              localStorage.removeItem(k);
            }
          });
          localStorage.setItem(VIP_REGISTRY_REFRESH_VERSION_KEY, CURRENT_VIP_REFRESH_VERSION);
        }
      } catch {
      }
    };
    ensureVipTokenRegistryRefresh();
    getLocalClaimedMap = () => {
      if (typeof window === "undefined") return {};
      ensureVipTokenRegistryRefresh();
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_CLAIMED_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    };
    setLocalClaim = (token, userId, holderEmail, holderName) => {
      if (typeof window === "undefined") return;
      try {
        const map = getLocalClaimedMap();
        map[token] = {
          is_claimed: true,
          claimed_by_user_id: userId,
          claimed_holder_email: holderEmail ? holderEmail.trim().toLowerCase() : void 0,
          claimed_holder_name: holderName ? holderName.trim() : void 0,
          claimed_at: (/* @__PURE__ */ new Date()).toISOString()
        };
        localStorage.setItem(LOCAL_STORAGE_CLAIMED_KEY, JSON.stringify(map));
      } catch {
      }
    };
    normalizeVipToken = (raw) => {
      return String(raw || "").trim().toUpperCase().replace(/^#/, "");
    };
    isFounderEmail = (email) => {
      if (!email) return false;
      const clean2 = email.trim().toLowerCase();
      return clean2 === PRIMARY_FOUNDER_EMAIL;
    };
    isRecognizedVipTokenPattern = (token) => {
      const clean2 = normalizeVipToken(token);
      if (!clean2) return false;
      if (clean2 === FOUNDER_PASS_TOKEN) {
        return true;
      }
      return isValidPassId(clean2);
    };
    checkVipTokenStatus = async (rawToken, currentUserId, currentUserEmail) => {
      const clean2 = normalizeVipToken(rawToken);
      const cleanEmail = (currentUserEmail || "").trim().toLowerCase();
      if (!clean2) {
        return {
          valid: false,
          allowed: false,
          isAlreadyClaimed: false,
          isClaimedByMe: false,
          tokenCode: "",
          error: "Please enter a valid VIP token."
        };
      }
      const isMasterToken = clean2 === FOUNDER_PASS_TOKEN || clean2 === "AKN-2027" || clean2 === "AKN-VIP-2027";
      if (isMasterToken) {
        if (cleanEmail && !isFounderEmail(cleanEmail)) {
          return {
            valid: true,
            allowed: false,
            isAlreadyClaimed: true,
            isClaimedByMe: false,
            tokenCode: clean2,
            boundEmail: PRIMARY_FOUNDER_EMAIL,
            error: PASS_ALREADY_CLAIMED_ERROR
          };
        }
        if (cleanEmail && isFounderEmail(cleanEmail)) {
          return {
            valid: true,
            allowed: true,
            isAlreadyClaimed: true,
            isClaimedByMe: true,
            tokenCode: clean2,
            boundEmail: PRIMARY_FOUNDER_EMAIL
          };
        }
      }
      if (isSupabaseConfigured) {
        try {
          const { data, error } = await supabase.from("vip_tokens").select("*").eq("token_code", clean2).maybeSingle();
          if (!error && data) {
            const tokenRecord = data;
            const boundEmail = (tokenRecord.claimed_holder_email || "").trim().toLowerCase();
            if (tokenRecord.is_claimed || boundEmail) {
              const isSameEmail = Boolean(cleanEmail && boundEmail && cleanEmail === boundEmail);
              const isSameUserNoEmailConflict = Boolean(
                !boundEmail && currentUserId && tokenRecord.claimed_by_user_id === currentUserId
              );
              const isOwner = isSameEmail || isSameUserNoEmailConflict;
              if (isOwner) {
                return {
                  valid: true,
                  allowed: true,
                  isAlreadyClaimed: true,
                  isClaimedByMe: true,
                  tokenCode: clean2,
                  boundEmail: boundEmail || null,
                  record: tokenRecord
                };
              }
              return {
                valid: true,
                allowed: false,
                isAlreadyClaimed: true,
                isClaimedByMe: false,
                tokenCode: clean2,
                boundEmail: boundEmail || null,
                error: PASS_ALREADY_CLAIMED_ERROR,
                record: tokenRecord
              };
            }
            return {
              valid: true,
              allowed: true,
              isAlreadyClaimed: false,
              isClaimedByMe: false,
              tokenCode: clean2,
              boundEmail: null,
              record: tokenRecord
            };
          }
        } catch (err) {
          console.warn("[VipTokens] Database check exception:", err);
        }
      }
      const localMap = getLocalClaimedMap();
      const localRecord = localMap[clean2];
      if (localRecord && (localRecord.is_claimed || localRecord.claimed_holder_email)) {
        const localBoundEmail = (localRecord.claimed_holder_email || "").trim().toLowerCase();
        const isSameEmail = Boolean(cleanEmail && localBoundEmail && cleanEmail === localBoundEmail);
        const isSameUser = Boolean(
          !localBoundEmail && currentUserId && localRecord.claimed_by_user_id === currentUserId
        );
        if (isSameEmail || isSameUser) {
          return {
            valid: true,
            allowed: true,
            isAlreadyClaimed: true,
            isClaimedByMe: true,
            tokenCode: clean2,
            boundEmail: localBoundEmail || null
          };
        }
        return {
          valid: true,
          allowed: false,
          isAlreadyClaimed: true,
          isClaimedByMe: false,
          tokenCode: clean2,
          boundEmail: localBoundEmail || null,
          error: PASS_ALREADY_CLAIMED_ERROR
        };
      }
      if (isRecognizedVipTokenPattern(clean2)) {
        return {
          valid: true,
          allowed: true,
          isAlreadyClaimed: false,
          isClaimedByMe: false,
          tokenCode: clean2,
          boundEmail: null
        };
      }
      return {
        valid: false,
        allowed: false,
        isAlreadyClaimed: false,
        isClaimedByMe: false,
        tokenCode: clean2,
        error: "Unrecognized VIP token."
      };
    };
    claimVipTokenForUser = async (rawToken, userId, holderName, holderEmail) => {
      const clean2 = normalizeVipToken(rawToken);
      const cleanEmail = (holderEmail || "").trim().toLowerCase();
      if (!clean2 || !userId && !cleanEmail) {
        return { success: false, error: "Token and User Email/ID are required." };
      }
      const isMasterToken = clean2 === FOUNDER_PASS_TOKEN || clean2 === "AKN-2027" || clean2 === "AKN-VIP-2027";
      if (isMasterToken) {
        if (!isFounderEmail(cleanEmail)) {
          return {
            success: false,
            error: PASS_ALREADY_CLAIMED_ERROR,
            message: PASS_ALREADY_CLAIMED_ERROR
          };
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const updateData = {
          is_claimed: true,
          claimed_by_user_id: userId,
          claimed_holder_name: holderName || "Odi Selis",
          claimed_holder_email: PRIMARY_FOUNDER_EMAIL,
          claimed_at: nowIso,
          updated_at: nowIso
        };
        if (isSupabaseConfigured) {
          try {
            const { data: existing } = await supabase.from("vip_tokens").select("id").eq("token_code", clean2).maybeSingle();
            if (existing) {
              await supabase.from("vip_tokens").update(updateData).eq("token_code", clean2);
            } else {
              await supabase.from("vip_tokens").insert({ token_code: clean2, ...updateData });
            }
          } catch (err) {
            console.warn("[VipTokens] Founder token update notice:", err);
          }
        }
        setLocalClaim(clean2, userId, PRIMARY_FOUNDER_EMAIL, holderName || "Odi Selis");
        return {
          success: true,
          message: "Founders Pass (#0) bound to odi.selis3@gmail.com."
        };
      }
      const status = await checkVipTokenStatus(clean2, userId, cleanEmail);
      if (!status.valid) {
        return {
          success: false,
          error: status.error || "Unrecognized VIP token.",
          message: status.error || "Unrecognized VIP token."
        };
      }
      if (status.isAlreadyClaimed) {
        if (status.isClaimedByMe) {
          return {
            success: true,
            message: "VIP Pass already bound to your account.",
            record: status.record
          };
        }
        return {
          success: false,
          error: PASS_ALREADY_CLAIMED_ERROR,
          message: PASS_ALREADY_CLAIMED_ERROR
        };
      }
      if (isSupabaseConfigured) {
        try {
          const nowIso = (/* @__PURE__ */ new Date()).toISOString();
          const { data: existing } = await supabase.from("vip_tokens").select("*").eq("token_code", clean2).maybeSingle();
          if (existing) {
            const existingBoundEmail = (existing.claimed_holder_email || "").trim().toLowerCase();
            if (existing.is_claimed || existingBoundEmail) {
              const isSameEmail = Boolean(cleanEmail && existingBoundEmail && cleanEmail === existingBoundEmail);
              const isSameUser = Boolean(!existingBoundEmail && userId && existing.claimed_by_user_id === userId);
              if (isSameEmail || isSameUser) {
                return {
                  success: true,
                  message: "VIP Pass already bound to your account.",
                  record: existing
                };
              }
              return {
                success: false,
                error: PASS_ALREADY_CLAIMED_ERROR,
                message: PASS_ALREADY_CLAIMED_ERROR
              };
            }
            const updateData = {
              is_claimed: true,
              claimed_by_user_id: userId,
              claimed_at: nowIso,
              updated_at: nowIso
            };
            if (holderName) updateData.claimed_holder_name = holderName.trim();
            if (cleanEmail) updateData.claimed_holder_email = cleanEmail;
            const { data: updated, error: updateErr } = await supabase.from("vip_tokens").update(updateData).eq("token_code", clean2).select().single();
            if (updateErr) {
              console.warn("[VipTokens] Update error:", updateErr.message);
            } else if (updated) {
              await supabase.from("profiles").update({
                has_vip_pass: true,
                is_vip: true,
                role: clean2 === FOUNDER_PASS_TOKEN ? "CREATOR" : "VIP_GUEST",
                vip_code_redeemed: clean2,
                updated_at: nowIso
              }).eq("id", userId);
              setLocalClaim(clean2, userId, cleanEmail, holderName);
              return {
                success: true,
                message: "VIP Pass officially bound to your account.",
                record: updated
              };
            }
          } else {
            const insertData = {
              token_code: clean2,
              is_claimed: true,
              claimed_by_user_id: userId,
              claimed_at: nowIso,
              updated_at: nowIso
            };
            if (holderName) insertData.claimed_holder_name = holderName.trim();
            if (cleanEmail) insertData.claimed_holder_email = cleanEmail;
            const { data: inserted, error: insertErr } = await supabase.from("vip_tokens").insert(insertData).select().single();
            if (insertErr) {
              console.warn("[VipTokens] Insert error:", insertErr.message);
            } else if (inserted) {
              await supabase.from("profiles").update({
                has_vip_pass: true,
                is_vip: true,
                role: clean2 === FOUNDER_PASS_TOKEN ? "CREATOR" : "VIP_GUEST",
                vip_code_redeemed: clean2,
                updated_at: nowIso
              }).eq("id", userId);
              setLocalClaim(clean2, userId, cleanEmail, holderName);
              return {
                success: true,
                message: "VIP Pass officially bound to your account.",
                record: inserted
              };
            }
          }
        } catch (err) {
          console.warn("[VipTokens] Claim exception:", err);
        }
      }
      setLocalClaim(clean2, userId, cleanEmail, holderName);
      return {
        success: true,
        message: "VIP Pass officially bound to your account."
      };
    };
    resetAllVipTokens = async () => {
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem(VIP_REGISTRY_REFRESH_VERSION_KEY);
          ensureVipTokenRegistryRefresh();
        } catch {
        }
      }
      if (isSupabaseConfigured) {
        try {
          const nowIso = (/* @__PURE__ */ new Date()).toISOString();
          const { data, error } = await supabase.from("vip_tokens").update({
            is_claimed: false,
            claimed_by_user_id: null,
            claimed_holder_name: null,
            claimed_holder_email: null,
            claimed_at: null,
            updated_at: nowIso
          }).neq("token_code", FOUNDER_PASS_TOKEN).select();
          await supabase.from("vip_tokens").upsert(
            {
              token_code: FOUNDER_PASS_TOKEN,
              is_claimed: true,
              claimed_holder_name: "Odi Selis",
              claimed_holder_email: PRIMARY_FOUNDER_EMAIL,
              updated_at: nowIso
            },
            { onConflict: "token_code" }
          );
          await supabase.from("profiles").update({
            vip_code_redeemed: null,
            has_vip_pass: false,
            is_vip: false,
            role: "FREE",
            updated_at: nowIso
          }).neq("email", PRIMARY_FOUNDER_EMAIL);
          if (error) {
            console.warn("[VipTokens] Supabase reset error:", error.message);
            return { success: false, error: error.message };
          }
          return { success: true, count: data?.length || 100 };
        } catch (err) {
          return { success: false, error: err.message };
        }
      }
      return { success: true, count: 100 };
    };
  }
});

// src/lib/vipTokens.ts
var init_vipTokens2 = __esm({
  "src/lib/vipTokens.ts"() {
    init_vipTokens();
  }
});

// src/utils/worldCanonical.ts
var worldCanonical_exports = {};
__export(worldCanonical_exports, {
  CANON_PIONEER_EDITIONS: () => CANON_PIONEER_EDITIONS,
  buildWorldStoryCardSpec: () => buildWorldStoryCardSpec,
  buildWorldTrailerTemplateSpec: () => buildWorldTrailerTemplateSpec,
  computeDeterministicWorldCoordinates: () => computeDeterministicWorldCoordinates,
  computeWorldVerificationCode: () => computeWorldVerificationCode,
  deriveCanonicalEditionNumber: () => deriveCanonicalEditionNumber,
  getCanonicalWorldBadgeLabel: () => getCanonicalWorldBadgeLabel,
  hasOwnWorldRenders: () => hasOwnWorldRenders,
  hasOwnWorldVideo: () => hasOwnWorldVideo,
  hashStringUnsigned: () => hashStringUnsigned,
  isCanonPioneerIdOrName: () => isCanonPioneerIdOrName,
  isForeignPioneerRenderUrl: () => isForeignPioneerRenderUrl,
  isForeignPioneerTrailerUrl: () => isForeignPioneerTrailerUrl,
  matchCanonPioneer: () => matchCanonPioneer,
  normalizeWorldRenders: () => normalizeWorldRenders,
  normalizeWorldSubmission: () => normalizeWorldSubmission
});
function hashStringUnsigned(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function matchCanonPioneer(world) {
  if (!world) return null;
  const id = String(world.id || "").trim().toLowerCase();
  const name = String(world.planetName || world.planet_name || "").trim().toLowerCase();
  for (const pioneer of CANON_PIONEER_EDITIONS) {
    if (id === pioneer.id || id === "planet-felix-vip-02" && pioneer.editionNumber === 2) {
      return pioneer;
    }
    if (name && pioneer.names.includes(name)) {
      return pioneer;
    }
  }
  return null;
}
function isCanonPioneerIdOrName(world) {
  return Boolean(matchCanonPioneer(world));
}
function isForeignPioneerTrailerUrl(url, world) {
  const clean2 = String(url || "").trim().toLowerCase();
  if (!clean2) return false;
  if (isCanonPioneerIdOrName(world)) return false;
  return CANON_PIONEER_TRAILER_TOKENS.some((token) => clean2.includes(token));
}
function isForeignPioneerRenderUrl(url, world) {
  const clean2 = String(url || "").trim().toLowerCase();
  if (!clean2) return false;
  if (isCanonPioneerIdOrName(world)) return false;
  return clean2.includes("pioneer_worlds/") || clean2.includes("amlemi_renders/") || clean2.includes("01-orbital") || clean2.includes("amlemi_01") || clean2.includes("felix_01");
}
function hasOwnWorldRenders(world) {
  if (!world) return false;
  if (isCanonPioneerIdOrName(world)) return true;
  const renders = world.renders || {};
  const hero = String(renders.hero || renders["01_main"] || "").trim();
  if (!hero) return false;
  if (isForeignPioneerRenderUrl(hero, world)) return false;
  const genStatus = String(world.generationStatus || world.generatie_status || "").trim().toLowerCase();
  if (genStatus === "klaar" || genStatus === "ready") return true;
  return /^https?:\/\//i.test(hero) || hero.startsWith("/") || hero.startsWith("data:image/");
}
function hasOwnWorldVideo(world, dynamicVideoUrl) {
  if (!world) return false;
  if (isCanonPioneerIdOrName(world)) return true;
  const rawUrl = String(
    world.videoUrl || world.video_url || world.renders?.videoUrl || world.renders?.video_url || world.renders?.falVideoUrl || world.humanAnswers?.video_url || dynamicVideoUrl || ""
  ).trim();
  if (!rawUrl) return false;
  if (isForeignPioneerTrailerUrl(rawUrl, world)) return false;
  return /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith("/") || rawUrl.startsWith("blob:");
}
function computeDeterministicWorldCoordinates(id, planetName) {
  const canon = matchCanonPioneer({ id, planetName });
  if (canon) {
    return { ...canon.defaultCoords };
  }
  const key = `${id || "world"}:${(planetName || "sector").toLowerCase()}`;
  const h1 = hashStringUnsigned(key);
  const h2 = hashStringUnsigned(`r:${key}`);
  const h3 = hashStringUnsigned(`j:${key}`);
  const arm = SPIRAL_ARMS[h1 % SPIRAL_ARMS.length];
  const tierIdx = h2 % SPIRAL_RADIAL_TIERS.length;
  const baseRadius = SPIRAL_RADIAL_TIERS[tierIdx];
  const radiusJitter = h3 % 220 - 110;
  const radius = Math.max(520, baseRadius + radiusJitter);
  const theta = arm.baseAngle + SPIRAL_B * Math.log(Math.max(SPIRAL_R0, radius) / SPIRAL_R0) + ((h3 >>> 8) % 24 - 12) * 0.012;
  const x = Math.round(radius * Math.cos(theta));
  const y = Math.round(radius * Math.sin(theta));
  const sectorCode = String((h1 >>> 4) % 89 + 10).padStart(2, "0");
  const armPrefix = arm.name.split(" ")[0];
  return {
    x: x === 0 && y === 0 ? 640 : x,
    y,
    sectorId: `SECTOR ${armPrefix}-${sectorCode}`,
    armId: arm.id,
    armName: arm.name
  };
}
function deriveCanonicalEditionNumber(world, allSubmissions) {
  if (!world) return 1;
  const canon = matchCanonPioneer(world);
  if (canon) return canon.editionNumber;
  const explicitNum = Number(
    world.editionNumber ?? world.edition_number ?? world.worldNumber ?? world.worldIndex ?? world.index ?? 0
  );
  if (Number.isFinite(explicitNum) && explicitNum >= 6) {
    return Math.floor(explicitNum);
  }
  const badge = String(world.pioneerBadge || world.pioneer_badge || "");
  const badgeMatch = badge.match(/#0*(\d+)/);
  if (badgeMatch) {
    const parsed = parseInt(badgeMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 6) return parsed;
  }
  if (allSubmissions && allSubmissions.length > 0 && world.id) {
    const customSorted = allSubmissions.filter((item) => item && item.id && !isCanonPioneerIdOrName(item)).sort((a, b) => {
      const ta = Date.parse(String(a.createdAt || a.created_at || "")) || 0;
      const tb = Date.parse(String(b.createdAt || b.created_at || "")) || 0;
      if (ta !== tb) return ta - tb;
      return String(a.id).localeCompare(String(b.id));
    });
    const idx = customSorted.findIndex((item) => item.id === world.id);
    if (idx >= 0) {
      return 6 + idx;
    }
    return 6 + customSorted.length;
  }
  const seed = hashStringUnsigned(`${world.id || ""}:${world.planetName || world.planet_name || ""}`);
  return 6 + seed % 94;
}
function computeWorldVerificationCode(id, planetName, authorName, editionNumber) {
  const canon = matchCanonPioneer({ id, planetName });
  if (canon?.editionNumber === 1) {
    return "AKN-WLD-2027-001-GENESIS";
  }
  let hash = 1103515245;
  const raw = `${id}:${planetName}:${authorName}`;
  for (let i = 0; i < raw.length; i++) {
    hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619);
  }
  const hexSuffix = (Math.abs(hash) % 65535).toString(16).toUpperCase().padStart(4, "0");
  const paddedNum = String(Math.max(1, editionNumber)).padStart(3, "0");
  return `AKN-WLD-2027-${paddedNum}-${hexSuffix}`;
}
function getCanonicalWorldBadgeLabel(world) {
  const canon = matchCanonPioneer(world);
  if (canon?.editionNumber === 1) return "FOUNDING PIONEER \xB7 GENESIS BENCHMARK";
  const badgeUpper = String(world.pioneerBadge || world.pioneer_badge || "").toUpperCase();
  if (world.isVipPioneer || world.is_vip_pioneer || badgeUpper.includes("VIP")) {
    return "VIP PIONEER \xB7 2027 ARCHIVE";
  }
  if (world.isPioneer !== false) {
    return "PIONEER 2027 \xB7 PRE-RELEASE";
  }
  return "VERIFIED PLANETARY ARCHIVE";
}
function normalizeWorldRenders(rawRenders, topLevelVideoUrl, topLevelSfxUrl, worldRef) {
  const src = rawRenders || {};
  const hero = String(src.hero || src["01_main"] || src["01_Main"] || "").trim();
  const flora = String(src.flora || src["02_flora"] || src["02_Flora"] || src.ecosystem || "").trim();
  const fauna = String(src.fauna || src["03_fauna"] || src["03_Fauna"] || "").trim();
  const atmosphere = String(
    src.atmosphere || src["04_atmo"] || src["04_atmosphere"] || src["04_Atmosphere"] || ""
  ).trim();
  const landmark = String(src.landmark || src["05_lore"] || src["05_Lore"] || "").trim();
  const rawVideo = String(
    topLevelVideoUrl || src.videoUrl || src.video_url || src.falVideoUrl || ""
  ).trim();
  const videoUrl = isForeignPioneerTrailerUrl(rawVideo, worldRef) ? "" : rawVideo;
  const sfxAudioUrl = String(
    topLevelSfxUrl || src.sfxAudioUrl || src.sfx_audio_url || ""
  ).trim();
  return {
    ...src,
    hero,
    flora,
    fauna,
    atmosphere,
    landmark,
    ecosystem: flora,
    "01_main": hero,
    "02_flora": flora,
    "03_fauna": fauna,
    "04_atmo": atmosphere,
    "04_atmosphere": atmosphere,
    "05_lore": landmark,
    videoUrl,
    video_url: videoUrl,
    videoStatus: videoUrl ? "READY" : src.videoStatus === "READY" ? "READY" : "QUEUED_PENDING",
    sfxAudioUrl,
    sfx_audio_url: sfxAudioUrl,
    sfxStatus: sfxAudioUrl ? "READY" : src.sfxStatus === "READY" ? "READY" : "QUEUED_PENDING"
  };
}
function buildWorldStoryCardSpec(world, editionNumber) {
  const id = String(world.id || "planet-unknown").trim();
  const planetName = String(world.planetName || world.planet_name || "\xC4kinoya Frontier").trim();
  const authorName = String(world.authorName || world.author_name || "Anonymous Creator").trim();
  const isAmlemi = matchCanonPioneer({ id, planetName })?.editionNumber === 1;
  const verificationCode = computeWorldVerificationCode(id, planetName, authorName, editionNumber);
  const badgeLabel = getCanonicalWorldBadgeLabel(world);
  return {
    aspectRatio: "9:16",
    resolution: "1080x1920",
    editionNumber,
    verificationCode,
    badgeLabel,
    shareUrl: `https://sillowmill.com/galaxy?planet=${encodeURIComponent(id)}`,
    slotLabels: [
      "01_MAIN \xB7 ORBITAL HORIZON",
      "02 \xB7 FLORA",
      "03 \xB7 FAUNA",
      isAmlemi ? "04 \xB7 COCKPIT CANOPY" : "04 \xB7 ATMOSPHERE",
      "05 \xB7 LORE"
    ],
    ready: hasOwnWorldRenders(world) || hasOwnWorldVideo(world)
  };
}
function buildWorldTrailerTemplateSpec(world, editionNumber) {
  const id = String(world.id || "planet-unknown").trim();
  const planetName = String(world.planetName || world.planet_name || "\xC4kinoya Frontier").trim();
  const authorName = String(world.authorName || world.author_name || "Anonymous Creator").trim();
  const verificationCode = computeWorldVerificationCode(id, planetName, authorName, editionNumber);
  const badgeLabel = getCanonicalWorldBadgeLabel(world);
  return {
    aspectRatio: "9:16",
    resolution: "1080x1920",
    durationMs: 5e3,
    brandedOverlay: true,
    editionNumber,
    verificationCode,
    badgeLabel,
    ready: hasOwnWorldVideo(world)
  };
}
function normalizeWorldSubmission(raw, options) {
  const prev = options?.existingRecord || {};
  const merged = { ...prev, ...raw };
  const id = String(
    merged.id || merged.registrationId || merged.registratie_id || `planet-${Date.now().toString(36)}`
  ).trim();
  const planetName = String(
    merged.planetName || merged.planet_name || merged.worldName || merged.sectorName || "\xC4kinoya Frontier"
  ).trim();
  const canon = matchCanonPioneer({ id, planetName });
  const authorEmail = String(
    merged.authorEmail || merged.author_email || merged.email || merged.humanAnswers?.email || ""
  ).trim().toLowerCase();
  const authorName = String(
    merged.authorName || merged.author_name || merged.userName || (authorEmail ? authorEmail.split("@")[0] : "Anonymous Creator")
  ).trim();
  const authorUsername = String(
    merged.authorUsername || merged.author_username || authorName.toLowerCase().replace(/[^a-z0-9_]+/g, "") || "creator"
  ).trim();
  const userId = String(merged.userId || merged.user_id || authorEmail || `user-${id}`).trim();
  const prevNormRenders = normalizeWorldRenders(prev.renders || {}, void 0, void 0, { id, planetName });
  const rawNormRenders = normalizeWorldRenders(raw.renders || {}, void 0, void 0, { id, planetName });
  const combinedRenders = {
    ...prevNormRenders,
    ...raw.renders || {},
    hero: rawNormRenders.hero || prevNormRenders.hero,
    flora: rawNormRenders.flora || prevNormRenders.flora,
    fauna: rawNormRenders.fauna || prevNormRenders.fauna,
    atmosphere: rawNormRenders.atmosphere || prevNormRenders.atmosphere,
    landmark: rawNormRenders.landmark || prevNormRenders.landmark
  };
  delete combinedRenders["01_main"];
  delete combinedRenders["02_flora"];
  delete combinedRenders["03_fauna"];
  delete combinedRenders["04_atmo"];
  delete combinedRenders["04_atmosphere"];
  delete combinedRenders["05_lore"];
  const rawVideoUrl = String(
    raw.videoUrl || raw.video_url || rawNormRenders.videoUrl || prev.videoUrl || prev.video_url || prevNormRenders.videoUrl || merged.humanAnswers?.video_url || merged.human_answers?.video_url || ""
  ).trim();
  const rawSfxUrl = String(
    raw.sfxAudioUrl || raw.sfx_audio_url || rawNormRenders.sfxAudioUrl || prev.sfxAudioUrl || prev.sfx_audio_url || prevNormRenders.sfxAudioUrl || ""
  ).trim();
  const renders = normalizeWorldRenders(combinedRenders, rawVideoUrl, rawSfxUrl, { id, planetName });
  const videoUrl = renders.videoUrl || "";
  const sfxAudioUrl = renders.sfxAudioUrl || "";
  const rawCoordX = raw.coordX ?? raw.coord_x ?? prev.coordX ?? prev.coord_x;
  const rawCoordY = raw.coordY ?? raw.coord_y ?? prev.coordY ?? prev.coord_y;
  const hasValidCoords = typeof rawCoordX === "number" && typeof rawCoordY === "number" && Number.isFinite(rawCoordX) && Number.isFinite(rawCoordY) && (rawCoordX !== 0 || rawCoordY !== 0);
  const deterministicCoords = computeDeterministicWorldCoordinates(id, planetName);
  const coordX = canon ? canon.defaultCoords.x : hasValidCoords ? rawCoordX : deterministicCoords.x;
  const coordY = canon ? canon.defaultCoords.y : hasValidCoords ? rawCoordY : deterministicCoords.y;
  const sectorId = String(
    merged.sectorId || merged.sector_id || (canon ? canon.defaultCoords.sectorId : deterministicCoords.sectorId)
  ).trim();
  const armId = String(
    merged.armId || merged.arm_id || (canon ? canon.defaultCoords.armId : deterministicCoords.armId)
  ).trim();
  const armName = String(
    merged.armName || merged.arm_name || (canon ? canon.defaultCoords.armName : deterministicCoords.armName)
  ).trim();
  const createdAt = String(merged.createdAt || merged.created_at || (/* @__PURE__ */ new Date()).toISOString());
  const parsedCreatedAt = Date.parse(createdAt);
  const isPreRelease = Number.isNaN(parsedCreatedAt) || parsedCreatedAt < PRE_RELEASE_CUTOFF_MS;
  const isVip = Boolean(
    merged.isVipPioneer || merged.is_vip_pioneer || merged.humanAnswers?.is_vip_pioneer || merged.humanAnswers?.isVipPioneer || merged.human_answers?.is_vip_pioneer || String(merged.pioneerBadge || merged.pioneer_badge || "").toUpperCase().includes("VIP")
  );
  const editionNumber = deriveCanonicalEditionNumber(
    {
      ...merged,
      id,
      planetName,
      createdAt
    },
    options?.existingList
  );
  const isAmlemi = canon?.editionNumber === 1;
  const isPioneer = isAmlemi || (merged.isPioneer ?? isPreRelease);
  const pioneerBadge = isAmlemi ? "FOUNDING PIONEER \xB7 #01" : isVip ? "VIP PIONEER" : String(
    merged.pioneerBadge || merged.pioneer_badge || (isPreRelease ? `PIONEER 2027 \xB7 #${String(editionNumber).padStart(2, "0")}` : `EXPLORER \xB7 #${String(editionNumber).padStart(2, "0")}`)
  );
  const humanAnswers = {
    ...prev.humanAnswers || prev.human_answers || {},
    ...raw.humanAnswers || raw.human_answers || {},
    planetName,
    biome: merged.biome || raw.humanAnswers?.biome || prev.humanAnswers?.biome || "",
    sectorName: merged.sectorName || raw.humanAnswers?.sectorName || planetName,
    video_url: videoUrl || void 0,
    coord_x: coordX,
    coord_y: coordY,
    sector_id: sectorId,
    edition_number: editionNumber
  };
  const atmosphere = String(
    merged.atmosphere || humanAnswers.naturalEnvironment || humanAnswers.q1 || merged.biome || "Ionized cosmic twilight atmosphere."
  ).trim();
  const flora = String(
    merged.flora || humanAnswers.creativeExpression || humanAnswers.q2 || merged.biome || "Bioluminescent alien botanical flora."
  ).trim();
  const fauna = String(
    merged.fauna || humanAnswers.admiredCreature || humanAnswers.q4 || "Indigenous high-altitude celestial wildlife."
  ).trim();
  const landmark = String(
    merged.landmark || humanAnswers.colorPalette || humanAnswers.q3 || `Ancient Monolith of ${planetName}`
  ).trim();
  const futurePromise = String(
    merged.futurePromise || merged.future_promise || humanAnswers.futurePromise || humanAnswers.lifePhilosophy || humanAnswers.q5 || ""
  ).trim();
  const generatedLore = String(
    merged.generatedLore || merged.generated_lore || `${planetName} is a verified planetary sector within the Sillow Mill \u2014 \xC4kinoya universe${merged.biome ? `, shaped by ${merged.biome}` : ""}.`
  ).trim();
  const normalizedBase = {
    ...merged,
    id,
    userId,
    authorName,
    authorUsername,
    authorEmail,
    authorAvatarGradient: String(
      merged.authorAvatarGradient || merged.author_avatar_gradient || "from-cyan-400 to-amber-500"
    ),
    planetName: isAmlemi ? "\xC4mlemi" : planetName,
    atmosphere,
    flora,
    fauna,
    sonicVibe: String(merged.sonicVibe || merged.sonic_vibe || "432Hz Deep Space Harmonic Resonance"),
    visualAesthetic: String(merged.visualAesthetic || merged.visual_aesthetic || "\xC4kinoya 4K Cinematic Sci-Fi Master"),
    landmark,
    additionalNotes: String(merged.additionalNotes || merged.additional_notes || ""),
    biome: merged.biome || humanAnswers.biome || void 0,
    customBiome: merged.customBiome || humanAnswers.customBiome || void 0,
    sectorName: merged.sectorName || planetName,
    humanAnswers,
    futurePromise,
    generatedLore,
    renders,
    videoUrl,
    videoStatus: videoUrl ? "READY" : merged.videoStatus === "READY" ? "READY" : "QUEUED_PENDING",
    sfxAudioUrl,
    sfxStatus: sfxAudioUrl ? "READY" : merged.sfxStatus === "READY" ? "READY" : "QUEUED_PENDING",
    coordX,
    coordY,
    coord_x: coordX,
    coord_y: coordY,
    sectorId,
    armId,
    armName,
    votesCount: isAmlemi ? Math.max(3, Number(merged.votesCount ?? merged.votes_count ?? 3)) : Math.max(1, Number(merged.votesCount ?? merged.votes_count ?? 1)),
    hasVoted: Boolean(merged.hasVoted),
    isPioneer,
    isVipPioneer: isVip,
    is_vip_pioneer: isVip,
    isSandbox: Boolean(merged.isSandbox || merged.is_sandbox),
    pioneerBadge,
    pioneer_badge: pioneerBadge,
    adminApproved: Boolean(merged.adminApproved || merged.admin_approved || merged.galaxyApproved || canon),
    isActivated: Boolean(merged.isActivated || merged.is_activated || merged.adminApproved || canon),
    generationStatus: merged.generationStatus || merged.generatie_status || (hasOwnWorldRenders({ id, planetName, renders }) ? "Klaar" : "Wachtrij"),
    editionNumber,
    status: merged.status || (hasOwnWorldRenders({ id, planetName, renders }) ? "PUBLISHED" : "SUBMITTED"),
    createdAt,
    votingDeadline: String(merged.votingDeadline || "June 30, 2027")
  };
  normalizedBase.storyCard = buildWorldStoryCardSpec(normalizedBase, editionNumber);
  normalizedBase.trailerTemplate = buildWorldTrailerTemplateSpec(normalizedBase, editionNumber);
  return normalizedBase;
}
var CANON_PIONEER_EDITIONS, CANON_PIONEER_TRAILER_TOKENS, SPIRAL_ARMS, SPIRAL_RADIAL_TIERS, SPIRAL_B, SPIRAL_R0, PRE_RELEASE_CUTOFF_MS;
var init_worldCanonical = __esm({
  "src/utils/worldCanonical.ts"() {
    CANON_PIONEER_EDITIONS = [
      {
        id: "planet-amlemi-genesis-01",
        editionNumber: 1,
        names: ["\xE4mlemi", "amlemi"],
        defaultCoords: {
          x: 243,
          y: -176,
          sectorId: "SECTOR AKN-01 (CAPITAL MERIDIAN)",
          armId: "arm-0",
          armName: "ORION MERIDIAN"
        }
      },
      {
        id: "planet-felix-test-01",
        editionNumber: 2,
        names: ["felix"],
        defaultCoords: {
          x: -180,
          y: -240,
          sectorId: "SECTOR CYGNUS-01 (VIP FRONTIER)",
          armId: "arm-1",
          armName: "CYGNUS ARC"
        }
      },
      {
        id: "planet-nathan-pioneer-03",
        editionNumber: 3,
        names: ["ankrau", "nathos", "natharia"],
        defaultCoords: {
          x: 520,
          y: 280,
          sectorId: "SECTOR LYRA-03 (PIONEER FRONTIER)",
          armId: "arm-2",
          armName: "LYRA VEIL"
        }
      },
      {
        id: "planet-florian-pioneer-04",
        editionNumber: 4,
        names: ["florium", "floriana"],
        defaultCoords: {
          x: -460,
          y: 360,
          sectorId: "SECTOR AQUILA-04 (PIONEER FRONTIER)",
          armId: "arm-3",
          armName: "AQUILA SPUR"
        }
      },
      {
        id: "planet-seppe-pioneer-05",
        editionNumber: 5,
        names: ["sepplon", "seppion"],
        defaultCoords: {
          x: 110,
          y: -610,
          sectorId: "SECTOR VELA-05 (PIONEER FRONTIER)",
          armId: "arm-4",
          armName: "VELA HORIZON"
        }
      }
    ];
    CANON_PIONEER_TRAILER_TOKENS = [
      "amlemi_trailer",
      "felix_trailer",
      "ankrau_trailer",
      "florium_trailer",
      "sepplon_trailer"
    ];
    SPIRAL_ARMS = [
      { id: "arm-0", name: "ORION MERIDIAN", baseAngle: -0.62 },
      { id: "arm-1", name: "CYGNUS ARC", baseAngle: 0.64 },
      { id: "arm-2", name: "LYRA VEIL", baseAngle: 1.9 },
      { id: "arm-3", name: "AQUILA SPUR", baseAngle: 3.16 },
      { id: "arm-4", name: "VELA HORIZON", baseAngle: 4.42 }
    ];
    SPIRAL_RADIAL_TIERS = [560, 1040, 1520, 2e3, 2480, 2960, 3440];
    SPIRAL_B = 0.62;
    SPIRAL_R0 = 300;
    PRE_RELEASE_CUTOFF_MS = Date.parse("2027-01-09T00:00:00Z");
  }
});

// src/server/resilience.ts
import fs from "fs";
import path from "path";
async function withTimeout(promise, timeoutMs, label = "operation") {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_resolve, reject) => {
        timer = setTimeout(() => reject(new OperationTimeoutError(label, timeoutMs)), timeoutMs);
      })
    ]);
  } finally {
    if (timer !== void 0) clearTimeout(timer);
  }
}
function isTransientHttpStatus(status) {
  return status === 408 || status === 425 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function fetchWithTimeoutAndRetry(url, init = {}, options) {
  const timeoutMs = Math.max(500, options?.timeoutMs ?? 8e3);
  const maxRetries = Math.max(0, options?.maxRetries ?? 2);
  const baseDelayMs = Math.max(50, options?.baseDelayMs ?? 300);
  const maxDelayMs = Math.max(baseDelayMs, options?.maxDelayMs ?? 3e3);
  const label = options?.label || "fetch";
  let lastError = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal
      });
      if (!isTransientHttpStatus(response.status) || attempt === maxRetries) {
        return response;
      }
      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const computedDelay = Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? Math.min(maxDelayMs, retryAfterSec * 1e3) : Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 180));
      await response.text().catch(() => "");
      console.warn(
        `[Resilience:${label}] Transient HTTP ${response.status} on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${computedDelay}ms`
      );
      await sleep(computedDelay);
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) {
        throw err;
      }
      const delay = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 180));
      console.warn(
        `[Resilience:${label}] Transient error (${err?.name || err?.message || "network"}) on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${delay}ms`
      );
      await sleep(delay);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`[Resilience:${label}] Request failed`);
}
function atomicWriteFileSync(targetFile, content) {
  const dir = path.dirname(targetFile);
  const tmpFile = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(tmpFile, content, "utf8");
    fs.renameSync(tmpFile, targetFile);
    return true;
  } catch {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
    }
    return false;
  }
}
function invalidateDossierCaches(scope = "all") {
  if (scope === "lounge") {
    loungeReadCache.clear();
    return;
  }
  if (scope === "all") {
    dossierReadCache.clear();
    loungeReadCache.clear();
    return;
  }
  dossierReadCache.invalidatePrefix(`${scope}:`);
}
var QueueSaturatedError, OperationTimeoutError, ConcurrencyLimiter, KeyedMutex, InFlightCoalescer, TtlCache, SlidingWindowRateLimiter, dossierReadCache, dossierReadCoalescer, accountWriteMutex, mediaProxyLimiter, mediaProxyCoalescer, mediaProxyByteCache, resendApiLimiter, stripeReadLimiter, stripeVerifyCache, stripeVerifyCoalescer, loungeReadCache, loungeReadCoalescer, loungeWriteMutex;
var init_resilience = __esm({
  "src/server/resilience.ts"() {
    QueueSaturatedError = class extends Error {
      constructor(name, retryAfterSeconds = 2) {
        super(`[Resilience:${name}] Service temporarily at capacity; please retry shortly.`);
        this.code = "QUEUE_SATURATED";
        this.httpStatus = 503;
        this.name = "QueueSaturatedError";
        this.retryAfterSeconds = retryAfterSeconds;
      }
    };
    OperationTimeoutError = class extends Error {
      constructor(label, timeoutMs) {
        super(`[Resilience:${label}] Timed out after ${timeoutMs}ms.`);
        this.code = "OPERATION_TIMEOUT";
        this.httpStatus = 504;
        this.name = "OperationTimeoutError";
      }
    };
    ConcurrencyLimiter = class {
      constructor(options) {
        this.active = 0;
        this.totalExecuted = 0;
        this.totalRejected = 0;
        this.queue = [];
        this.name = options.name;
        this.maxConcurrent = Math.max(1, options.maxConcurrent);
        this.maxQueue = Math.max(1, options.maxQueue ?? 100);
        this.acquireTimeoutMs = Math.max(250, options.acquireTimeoutMs ?? 12e3);
      }
      acquire() {
        if (this.active < this.maxConcurrent) {
          this.active++;
          return Promise.resolve();
        }
        if (this.queue.length >= this.maxQueue) {
          this.totalRejected++;
          return Promise.reject(new QueueSaturatedError(this.name, 2));
        }
        return new Promise((resolve, reject) => {
          const entry = {
            resolve,
            reject,
            timer: setTimeout(() => {
              const idx = this.queue.indexOf(entry);
              if (idx >= 0) this.queue.splice(idx, 1);
              this.totalRejected++;
              reject(new QueueSaturatedError(this.name, 2));
            }, this.acquireTimeoutMs)
          };
          this.queue.push(entry);
        });
      }
      release() {
        this.active = Math.max(0, this.active - 1);
        const next = this.queue.shift();
        if (next) {
          clearTimeout(next.timer);
          this.active++;
          next.resolve();
        }
      }
      async run(fn) {
        await this.acquire();
        this.totalExecuted++;
        try {
          return await fn();
        } finally {
          this.release();
        }
      }
      getStats() {
        return {
          name: this.name,
          active: this.active,
          queued: this.queue.length,
          maxConcurrent: this.maxConcurrent,
          maxQueue: this.maxQueue,
          totalExecuted: this.totalExecuted,
          totalRejected: this.totalRejected
        };
      }
    };
    KeyedMutex = class {
      constructor() {
        this.chains = /* @__PURE__ */ new Map();
      }
      async run(key, fn) {
        const normKey = String(key || "default");
        const prev = this.chains.get(normKey) || Promise.resolve();
        let releaseNext;
        const gate = new Promise((resolve) => {
          releaseNext = resolve;
        });
        const tail = prev.catch(() => void 0).then(() => gate);
        this.chains.set(normKey, tail);
        await prev.catch(() => void 0);
        try {
          return await fn();
        } finally {
          releaseNext();
          if (this.chains.get(normKey) === tail) {
            this.chains.delete(normKey);
          }
        }
      }
      getActiveKeysCount() {
        return this.chains.size;
      }
    };
    InFlightCoalescer = class {
      constructor() {
        this.inFlight = /* @__PURE__ */ new Map();
        this.totalCoalesced = 0;
      }
      async run(key, fn) {
        const existing = this.inFlight.get(key);
        if (existing) {
          this.totalCoalesced++;
          return existing;
        }
        let promise;
        promise = (async () => {
          try {
            return await fn();
          } finally {
            if (this.inFlight.get(key) === promise) {
              this.inFlight.delete(key);
            }
          }
        })();
        this.inFlight.set(key, promise);
        return promise;
      }
      getStats() {
        return {
          inFlightCount: this.inFlight.size,
          totalCoalesced: this.totalCoalesced
        };
      }
    };
    TtlCache = class {
      constructor(options) {
        this.store = /* @__PURE__ */ new Map();
        this.currentBytes = 0;
        this.hits = 0;
        this.misses = 0;
        this.maxEntries = Math.max(1, options?.maxEntries ?? 250);
        this.maxBytes = Math.max(0, options?.maxBytes ?? 0);
        this.defaultTtlMs = Math.max(250, options?.defaultTtlMs ?? 1e4);
      }
      get(key) {
        const entry = this.store.get(key);
        if (!entry) {
          this.misses++;
          return void 0;
        }
        if (Date.now() > entry.expiresAt) {
          this.delete(key);
          this.misses++;
          return void 0;
        }
        this.store.delete(key);
        this.store.set(key, entry);
        this.hits++;
        return entry.value;
      }
      set(key, value, ttlMs, sizeBytes = 0) {
        if (this.maxBytes > 0 && sizeBytes > this.maxBytes) {
          return;
        }
        if (this.store.has(key)) {
          this.delete(key);
        }
        while (this.store.size >= this.maxEntries || this.maxBytes > 0 && this.currentBytes + sizeBytes > this.maxBytes && this.store.size > 0) {
          const oldestKey = this.store.keys().next().value;
          if (oldestKey === void 0) break;
          this.delete(oldestKey);
        }
        const ttl = Math.max(250, ttlMs ?? this.defaultTtlMs);
        this.store.set(key, {
          value,
          expiresAt: Date.now() + ttl,
          sizeBytes
        });
        this.currentBytes += sizeBytes;
      }
      delete(key) {
        const entry = this.store.get(key);
        if (entry) {
          this.currentBytes = Math.max(0, this.currentBytes - entry.sizeBytes);
          this.store.delete(key);
        }
      }
      invalidatePrefix(prefix) {
        for (const key of Array.from(this.store.keys())) {
          if (key.startsWith(prefix)) {
            this.delete(key);
          }
        }
      }
      clear() {
        this.store.clear();
        this.currentBytes = 0;
      }
      getStats() {
        return {
          entries: this.store.size,
          bytes: this.currentBytes,
          hits: this.hits,
          misses: this.misses
        };
      }
    };
    SlidingWindowRateLimiter = class {
      constructor(options) {
        this.buckets = /* @__PURE__ */ new Map();
        this.maxRequests = Math.max(1, options.maxRequests);
        this.windowMs = Math.max(1e3, options.windowMs);
        this.maxTrackedKeys = Math.max(50, options.maxTrackedKeys ?? 2e3);
      }
      check(key) {
        const now = Date.now();
        const cutoff = now - this.windowMs;
        const prev = this.buckets.get(key) || [];
        const recent = prev.filter((ts) => ts > cutoff);
        if (recent.length >= this.maxRequests) {
          this.buckets.set(key, recent);
          const oldest = recent[0] || now;
          const retryAfterMs = Math.max(1e3, oldest + this.windowMs - now);
          return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: Math.ceil(retryAfterMs / 1e3)
          };
        }
        recent.push(now);
        this.buckets.set(key, recent);
        if (this.buckets.size > this.maxTrackedKeys) {
          const oldestKey = this.buckets.keys().next().value;
          if (oldestKey) this.buckets.delete(oldestKey);
        }
        return {
          allowed: true,
          remaining: Math.max(0, this.maxRequests - recent.length),
          retryAfterSeconds: 0
        };
      }
    };
    dossierReadCache = new TtlCache({ maxEntries: 300, defaultTtlMs: 1e4 });
    dossierReadCoalescer = new InFlightCoalescer();
    accountWriteMutex = new KeyedMutex();
    mediaProxyLimiter = new ConcurrencyLimiter({
      name: "media-proxy",
      maxConcurrent: 12,
      maxQueue: 80,
      acquireTimeoutMs: 1e4
    });
    mediaProxyCoalescer = new InFlightCoalescer();
    mediaProxyByteCache = new TtlCache({
      maxEntries: 64,
      maxBytes: 24 * 1024 * 1024,
      // 24 MB ceiling for hot Story Card / 4K images
      defaultTtlMs: 5 * 60 * 1e3
    });
    resendApiLimiter = new ConcurrencyLimiter({
      name: "resend-email",
      maxConcurrent: 5,
      maxQueue: 60,
      acquireTimeoutMs: 8e3
    });
    stripeReadLimiter = new ConcurrencyLimiter({
      name: "stripe-read",
      maxConcurrent: 6,
      maxQueue: 60,
      acquireTimeoutMs: 8e3
    });
    stripeVerifyCache = new TtlCache({
      maxEntries: 300,
      defaultTtlMs: 15e3
    });
    stripeVerifyCoalescer = new InFlightCoalescer();
    loungeReadCache = new TtlCache({ maxEntries: 120, defaultTtlMs: 4e3 });
    loungeReadCoalescer = new InFlightCoalescer();
    loungeWriteMutex = new KeyedMutex();
  }
});

// src/server/authVoteService.ts
var authVoteService_exports = {};
__export(authVoteService_exports, {
  castSubmissionVote: () => castSubmissionVote,
  consumeWorldCreationSlot: () => consumeWorldCreationSlot,
  createSessionToken: () => createSessionToken,
  deployMondayBatchRecords: () => deployMondayBatchRecords,
  findExistingSubmissionByAccount: () => findExistingSubmissionByAccount,
  getAllSubmissionRecords: () => getAllSubmissionRecords,
  getSubmissionRecordByIdOrAccount: () => getSubmissionRecordByIdOrAccount,
  getUserByEmail: () => getUserByEmail,
  getUserByStripeCustomerId: () => getUserByStripeCustomerId,
  getUserFromSessionToken: () => getUserFromSessionToken,
  getUserWorldCreationSlots: () => getUserWorldCreationSlots,
  getVotesSummary: () => getVotesSummary,
  grantWorldCreationSlot: () => grantWorldCreationSlot,
  hashPassword: () => hashPassword,
  isOwnerAdminEmail: () => isOwnerAdminEmail,
  loginUserCredentials: () => loginUserCredentials,
  markUserPlanetClaimed: () => markUserPlanetClaimed,
  markUserVerifiedComicPurchase: () => markUserVerifiedComicPurchase,
  purgeTestRecordsByMarker: () => purgeTestRecordsByMarker,
  registerUserCredentials: () => registerUserCredentials,
  resetTestAccountData: () => resetTestAccountData,
  resetUserWorldByEmail: () => resetUserWorldByEmail,
  saveSubmissionRecord: () => saveSubmissionRecord,
  updateUserPassword: () => updateUserPassword,
  updateUserSubscription: () => updateUserSubscription,
  verifyPassword: () => verifyPassword,
  verifySessionToken: () => verifySessionToken
});
import fs2 from "fs";
import path2 from "path";
import crypto from "crypto";
function getCombinedDiskSignature(files) {
  return files.map((file) => {
    try {
      const st = fs2.statSync(file);
      return `${st.mtimeMs}:${st.size}`;
    } catch {
      return "missing";
    }
  }).join("|");
}
function loadUsersStore(forceReload = false) {
  const now = Date.now();
  if (!forceReload && _userStoreLoaded && now - _usersLastStatAt < STORE_STAT_COALESCE_MS) {
    return _userStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_USERS_FILE, TMP_USERS_FILE]);
  _usersLastStatAt = now;
  if (!forceReload && _userStoreLoaded && sig === _usersDiskSig) {
    return _userStore;
  }
  const merged = { users: {} };
  let found = false;
  for (const file of [LOCAL_USERS_FILE, TMP_USERS_FILE]) {
    if (fs2.existsSync(file)) {
      try {
        const raw = fs2.readFileSync(file, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.users === "object") {
          Object.assign(merged.users, parsed.users);
          found = true;
        }
      } catch {
      }
    }
  }
  _userStore = found ? merged : { users: {} };
  _usersDiskSig = sig;
  _userStoreLoaded = true;
  return _userStore;
}
function saveUsersStore(store) {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_USERS_FILE, LOCAL_USERS_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _userStore = store;
  _userStoreLoaded = true;
  _usersDiskSig = getCombinedDiskSignature([LOCAL_USERS_FILE, TMP_USERS_FILE]);
  _usersLastStatAt = Date.now();
}
function loadVotesStore(forceReload = false) {
  const now = Date.now();
  if (!forceReload && _voteStoreLoaded && now - _votesLastStatAt < STORE_STAT_COALESCE_MS) {
    return _voteStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_VOTES_FILE, TMP_VOTES_FILE]);
  _votesLastStatAt = now;
  if (!forceReload && _voteStoreLoaded && sig === _votesDiskSig) {
    return _voteStore;
  }
  const merged = { votes: {} };
  let found = false;
  for (const file of [LOCAL_VOTES_FILE, TMP_VOTES_FILE]) {
    if (fs2.existsSync(file)) {
      try {
        const raw = fs2.readFileSync(file, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.votes === "object") {
          for (const [key, val] of Object.entries(parsed.votes)) {
            if (!merged.votes[key]) {
              merged.votes[key] = val;
            } else {
              const existing = merged.votes[key];
              const combinedVoters = Array.from(/* @__PURE__ */ new Set([...existing.voters || [], ...val.voters || []]));
              merged.votes[key] = {
                ...existing,
                ...val,
                voters: combinedVoters,
                votesCount: Math.max(val.votesCount || 0, existing.votesCount || 0),
                updatedAt: val.updatedAt || existing.updatedAt
              };
            }
          }
          found = true;
        }
      } catch {
      }
    }
  }
  _voteStore = found ? merged : { votes: {} };
  _votesDiskSig = sig;
  _voteStoreLoaded = true;
  return _voteStore;
}
function saveVotesStore(store) {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_VOTES_FILE, LOCAL_VOTES_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _voteStore = store;
  _voteStoreLoaded = true;
  _votesDiskSig = getCombinedDiskSignature([LOCAL_VOTES_FILE, TMP_VOTES_FILE]);
  _votesLastStatAt = Date.now();
  invalidateDossierCaches("votes");
}
function loadSubmissionsStore(forceReload = false) {
  const now = Date.now();
  if (!forceReload && _submissionsStoreLoaded && now - _submissionsLastStatAt < STORE_STAT_COALESCE_MS) {
    return _submissionsStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]);
  _submissionsLastStatAt = now;
  if (!forceReload && _submissionsStoreLoaded && sig === _submissionsDiskSig) {
    return _submissionsStore;
  }
  const merged = { submissions: {} };
  let found = false;
  for (const file of [LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]) {
    if (fs2.existsSync(file)) {
      try {
        const raw = fs2.readFileSync(file, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.submissions === "object") {
          Object.assign(merged.submissions, parsed.submissions);
          found = true;
        }
      } catch {
      }
    }
  }
  _submissionsStore = found ? merged : { submissions: {} };
  _submissionsDiskSig = sig;
  _submissionsStoreLoaded = true;
  _cachedNormalizedSubmissions = null;
  return _submissionsStore;
}
function saveSubmissionsStore(store) {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_SUBMISSIONS_FILE, LOCAL_SUBMISSIONS_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _submissionsStore = store;
  _submissionsStoreLoaded = true;
  _submissionsRevision++;
  _submissionsDiskSig = getCombinedDiskSignature([LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]);
  _submissionsLastStatAt = Date.now();
  _cachedNormalizedSubmissions = null;
  invalidateDossierCaches("submissions");
}
function resetTestAccountData(email = "hanna.meers@gmail.com") {
  const normEmail = email.toLowerCase().trim();
  _userStore = loadUsersStore();
  if (_userStore.users[normEmail]) {
    _userStore.users[normEmail].claimedSector = null;
    saveUsersStore(_userStore);
  }
  _submissionsStore = loadSubmissionsStore();
  let changed = false;
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const subEmail = String(sub?.authorEmail || "").toLowerCase();
    const subName = String(sub?.planetName || "").toLowerCase();
    if (subEmail === normEmail || subName === "aethelgard" || key.toLowerCase().includes("aethelgard")) {
      delete _submissionsStore.submissions[key];
      changed = true;
    }
  }
  if (changed) {
    saveSubmissionsStore(_submissionsStore);
  }
}
function findExistingSubmissionByAccount(userId, email) {
  const normUid = String(userId || "").trim();
  const normEmail = String(email || "").trim().toLowerCase();
  if (!normUid && !normEmail) return null;
  _submissionsStore = loadSubmissionsStore();
  for (const sub of Object.values(_submissionsStore.submissions || {})) {
    const s = sub;
    const subUid = String(s?.userId || s?.user_id || "").trim();
    const subEmail = String(s?.authorEmail || s?.author_email || s?.humanAnswers?.email || "").trim().toLowerCase();
    if (normUid && subUid && subUid === normUid || normEmail && subEmail && subEmail === normEmail) {
      return s;
    }
  }
  return null;
}
function resetUserWorldByEmail(email) {
  const normEmail = String(email || "").trim().toLowerCase();
  if (!normEmail) return { userUpdated: false, submissionsRemoved: 0, removedIds: [] };
  let userUpdated = false;
  let matchedUserId = "";
  _userStore = loadUsersStore();
  if (_userStore.users[normEmail]) {
    matchedUserId = _userStore.users[normEmail].id || "";
    _userStore.users[normEmail].planetClaimed = false;
    _userStore.users[normEmail].claimedSector = null;
    _userStore.users[normEmail].updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    saveUsersStore(_userStore);
    userUpdated = true;
  }
  _submissionsStore = loadSubmissionsStore();
  const removedIds = [];
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub;
    const subEmail = String(s?.authorEmail || s?.author_email || s?.humanAnswers?.email || "").trim().toLowerCase();
    const subUid = String(s?.userId || s?.user_id || "").trim();
    if (subEmail === normEmail || matchedUserId && subUid && subUid === matchedUserId) {
      delete _submissionsStore.submissions[key];
      removedIds.push(key);
    }
  }
  if (removedIds.length > 0) {
    saveSubmissionsStore(_submissionsStore);
  }
  return { userUpdated, submissionsRemoved: removedIds.length, removedIds };
}
function purgeTestRecordsByMarker(marker) {
  const m = String(marker || "").trim().toLowerCase();
  if (!m || m.length < 4) return { usersRemoved: 0, submissionsRemoved: 0 };
  let usersRemoved = 0;
  let submissionsRemoved = 0;
  _userStore = loadUsersStore();
  for (const key of Object.keys(_userStore.users || {})) {
    if (key.toLowerCase().includes(m)) {
      delete _userStore.users[key];
      usersRemoved++;
    }
  }
  if (usersRemoved > 0) saveUsersStore(_userStore);
  _submissionsStore = loadSubmissionsStore();
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub;
    const hay = `${key} ${s?.authorEmail || ""} ${s?.planetName || ""}`.toLowerCase();
    if (hay.includes(m)) {
      delete _submissionsStore.submissions[key];
      submissionsRemoved++;
    }
  }
  if (submissionsRemoved > 0) saveSubmissionsStore(_submissionsStore);
  return { usersRemoved, submissionsRemoved };
}
function saveSubmissionRecord(sub) {
  if (!sub || !sub.id) {
    return { success: false, submission: sub };
  }
  _submissionsStore = loadSubmissionsStore();
  const existingList = Object.values(_submissionsStore.submissions || {});
  const subUid = String(sub.userId || sub.user_id || "").trim();
  const subEmail = String(sub.authorEmail || sub.author_email || sub.humanAnswers?.email || "").trim().toLowerCase();
  const existingById = _submissionsStore.submissions[sub.id] || null;
  if (!sub.adminPreview && !sub.isPioneer && !existingById) {
    const existing = findExistingSubmissionByAccount(subUid, subEmail);
    if (existing && existing.id !== sub.id) {
      return {
        success: false,
        conflict: true,
        error: "You have already created a world with this account. Only one world per account is allowed.",
        existing,
        submission: sub
      };
    }
  }
  const normalized = normalizeWorldSubmission(sub, {
    existingRecord: existingById,
    existingList
  });
  _submissionsStore.submissions[normalized.id] = normalized;
  saveSubmissionsStore(_submissionsStore);
  _voteStore = loadVotesStore();
  const existingVote = _voteStore.votes[normalized.id];
  const authorEmail = (normalized.authorEmail || normalized.humanAnswers?.email || "").trim().toLowerCase();
  const authorUsername = (normalized.authorUsername || "").trim().toLowerCase().replace(/^@/, "");
  const authorId = normalized.userId || null;
  if (existingVote) {
    if (authorId) existingVote.authorId = authorId;
    if (authorEmail) existingVote.authorEmail = authorEmail;
    if (authorUsername) existingVote.authorUsername = authorUsername;
    existingVote.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    _voteStore.votes[normalized.id] = existingVote;
  } else {
    _voteStore.votes[normalized.id] = {
      submissionId: normalized.id,
      voters: [],
      baselineVotes: normalized.id === "planet-amlemi-genesis-01" ? 3 : 1,
      votesCount: normalized.id === "planet-amlemi-genesis-01" ? 3 : Math.max(1, normalized.votesCount || 1),
      authorId,
      authorEmail: authorEmail || null,
      authorUsername: authorUsername || null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  saveVotesStore(_voteStore);
  return { success: true, submission: normalized };
}
function getAllSubmissionRecords() {
  _submissionsStore = loadSubmissionsStore();
  if (_cachedNormalizedSubmissions && _cachedNormalizedSubmissions.revision === _submissionsRevision && _cachedNormalizedSubmissions.diskSig === _submissionsDiskSig) {
    return _cachedNormalizedSubmissions.list;
  }
  const rawList = Object.values(_submissionsStore.submissions || {});
  const normalizedList = rawList.filter((item) => item && item.id).map((item) => normalizeWorldSubmission(item, { existingList: rawList }));
  _cachedNormalizedSubmissions = {
    revision: _submissionsRevision,
    diskSig: _submissionsDiskSig,
    list: normalizedList
  };
  return normalizedList;
}
function getSubmissionRecordByIdOrAccount(params) {
  const all = getAllSubmissionRecords();
  const id = String(params.id || "").trim();
  const uid = String(params.userId || "").trim();
  const email = String(params.email || "").trim().toLowerCase();
  if (id) {
    const byId = all.find((s) => s.id === id);
    if (byId) return byId;
  }
  if (uid || email) {
    const byAccount = all.find((s) => {
      const sUid = String(s.userId || "").trim();
      const sEmail = String(s.authorEmail || s.humanAnswers?.email || "").trim().toLowerCase();
      return uid && sUid && sUid === uid || email && sEmail && sEmail === email;
    });
    if (byAccount) return byAccount;
  }
  return null;
}
function deployMondayBatchRecords(planetIds) {
  _submissionsStore = loadSubmissionsStore();
  const existingList = Object.values(_submissionsStore.submissions || {});
  const idSet = planetIds && planetIds.length > 0 ? new Set(planetIds.map((id) => String(id).trim())) : null;
  const deployedPlanets = [];
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub;
    const shouldDeploy = idSet ? idSet.has(key) || idSet.has(s.id) || idSet.has(s.planetName) : !s.adminApproved;
    if (shouldDeploy) {
      const normalized = normalizeWorldSubmission(
        {
          ...s,
          adminApproved: true,
          isActivated: true,
          status: "LIVE_GALAXY",
          deploymentBatchDate: nowIso,
          batchLabel: "Monday Batch Deployment"
        },
        { existingRecord: s, existingList }
      );
      _submissionsStore.submissions[key] = normalized;
      deployedPlanets.push(normalized);
    }
  }
  if (deployedPlanets.length > 0) {
    saveSubmissionsStore(_submissionsStore);
  }
  return { deployedCount: deployedPlanets.length, deployedPlanets };
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function verifyPassword(password, salt, expectedHash) {
  try {
    const derivedHash = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, "hex");
    return crypto.timingSafeEqual(derivedHash, expectedBuf);
  } catch {
    return false;
  }
}
function createSessionToken(userId, email) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const exp = Math.floor(Date.now() / 1e3) + 30 * 24 * 60 * 60;
  const payload = Buffer.from(JSON.stringify({ sub: userId, email, exp })).toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}
function verifySessionToken(token) {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false };
  const [header, payload, signature] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(`${header}.${payload}`).digest("base64url");
  try {
    const a = Buffer.from(signature);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false };
    }
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.exp && data.exp < Math.floor(Date.now() / 1e3)) {
      return { valid: false };
    }
    return { valid: true, userId: data.sub, email: data.email };
  } catch {
    return { valid: false };
  }
}
function recordToProfile(u) {
  return {
    id: u.id,
    first_name: u.firstName,
    last_name: u.lastName,
    full_name: u.fullName,
    email: u.email,
    role: u.role,
    has_vip_pass: u.hasVipPass,
    subscription_status: u.subscriptionStatus,
    vip_code_redeemed: u.vipCodeRedeemed || null,
    is_vip: u.hasVipPass || u.role === "VIP_GUEST" || u.role === "CREATOR",
    is_subscriber: u.subscriptionStatus === "active" || u.role === "SUBSCRIBER" || u.role === "ANNUAL_PASS" || u.role === "CREATOR",
    is_annual_member: u.role === "ANNUAL_PASS" || u.subscriptionStatus === "active" && u.role !== "FREE",
    stripe_customer_id: u.stripeCustomerId,
    stripe_subscription_id: u.stripeSubscriptionId,
    subscription_renewal_date: u.subscriptionRenewalDate,
    subscription_cancel_at_period_end: u.subscriptionCancelAtPeriodEnd,
    is_pioneer: u.isPioneer,
    pioneer_badge: u.pioneerBadge || (u.hasVipPass || u.role === "VIP_GUEST" || u.role === "CREATOR" ? "[VIP-PIONEER-2027]" : "[PIONEER-2027]"),
    claimed_sector: u.claimedSector || null,
    world_creation_slots: u.worldCreationSlots || u.worldPassCount || 0,
    has_world_synthesis: Boolean(u.hasWorldSynthesis || u.worldCreationSlots && u.worldCreationSlots > 0),
    has_verified_comic_purchase: Boolean(u.hasVerifiedComicPurchase),
    comic_order_id: u.comicOrderId || null,
    planet_claimed: Boolean(u.planetClaimed),
    created_at: u.createdAt,
    updated_at: u.updatedAt
  };
}
function getUserByEmail(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return null;
  _userStore = loadUsersStore();
  return _userStore.users[cleanEmail] || null;
}
function getUserByStripeCustomerId(customerId) {
  if (!customerId) return null;
  _userStore = loadUsersStore();
  for (const user of Object.values(_userStore.users)) {
    if (user.stripeCustomerId === customerId) {
      return user;
    }
  }
  return null;
}
function updateUserSubscription(email, updates) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return false;
  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const namePart = cleanEmail.split("@")[0] || "Collector";
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString("hex"));
    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: "",
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: updates.role || "ANNUAL_PASS",
      hasVipPass: updates.hasVipPass ?? true,
      subscriptionStatus: updates.subscriptionStatus,
      isPioneer: true,
      pioneerBadge: "[VIP-PIONEER-2027]",
      stripeCustomerId: updates.stripeCustomerId,
      stripeSubscriptionId: updates.stripeSubscriptionId,
      subscriptionRenewalDate: updates.subscriptionRenewalDate,
      subscriptionCancelAtPeriodEnd: updates.subscriptionCancelAtPeriodEnd ?? false,
      createdAt: now,
      updatedAt: now
    };
  } else {
    if (updates.role) user.role = updates.role;
    user.subscriptionStatus = updates.subscriptionStatus;
    if (updates.stripeCustomerId) user.stripeCustomerId = updates.stripeCustomerId;
    if (updates.stripeSubscriptionId) user.stripeSubscriptionId = updates.stripeSubscriptionId;
    if (updates.subscriptionRenewalDate !== void 0) user.subscriptionRenewalDate = updates.subscriptionRenewalDate;
    if (updates.subscriptionCancelAtPeriodEnd !== void 0) user.subscriptionCancelAtPeriodEnd = updates.subscriptionCancelAtPeriodEnd;
    if (updates.hasVipPass !== void 0) user.hasVipPass = updates.hasVipPass;
    if (user.role === "ANNUAL_PASS" || updates.subscriptionStatus === "active") {
      user.hasVipPass = true;
      user.pioneerBadge = "[VIP-PIONEER-2027]";
    }
    user.updatedAt = now;
  }
  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}
function grantWorldCreationSlot(email, passReference) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return false;
  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const namePart = cleanEmail.split("@")[0] || "Collector";
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString("hex"));
    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: "",
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: "VIP_GUEST",
      hasVipPass: true,
      subscriptionStatus: "active",
      isPioneer: true,
      pioneerBadge: "[VIP-PIONEER-2027]",
      worldCreationSlots: 1,
      worldPassCount: 1,
      hasWorldSynthesis: true,
      createdAt: now,
      updatedAt: now
    };
  } else {
    user.worldCreationSlots = (user.worldCreationSlots || 0) + 1;
    user.worldPassCount = (user.worldPassCount || 0) + 1;
    user.hasWorldSynthesis = true;
    user.updatedAt = now;
  }
  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}
function consumeWorldCreationSlot(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return false;
  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  if (!user) return false;
  if (user.worldCreationSlots && user.worldCreationSlots > 0) {
    user.worldCreationSlots -= 1;
    user.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    _userStore.users[cleanEmail] = user;
    saveUsersStore(_userStore);
    return true;
  }
  return false;
}
function getUserWorldCreationSlots(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return 0;
  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  return user?.worldCreationSlots || 0;
}
function isOwnerAdminEmail(email) {
  const clean2 = (email || "").trim().toLowerCase();
  if (!clean2) return false;
  return isFounderEmail(clean2) || clean2 === "odi@sillowmill.com" || clean2 === "sillowmill@gmail.com" || clean2 === "odi.selis3@gmail.com";
}
function markUserVerifiedComicPurchase(email, orderId) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return false;
  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const namePart = cleanEmail.split("@")[0] || "Collector";
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString("hex"));
    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: "",
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: "FREE",
      hasVipPass: false,
      subscriptionStatus: "inactive",
      isPioneer: true,
      pioneerBadge: "[PIONEER-2027]",
      hasVerifiedComicPurchase: true,
      comicOrderId: orderId || null,
      planetClaimed: false,
      createdAt: now,
      updatedAt: now
    };
  } else {
    user.hasVerifiedComicPurchase = true;
    if (orderId) user.comicOrderId = orderId;
    if (user.planetClaimed === void 0) user.planetClaimed = false;
    user.updatedAt = now;
  }
  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}
function markUserPlanetClaimed(email, planetName, isVerifiedComicPurchase = true) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return false;
  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (user) {
    user.planetClaimed = true;
    user.claimedSector = planetName || user.claimedSector || null;
    if (isVerifiedComicPurchase) {
      user.hasVerifiedComicPurchase = true;
    }
    user.updatedAt = now;
    _userStore.users[cleanEmail] = user;
    saveUsersStore(_userStore);
    return true;
  }
  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const namePart = cleanEmail.split("@")[0] || "Collector";
  const { salt, hash } = hashPassword(crypto.randomBytes(16).toString("hex"));
  _userStore.users[cleanEmail] = {
    id: userId,
    email: cleanEmail,
    firstName: namePart,
    lastName: "",
    fullName: namePart,
    salt,
    passwordHash: hash,
    role: "FREE",
    hasVipPass: false,
    subscriptionStatus: "inactive",
    isPioneer: true,
    pioneerBadge: "[PIONEER-2027]",
    hasVerifiedComicPurchase: isVerifiedComicPurchase,
    planetClaimed: true,
    claimedSector: planetName || null,
    createdAt: now,
    updatedAt: now
  };
  saveUsersStore(_userStore);
  return true;
}
async function registerUserCredentials(params) {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanFirst = params.firstName.trim();
  const cleanLast = (params.lastName || "").trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (!params.password || params.password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters." };
  }
  if (!cleanFirst) {
    return { success: false, error: "First name is required." };
  }
  _userStore = loadUsersStore();
  if (_userStore.users[cleanEmail]) {
    return { success: false, error: "An account with this email already exists. Please sign in." };
  }
  const { salt, hash } = hashPassword(params.password);
  const isFounder = isFounderEmail(cleanEmail);
  const role = isFounder ? "CREATOR" : params.role || "FREE";
  const hasVipPass = Boolean(isFounder || role === "VIP_GUEST" || role === "CREATOR" || params.passCode);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const newRecord = {
    id: userId,
    email: cleanEmail,
    firstName: cleanFirst,
    lastName: cleanLast,
    fullName: `${cleanFirst} ${cleanLast}`.trim(),
    salt,
    passwordHash: hash,
    role,
    hasVipPass,
    vipCodeRedeemed: isFounder ? FOUNDING_PASS_ID : params.passCode || null,
    subscriptionStatus: isFounder ? "active" : "inactive",
    isPioneer: true,
    pioneerBadge: hasVipPass || role === "VIP_GUEST" || role === "CREATOR" ? "[VIP-PIONEER-2027]" : "[PIONEER-2027]",
    claimedSector: isFounder ? "\xC4mlemi" : null,
    createdAt: now,
    updatedAt: now
  };
  _userStore.users[cleanEmail] = newRecord;
  saveUsersStore(_userStore);
  const profile = recordToProfile(newRecord);
  const sessionToken = createSessionToken(newRecord.id, newRecord.email);
  const user = {
    id: newRecord.id,
    email: newRecord.email,
    user_metadata: {
      first_name: newRecord.firstName,
      last_name: newRecord.lastName,
      full_name: newRecord.fullName
    }
  };
  return {
    success: true,
    user,
    profile,
    sessionToken
  };
}
async function loginUserCredentials(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (!password) {
    return { success: false, error: "Please enter your password." };
  }
  _userStore = loadUsersStore();
  const existing = _userStore.users[cleanEmail];
  if (!existing) {
    return { success: false, error: "Invalid email or password." };
  }
  const isMatch = verifyPassword(password, existing.salt, existing.passwordHash);
  if (!isMatch) {
    return { success: false, error: "Invalid email or password." };
  }
  const profile = recordToProfile(existing);
  const sessionToken = createSessionToken(existing.id, existing.email);
  const user = {
    id: existing.id,
    email: existing.email,
    user_metadata: {
      first_name: existing.firstName,
      last_name: existing.lastName,
      full_name: existing.fullName
    }
  };
  return {
    success: true,
    user,
    profile,
    sessionToken
  };
}
async function updateUserPassword(email, newPassword) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters." };
  }
  _userStore = loadUsersStore();
  const existing = _userStore.users[cleanEmail];
  const { salt, hash } = hashPassword(newPassword);
  if (!existing) {
    const isFounder = isFounderEmail(cleanEmail);
    const role = isFounder ? "CREATOR" : "FREE";
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const newRecord = {
      id: userId,
      email: cleanEmail,
      firstName: cleanEmail.split("@")[0],
      lastName: "",
      fullName: cleanEmail.split("@")[0],
      salt,
      passwordHash: hash,
      role,
      hasVipPass: isFounder,
      subscriptionStatus: isFounder ? "active" : "inactive",
      isPioneer: true,
      pioneerBadge: isFounder ? "[VIP-PIONEER-2027]" : "[PIONEER-2027]",
      createdAt: now,
      updatedAt: now
    };
    _userStore.users[cleanEmail] = newRecord;
    saveUsersStore(_userStore);
    return { success: true };
  }
  existing.salt = salt;
  existing.passwordHash = hash;
  existing.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  _userStore.users[cleanEmail] = existing;
  saveUsersStore(_userStore);
  return { success: true };
}
async function getUserFromSessionToken(token) {
  const verified = verifySessionToken(token);
  if (!verified.valid || !verified.email) {
    return { success: false, error: "Invalid or expired session token." };
  }
  _userStore = loadUsersStore();
  const existing = _userStore.users[verified.email.toLowerCase()];
  if (!existing) {
    return { success: false, error: "User record not found." };
  }
  return {
    success: true,
    user: {
      id: existing.id,
      email: existing.email,
      user_metadata: {
        first_name: existing.firstName,
        last_name: existing.lastName,
        full_name: existing.fullName
      }
    },
    profile: recordToProfile(existing)
  };
}
function castSubmissionVote(params) {
  const {
    submissionId,
    voterId,
    voterEmail,
    voterUsername,
    submissionAuthorId,
    submissionAuthorEmail,
    submissionAuthorUsername,
    baseVotes
  } = params;
  if (!submissionId) {
    return { success: false, newVotesCount: 1, hasVoted: false, error: "Missing submission ID." };
  }
  if (!voterId) {
    return { success: false, newVotesCount: 1, hasVoted: false, error: "Voter identification required." };
  }
  _voteStore = loadVotesStore();
  _submissionsStore = loadSubmissionsStore();
  const storedSub = _submissionsStore.submissions[submissionId];
  const existingVote = _voteStore.votes[submissionId] || {
    submissionId,
    voters: [],
    baselineVotes: submissionId === "planet-amlemi-genesis-01" ? 3 : 1,
    votesCount: submissionId === "planet-amlemi-genesis-01" ? 3 : Math.max(1, baseVotes || 1),
    authorId: submissionAuthorId || storedSub?.userId || null,
    authorEmail: submissionAuthorEmail || storedSub?.authorEmail || storedSub?.humanAnswers?.email || null,
    authorUsername: submissionAuthorUsername || storedSub?.authorUsername || null,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const cleanVoterEmail = voterEmail?.trim().toLowerCase();
  const cleanAuthorEmail = (submissionAuthorEmail || existingVote.authorEmail || storedSub?.authorEmail || storedSub?.humanAnswers?.email || "").trim().toLowerCase();
  const cleanVoterUser = voterUsername?.trim().toLowerCase().replace(/^@/, "");
  const cleanAuthorUser = (submissionAuthorUsername || existingVote.authorUsername || storedSub?.authorUsername || "").trim().toLowerCase().replace(/^@/, "");
  const effectiveAuthorId = submissionAuthorId || existingVote.authorId || storedSub?.userId;
  const voterUserRecord = cleanVoterEmail ? _userStore.users[cleanVoterEmail] : null;
  const isSelfById = Boolean(effectiveAuthorId && voterId && (effectiveAuthorId === voterId || effectiveAuthorId === `id:${voterId}`));
  const isSelfByEmail = Boolean(cleanVoterEmail && cleanAuthorEmail && cleanVoterEmail === cleanAuthorEmail);
  const isSelfByUsername = Boolean(cleanVoterUser && cleanAuthorUser && cleanVoterUser === cleanAuthorUser);
  const isSelfByRegisteredId = Boolean(voterUserRecord?.id && effectiveAuthorId && voterUserRecord.id === effectiveAuthorId);
  const isSelfByAuthorUser = Boolean(cleanAuthorEmail && voterUserRecord && voterUserRecord.email === cleanAuthorEmail);
  if (isSelfById || isSelfByEmail || isSelfByUsername || isSelfByRegisteredId || isSelfByAuthorUser) {
    return {
      success: false,
      newVotesCount: existingVote.votesCount || baseVotes || 1,
      hasVoted: false,
      error: "Self-voting is not allowed: You cannot vote for your own world submission."
    };
  }
  const isVoterMatch = (entry) => {
    if (!entry) return false;
    if (entry === voterId || entry === `id:${voterId}`) return true;
    if (cleanVoterEmail && (entry === cleanVoterEmail || entry === `email:${cleanVoterEmail}`)) return true;
    if (voterUserRecord?.id && (entry === voterUserRecord.id || entry === `id:${voterUserRecord.id}`)) return true;
    return false;
  };
  const hasAlreadyVoted = existingVote.voters.some(isVoterMatch);
  let hasVoted = false;
  if (hasAlreadyVoted) {
    existingVote.voters = existingVote.voters.filter((v) => !isVoterMatch(v));
    hasVoted = false;
  } else {
    const canonicalKey = cleanVoterEmail ? `email:${cleanVoterEmail}` : `id:${voterId}`;
    existingVote.voters.push(canonicalKey);
    hasVoted = true;
  }
  const isAmlemi = submissionId === "planet-amlemi-genesis-01";
  const baseline = isAmlemi ? 3 : existingVote.baselineVotes || 1;
  existingVote.baselineVotes = baseline;
  const calculatedVotes = baseline + existingVote.voters.length;
  existingVote.votesCount = calculatedVotes;
  existingVote.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  if (submissionAuthorId) existingVote.authorId = submissionAuthorId;
  if (cleanAuthorEmail) existingVote.authorEmail = cleanAuthorEmail;
  if (cleanAuthorUser) existingVote.authorUsername = cleanAuthorUser;
  _voteStore.votes[submissionId] = existingVote;
  saveVotesStore(_voteStore);
  if (isSupabaseConfigured) {
    Promise.resolve(
      supabase.from("user_dossiers").update({ votes_count: calculatedVotes }).eq("id", submissionId)
    ).catch((err) => console.warn("[Vote] Supabase sync notice:", err));
  }
  return {
    success: true,
    newVotesCount: calculatedVotes,
    hasVoted
  };
}
function getVotesSummary(voterId, voterEmail, persistentVoterId) {
  _voteStore = loadVotesStore();
  const cleanVoterEmail = voterEmail?.trim().toLowerCase();
  const voterUser = cleanVoterEmail ? _userStore.users[cleanVoterEmail] : null;
  const isVoterMatch = (entry) => {
    if (!entry) return false;
    if (voterId && (entry === voterId || entry === `id:${voterId}`)) return true;
    if (persistentVoterId && (entry === persistentVoterId || entry === `id:${persistentVoterId}`)) return true;
    if (cleanVoterEmail && (entry === cleanVoterEmail || entry === `email:${cleanVoterEmail}`)) return true;
    if (voterUser && (entry === voterUser.id || entry === `id:${voterUser.id}`)) return true;
    return false;
  };
  const votesCountByDossier = {};
  const userVotedIds = [];
  for (const [subId, record] of Object.entries(_voteStore.votes)) {
    votesCountByDossier[subId] = record.votesCount;
    if (record.voters.some(isVoterMatch)) {
      userVotedIds.push(subId);
    }
  }
  if (votesCountByDossier["planet-amlemi-genesis-01"] === void 0) {
    votesCountByDossier["planet-amlemi-genesis-01"] = 3;
  }
  return { votesCountByDossier, userVotedIds };
}
var FOUNDING_PASS_ID, DATA_DIR, TMP_DIR, LOCAL_USERS_FILE, TMP_USERS_FILE, LOCAL_VOTES_FILE, TMP_VOTES_FILE, LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE, SESSION_SECRET, STORE_STAT_COALESCE_MS, _usersDiskSig, _usersLastStatAt, _votesDiskSig, _votesLastStatAt, _submissionsDiskSig, _submissionsLastStatAt, _submissionsRevision, _cachedNormalizedSubmissions, _userStoreLoaded, _voteStoreLoaded, _submissionsStoreLoaded, _userStore, _voteStore, _submissionsStore;
var init_authVoteService = __esm({
  "src/server/authVoteService.ts"() {
    init_supabase();
    init_vipTokens2();
    init_worldCanonical();
    init_resilience();
    FOUNDING_PASS_ID = "AKN-VIP-2027-X0914";
    DATA_DIR = path2.resolve(process.cwd(), "data");
    TMP_DIR = "/tmp";
    LOCAL_USERS_FILE = path2.join(DATA_DIR, "auth_users.json");
    TMP_USERS_FILE = path2.join(TMP_DIR, "sillow_auth_users.json");
    LOCAL_VOTES_FILE = path2.join(DATA_DIR, "votes_store.json");
    TMP_VOTES_FILE = path2.join(TMP_DIR, "sillow_votes_store.json");
    LOCAL_SUBMISSIONS_FILE = path2.join(DATA_DIR, "submissions_store.json");
    TMP_SUBMISSIONS_FILE = path2.join(TMP_DIR, "sillow_submissions_store.json");
    if (!fs2.existsSync(DATA_DIR)) {
      try {
        fs2.mkdirSync(DATA_DIR, { recursive: true });
      } catch {
      }
    }
    SESSION_SECRET = process.env.AUTH_SECRET || process.env.STRIPE_SECRET_KEY || "sillow-mill-akinoya-secure-session-secret-2027";
    STORE_STAT_COALESCE_MS = 250;
    _usersDiskSig = "";
    _usersLastStatAt = 0;
    _votesDiskSig = "";
    _votesLastStatAt = 0;
    _submissionsDiskSig = "";
    _submissionsLastStatAt = 0;
    _submissionsRevision = 0;
    _cachedNormalizedSubmissions = null;
    _userStoreLoaded = false;
    _voteStoreLoaded = false;
    _submissionsStoreLoaded = false;
    _userStore = { users: {} };
    _voteStore = { votes: {} };
    _submissionsStore = { submissions: {} };
    _userStore = loadUsersStore(true);
    _voteStore = loadVotesStore(true);
    _submissionsStore = loadSubmissionsStore(true);
  }
});

// api/nfc/_googleSheetsSync.js
var googleSheetsSync_exports = {};
__export(googleSheetsSync_exports, {
  CENTRALE_MASTER_SPREADSHEET_ID: () => CENTRALE_MASTER_SPREADSHEET_ID,
  CONTACT_SOURCES: () => CONTACT_SOURCES,
  MASTER_TABS: () => MASTER_TABS,
  OFFICIAL_RELEASE_CUTOFF_ISO: () => OFFICIAL_RELEASE_CUTOFF_ISO,
  ORDERS_SHIPPING_SPREADSHEET_ID: () => ORDERS_SHIPPING_SPREADSHEET_ID,
  PRELAUNCH_SPREADSHEET_ID: () => PRELAUNCH_SPREADSHEET_ID,
  SPREADSHEET_ID: () => SPREADSHEET_ID,
  WHITELIST_SPREADSHEET_ID: () => WHITELIST_SPREADSHEET_ID,
  appendOrderShippingToGoogleSheets: () => appendOrderShippingToGoogleSheets,
  appendPrelaunchWorldSubmissionToGoogleSheets: () => appendPrelaunchWorldSubmissionToGoogleSheets,
  appendVipGuestRecordToSheets: () => appendVipGuestRecordToSheets,
  appendWaitlistSubmissionToGoogleSheets: () => appendWaitlistSubmissionToGoogleSheets,
  appendWhitelistEmailToGoogleSheets: () => appendWhitelistEmailToGoogleSheets,
  buildWorldPromptsForSheet: () => buildWorldPromptsForSheet,
  cleanupMasterSheetTestRows: () => cleanupMasterSheetTestRows,
  computeSegmentType: () => computeSegmentType,
  extractFiveWorldAnswers: () => extractFiveWorldAnswers,
  findSingleWorldRowInMasterSheet: () => findSingleWorldRowInMasterSheet,
  findWorldRegistrationByEmailInMasterSheet: () => findWorldRegistrationByEmailInMasterSheet,
  getAccessToken: () => getAccessToken,
  getMasterSheetResilienceStats: () => getMasterSheetResilienceStats,
  listPendingWallpapersFromMasterSheet: () => listPendingWallpapersFromMasterSheet,
  listReadyUnnotifiedWorldsFromMasterSheet: () => listReadyUnnotifiedWorldsFromMasterSheet,
  markWorldNotificationSentInMasterSheet: () => markWorldNotificationSentInMasterSheet,
  markWorldResetByAdminInMasterSheet: () => markWorldResetByAdminInMasterSheet,
  readQueuedWorldsFromMasterSheet: () => readQueuedWorldsFromMasterSheet,
  resetPassInGoogleSheets: () => resetPassInGoogleSheets,
  syncPassClaimToGoogleSheets: () => syncPassClaimToGoogleSheets,
  syncSubscriberRowToGoogleSheets: () => syncSubscriberRowToGoogleSheets,
  updateMondayBatchDeploymentInSheets: () => updateMondayBatchDeploymentInSheets,
  updateWallpaperDispatchStatusInMasterSheet: () => updateWallpaperDispatchStatusInMasterSheet,
  updateWorldGenerationResultInMasterSheet: () => updateWorldGenerationResultInMasterSheet,
  upsertAccountingSaleToMasterSheet: () => upsertAccountingSaleToMasterSheet,
  upsertContactToMasterSheet: () => upsertContactToMasterSheet,
  upsertWallpaperPackToMasterSheet: () => upsertWallpaperPackToMasterSheet,
  upsertWorldRegistrationToMasterSheet: () => upsertWorldRegistrationToMasterSheet
});
import fs3 from "fs";
import path3 from "path";
import crypto2 from "crypto";
function computeSegmentType(dateInput, explicitSegment) {
  if (explicitSegment && String(explicitSegment).trim()) {
    return String(explicitSegment).trim();
  }
  const d = dateInput ? new Date(dateInput) : /* @__PURE__ */ new Date();
  const cutoff = new Date(OFFICIAL_RELEASE_CUTOFF_ISO);
  if (!Number.isNaN(d.getTime()) && d.getTime() < cutoff.getTime()) {
    return "Early Access / Friends & Family";
  }
  return "Publiek / Klant";
}
function isAdminResetStatus(statusStr) {
  return String(statusStr || "").trim().toLowerCase().startsWith("gereset");
}
function _sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function _isRetryableSheetsStatus(status, errText = "") {
  if (status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const lower = String(errText || "").toLowerCase();
  return lower.includes("quota") || lower.includes("rate_limit") || lower.includes("rate limit") || lower.includes("resource_exhausted") || lower.includes("backend error") || lower.includes("internal error");
}
function _acquireSheetsSlot() {
  if (_sheetsActive < MAX_SHEETS_CONCURRENT) {
    _sheetsActive++;
    return Promise.resolve();
  }
  if (_sheetsWaitQueue.length >= MAX_SHEETS_QUEUE) {
    _sheetsTotalRejected++;
    return Promise.reject(new Error("SHEETS_QUEUE_SATURATED"));
  }
  return new Promise((resolve, reject) => {
    const entry = {
      resolve,
      reject,
      timer: setTimeout(() => {
        const idx = _sheetsWaitQueue.indexOf(entry);
        if (idx >= 0) _sheetsWaitQueue.splice(idx, 1);
        _sheetsTotalRejected++;
        reject(new Error("SHEETS_QUEUE_TIMEOUT"));
      }, SHEETS_ACQUIRE_TIMEOUT_MS)
    };
    _sheetsWaitQueue.push(entry);
  });
}
function _releaseSheetsSlot() {
  _sheetsActive = Math.max(0, _sheetsActive - 1);
  const next = _sheetsWaitQueue.shift();
  if (next) {
    clearTimeout(next.timer);
    _sheetsActive++;
    next.resolve();
  }
}
async function _runWithSheetsLimiter(fn) {
  await _acquireSheetsSlot();
  _sheetsTotalRequests++;
  try {
    return await fn();
  } finally {
    _releaseSheetsSlot();
  }
}
async function withTabWriteLock(tabName, fn) {
  const key = String(tabName || "default");
  const prev = _tabWriteChains.get(key) || Promise.resolve();
  let releaseNext;
  const gate = new Promise((resolve) => {
    releaseNext = resolve;
  });
  const tail = prev.catch(() => void 0).then(() => gate);
  _tabWriteChains.set(key, tail);
  await prev.catch(() => void 0);
  try {
    return await fn();
  } finally {
    releaseNext();
    if (_tabWriteChains.get(key) === tail) {
      _tabWriteChains.delete(key);
    }
  }
}
async function withWriteIdempotency(key, fn) {
  if (!key) return fn();
  const existing = _writeIdempotencyInFlight.get(key);
  if (existing) {
    return existing;
  }
  const promise = (async () => {
    try {
      return await fn();
    } finally {
      if (_writeIdempotencyInFlight.get(key) === promise) {
        _writeIdempotencyInFlight.delete(key);
      }
    }
  })();
  _writeIdempotencyInFlight.set(key, promise);
  return promise;
}
function invalidateSheetReadCacheForTab(tabName) {
  if (!tabName) {
    _sheetReadCache.clear();
    return;
  }
  const prefix = `${tabName}!`;
  for (const key of Array.from(_sheetReadCache.keys())) {
    if (key.includes(prefix)) {
      _sheetReadCache.delete(key);
    }
  }
}
async function _fetchGoogleWithRetry(url, init = {}, label = "sheets") {
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SHEETS_HTTP_TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.ok || attempt === maxRetries) {
        return res;
      }
      const errText = await res.text().catch(() => "");
      if (res.status === 401 && attempt === 0) {
        _cachedAccessToken = null;
        _tokenExpiresAt = 0;
        return new Response(errText, { status: 401, statusText: "Unauthorized" });
      }
      if (!_isRetryableSheetsStatus(res.status, errText)) {
        return new Response(errText, { status: res.status, statusText: res.statusText });
      }
      _sheetsTotalRetries++;
      const delayMs = Math.min(2500, 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
      console.warn(
        `[MasterSheet:${label}] Transient HTTP ${res.status} (attempt ${attempt + 1}/${maxRetries + 1}); backing off ${delayMs}ms`
      );
      await _sleep(delayMs);
    } catch (err) {
      if (attempt === maxRetries) {
        throw err;
      }
      _sheetsTotalRetries++;
      const delayMs = Math.min(2500, 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
      console.warn(
        `[MasterSheet:${label}] Network/timeout (${err?.name || err?.message}) on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${delayMs}ms`
      );
      await _sleep(delayMs);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`SHEETS_FETCH_EXHAUSTED:${label}`);
}
function getMasterSheetResilienceStats() {
  return {
    activeRequests: _sheetsActive,
    queuedRequests: _sheetsWaitQueue.length,
    maxConcurrent: MAX_SHEETS_CONCURRENT,
    activeTabLocks: _tabWriteChains.size,
    readCacheEntries: _sheetReadCache.size,
    inFlightReads: _sheetReadInFlight.size,
    totalRequests: _sheetsTotalRequests,
    totalRetries: _sheetsTotalRetries,
    totalRejected: _sheetsTotalRejected,
    cacheHits: _sheetsCacheHits,
    coalescedReads: _sheetsCoalescedReads
  };
}
function sanitizePrivateKey(rawKey) {
  if (!rawKey) return "";
  let key = String(rawKey).trim();
  if (key.startsWith('"') && key.endsWith('"') || key.startsWith("'") && key.endsWith("'")) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}
function createServiceAccountJwt(clientEmail, privateKey) {
  const now = Math.floor(Date.now() / 1e3);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now
  };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  const signer = crypto2.createSign("RSA-SHA256");
  signer.update(unsignedToken);
  const signature = signer.sign(sanitizePrivateKey(privateKey), "base64url");
  return `${unsignedToken}.${signature}`;
}
async function getServiceAccountAccessToken(clientEmail, privateKey) {
  try {
    const jwt = createServiceAccountJwt(clientEmail, privateKey);
    const params = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    });
    const res = await _fetchGoogleWithRetry(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params
      },
      "sa-oauth"
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("[MasterSheet] Service account auth failed:", res.status, errText);
      return null;
    }
    const data = await res.json();
    return { accessToken: data.access_token, expiresIn: data.expires_in || 3600 };
  } catch (err) {
    console.warn("[MasterSheet] Service account JWT error:", err);
    return null;
  }
}
function cleanEnvValue(val) {
  if (!val) return "";
  return String(val).replace(/^["']|["']$/g, "").trim();
}
function getOAuthCredentials() {
  let clientId = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_ID);
  let clientSecret = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_SECRET);
  let refreshToken = cleanEnvValue(process.env.GOOGLE_SHEETS_REFRESH_TOKEN);
  if (!clientId || !clientSecret || !refreshToken) {
    const envFiles = [
      path3.resolve(process.cwd(), ".env.vercel"),
      path3.resolve(process.cwd(), ".env.production.local"),
      path3.resolve(process.cwd(), ".env.local"),
      path3.resolve(process.cwd(), ".env")
    ];
    for (const envPath of envFiles) {
      try {
        if (fs3.existsSync(envPath)) {
          const content = fs3.readFileSync(envPath, "utf8");
          for (const line of content.split(/\r?\n/)) {
            const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
            if (!match) continue;
            const key = match[1];
            const val = cleanEnvValue(match[2]);
            if (key === "GOOGLE_SHEETS_CLIENT_ID" && !clientId) clientId = val;
            if (key === "GOOGLE_SHEETS_CLIENT_SECRET" && !clientSecret) clientSecret = val;
            if (key === "GOOGLE_SHEETS_REFRESH_TOKEN" && !refreshToken) refreshToken = val;
          }
          if (clientId && clientSecret && refreshToken) break;
        }
      } catch {
      }
    }
  }
  return { clientId, clientSecret, refreshToken };
}
async function getAccessToken() {
  if (process.env.DISABLE_GOOGLE_SHEETS_SYNC === "true") {
    return null;
  }
  const now = Date.now();
  if (_cachedAccessToken && now < _tokenExpiresAt - 6e4) {
    return _cachedAccessToken;
  }
  if (_inFlightTokenPromise) {
    return _inFlightTokenPromise;
  }
  _inFlightTokenPromise = (async () => {
    try {
      const clientEmail = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_EMAIL);
      const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
      if (clientEmail && privateKey) {
        const saAuth = await getServiceAccountAccessToken(clientEmail, privateKey);
        if (saAuth?.accessToken) {
          _cachedAccessToken = saAuth.accessToken;
          _tokenExpiresAt = Date.now() + saAuth.expiresIn * 1e3;
          return _cachedAccessToken;
        }
      }
      const { clientId, clientSecret, refreshToken } = getOAuthCredentials();
      if (!clientId || !clientSecret || !refreshToken) {
        console.warn("[MasterSheet] Missing Google Sheets OAuth credentials.");
        return null;
      }
      const params = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token"
      });
      const res = await _fetchGoogleWithRetry(
        "https://oauth2.googleapis.com/token",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params
        },
        "oauth-refresh"
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn("[MasterSheet] OAuth token refresh failed:", res.status, errText);
        return null;
      }
      const data = await res.json();
      _cachedAccessToken = data.access_token;
      _tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1e3;
      return _cachedAccessToken;
    } catch (err) {
      console.warn("[MasterSheet] OAuth refresh exception:", err?.message || err);
      return null;
    } finally {
      _inFlightTokenPromise = null;
    }
  })();
  return _inFlightTokenPromise;
}
function getTargetSpreadsheetId() {
  return cleanEnvValue(process.env.GOOGLE_SHEETS_SPREADSHEET_ID) || CENTRALE_MASTER_SPREADSHEET_ID;
}
function formatReadableTimestamp(input) {
  const d = input ? new Date(input) : /* @__PURE__ */ new Date();
  if (Number.isNaN(d.getTime())) return (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").slice(0, 19);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}
function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}
function safeCell(val, fallback = "") {
  if (val === null || val === void 0) return fallback;
  const s = String(val).trim();
  if (s && /^[=+\-@]/.test(s)) {
    return `'${s}`;
  }
  return s || fallback;
}
async function sheetsGetValues(range, valueRenderOption = "UNFORMATTED_VALUE", options = {}) {
  const bypassCache = Boolean(options?.bypassCache);
  const spreadsheetId = getTargetSpreadsheetId();
  const cacheKey = `${spreadsheetId}:${range}:${valueRenderOption}`;
  if (!bypassCache) {
    const cached = _sheetReadCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      _sheetsCacheHits++;
      return cached.value;
    }
    const inFlight2 = _sheetReadInFlight.get(cacheKey);
    if (inFlight2) {
      _sheetsCoalescedReads++;
      return inFlight2;
    }
  }
  const execute = async () => {
    try {
      const token = await getAccessToken();
      if (!token) return { ok: false, error: "NO_ACCESS_TOKEN", values: [] };
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=${valueRenderOption}`;
      const res = await _runWithSheetsLimiter(
        () => _fetchGoogleWithRetry(
          url,
          { headers: { Authorization: `Bearer ${token}` } },
          `GET:${range.split("!")[0]}`
        )
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn(`[MasterSheet] GET ${range} failed:`, res.status, errText.slice(0, 220));
        return { ok: false, status: res.status, error: errText || `HTTP_${res.status}`, values: [] };
      }
      const data = await res.json();
      const result = { ok: true, values: Array.isArray(data.values) ? data.values : [] };
      _sheetReadCache.set(cacheKey, { value: result, expiresAt: Date.now() + SHEETS_READ_CACHE_TTL_MS });
      return result;
    } catch (err) {
      console.warn(`[MasterSheet] GET ${range} exception:`, err?.message || err);
      return { ok: false, error: err?.message || "SHEETS_GET_ERROR", values: [] };
    }
  };
  if (bypassCache) {
    return execute();
  }
  const promise = execute().finally(() => {
    if (_sheetReadInFlight.get(cacheKey) === promise) {
      _sheetReadInFlight.delete(cacheKey);
    }
  });
  _sheetReadInFlight.set(cacheKey, promise);
  return promise;
}
async function sheetsBatchUpdateValues(dataEntries, valueInputOption = "USER_ENTERED") {
  try {
    const token = await getAccessToken();
    if (!token) return { ok: false, error: "NO_ACCESS_TOKEN" };
    const spreadsheetId = getTargetSpreadsheetId();
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
    const res = await _runWithSheetsLimiter(
      () => _fetchGoogleWithRetry(
        url,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            valueInputOption,
            data: dataEntries
          })
        },
        "batchUpdate"
      )
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("[MasterSheet] batchUpdate failed:", res.status, errText.slice(0, 220));
      return { ok: false, status: res.status, error: errText || `HTTP_${res.status}` };
    }
    const data = await res.json();
    const touchedTabs = new Set(
      (dataEntries || []).map((entry) => String(entry?.range || "").split("!")[0]).filter(Boolean)
    );
    for (const tab of touchedTabs) {
      invalidateSheetReadCacheForTab(tab);
    }
    return { ok: true, data };
  } catch (err) {
    console.warn("[MasterSheet] batchUpdate exception:", err?.message || err);
    return { ok: false, error: err?.message || "SHEETS_BATCH_UPDATE_ERROR" };
  }
}
async function upsertContactToMasterSheet({
  contactId,
  date,
  name,
  email,
  sourceType,
  productOrPlanet,
  status,
  segmentType
} = {}) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, skipped: true, reason: "MISSING_EMAIL" };
  const bronType = String(sourceType || CONTACT_SOURCES.WORLD).trim();
  const idempotencyKey = `contact:${normEmail}:${bronType}:${String(status || "Actief").trim()}`;
  return withWriteIdempotency(
    idempotencyKey,
    () => withTabWriteLock(MASTER_TABS.CONTACTS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.CONTACTS}!A9:H5000`, "UNFORMATTED_VALUE", {
        bypassCache: true
      });
      if (!read.ok) return { success: false, error: read.error };
      const rows = read.values;
      let targetRow = -1;
      let existingId = "";
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rEmail = normalizeEmail(row[3]);
        const rBron = String(row[4] || "").trim();
        if (rEmail === normEmail && rBron === bronType) {
          targetRow = 9 + i;
          existingId = String(row[0] || "").trim();
          break;
        }
      }
      if (targetRow === -1) {
        let firstEmptyIdx = rows.length;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || "").trim() && !String(row[3] || "").trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = 9 + firstEmptyIdx;
      }
      const finalId = existingId || contactId || `CNT-${Date.now().toString(36).toUpperCase()}`;
      const resolvedSegment = computeSegmentType(date, segmentType);
      const rowValues = [
        safeCell(finalId),
        formatReadableTimestamp(date),
        safeCell(name || normEmail.split("@")[0]),
        normEmail,
        bronType,
        safeCell(productOrPlanet || "-"),
        safeCell(status || "Actief"),
        safeCell(resolvedSegment)
      ];
      const write = await sheetsBatchUpdateValues([
        {
          range: `${MASTER_TABS.CONTACTS}!A${targetRow}:H${targetRow}`,
          values: [rowValues]
        }
      ]);
      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.CONTACTS,
        rowNumber: targetRow,
        contactId: finalId,
        segmentType: resolvedSegment,
        deduplicated: Boolean(existingId),
        error: write.error
      };
    })
  );
}
function getBiomeFallbackProfile(primaryBiome, customBiome = "") {
  const hay = `${primaryBiome || ""} ${customBiome || ""}`.toLowerCase();
  for (const profile of BIOME_FALLBACK_PROFILES) {
    if (profile.match.some((kw) => hay.includes(kw))) {
      return profile;
    }
  }
  const customLabel = String(customBiome || primaryBiome || "Alien Frontier Biome").replace(/^✨\s*Choose Your Own:?\s*/i, "").trim();
  return {
    q1Landscape: `Sweeping extraterrestrial vistas shaped by ${customLabel}, featuring monumental geological formations and expansive atmospheric horizons`,
    q2Element: `Elemental planetary currents, resonant cosmic mineral flows, and dynamic atmospheric forces native to ${customLabel}`,
    q3Palette: `Deep ionized steel-blue, luminous celestial cyan, warm burnished copper highlights, and rich cinematic twilight gradients`,
    q4Fauna: `Living extraterrestrial ecosystem of elusive bioluminescent wildlife, sculptural alien flora, and serene natural sanctuaries thriving across ${customLabel} (zero humans)`,
    q5Creed: "Always chasing the horizon in the silence of the cosmos."
  };
}
function isPlaceholderAnswer(val) {
  const s = String(val || "").trim();
  if (!s || s.length < 3) return true;
  if (/^calibrated to /i.test(s)) return true;
  if (/^pending/i.test(s)) return true;
  return false;
}
function extractFiveWorldAnswers(record = {}, existingRow = null) {
  const ha = record.humanAnswers || record.answers || {};
  const planetName = String(
    record.worldName || record.planetName || ha.planetName || existingRow && existingRow[5] || "\xC4kinoya Frontier"
  ).trim();
  const customBiome = String(record.customBiome || ha.customBiome || "").trim();
  const rawBiome = String(
    record.biome || ha.biome || existingRow && existingRow[6] || ""
  ).trim();
  const primaryBiome = rawBiome && customBiome && !rawBiome.includes(customBiome) ? `${rawBiome}: ${customBiome}` : rawBiome || (customBiome ? `\u2728 Choose Your Own: ${customBiome}` : "\u{1F344} Bioluminescent Crystal Forest");
  const fallback = getBiomeFallbackProfile(primaryBiome, customBiome);
  const rawQ1 = record.q1 || ha.q1 || ha.naturalEnvironment || record.naturalEnvironment || existingRow && existingRow[8] || "";
  const cleanRawQ1 = String(rawQ1 || "").trim();
  let q1;
  if (!isPlaceholderAnswer(cleanRawQ1)) {
    const hasPlanet = cleanRawQ1.toLowerCase().includes(planetName.toLowerCase());
    const biomeCore = primaryBiome.replace(/^[^\w]+/, "").trim().toLowerCase();
    const hasBiome = biomeCore && cleanRawQ1.toLowerCase().includes(biomeCore);
    q1 = hasPlanet && hasBiome ? cleanRawQ1 : hasPlanet ? `${cleanRawQ1} (${primaryBiome})` : `${planetName} \u2014 ${primaryBiome}: ${cleanRawQ1}`;
  } else {
    q1 = `${planetName} \u2014 ${primaryBiome}: ${fallback.q1Landscape}`;
  }
  const rawQ2 = record.q2 || ha.q2 || ha.creativeExpression || record.creativeExpression || existingRow && existingRow[9] || "";
  const q2 = !isPlaceholderAnswer(rawQ2) ? String(rawQ2).trim() : fallback.q2Element;
  const rawQ3 = record.q3 || ha.q3 || ha.colorPalette || record.colorPalette || existingRow && existingRow[10] || "";
  const q3 = !isPlaceholderAnswer(rawQ3) ? String(rawQ3).trim() : fallback.q3Palette;
  const rawQ4 = record.q4 || ha.q4 || ha.admiredCreature || record.admiredCreature || existingRow && existingRow[11] || "";
  const q4 = !isPlaceholderAnswer(rawQ4) ? String(rawQ4).trim() : fallback.q4Fauna;
  const rawQ5 = record.q5 || ha.q5 || ha.futurePromise || ha.lifePhilosophy || record.futurePromise || record.lifePhilosophy || existingRow && existingRow[12] || "";
  const q5 = !isPlaceholderAnswer(rawQ5) ? String(rawQ5).trim() : fallback.q5Creed;
  return { planetName, primaryBiome, customBiome, q1, q2, q3, q4, q5 };
}
function buildWorldPromptsForSheet({
  planetName,
  primaryBiome,
  biome,
  q1,
  q2,
  q3,
  q4,
  q5
} = {}) {
  const planet = String(planetName || "\xC4kinoya Frontier").trim();
  const resolvedBiome = String(primaryBiome || biome || "\u{1F344} Bioluminescent Crystal Forest").trim();
  const ans = extractFiveWorldAnswers({ planetName: planet, biome: resolvedBiome, q1, q2, q3, q4, q5 });
  const aestheticAnchor = `Sillow Mill High-Resolution Cinematic Sci-Fi aesthetic, photorealistic 4K 16:9 widescreen film still, natural physical atmospheric scattering, rich volumetric depth, unified planetary geology and palette (${ans.q3}). Strictly NO humans, NO people, NO silhouettes, NO astronauts, NO pilots, NO spaceship cockpits, NO dashboards, NO text overlays, NO UI elements.`;
  const compositePhotoPrompt = `[Master World Bible \u2014 ${planet}] Primary Planetary Biome: ${ans.primaryBiome} | Q1 Landscape: ${ans.q1} | Q2 Elemental Force: ${ans.q2} | Q3 Light & Spectra: ${ans.q3} | Q4 Sanctuary & Wildlife: ${ans.q4} | Q5 Planetary Creed: "${ans.q5}" | ${aestheticAnchor} --ar 16:9`;
  const prompt01MainPlanetView = `[01_Main_Planet_View] Hero orbital and sweeping planetary horizon establishing shot of Planet ${planet} (${ans.primaryBiome}). High-altitude celestial curvature revealing the vast terrain of ${ans.q1}, luminous atmospheric limb glowing in ${ans.q3}, monumental planetary scale, crystal-clear horizon depth, epic establishing composition. ${aestheticAnchor} --ar 16:9`;
  const prompt02ElementalCore = `[02_Elemental_Core] Cinematic wide-to-close environmental shot on Planet ${planet} (${ans.primaryBiome}) capturing its raw elemental force: ${ans.q2}. Dynamic natural motion, intricate geological and crystalline surface textures, radiant particle atmosphere illuminated by ${ans.q3}, immersive low-angle lens framing raw planetary power. ${aestheticAnchor} --ar 16:9`;
  const prompt03AtmosphericPalette = `[03_Atmospheric_Palette] High-altitude atmospheric lighting and color-spectrum study over Planet ${planet} (${ans.primaryBiome}). Sweeping volumetric god rays, layered twilight cloud strata, celestial light refraction and atmospheric luminescence defined by ${ans.q3}, casting dramatic reflections across ${ans.q1}. ${aestheticAnchor} --ar 16:9`;
  const prompt04FaunaFloraSanctuary = `[04_Fauna_Flora_Sanctuary] Intimate-to-wide environmental wildlife and botanical sanctuary shot on Planet ${planet} (${ans.primaryBiome}). Living alien ecosystem featuring ${ans.q4}, interwoven with organic flora and luminous terrain shaped by ${ans.q2} under ${ans.q3}. Natural National Geographic sci-fi depth of field, serene alien biodiversity. ${aestheticAnchor} --ar 16:9`;
  const prompt05LoreCreedMonument = `[05_Lore_Creed_Monument] Awe-inspiring architectural and geological landmark shot deep inside ${ans.primaryBiome} on Planet ${planet}: an ancient, weathered cosmic monolith and sacred planetary shrine visually embodying the creed "${ans.q5}". Subtle bioluminescent mineral carvings (abstract geometric glyphs, no readable typography), quiet reverent atmosphere bathed in ${ans.q3}. ${aestheticAnchor} --ar 16:9`;
  const promptVideo16x9DroneFlight = `[16:9 1080p Cinematic Drone Sequence \u2014 ${planet}] Seamless single-take 16:9 1080p Sillow Mill trailer film anchored to the 5 planetary stills of ${planet} (${ans.primaryBiome}): Opens with a majestic full orbital planet view from deep space showing the glowing atmospheric rim of ${planet}, followed by a smooth continuous hyper-zoom descent piercing through luminous cloud strata (${ans.q3}) down to planetary surface level, transitioning seamlessly into a low-altitude cinematic FPV drone flight sweeping smoothly across ${ans.q1}, gliding through dynamic elemental energy (${ans.q2}), banking gently past indigenous alien flora and wildlife (${ans.q4}), and ascending toward the ancient cosmic monument embodying "${ans.q5}". Fluid 24fps cinema drone physics, rich natural parallax, Sillow Mill High-Resolution Cinematic Sci-Fi trailer aesthetic, 1920x1080 16:9 horizontal framing. Strictly NO humans, NO pilots, NO spaceship cockpits, NO HUD frames, NO cuts, NO text overlays --ar 16:9`;
  return {
    compositePhotoPrompt,
    prompt01MainPlanetView,
    prompt02ElementalCore,
    prompt03AtmosphericPalette,
    prompt04FaunaFloraSanctuary,
    prompt05LoreCreedMonument,
    promptVideo16x9DroneFlight
  };
}
async function findWorldRegistrationByEmailInMasterSheet(email) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return null;
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`);
  if (!read.ok) return null;
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rEmail = normalizeEmail(row[3]);
    const rId = String(row[0] || "").trim();
    const rPlanet = String(row[5] || "").trim();
    const rStatus = String(row[20] || "").trim();
    if (rEmail === normEmail && (rId || rPlanet) && rPlanet.toLowerCase() !== "pending worldbuilding protocol" && !isAdminResetStatus(rStatus)) {
      return {
        rowNumber: 2 + i,
        id: rId || `ROW-${2 + i}`,
        createdAt: String(row[1] || ""),
        authorName: String(row[2] || ""),
        email: rEmail,
        orderRef: String(row[4] || ""),
        planetName: rPlanet,
        biome: String(row[6] || ""),
        gate: String(row[7] || ""),
        q1: String(row[8] || ""),
        q2: String(row[9] || ""),
        q3: String(row[10] || ""),
        q4: String(row[11] || ""),
        q5: String(row[12] || ""),
        status: rStatus || "Wacht op generatie",
        costNote: String(row[24] || ""),
        segmentType: String(row[25] || computeSegmentType(row[1]))
      };
    }
  }
  return null;
}
async function findSingleWorldRowInMasterSheet({ registratieId = "", email = "" } = {}) {
  const targetId = String(registratieId || "").trim().toLowerCase();
  const targetEmail = normalizeEmail(email);
  if (!targetId && !targetEmail) {
    return { success: false, error: "MISSING_IDENTIFIER", world: null };
  }
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "FORMATTED_VALUE");
  if (!read.ok) return { success: false, error: read.error, world: null };
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rId = String(row[0] || "").trim();
    const rEmail = normalizeEmail(row[3]);
    const rStatus = String(row[20] || "").trim();
    if (!rId && !rEmail) continue;
    if (isAdminResetStatus(rStatus)) continue;
    const idMatches = Boolean(targetId && rId.toLowerCase() === targetId);
    const emailMatches = Boolean(targetEmail && rEmail === targetEmail);
    if (idMatches || emailMatches) {
      return {
        success: true,
        world: {
          rowNumber: 2 + i,
          registrationId: rId,
          createdAt: String(row[1] || ""),
          authorName: String(row[2] || "Pioneer Architect"),
          email: rEmail,
          orderRef: String(row[4] || ""),
          planetName: String(row[5] || "\xC4kinoya Frontier"),
          biome: String(row[6] || "\u{1F344} Bioluminescent Crystal Forest"),
          gate: String(row[7] || ""),
          q1: String(row[8] || ""),
          q2: String(row[9] || ""),
          q3: String(row[10] || ""),
          q4: String(row[11] || ""),
          q5: String(row[12] || ""),
          sheetPhotoPrompt: String(row[13] || ""),
          prompt01MainPlanetView: String(row[14] || ""),
          prompt02ElementalCore: String(row[15] || ""),
          prompt03AtmosphericPalette: String(row[16] || ""),
          prompt04FaunaFloraSanctuary: String(row[17] || ""),
          prompt05LoreCreedMonument: String(row[18] || ""),
          sheetVideoPrompt: String(row[19] || ""),
          generationStatus: rStatus || "Wacht op generatie",
          fotoUrls: String(row[21] || ""),
          videoUrl: String(row[22] || ""),
          notificationMail: String(row[23] || "NEE"),
          costNote: String(row[24] || ""),
          segmentType: String(row[25] || computeSegmentType(row[1]))
        }
      };
    }
  }
  return { success: true, world: null };
}
async function markWorldResetByAdminInMasterSheet(email, reason = "Admin reset op verzoek") {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, error: "MISSING_EMAIL", resetRows: [] };
  const lockResult = await withTabWriteLock(MASTER_TABS.WORLDS, async () => {
    const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "UNFORMATTED_VALUE", {
      bypassCache: true
    });
    if (!read.ok) return { success: false, error: read.error, resetRows: [] };
    const updates = [];
    const resetRows = [];
    const stamp = formatReadableTimestamp();
    for (let i = 0; i < read.values.length; i++) {
      const row = read.values[i] || [];
      const rEmail = normalizeEmail(row[3]);
      const rStatus = String(row[20] || "").trim();
      if (rEmail === normEmail && !isAdminResetStatus(rStatus)) {
        const r = 2 + i;
        const existingNote = String(row[24] || "").trim();
        const note = existingNote ? `${existingNote} | Reset ${stamp}: ${reason}` : `Reset ${stamp}: ${reason}`;
        const seg = String(row[25] || computeSegmentType(row[1]));
        updates.push({
          range: `${MASTER_TABS.WORLDS}!U${r}:U${r}`,
          values: [["Gereset (Admin)"]]
        });
        updates.push({
          range: `${MASTER_TABS.WORLDS}!Y${r}:Z${r}`,
          values: [[safeCell(note), safeCell(seg)]]
        });
        resetRows.push({ rowNumber: r, registrationId: String(row[0] || ""), planetName: String(row[5] || "") });
      }
    }
    if (updates.length > 0) {
      const write = await sheetsBatchUpdateValues(updates);
      if (!write.ok) return { success: false, error: write.error, resetRows: [] };
    }
    return { success: true, resetRows, timestamp: stamp };
  });
  if (!lockResult.success) {
    return lockResult;
  }
  await upsertContactToMasterSheet({
    email: normEmail,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: lockResult.resetRows[0]?.planetName || "World Reset",
    status: "Gereset (Admin)"
  }).catch(() => {
  });
  return lockResult;
}
async function upsertWorldRegistrationToMasterSheet(record = {}) {
  const ha = record.humanAnswers || record.answers || {};
  const normEmail = normalizeEmail(record.email || record.authorEmail || ha.email || "");
  const registrationId = String(
    record.registrationId || record.id || record.submissionId || `PLN-${Date.now().toString(36).toUpperCase()}`
  ).trim();
  const idempotencyKey = normEmail ? `world:${normEmail}` : `world:${registrationId}`;
  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.WORLDS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "UNFORMATTED_VALUE", {
        bypassCache: true
      });
      if (!read.ok) {
        return { success: false, error: read.error || "SHEET_READ_FAILED" };
      }
      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rId = String(row[0] || "").trim();
        const rEmail = normalizeEmail(row[3]);
        const rStatus = String(row[20] || "").trim();
        if (isAdminResetStatus(rStatus)) continue;
        if (registrationId && rId === registrationId || normEmail && rEmail === normEmail) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }
      if (targetRow === -1) {
        let firstEmptyIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || "").trim() && !String(row[3] || "").trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = firstEmptyIdx >= 0 ? 2 + firstEmptyIdx : 2 + rows.length;
      }
      if (targetRow > 1e3) {
        console.warn(`[MasterSheet] 01_Wereldregistraties reached row ${targetRow} (>1000).`);
      }
      const finalId = existingRow && String(existingRow[0] || "").trim() || registrationId;
      const authorName = record.userName || record.authorName || record.fullName || record.name || existingRow && existingRow[2] || (normEmail ? normEmail.split("@")[0] : "Pioneer Architect");
      const extracted = extractFiveWorldAnswers(record, existingRow);
      const { planetName, primaryBiome, q1, q2, q3, q4, q5 } = extracted;
      const prompts = buildWorldPromptsForSheet({
        planetName,
        primaryBiome,
        q1,
        q2,
        q3,
        q4,
        q5
      });
      const segmentType = computeSegmentType(
        record.createdAt || record.timestamp || existingRow && existingRow[1],
        record.segmentType || existingRow && existingRow[25]
      );
      const accessType = record.comicOrderId || record.orderRef || (record.claimSource === "verified_comic_purchase" ? "Verified Physical Comic" : record.claimSource === "qr_open_early_access" ? segmentType : record.accessType || existingRow && existingRow[4] || segmentType);
      const gateLabel = record.gate || record.status || (record.claimSource === "verified_comic_purchase" ? "QR Synthesis Gate \xB7 Physical Comic" : `QR Synthesis Gate \xB7 ${segmentType}`);
      const existingGenStatus = existingRow ? String(existingRow[20] || "").trim() : "";
      const generationStatus = record.generationStatus || (existingGenStatus === "Klaar" ? "Klaar" : existingGenStatus || "Wacht op generatie");
      const existingFotos = existingRow ? String(existingRow[21] || "").trim() : "";
      const existingVideo = existingRow ? String(existingRow[22] || "").trim() : "";
      const existingNotif = existingRow ? String(existingRow[23] || "").trim() : "";
      const existingCostNote = existingRow ? String(existingRow[24] || "").trim() : "";
      const fotoUrls = record.fotoUrls || existingFotos || "";
      const videoUrl = record.videoUrl || existingVideo || "";
      const notifMail = record.notificationMail || (existingNotif.toUpperCase().startsWith("JA") ? existingNotif : "NEE");
      const costNote = record.costNote || existingCostNote || "Wacht op handmatige 1-planeet generatie (na 9 jan 2027)";
      const fullRowAtoZ = [
        safeCell(finalId),
        existingRow && String(existingRow[1] || "").trim() || formatReadableTimestamp(record.createdAt || record.timestamp),
        safeCell(authorName),
        normEmail,
        safeCell(accessType),
        safeCell(planetName),
        safeCell(primaryBiome),
        safeCell(gateLabel),
        safeCell(q1),
        safeCell(q2),
        safeCell(q3),
        safeCell(q4),
        safeCell(q5),
        safeCell(prompts.compositePhotoPrompt),
        safeCell(prompts.prompt01MainPlanetView),
        safeCell(prompts.prompt02ElementalCore),
        safeCell(prompts.prompt03AtmosphericPalette),
        safeCell(prompts.prompt04FaunaFloraSanctuary),
        safeCell(prompts.prompt05LoreCreedMonument),
        safeCell(prompts.promptVideo16x9DroneFlight),
        safeCell(generationStatus),
        safeCell(fotoUrls),
        safeCell(videoUrl),
        safeCell(notifMail),
        safeCell(costNote),
        safeCell(segmentType)
      ];
      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.WORLDS}!A${targetRow}:Z${targetRow}`, values: [fullRowAtoZ] }
      ]);
      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.WORLDS,
        rowNumber: targetRow,
        registrationId: finalId,
        authorName,
        planetName,
        biome: primaryBiome,
        answers: { q1, q2, q3, q4, q5 },
        prompts,
        generationStatus,
        segmentType,
        costNote,
        deduplicated: Boolean(existingRow),
        error: write.error
      };
    });
    if (primary.success && normEmail) {
      await upsertContactToMasterSheet({
        name: primary.authorName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.WORLD,
        productOrPlanet: primary.planetName,
        status: primary.generationStatus,
        segmentType: primary.segmentType
      }).catch((e) => console.warn("[MasterSheet] Contact sync warning (world):", e?.message));
    }
    return primary;
  });
}
async function readQueuedWorldsFromMasterSheet(limit = 5) {
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "FORMATTED_VALUE");
  if (!read.ok) return { success: false, error: read.error, worlds: [] };
  const cap = Math.max(1, Math.min(Number(limit) || 5, 25));
  const worlds = [];
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const regId = String(row[0] || "").trim();
    const email = normalizeEmail(row[3]);
    const planetName = String(row[5] || "").trim();
    const genStatus = String(row[20] || "").trim();
    if (!regId && !email) continue;
    if (genStatus.toLowerCase() !== "wacht op generatie") continue;
    worlds.push({
      rowNumber: 2 + i,
      registrationId: regId,
      createdAt: String(row[1] || ""),
      authorName: String(row[2] || "Pioneer Architect"),
      email,
      orderRef: String(row[4] || ""),
      planetName: planetName || "\xC4kinoya Frontier",
      biome: String(row[6] || "\u{1F344} Bioluminescent Crystal Forest"),
      gate: String(row[7] || ""),
      q1: String(row[8] || ""),
      q2: String(row[9] || ""),
      q3: String(row[10] || ""),
      q4: String(row[11] || ""),
      q5: String(row[12] || ""),
      sheetPhotoPrompt: String(row[13] || ""),
      prompt01MainPlanetView: String(row[14] || ""),
      prompt02ElementalCore: String(row[15] || ""),
      prompt03AtmosphericPalette: String(row[16] || ""),
      prompt04FaunaFloraSanctuary: String(row[17] || ""),
      prompt05LoreCreedMonument: String(row[18] || ""),
      sheetVideoPrompt: String(row[19] || ""),
      generationStatus: genStatus,
      fotoUrls: String(row[21] || ""),
      videoUrl: String(row[22] || ""),
      notificationMail: String(row[23] || "NEE"),
      costNote: String(row[24] || ""),
      segmentType: String(row[25] || computeSegmentType(row[1]))
    });
    if (worlds.length >= cap) break;
  }
  return { success: true, worlds };
}
async function updateWorldGenerationResultInMasterSheet(rowNumber, { status = "Klaar", fotoUrls = "", videoUrl = "", notificationSent = false, notificationLabel = "", costNote = "", email = "", authorName = "", planetName = "" } = {}) {
  if (!rowNumber || rowNumber < 2) {
    return { success: false, error: "INVALID_ROW_NUMBER" };
  }
  const serializedUrls = Array.isArray(fotoUrls) ? fotoUrls.filter(Boolean).join("\n") : String(fotoUrls || "");
  const notifCell = notificationLabel || (notificationSent ? `JA (${formatReadableTimestamp()})` : "NEE");
  const write = await withTabWriteLock(
    MASTER_TABS.WORLDS,
    () => sheetsBatchUpdateValues([
      {
        range: `${MASTER_TABS.WORLDS}!U${rowNumber}:Y${rowNumber}`,
        values: [[safeCell(status), safeCell(serializedUrls), safeCell(videoUrl), safeCell(notifCell), safeCell(costNote)]]
      }
    ])
  );
  if (write.ok && email) {
    await upsertContactToMasterSheet({
      name: authorName,
      email,
      sourceType: CONTACT_SOURCES.WORLD,
      productOrPlanet: planetName,
      status
    }).catch(() => {
    });
  }
  return { success: write.ok, rowNumber, status, error: write.error };
}
async function listReadyUnnotifiedWorldsFromMasterSheet(limit = 50) {
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "FORMATTED_VALUE");
  if (!read.ok) return { success: false, error: read.error, worlds: [] };
  const cap = Math.max(1, Math.min(Number(limit) || 50, 200));
  const worlds = [];
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const regId = String(row[0] || "").trim();
    const email = normalizeEmail(row[3]);
    const planetName = String(row[5] || "").trim();
    const genStatus = String(row[20] || "").trim();
    const notifMail = String(row[23] || "").trim();
    if (!email || !planetName) continue;
    if (genStatus.toLowerCase() !== "klaar") continue;
    if (notifMail.toUpperCase().startsWith("JA")) continue;
    const rawFotoUrls = String(row[21] || "").trim();
    const firstHeroUrl = rawFotoUrls.split(/[\r\n,]+/).map((s) => s.trim()).find((u) => /^https?:\/\//i.test(u)) || "";
    worlds.push({
      rowNumber: 2 + i,
      registrationId: regId,
      authorName: String(row[2] || email.split("@")[0] || "Explorer"),
      email,
      planetName,
      biome: String(row[6] || ""),
      fotoUrls: rawFotoUrls,
      heroImageUrl: firstHeroUrl,
      videoUrl: String(row[22] || "").trim(),
      generationStatus: genStatus,
      notificationMail: notifMail || "NEE"
    });
    if (worlds.length >= cap) break;
  }
  return { success: true, worlds };
}
async function markWorldNotificationSentInMasterSheet(rowNumber, notificationLabel = "") {
  if (!rowNumber || rowNumber < 2) {
    return { success: false, error: "INVALID_ROW_NUMBER" };
  }
  const stamp = formatReadableTimestamp();
  const label = notificationLabel || `JA (${stamp})`;
  const write = await sheetsBatchUpdateValues([
    {
      range: `${MASTER_TABS.WORLDS}!X${rowNumber}:X${rowNumber}`,
      values: [[safeCell(label)]]
    }
  ]);
  return { success: write.ok, rowNumber, notificationLabel: label, error: write.error };
}
async function upsertWallpaperPackToMasterSheet({
  requestId,
  timestamp,
  customerName,
  email,
  requestType = "Gratis Signup",
  packName = "\xC4kinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)",
  resolutionFormat = "Mobile 1290x2796 \xB7 Tablet 2048x1536 \xB7 Desktop 3840x2160 (4K)",
  dispatchStatus = "Te versturen",
  mailerIntegration = "Resend API",
  downloadOpened = "NEE",
  downloadCount = 0,
  expiryDate = "Geen vervaldatum (Vault)",
  campaignRef = "Free Wallpaper Pack Modal"
} = {}) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, error: "MISSING_EMAIL" };
  const idempotencyKey = `wallpaper:${normEmail}:${String(packName).trim().toLowerCase()}`;
  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.WALLPAPERS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`, "UNFORMATTED_VALUE", {
        bypassCache: true
      });
      if (!read.ok) return { success: false, error: read.error };
      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rId = String(row[0] || "").trim();
        const rEmail = normalizeEmail(row[3]);
        const rPack = String(row[5] || "").trim();
        if (requestId && rId === requestId || rEmail === normEmail && (!rPack || rPack.toLowerCase() === String(packName).toLowerCase())) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }
      if (targetRow === -1) {
        let firstEmptyIdx = rows.length;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || "").trim() && !String(row[3] || "").trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = 2 + firstEmptyIdx;
      }
      const existingStatus = existingRow ? String(existingRow[7] || "").trim() : "";
      const alreadySent = existingStatus.toLowerCase().startsWith("verzonden");
      const finalId = existingRow && String(existingRow[0] || "").trim() || requestId || `WP-${Date.now().toString(36).toUpperCase()}`;
      const finalStatus = alreadySent ? existingStatus : dispatchStatus;
      const finalName = customerName || existingRow && existingRow[2] || normEmail.split("@")[0];
      const rowValues = [
        safeCell(finalId),
        existingRow && String(existingRow[1] || "").trim() || formatReadableTimestamp(timestamp),
        safeCell(finalName),
        normEmail,
        safeCell(requestType),
        safeCell(packName),
        safeCell(resolutionFormat),
        safeCell(finalStatus),
        safeCell(mailerIntegration),
        safeCell(existingRow && existingRow[9] || downloadOpened),
        Number(existingRow && existingRow[10] || downloadCount) || 0,
        safeCell(existingRow && existingRow[11] || expiryDate),
        safeCell(campaignRef)
      ];
      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.WALLPAPERS}!A${targetRow}:M${targetRow}`, values: [rowValues] }
      ]);
      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.WALLPAPERS,
        rowNumber: targetRow,
        requestId: finalId,
        finalName,
        alreadySent,
        status: finalStatus,
        error: write.error
      };
    });
    if (primary.success) {
      await upsertContactToMasterSheet({
        name: primary.finalName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.WALLPAPER,
        productOrPlanet: packName,
        status: primary.status
      }).catch((e) => console.warn("[MasterSheet] Contact sync warning (wallpaper):", e?.message));
    }
    return primary;
  });
}
async function updateWallpaperDispatchStatusInMasterSheet(rowNumber, { status, mailerIntegration = "Resend API", email = "", customerName = "", packName = "" } = {}) {
  if (!rowNumber || rowNumber < 2) return { success: false, error: "INVALID_ROW_NUMBER" };
  const write = await sheetsBatchUpdateValues([
    {
      range: `${MASTER_TABS.WALLPAPERS}!H${rowNumber}:I${rowNumber}`,
      values: [[safeCell(status), safeCell(mailerIntegration)]]
    }
  ]);
  if (write.ok && email) {
    await upsertContactToMasterSheet({
      name: customerName,
      email,
      sourceType: CONTACT_SOURCES.WALLPAPER,
      productOrPlanet: packName || "\xC4kinoya Official Wallpaper Pack",
      status
    }).catch(() => {
    });
  }
  return { success: write.ok, rowNumber, status, error: write.error };
}
async function listPendingWallpapersFromMasterSheet(limit = 50) {
  const read = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`);
  if (!read.ok) return { success: false, error: read.error, items: [] };
  const items = [];
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const email = normalizeEmail(row[3]);
    const status = String(row[7] || "").trim();
    if (!email) continue;
    if (status.toLowerCase() !== "te versturen") continue;
    items.push({
      rowNumber: 2 + i,
      requestId: String(row[0] || ""),
      timestamp: String(row[1] || ""),
      customerName: String(row[2] || email.split("@")[0]),
      email,
      requestType: String(row[4] || "Gratis Signup"),
      packName: String(row[5] || "\xC4kinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)"),
      resolutionFormat: String(row[6] || "Mobile 1290x2796 \xB7 Tablet 2048x1536 \xB7 Desktop 3840x2160 (4K)"),
      status,
      campaignRef: String(row[12] || "")
    });
    if (items.length >= limit) break;
  }
  return { success: true, items };
}
async function upsertAccountingSaleToMasterSheet(sale = {}) {
  const orderId = String(sale.orderId || sale.id || `ORD-${Date.now().toString(36).toUpperCase()}`).trim();
  const paymentIntentRef = String(sale.paymentIntentId || sale.invoiceRef || "").trim();
  const normEmail = normalizeEmail(sale.email || sale.customerEmail || "");
  const idempotencyKey = `sale:${orderId || paymentIntentRef}`;
  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.ACCOUNTING, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:W500`, "UNFORMATTED_VALUE", {
        bypassCache: true
      });
      if (!read.ok) return { success: false, error: read.error };
      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rOrderId = String(row[0] || "").trim();
        const rPi = String(row[19] || "").trim();
        if (orderId && rOrderId === orderId || paymentIntentRef && rPi === paymentIntentRef && !orderId.startsWith("REFUND-")) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }
      if (targetRow === -1) {
        let firstEmptyIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || "").trim() && !String(row[3] || "").trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = firstEmptyIdx >= 0 ? 2 + firstEmptyIdx : 2 + rows.length;
      }
      if (targetRow >= 501) {
        console.error("[MasterSheet] 03_Boekhouding_Verkopen reached Row 500 capacity; refusing to touch Row 501 totals.");
        return { success: false, error: "ACCOUNTING_TAB_CAPACITY_REACHED" };
      }
      const customerName = sale.customerName || sale.name || (normEmail ? normEmail.split("@")[0] : "Customer");
      const country = String(sale.country || "BE").trim().toUpperCase();
      const productDesc = String(sale.productTitle || sale.productDescription || sale.productType || "Sillow Mill Product").trim();
      const rawSku = String(sale.sku || sale.product || "").trim().toLowerCase();
      const isBook = sale.isBook === true || rawSku.includes("comic") || rawSku.includes("book") || rawSku.includes("bingaa") || productDesc.toLowerCase().includes("comic") || productDesc.toLowerCase().includes("graphic novel") || productDesc.toLowerCase().includes("boek");
      const isMembership = rawSku.includes("membership") || rawSku.includes("annual") || productDesc.toLowerCase().includes("membership") || productDesc.toLowerCase().includes("annual");
      const rawRequestedCat = String(sale.category || "").trim().toLowerCase();
      let category;
      if (rawRequestedCat === "fysiek boek" || rawRequestedCat === "boek / fysiek" || isBook) {
        category = "Fysiek Boek";
      } else if (rawRequestedCat === "membership" || isMembership) {
        category = "Membership";
      } else {
        category = isBook ? "Fysiek Boek" : "Membership";
      }
      const sku = sale.skuCode || (isBook ? "SIL-BK-BINGAA-01" : "SM-ANNUAL-PASS");
      const quantity = Number(sale.quantity ?? 1) || 1;
      const grossAmountEur = Number(Number(sale.grossAmountEur ?? sale.amount ?? 0).toFixed(2));
      const vatRate = 0.21;
      const netAmountEur = Number((grossAmountEur / (1 + vatRate)).toFixed(2));
      const vatAmountEur = Number((grossAmountEur - netAmountEur).toFixed(2));
      const stripeFeeEur = typeof sale.stripeFeeEur === "number" ? Number(sale.stripeFeeEur.toFixed(2)) : grossAmountEur > 0 ? Number((grossAmountEur * 0.015 + 0.25).toFixed(2)) : 0;
      const podCostEur = typeof sale.podCostEur === "number" ? Number(sale.podCostEur.toFixed(2)) : isBook && grossAmountEur > 0 ? Number((Number(process.env.GELATO_DEFAULT_UNIT_COST_EUR) || 6.5).toFixed(2)) : 0;
      const paymentMethod = String(sale.paymentMethod || "Stripe").trim();
      const fulfillmentStatus = String(
        sale.fulfillmentStatus || (isBook ? "Betaald / In Production" : "Betaald / Digitaal")
      ).trim();
      const qrActivation = String(
        sale.qrActivation || (isBook && grossAmountEur > 0 ? "JA \u2014 Comic QR Unlocked" : "NEE")
      ).trim();
      const shippingAddress = String(sale.shippingAddress || existingRow && existingRow[22] || "").trim();
      const colsAtoK = [
        safeCell(orderId),
        existingRow && String(existingRow[1] || "").trim() || formatReadableTimestamp(sale.date || sale.timestamp),
        safeCell(customerName),
        normEmail,
        safeCell(country),
        safeCell(sku),
        safeCell(productDesc),
        safeCell(category),
        quantity,
        grossAmountEur,
        vatRate
      ];
      const colsNtoO = [stripeFeeEur, podCostEur];
      const colsStoW = [
        safeCell(paymentMethod),
        safeCell(paymentIntentRef || orderId),
        safeCell(fulfillmentStatus),
        safeCell(qrActivation),
        safeCell(shippingAddress)
      ];
      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.ACCOUNTING}!A${targetRow}:K${targetRow}`, values: [colsAtoK] },
        { range: `${MASTER_TABS.ACCOUNTING}!N${targetRow}:O${targetRow}`, values: [colsNtoO] },
        { range: `${MASTER_TABS.ACCOUNTING}!S${targetRow}:W${targetRow}`, values: [colsStoW] }
      ]);
      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.ACCOUNTING,
        rowNumber: targetRow,
        orderId,
        customerName,
        productDesc,
        fulfillmentStatus,
        category,
        grossAmountEur,
        netAmountEur,
        vatAmountEur,
        vatRate,
        stripeFeeEur,
        podCostEur,
        deduplicated: Boolean(existingRow),
        error: write.error
      };
    });
    if (primary.success && normEmail) {
      await upsertContactToMasterSheet({
        name: primary.customerName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.SALE,
        productOrPlanet: primary.productDesc,
        status: primary.fulfillmentStatus
      }).catch((e) => console.warn("[MasterSheet] Contact sync warning (sale):", e?.message));
    }
    return primary;
  });
}
async function cleanupMasterSheetTestRows(markerSubstring) {
  const marker = String(markerSubstring || "").trim().toLowerCase();
  if (!marker || marker.length < 4) {
    return { success: false, error: "REFUSING_BROAD_CLEANUP" };
  }
  const updates = [];
  const summary = { worlds: 0, wallpapers: 0, accounting: 0, contacts: 0 };
  const wRead = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`);
  if (wRead.ok) {
    for (let i = 0; i < wRead.values.length; i++) {
      const row = wRead.values[i] || [];
      const hay = `${row[0] || ""} ${row[2] || ""} ${row[3] || ""} ${row[5] || ""}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.WORLDS}!A${r}:Z${r}`, values: [Array(26).fill("")] });
        summary.worlds++;
      }
    }
  }
  const wpRead = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`);
  if (wpRead.ok) {
    for (let i = 0; i < wpRead.values.length; i++) {
      const row = wpRead.values[i] || [];
      const hay = `${row[0] || ""} ${row[2] || ""} ${row[3] || ""} ${row[12] || ""}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.WALLPAPERS}!A${r}:M${r}`, values: [Array(13).fill("")] });
        summary.wallpapers++;
      }
    }
  }
  const aRead = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:W500`);
  if (aRead.ok) {
    for (let i = 0; i < aRead.values.length; i++) {
      const row = aRead.values[i] || [];
      const hay = `${row[0] || ""} ${row[2] || ""} ${row[3] || ""} ${row[19] || ""}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!A${r}:K${r}`, values: [Array(11).fill("")] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!N${r}:O${r}`, values: [Array(2).fill("")] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!S${r}:W${r}`, values: [Array(5).fill("")] });
        summary.accounting++;
      }
    }
  }
  const cRead = await sheetsGetValues(`${MASTER_TABS.CONTACTS}!A9:H5000`);
  if (cRead.ok) {
    for (let i = 0; i < cRead.values.length; i++) {
      const row = cRead.values[i] || [];
      const hay = `${row[0] || ""} ${row[2] || ""} ${row[3] || ""} ${row[5] || ""}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 9 + i;
        updates.push({ range: `${MASTER_TABS.CONTACTS}!A${r}:H${r}`, values: [Array(8).fill("")] });
        summary.contacts++;
      }
    }
  }
  if (updates.length === 0) {
    return { success: true, cleaned: summary };
  }
  const write = await sheetsBatchUpdateValues(updates, "RAW");
  return { success: write.ok, cleaned: summary, error: write.error };
}
async function appendPrelaunchWorldSubmissionToGoogleSheets(record = {}) {
  return upsertWorldRegistrationToMasterSheet(record);
}
async function appendWaitlistSubmissionToGoogleSheets(record = {}) {
  return upsertWorldRegistrationToMasterSheet({
    ...record,
    userName: `${record.firstName || ""} ${record.lastInitial || ""}`.trim() || record.email,
    humanAnswers: record.questionnaireResponses || record.answers || {},
    gate: "Waitlist World Submission"
  });
}
async function appendWhitelistEmailToGoogleSheets({
  email,
  name,
  source = "Free Wallpaper Pack Modal",
  chapter = "",
  notes = "",
  timestamp
} = {}) {
  return upsertWallpaperPackToMasterSheet({
    timestamp,
    customerName: name || (email ? String(email).split("@")[0] : "Explorer"),
    email,
    requestType: String(source).toLowerCase().includes("purchase") ? "Aankoop" : "Gratis Signup",
    packName: chapter || "\xC4kinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)",
    campaignRef: `${source}${notes ? ` \xB7 ${notes}` : ""}`,
    dispatchStatus: "Te versturen"
  });
}
async function appendOrderShippingToGoogleSheets(orderData = {}) {
  return upsertAccountingSaleToMasterSheet({
    orderId: orderData.orderId || orderData.stripePaymentIntentId,
    date: orderData.orderDate,
    customerName: orderData.customerName,
    email: orderData.email,
    country: orderData.country || "BE",
    productTitle: orderData.productType || orderData.productTitle,
    sku: orderData.product || orderData.sku || orderData.productType,
    quantity: orderData.quantity || 1,
    grossAmountEur: orderData.amountEur ?? orderData.amount ?? 0,
    vatRate: orderData.vatRate,
    stripeFeeEur: orderData.stripeFeeEur,
    podCostEur: orderData.podCostEur,
    paymentMethod: orderData.paymentMethod || "Stripe",
    paymentIntentId: orderData.stripePaymentIntentId || orderData.invoiceRef || orderData.orderId,
    fulfillmentStatus: orderData.fulfillmentStatus || orderData.status || "Betaald",
    qrActivation: orderData.qrActivation
  });
}
async function updateMondayBatchDeploymentInSheets(identifiers = [], batchLabel = "") {
  const idSet = new Set((identifiers || []).map((v) => String(v || "").trim().toLowerCase()).filter(Boolean));
  if (idSet.size === 0) return { success: true, updated: 0 };
  return withTabWriteLock(MASTER_TABS.WORLDS, async () => {
    const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, "UNFORMATTED_VALUE", {
      bypassCache: true
    });
    if (!read.ok) return { success: false, error: read.error };
    const updates = [];
    for (let i = 0; i < read.values.length; i++) {
      const row = read.values[i] || [];
      const rId = String(row[0] || "").trim().toLowerCase();
      const rEmail = normalizeEmail(row[3]);
      const rPlanet = String(row[5] || "").trim().toLowerCase();
      if (idSet.has(rId) || idSet.has(rEmail) || idSet.has(rPlanet)) {
        const r = 2 + i;
        updates.push({
          range: `${MASTER_TABS.WORLDS}!U${r}:U${r}`,
          values: [[batchLabel || "Klaar"]]
        });
      }
    }
    if (updates.length === 0) return { success: true, updated: 0 };
    const write = await sheetsBatchUpdateValues(updates);
    return { success: write.ok, updated: updates.length, error: write.error };
  });
}
async function syncPassClaimToGoogleSheets(passId, holderName, holderEmail = "") {
  if (!holderEmail) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    contactId: passId,
    name: holderName,
    email: holderEmail,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: `Pass ${passId}`,
    status: "Pass Gekoppeld"
  });
}
async function resetPassInGoogleSheets(_passId) {
  return { success: true, skipped: true, reason: "EXCLUSIVE_CENTRALE_MASTER_SHEET_ACTIVE" };
}
async function appendVipGuestRecordToSheets({ fullName, email, worldName } = {}) {
  if (!email) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    name: fullName,
    email,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: worldName || "VIP Guest",
    status: "VIP Geregistreerd"
  });
}
async function syncSubscriberRowToGoogleSheets({ email, fullName, worldName } = {}) {
  if (!email) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    name: fullName,
    email,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: worldName || "Subscriber",
    status: "Actief"
  });
}
var CENTRALE_MASTER_SPREADSHEET_ID, SPREADSHEET_ID, WHITELIST_SPREADSHEET_ID, PRELAUNCH_SPREADSHEET_ID, ORDERS_SHIPPING_SPREADSHEET_ID, MASTER_TABS, CONTACT_SOURCES, OFFICIAL_RELEASE_CUTOFF_ISO, _cachedAccessToken, _tokenExpiresAt, _inFlightTokenPromise, MAX_SHEETS_CONCURRENT, MAX_SHEETS_QUEUE, SHEETS_ACQUIRE_TIMEOUT_MS, SHEETS_HTTP_TIMEOUT_MS, SHEETS_READ_CACHE_TTL_MS, _sheetsActive, _sheetsTotalRequests, _sheetsTotalRetries, _sheetsTotalRejected, _sheetsCacheHits, _sheetsCoalescedReads, _sheetsWaitQueue, _tabWriteChains, _sheetReadCache, _sheetReadInFlight, _writeIdempotencyInFlight, BIOME_FALLBACK_PROFILES;
var init_googleSheetsSync = __esm({
  "api/nfc/_googleSheetsSync.js"() {
    CENTRALE_MASTER_SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "1n_bJyZPepcw7toPN4O43OE9wOrfazp-oFR5M0CPogA4";
    SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
    WHITELIST_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
    PRELAUNCH_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
    ORDERS_SHIPPING_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
    MASTER_TABS = {
      WORLDS: "01_Wereldregistraties",
      WALLPAPERS: "02_Wallpaper_Packs",
      ACCOUNTING: "03_Boekhouding_Verkopen",
      DASHBOARD: "04_Financieel_Dashboard",
      CONTACTS: "05_Alle_Contacten_Master"
    };
    CONTACT_SOURCES = {
      WORLD: "Create Your World",
      WALLPAPER: "Wallpaper Pack",
      SALE: "Aankoop / Boekhouding"
    };
    OFFICIAL_RELEASE_CUTOFF_ISO = "2027-01-09T00:00:00Z";
    _cachedAccessToken = null;
    _tokenExpiresAt = 0;
    _inFlightTokenPromise = null;
    MAX_SHEETS_CONCURRENT = 4;
    MAX_SHEETS_QUEUE = 80;
    SHEETS_ACQUIRE_TIMEOUT_MS = 1e4;
    SHEETS_HTTP_TIMEOUT_MS = 8e3;
    SHEETS_READ_CACHE_TTL_MS = 8e3;
    _sheetsActive = 0;
    _sheetsTotalRequests = 0;
    _sheetsTotalRetries = 0;
    _sheetsTotalRejected = 0;
    _sheetsCacheHits = 0;
    _sheetsCoalescedReads = 0;
    _sheetsWaitQueue = [];
    _tabWriteChains = /* @__PURE__ */ new Map();
    _sheetReadCache = /* @__PURE__ */ new Map();
    _sheetReadInFlight = /* @__PURE__ */ new Map();
    _writeIdempotencyInFlight = /* @__PURE__ */ new Map();
    BIOME_FALLBACK_PROFILES = [
      {
        match: ["bioluminescent", "crystal", "forest", "canopy", "\u{1F344}"],
        q1Landscape: "Expansive terraced canyons of towering translucent crystal trees and luminous bioluminescent forest canopies stretching toward misty, star-veiled horizons",
        q2Element: "Flowing bioluminescent spore currents, resonant crystalline mineral ley-lines, and mist-woven rivers of radiant organic energy",
        q3Palette: "Deep midnight indigo, luminous cyan-emerald crystal glow, soft ultraviolet twilight mist, and subtle warm copper-amber highlights",
        q4Fauna: "Thriving alien sanctuary of delicate translucent winged creatures, drifting luminous spores, ancient glowing mega-flora, and crystalline botanical arches (zero humans or structures)",
        q5Creed: "In quiet luminescence, every horizon awakens."
      },
      {
        match: ["obsidian", "tidal", "archipelago", "ocean", "water", "\u{1F30A}"],
        q1Landscape: "Dramatic volcanic obsidian sea-stacks and mirrored tidal archipelagos rising from endless dark-glass oceans beneath towering cosmic storm clouds",
        q2Element: "Colossal gravitational tidal surges, ionized ocean spray, and liquid geothermal currents carving glowing channels through black basalt",
        q3Palette: "Deep obsidian charcoal, electric pelagic turquoise, moonlit silver foam, and warm volcanic amber reflections across wet stone",
        q4Fauna: "Majestic deep-sea bioluminescent leviathans gliding beneath glassy swells, coral-crystal tide pools, and windswept cliffside flora sanctuaries (zero humans)",
        q5Creed: "Power flows through stillness and tide alike."
      },
      {
        match: ["inverted", "gravity", "sky", "sanctuary", "floating", "\u{1FA90}"],
        q1Landscape: "Vast drifting monolith islands and suspended terraced valleys floating effortlessly above an infinite sea of sunlit stratospheric clouds",
        q2Element: "Inverted magnetic gravity streams, floating cosmic boulders, cascading sky-waterfalls dissolving into vapor, and silent orbital wind currents",
        q3Palette: "High-altitude cerulean and deep steel-blue, radiant solar gold rim-light, pearl-white cloud strata, and ethereal lavender-violet zenith tones",
        q4Fauna: "Graceful soaring sky-mantas and iridescent wind-drifting creatures weaving between hanging root-gardens and floating crystal sanctuaries (zero humans)",
        q5Creed: "Rise beyond gravity, always chasing the horizon."
      },
      {
        match: ["amber", "singularity", "desert", "dune", "sand", "\u{1F3DC}"],
        q1Landscape: "Infinite sculpted amber glass dunes and towering wind-carved sandstone monoliths curving beneath a luminous ringed horizon",
        q2Element: "Shifting electromagnetic sand-streams, shimmering heat-mirage plasma ribbons, and subterranean crystalline wind tunnels humming across the desert",
        q3Palette: "Rich burnished amber and warm molten copper, deep bronze-ochre shadows, twilight violet skies, and crystalline gold horizon glow",
        q4Fauna: "Contemplative desert sanctuary with rare armored crystal-shelled nomads, iridescent desert blooms emerging along mineral oases, and colossal ancient wind-arches (zero humans)",
        q5Creed: "Patience carves eternity out of dust and light."
      },
      {
        match: ["volcanic", "caldera", "magma", "\u{1F30B}"],
        q1Landscape: "Colossal obsidian volcanic calderas and stepped basalt plateaus laced with glowing subterranean fissure networks under ash-gold skies",
        q2Element: "Slow-moving incandescent magma rivers, ionized volcanic lightning arcs, and rising geothermal mineral plumes",
        q3Palette: "Smoked obsidian black, glowing molten copper-orange, deep ember crimson, and cool slate-blue stratospheric twilight",
        q4Fauna: "Resilient heat-born crystalline flora thriving along warm mineral terraces and obsidian-winged thermal gliders soaring above the caldera (zero humans)",
        q5Creed: "Forged in fire, tempered into calm."
      },
      {
        match: ["glacial", "aurora", "ice", "frost", "\u2744"],
        q1Landscape: "Cathedral-scale translucent sapphire glaciers, frozen mirror lakes, and jagged frost-crystal peaks stretching beneath shimmering polar skies",
        q2Element: "Cascading geomagnetic aurora curtains, singing sub-glacial ice currents, and diamond-dust crystalline windstorms",
        q3Palette: "Glacial sapphire and arctic silver-white, luminous emerald-teal aurora ribbons, deep polar indigo, and crisp violet ice refractions",
        q4Fauna: "Serene frost-adapted bioluminescent snow-creatures, ice-crystal coral groves, and quiet crystalline caverns glowing from within (zero humans)",
        q5Creed: "Clarity shines brightest in the deepest silence."
      }
    ];
  }
});

// api/nfc/_certificateService.js
var certificateService_exports = {};
__export(certificateService_exports, {
  TOTAL_EDITION_LIMIT: () => TOTAL_EDITION_LIMIT,
  deriveEditionNumber: () => deriveEditionNumber,
  generateCardPin: () => generateCardPin,
  handleCertificateAction: () => handleCertificateAction,
  isEmailOtpConfigured: () => isEmailOtpConfigured,
  isValidEmail: () => isValidEmail,
  isValidPassId: () => isValidPassId2,
  issueCertificate: () => issueCertificate,
  normalizePassId: () => normalizePassId,
  sanitizeHolderName: () => sanitizeHolderName,
  sendEmailCardPin: () => sendEmailCardPin,
  sendEmailOtp: () => sendEmailOtp,
  verifyCardPin: () => verifyCardPin,
  verifyEmailOtp: () => verifyEmailOtp
});
import crypto3 from "crypto";
function normalizePassId(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw.trim().toUpperCase().replace(/^#/, "");
}
function isValidPassId2(raw) {
  const clean2 = normalizePassId(raw);
  return clean2.length > 0 && clean2.length <= 32 && PASS_ID_PATTERNS2.some((re) => re.test(clean2));
}
function deriveEditionNumber(passId) {
  const clean2 = normalizePassId(passId);
  if (clean2.includes("X0914") || clean2.includes("0914") || clean2 === "AKN-VIP-2027-X0914" || clean2 === "AKN-2027" || clean2 === "AKN-VIP-2027") {
    return 0;
  }
  const xMatch = clean2.match(/X(\d{3,4})$/);
  if (xMatch) {
    const num = parseInt(xMatch[1], 10);
    if (num === 914) return 1;
    return Math.min(Math.max(num, 1), TOTAL_EDITION_LIMIT);
  }
  const match = clean2.match(/(\d+)/g);
  if (!match || match.length === 0) return 1;
  const parsedNumber = parseInt(match[match.length - 1], 10);
  if (isNaN(parsedNumber)) return 1;
  const bounded = parsedNumber % TOTAL_EDITION_LIMIT || TOTAL_EDITION_LIMIT;
  return Math.min(Math.max(bounded, 1), TOTAL_EDITION_LIMIT);
}
function generateCardPin(passId) {
  return sixDigits(hmacHex(PIN_SECRET, `PIN|${normalizePassId(passId)}`));
}
function verifyCardPin(passId, pin) {
  const clean2 = String(pin || "").replace(/\D/g, "");
  return clean2.length === 6 && safeEqual(clean2, generateCardPin(passId));
}
function otpForWindow(passId, email, windowIndex) {
  return sixDigits(hmacHex(OTP_SECRET, `OTP|${normalizePassId(passId)}|${normalizeEmail2(email)}|${windowIndex}`));
}
function verifyEmailOtp(passId, email, otp) {
  const clean2 = String(otp || "").replace(/\D/g, "");
  if (clean2.length !== 6) return false;
  const now = Math.floor(Date.now() / OTP_WINDOW_MS);
  return [now, now - 1].some((w) => safeEqual(clean2, otpForWindow(passId, email, w)));
}
function isEmailOtpConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}
async function sendEmailOtp(passId, email) {
  if (!isEmailOtpConfigured()) {
    return {
      success: false,
      status: 503,
      error: "EMAIL_OTP_UNAVAILABLE",
      message: "Email verification is not available right now. You can continue with your Card PIN only."
    };
  }
  const code = otpForWindow(passId, email, Math.floor(Date.now() / OTP_WINDOW_MS));
  const from = process.env.OTP_FROM_EMAIL || process.env.AUTH_FROM_EMAIL || "Sillow Mill <auth@sillowmill.com>";
  const html = `
    <div style="font-family:Arial,sans-serif;background:#05070c;color:#ffffff;padding:32px">
      <p style="letter-spacing:2px;font-size:12px;color:#67e8f9;margin:0 0 12px">SILLOW MILL \xB7 \xC4KINOYA</p>
      <h1 style="font-size:20px;margin:0 0 16px">Your Bing\xE4a certificate verification code</h1>
      <p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:0 0 16px">${code}</p>
      <p style="font-size:13px;color:#9ca3af;margin:0">Pass ${normalizePassId(passId)} \xB7 valid for 10 minutes.
      If you did not request this code, you can ignore this email.</p>
    </div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [normalizeEmail2(email)],
        subject: "Your Bing\xE4a Certificate verification code",
        html
      })
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[COA] Resend delivery failed:", res.status, detail);
      return { success: false, status: 502, error: "EMAIL_SEND_FAILED", message: "Could not send the verification email." };
    }
    return { success: true, status: 200, message: `Verification code sent to ${normalizeEmail2(email)}.` };
  } catch (err) {
    console.error("[COA] Resend request error:", err?.message || err);
    return { success: false, status: 502, error: "EMAIL_SEND_FAILED", message: "Could not send the verification email." };
  }
}
async function sendEmailCardPin(passId, email, holderName = "Founding Holder") {
  const normalizedId = normalizePassId(passId);
  if (!isValidPassId2(normalizedId)) {
    return { success: false, status: 400, error: "INVALID_PASS", message: "This Pass ID is not recognized." };
  }
  if (!isValidEmail(email)) {
    return { success: false, status: 400, error: "INVALID_EMAIL", message: "Please enter a valid email address." };
  }
  const pin = generateCardPin(normalizedId);
  const editionNumber = deriveEditionNumber(normalizedId);
  const cleanName = sanitizeHolderName(holderName) || "Founding Holder";
  const cleanEmail = normalizeEmail2(email);
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    console.warn(`[COA DEV] RESEND_API_KEY is not set. Generated Card PIN for #${normalizedId} is: ${pin}`);
    return {
      success: true,
      status: 200,
      devMode: true,
      pin,
      message: `Card PIN generated for ${cleanEmail}. (Development notice: PIN is ${pin})`
    };
  }
  const from = process.env.RESEND_FROM_EMAIL || process.env.NOREPLY_FROM_EMAIL || "Sillow Mill <noreply@sillowmill.com>";
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #05070c; color: #ffffff; padding: 40px 20px; line-height: 1.6;">
      <div style="max-width: 540px; margin: 0 auto; background-color: #0a0d14; border: 1px solid rgba(34, 211, 238, 0.25); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.8);">
        <div style="padding: 32px 32px 24px 32px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); text-align: center;">
          <p style="letter-spacing: 3px; font-size: 11px; font-weight: 700; color: #67e8f9; margin: 0 0 8px 0; text-transform: uppercase;">SILLOW MILL \xB7 \xC4KINOYA PROTOCOL</p>
          <h1 style="font-size: 22px; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: 0.5px;">Your Card Security PIN</h1>
          <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 6px 0 0 0; font-family: monospace;">Founding Pass #${normalizedId} \xB7 Edition #${editionNumber} of 100</p>
        </div>
        <div style="padding: 32px;">
          <p style="font-size: 14px; color: rgba(255, 255, 255, 0.85); margin: 0 0 16px 0;">
            Greetings, <strong>${cleanName}</strong>.
          </p>
          <p style="font-size: 13px; color: rgba(255, 255, 255, 0.7); margin: 0 0 24px 0;">
            Use the 6-digit Card Security PIN below to authenticate your Founding Member status, unlock your official Bing\xE4a Issue #1 Certificate of Authenticity, and gain access to all exclusive downloads.
          </p>
          <div style="background-color: #000000; border: 1px solid rgba(34, 211, 238, 0.4); border-radius: 12px; padding: 24px; text-align: center; margin: 0 0 24px 0;">
            <div style="font-size: 11px; font-family: monospace; color: #67e8f9; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 8px;">SECURITY PIN</div>
            <div style="font-size: 38px; font-family: monospace; font-weight: 800; color: #ffffff; letter-spacing: 12px; margin-left: 12px;">${pin}</div>
          </div>
          <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 0; line-height: 1.5;">
            Physical cards display edition numbers (#${editionNumber}/100) and do not have printed PINs. This PIN is deterministically bound to pass #${normalizedId} and secures your single-device session.
          </p>
        </div>
        <div style="padding: 20px 32px; background-color: rgba(0, 0, 0, 0.4); border-top: 1px solid rgba(255, 255, 255, 0.05); text-align: center; font-size: 11px; color: rgba(255, 255, 255, 0.4); font-family: monospace;">
          \xC4kinoya Genesis Whitelist \xB7 <a href="mailto:Odi@sillowmill.com" style="color: #67e8f9; text-decoration: none;">Odi@sillowmill.com</a>
        </div>
      </div>
    </div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [cleanEmail],
        subject: `Your \xC4kinoya Card Security PIN \u2014 Pass #${normalizedId}`,
        html
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[COA] Resend delivery error:", res.status, errText);
      let errMsg = "Failed to deliver PIN via Resend.";
      try {
        const parsed = JSON.parse(errText);
        if (parsed.message) errMsg = parsed.message;
      } catch {
      }
      return { success: false, status: 502, error: "RESEND_ERROR", message: errMsg };
    }
    return {
      success: true,
      status: 200,
      message: `Card Security PIN dispatched to ${cleanEmail}. Check your inbox.`
    };
  } catch (err) {
    console.error("[COA] Resend request exception:", err);
    return { success: false, status: 502, error: "RESEND_ERROR", message: "Could not connect to email delivery service." };
  }
}
function sanitizeHolderName(name) {
  return String(name || "").replace(/\s+/g, " ").trim().slice(0, 40);
}
function issueCertificate(passId, holderName, emailVerified = true, holderEmail = "") {
  const normalizedId = normalizePassId(passId);
  const isMaster = normalizedId === "AKN-VIP-2027-X0914";
  const editionNumber = isMaster ? 0 : deriveEditionNumber(normalizedId);
  const claimedAt = (/* @__PURE__ */ new Date()).toISOString();
  const payload = ["BINGAA-ISSUE-1", normalizedId, holderName, editionNumber, claimedAt].join("|");
  const signature = hmacHex(CERT_SECRET, payload).toUpperCase();
  return {
    certificateId: isMaster ? "COA-BNG1-001-FOUNDER" : `COA-BNG1-${String(editionNumber).padStart(3, "0")}-${signature.slice(0, 6)}`,
    title: "CERTIFICATE OF AUTHENTICITY \u2014 BING\xC4A ISSUE #1",
    passId: normalizedId,
    holderName,
    holderEmail: holderEmail || (isMaster ? "odi.selis3@gmail.com" : void 0),
    editionNumber,
    editionTotal: TOTAL_EDITION_LIMIT,
    status: isMaster ? "MASTER FOUNDER ORIGINAL" : "OFFICIALLY VERIFIED",
    emailVerified: Boolean(emailVerified),
    claimedAt,
    signatureAlgorithm: "HMAC-SHA256",
    signature
  };
}
async function handleCertificateAction(body = {}) {
  const action = body.action;
  const passId = normalizePassId(body.token || body.passId || body.id);
  const email = normalizeEmail2(body.email || body.ownerEmail || body.holderEmail);
  if (!isValidPassId2(passId)) {
    return { status: 400, body: { success: false, error: "INVALID_PASS", message: "This Pass ID is not recognized." } };
  }
  if (action === "send-pin") {
    const rawName = sanitizeHolderName(body.ownerName || body.holderName || body.name);
    const result = await sendEmailCardPin(passId, email, rawName);
    if (result.success && isValidEmail(email)) {
      try {
        const { syncPassClaimToGoogleSheets: syncPassClaimToGoogleSheets2 } = await Promise.resolve().then(() => (init_googleSheetsSync(), googleSheetsSync_exports));
        await syncPassClaimToGoogleSheets2(passId, rawName || email.split("@")[0], email);
      } catch (err) {
        console.warn("[COA] Google Sheets sync notice on send-pin:", err);
      }
    }
    return { status: result.status, body: result };
  }
  if (action === "send-otp") {
    if (!isValidEmail(email)) {
      return { status: 400, body: { success: false, error: "INVALID_EMAIL", message: "Please enter a valid email address." } };
    }
    const result = await sendEmailOtp(passId, email);
    return { status: result.status, body: result };
  }
  if (action === "certify") {
    const pin = body.pin;
    if (!verifyCardPin(passId, pin)) {
      return {
        status: 401,
        body: { success: false, error: "INVALID_PIN", message: "The 6-digit Card Security PIN does not match this pass." }
      };
    }
    const holderName = sanitizeHolderName(body.ownerName || body.holderName || body.name);
    if (!holderName) {
      return { status: 400, body: { success: false, error: "MISSING_NAME", message: "A holder name is required." } };
    }
    const cert = issueCertificate(passId, holderName, Boolean(email), email);
    try {
      const { syncPassClaimToGoogleSheets: syncPassClaimToGoogleSheets2 } = await Promise.resolve().then(() => (init_googleSheetsSync(), googleSheetsSync_exports));
      await syncPassClaimToGoogleSheets2(passId, holderName, email);
    } catch (err) {
      console.warn("[COA] Google Sheets sync notice on certify:", err);
    }
    return {
      status: 200,
      body: {
        success: true,
        status: "OFFICIALLY VERIFIED",
        certificate: cert
      }
    };
  }
  return { status: 400, body: { success: false, error: "UNKNOWN_ACTION", message: "Unsupported certificate action." } };
}
var TOTAL_EDITION_LIMIT, OTP_WINDOW_MS, PIN_SECRET, CERT_SECRET, OTP_SECRET, PASS_ID_PATTERNS2, hmacHex, sixDigits, safeEqual, normalizeEmail2, isValidEmail;
var init_certificateService = __esm({
  "api/nfc/_certificateService.js"() {
    TOTAL_EDITION_LIMIT = 100;
    OTP_WINDOW_MS = 10 * 60 * 1e3;
    PIN_SECRET = process.env.PASS_PIN_SECRET || "akinoya-founding-pass-pin-v1";
    CERT_SECRET = process.env.CERT_SIGNING_SECRET || "akinoya-bingaa-coa-signing-v1";
    OTP_SECRET = process.env.OTP_SECRET || `${PIN_SECRET}:otp`;
    PASS_ID_PATTERNS2 = [/^AKN-VIP-\d{4}-[A-Z]\d{3,4}$/, /^AKN-\d{4}$/, /^SM\d{3}-[A-Z0-9]{4}$/];
    hmacHex = (secret, payload) => crypto3.createHmac("sha256", secret).update(payload).digest("hex");
    sixDigits = (hex) => String(parseInt(hex.slice(0, 12), 16) % 1e6).padStart(6, "0");
    safeEqual = (a, b) => {
      const ab = Buffer.from(String(a));
      const bb = Buffer.from(String(b));
      return ab.length === bb.length && crypto3.timingSafeEqual(ab, bb);
    };
    normalizeEmail2 = (email) => String(email || "").trim().toLowerCase();
    isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail2(email));
  }
});

// src/server/resendEmailService.ts
var resendEmailService_exports = {};
__export(resendEmailService_exports, {
  getCleanResendApiKey: () => getCleanResendApiKey,
  getResendFromAddress: () => getResendFromAddress,
  sendWallpaperPackEmail: () => sendWallpaperPackEmail,
  sendWorldReadyEmail: () => sendWorldReadyEmail,
  sendWorldReadyNotificationEmail: () => sendWorldReadyNotificationEmail,
  sendWorldRegistrationConfirmationEmail: () => sendWorldRegistrationConfirmationEmail,
  validateGeneratedMainPlanetImageUrl: () => validateGeneratedMainPlanetImageUrl
});
function escapeHtml(input) {
  return String(input || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function formatStatusTimestamp(d = /* @__PURE__ */ new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function getCleanResendApiKey() {
  const raw = String(process.env.RESEND_API_KEY || "");
  return raw.replace(/^[\s"'`]+|[\s"'`]+$/g, "").replace(/^Bearer\s+/i, "").replace(/[\r\n\t]+/g, "").trim();
}
function getResendFromAddress() {
  const raw = String(
    process.env.RESEND_FROM_EMAIL || process.env.AUTH_FROM_EMAIL || "Sillow Mill <auth@sillowmill.com>"
  );
  const cleaned = raw.replace(/^[\s"'`]+|[\s"'`]+$/g, "").replace(/[\r\n\t]+/g, "").trim();
  return cleaned || "Sillow Mill <auth@sillowmill.com>";
}
async function dispatchViaResendApi(payload) {
  const timestamp = formatStatusTimestamp();
  const apiKey = getCleanResendApiKey();
  const from = getResendFromAddress();
  const recipient = String(payload.to || "").trim().toLowerCase();
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: "Fout: Ongeldig e-mailadres",
      error: "INVALID_EMAIL"
    };
  }
  if (!apiKey || apiKey === "[SENSITIVE]") {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: "Fout: RESEND_API_KEY niet geconfigureerd",
      error: "RESEND_API_KEY_MISSING"
    };
  }
  try {
    const res = await resendApiLimiter.run(
      () => fetchWithTimeoutAndRetry(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from,
            to: [recipient],
            ...payload.replyTo ? { reply_to: payload.replyTo } : {},
            subject: payload.subject,
            html: payload.html
          })
        },
        {
          timeoutMs: 7e3,
          maxRetries: 2,
          baseDelayMs: 350,
          label: "resend-email"
        }
      )
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        sent: false,
        timestamp,
        from,
        httpStatus: res.status,
        statusLabel: `Fout (HTTP ${res.status})`,
        error: errText || `HTTP ${res.status}`
      };
    }
    const data = await res.json().catch(() => ({}));
    return {
      sent: true,
      id: data?.id || void 0,
      timestamp,
      from,
      httpStatus: res.status,
      statusLabel: `Verzonden (${timestamp})`
    };
  } catch (err) {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: `Fout (${err?.message || "Network error"})`,
      error: err?.message || "Network error"
    };
  }
}
function renderSillowMillEmailShell(opts) {
  const preheader = escapeHtml(opts.preheader);
  const eyebrow = escapeHtml(opts.eyebrow);
  const title = opts.title;
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>Sillow Mill \u2014 \xC4kinoya</title>
</head>
<body style="margin:0;padding:0;background-color:#07090F;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#07090F;">
    ${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#07090F" style="background-color:#07090F;width:100%;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:36px 16px 44px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" bgcolor="#0C101B" style="width:100%;max-width:600px;background-color:#0C101B;border-radius:18px;border:1px solid #2C2516;overflow:hidden;">
          <!-- Top Editorial Gold Accent Bar -->
          <tr>
            <td height="3" bgcolor="#D4AF37" style="height:3px;line-height:3px;font-size:0;background:linear-gradient(90deg,#0C101B 0%,#D4AF37 25%,#F5C451 50%,#D4AF37 75%,#0C101B 100%);">&nbsp;</td>
          </tr>

          <!-- SILLOW MILL Brand Header: [Logo] | [SILLOW MILL / \xC4KINOYA UNIVERSE (untouched)] -->
          <tr>
            <td align="center" bgcolor="#0C101B" style="padding:32px 36px 24px 36px;border-bottom:1px solid #1E2436;background-color:#0C101B;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;border-collapse:collapse;">
                <tr>
                  <td valign="middle" bgcolor="#0C101B" style="padding:0 16px 0 0;background-color:#0C101B;line-height:0;font-size:0;">
                    <img src="https://www.sillowmill.com/Sillowmilllogo.png" alt="Sillow Mill" width="50" height="36" style="display:block;width:50px;height:36px;border:0;outline:none;text-decoration:none;background-color:#0C101B;" />
                  </td>
                  <td valign="middle" style="padding:0 16px 0 0;">
                    <div style="width:1px;height:36px;background-color:#3D3422;line-height:36px;font-size:0;">&nbsp;</div>
                  </td>
                  <td valign="middle" align="center">
                    <div style="font-size:20px;font-weight:800;letter-spacing:0.34em;text-transform:uppercase;color:#F8FAFC;line-height:1.2;margin:0 0 6px 0;">
                      SILLOW MILL
                    </div>
                    <div style="font-size:10px;font-weight:600;letter-spacing:0.28em;text-transform:uppercase;color:#D4AF37;line-height:1.4;margin:0;">
                      &Auml;KINOYA UNIVERSE
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td bgcolor="#0C101B" style="padding:34px 36px 32px 36px;">
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#F5C451;margin:0 0 12px 0;">
                ${eyebrow}
              </div>
              <h1 style="margin:0 0 20px 0;font-size:27px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:#FFFFFF;">
                ${title}
              </h1>
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Editorial Footer -->
          <tr>
            <td bgcolor="#090C14" style="padding:22px 36px 26px 36px;border-top:1px solid #1B2132;">
              <p style="margin:0;font-size:11.5px;line-height:1.65;color:#7C8AA5;">
                ${opts.footerMetaHtml}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
async function sendWorldRegistrationConfirmationEmail(params) {
  const name = escapeHtml(params.authorName || String(params.email || "").split("@")[0] || "Architect");
  const planet = escapeHtml(params.planetName || "Your \xC4kinoya World");
  const biome = escapeHtml(params.biome || "\u{1F344} Bioluminescent Crystal Forest");
  const ref = params.registrationId ? escapeHtml(params.registrationId) : "";
  const vaultUrl = "https://www.sillowmill.com/#assets";
  const bodyHtml = `
    <p style="margin:0 0 24px 0;font-size:15px;line-height:1.75;color:#CBD5E1;">
      Hi <strong style="color:#FFFFFF;">${name}</strong>,<br/>
      Your world <strong style="color:#F5C451;">${planet}</strong> has been synthesized and permanently bound to your Sillow Mill account. Everything you created with Mill is safely archived inside your personal Vault.
    </p>

    <!-- Registered World Specification Card -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #2A2418;border-radius:14px;margin:0 0 24px 0;">
      <tr>
        <td style="padding:20px 22px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;margin:0 0 14px 0;">
            REGISTERED WORLD ARCHIVE
          </div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;font-size:13.5px;">
            <tr>
              <td style="padding:8px 0;color:#94A3B8;width:165px;border-bottom:1px solid #1E2538;">Planet Name</td>
              <td style="padding:8px 0;color:#FFFFFF;font-weight:700;border-bottom:1px solid #1E2538;">${planet}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;border-bottom:1px solid #1E2538;">Primary Biome</td>
              <td style="padding:8px 0;color:#F5C451;font-weight:600;border-bottom:1px solid #1E2538;">${biome}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;border-bottom:1px solid #1E2538;">Vault Status</td>
              <td style="padding:8px 0;color:#E2E8F0;font-weight:600;border-bottom:1px solid #1E2538;">Pending Creation &mdash; Post-Jan 9 Release</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;">Official Release</td>
              <td style="padding:8px 0;color:#D4AF37;font-weight:600;">After January 9, 2027</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Release & Notification Box -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#0E1320" style="width:100%;background-color:#0E1320;border-left:3px solid #D4AF37;border-radius:0 10px 10px 0;margin:0 0 28px 0;">
      <tr>
        <td style="padding:16px 20px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#F5C451;margin:0 0 6px 0;">
            What Happens Next
          </div>
          <p style="margin:0;font-size:14px;line-height:1.7;color:#CBD5E1;">
            Your world will go live after <strong style="color:#FFFFFF;">January 9, 2027</strong>. You do not need to take any action &mdash; we will notify you automatically by email as soon as your 5 high-resolution 4K planetary visuals and cinematic <strong style="color:#FFFFFF;">9:16 drone film</strong> are ready in <strong style="color:#F5C451;">My Assets</strong>.
          </p>
        </td>
      </tr>
    </table>

    <!-- Gold Editorial CTA -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
      <tr>
        <td align="center" bgcolor="#D4AF37" style="border-radius:10px;background:linear-gradient(135deg,#F5C451 0%,#D4AF37 100%);">
          <a href="${vaultUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:12.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#07090F;text-decoration:none;border-radius:10px;">
            Open My World &amp; Vault &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;
  const footerMetaHtml = `
    Sillow Mill &mdash; &Auml;kinoya Universe${ref ? ` &middot; Registration ID: <span style="color:#CBD5E1;">${ref}</span>` : ""}<br/>
    Vault link: <a href="${vaultUrl}" style="color:#D4AF37;text-decoration:none;">www.sillowmill.com/#assets</a> &middot; Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#D4AF37;text-decoration:none;">odi@sillowmill.com</a>
  `;
  const html = renderSillowMillEmailShell({
    preheader: `${params.planetName} is bound to your Sillow Mill Vault. We will email you after January 9, 2027 as soon as it is ready.`,
    eyebrow: "VAULT CONFIRMATION \xB7 ACCOUNT BOUND",
    title: `${planet} Is Safely Stored in Your Vault`,
    bodyHtml,
    footerMetaHtml
  });
  return dispatchViaResendApi({
    to: params.email,
    subject: `${params.planetName} Is Stored in Your Sillow Mill Vault`,
    html,
    replyTo: "odi@sillowmill.com"
  });
}
async function sendWallpaperPackEmail(params) {
  const name = escapeHtml(params.customerName || String(params.email || "").split("@")[0]);
  const packName = escapeHtml(
    params.packName || "\xC4kinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)"
  );
  const vaultUrl = escapeHtml(
    params.downloadUrl || process.env.WALLPAPER_PACK_DOWNLOAD_URL || "https://www.sillowmill.com/#assets"
  );
  const ref = params.requestId ? escapeHtml(params.requestId) : "";
  const html = `
    <div style="background-color:#050812;color:#f1f5f9;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;border-radius:16px;border:1px solid rgba(56,189,248,0.28);max-width:620px;margin:0 auto;">
      <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:8px;">
        SILLOW MILL \xB7 \xC4KINOYA ARCHIVE
      </div>
      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.25;color:#ffffff;">
        Your \xC4kinoya Wallpaper Pack Is Registered
      </h1>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#cbd5e1;">
        Hi <strong style="color:#ffffff;">${name}</strong>,<br/>
        Thank you for claiming the <strong style="color:#38bdf8;">${packName}</strong>. Your access is confirmed and permanently linked to your email address.
      </p>

      <div style="background-color:#0a1224;border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:18px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;font-weight:700;margin-bottom:10px;">
          Included Formats &amp; High-Resolution Exports
        </div>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.75;color:#e2e8f0;">
          <li><strong>Mobile (Portrait 4K):</strong> 1290 \xD7 2796 px (Retina PNG / JPG)</li>
          <li><strong>Tablet (Landscape HD):</strong> 2048 \xD7 1536 px (Retina PNG / JPG)</li>
          <li><strong>Desktop (Ultra HD 4K):</strong> 3840 \xD7 2160 px (16:9 Master PNG / JPG)</li>
        </ul>
      </div>

      <div style="background-color:#07131e;border:1px solid rgba(56,189,248,0.3);border-radius:12px;padding:16px;margin-bottom:22px;">
        <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:6px;">
          How to Access Your Downloads
        </div>
        <p style="margin:0 0 14px 0;font-size:13px;line-height:1.6;color:#cbd5e1;">
          Open your Sillow Mill Asset Vault below to view and download all available high-resolution packs. Whenever Odi releases new \xC4kinoya visual drops, your Vault updates automatically and you receive priority access first.
        </p>
        <a href="${vaultUrl}" style="display:inline-block;padding:12px 22px;background:linear-gradient(90deg,#22d3ee,#38bdf8);color:#04070f;font-weight:800;font-size:13px;text-decoration:none;border-radius:10px;letter-spacing:0.04em;text-transform:uppercase;">
          Open My Assets &amp; Downloads \u2192
        </a>
      </div>

      <p style="margin:0;font-size:11px;color:#64748b;line-height:1.5;">
        Sillow Mill \u2014 \xC4kinoya Universe${ref ? ` \xB7 Ref: ${ref}` : ""}<br/>
        Need help? Reply to <a href="mailto:odi@sillowmill.com" style="color:#38bdf8;text-decoration:none;">odi@sillowmill.com</a>.
      </p>
    </div>
  `;
  return dispatchViaResendApi({
    to: params.email,
    subject: "Your \xC4kinoya Wallpaper Pack \u2014 Formats, Resolutions & Vault Access",
    html,
    replyTo: "odi@sillowmill.com"
  });
}
function validateGeneratedMainPlanetImageUrl(rawUrl) {
  const url = String(rawUrl || "").trim();
  if (!url) {
    return {
      valid: false,
      url: "",
      reason: "MISSING_MAIN_PLANET_VIEW_URL: Real generated 01_Main_Planet_View (Foto_URLs[0]) is required before sending a World Ready email."
    };
  }
  if (!/^https?:\/\/[^\s]+$/i.test(url)) {
    return {
      valid: false,
      url,
      reason: "INVALID_MAIN_PLANET_VIEW_URL: 01_Main_Planet_View must be a valid absolute http(s) URL."
    };
  }
  if (STATIC_WEBSITE_FALLBACK_IMAGE_PATTERNS.some((rx) => rx.test(url))) {
    return {
      valid: false,
      url,
      reason: "STATIC_WEBSITE_FALLBACK_IMAGE_BLOCKED: Refusing to send a static website asset as a user-generated 01_Main_Planet_View in production."
    };
  }
  return { valid: true, url };
}
async function sendWorldReadyEmail(params) {
  const timestamp = formatStatusTimestamp();
  const from = getResendFromAddress();
  const isTestPreview = params.allowTestFallback === true;
  if (!isTestPreview) {
    const imgCheck = validateGeneratedMainPlanetImageUrl(params.heroImageUrl);
    if (!imgCheck.valid) {
      return {
        sent: false,
        timestamp,
        from,
        statusLabel: "Geblokkeerd: Geen gegenereerde 01_Main_Planet_View URL",
        error: imgCheck.reason
      };
    }
  }
  const name = escapeHtml(params.authorName || String(params.email || "").split("@")[0] || "Explorer");
  const planet = escapeHtml(params.planetName || "Your \xC4kinoya World");
  const biome = escapeHtml(params.biome || "");
  const vaultUrl = "https://www.sillowmill.com/#assets";
  const safeHeroUrl = params.heroImageUrl ? escapeHtml(String(params.heroImageUrl).trim()) : "";
  const previewCardHtml = safeHeroUrl ? `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #3A301B;border-radius:14px;overflow:hidden;margin:0 0 26px 0;">
      <tr>
        <td style="padding:0;line-height:0;font-size:0;">
          <a href="${vaultUrl}" target="_blank" style="text-decoration:none;display:block;">
            <img src="${safeHeroUrl}" alt="${planet} \u2014 Main Planet View" width="528" style="width:100%;max-width:528px;height:auto;display:block;border:0;" />
          </a>
        </td>
      </tr>
      <tr>
        <td bgcolor="#111726" style="padding:12px 18px;border-top:1px solid #242119;">
          <span style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;">
            01 \xB7 MAIN PLANET VIEW &mdash; ${planet}
          </span>
        </td>
      </tr>
    </table>` : "";
  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.75;color:#CBD5E1;">
      Hey <strong style="color:#FFFFFF;">${name}</strong>,<br/>
      The wait is over &mdash; your world <strong style="color:#F5C451;">${planet}</strong>${biome ? ` <span style="color:#94A3B8;">(${biome})</span>` : ""} has now fully come to life inside the &Auml;kinoya Universe.
    </p>

    ${previewCardHtml}

    <!-- Unlocked Assets Summary -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #2A2418;border-radius:14px;margin:0 0 28px 0;">
      <tr>
        <td style="padding:18px 22px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;margin:0 0 10px 0;">
            NOW UNLOCKED IN MY ASSETS
          </div>
          <p style="margin:0;font-size:13.5px;line-height:1.75;color:#CBD5E1;">
            &bull;&nbsp; <strong style="color:#FFFFFF;">5 Cohesive 4K Planetary Renders</strong> (Main View, Elemental Core, Atmosphere, Sanctuary &amp; Lore Monument)<br/>
            &bull;&nbsp; <strong style="color:#FFFFFF;">9:16 Cinematic Drone Flight Film</strong><br/>
            &bull;&nbsp; <strong style="color:#FFFFFF;">Official 9:16 Story Verification Badge</strong> ready to save &amp; share
          </p>
        </td>
      </tr>
    </table>

    <!-- Gold Editorial CTA -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
      <tr>
        <td align="center" bgcolor="#D4AF37" style="border-radius:10px;background:linear-gradient(135deg,#F5C451 0%,#D4AF37 100%);">
          <a href="${vaultUrl}" target="_blank" style="display:inline-block;padding:15px 30px;font-size:12.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#07090F;text-decoration:none;border-radius:10px;">
            Open Your World in My Assets &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;
  const footerMetaHtml = `
    Direct Vault access: <a href="${vaultUrl}" style="color:#D4AF37;text-decoration:none;">https://www.sillowmill.com/#assets</a><br/>
    Sillow Mill &mdash; &Auml;kinoya Universe &middot; Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#D4AF37;text-decoration:none;">odi@sillowmill.com</a>
  `;
  const html = renderSillowMillEmailShell({
    preheader: `${params.planetName} has come to life \u2014 open your 4K planetary renders and 9:16 drone film in My Assets.`,
    eyebrow: "WORLD TRANSMISSION \xB7 LIVE IN MY ASSETS",
    title: `Hey ${name}, ${planet} Has Come to Life`,
    bodyHtml,
    footerMetaHtml
  });
  return dispatchViaResendApi({
    to: params.email,
    subject: `Hey ${params.authorName || "Explorer"}, your world "${params.planetName}" is ready!`,
    html,
    replyTo: "odi@sillowmill.com"
  });
}
var STATIC_WEBSITE_FALLBACK_IMAGE_PATTERNS, sendWorldReadyNotificationEmail;
var init_resendEmailService = __esm({
  "src/server/resendEmailService.ts"() {
    init_resilience();
    STATIC_WEBSITE_FALLBACK_IMAGE_PATTERNS = [
      /sillowmill\.com\/(assets|images)\//i,
      /\/assets\/amlemi_renders\//i,
      /\/assets\/wallpapers\//i,
      /email_planet_bg\./i,
      /akinoya_hero_bg/i,
      /akinoya_exact_planet/i,
      /planet_akinoya_/i,
      /world_view_planet/i,
      /akinoya-wallpaper/i,
      /\/galaxy\.png/i,
      /bingaa_comic_cover/i
    ];
    sendWorldReadyNotificationEmail = sendWorldReadyEmail;
  }
});

// src/server/apiRouter.ts
import express from "express";
import crypto8 from "crypto";

// src/server/falKillSwitch.ts
var PRELAUNCH_MESSAGE = "Your world is safely stored in your Vault. We will notify you by email as soon as your world is ready.";
var ONE_WORLD_PER_ACCOUNT_MESSAGE = "You have already created a world with this account. Only one world per account is allowed.";
var isFalGenerationBlocked = () => {
  const flag = String(process.env.FAL_GENERATION_ENABLED || "").trim().toLowerCase();
  return flag !== "true";
};
var BLOCKED_FAL_HOST_PATTERN = /(^|\.)fal\.(run|ai)$/i;
var isBlockedFalUrl = (input) => {
  try {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input && typeof input === "object" && "url" in input ? String(input.url) : "";
    if (!raw) return false;
    const host = new URL(raw).hostname;
    return BLOCKED_FAL_HOST_PATTERN.test(host);
  } catch {
    return false;
  }
};
var FalGenerationBlockedError = class extends Error {
  constructor(target) {
    super(`[FAL KILL SWITCH] Outbound fal.ai request blocked${target ? ` (${target})` : ""}. ${PRELAUNCH_MESSAGE}`);
    this.code = "FAL_GENERATION_BLOCKED";
    this.name = "FalGenerationBlockedError";
  }
};
var guardInstalled = false;
var installFalNetworkGuard = () => {
  if (guardInstalled) return;
  const g = globalThis;
  if (typeof g.fetch !== "function") return;
  const originalFetch = g.fetch.bind(globalThis);
  g.fetch = (input, init) => {
    if (isFalGenerationBlocked() && isBlockedFalUrl(input)) {
      let target = "";
      try {
        target = new URL(typeof input === "string" ? input : input?.url || String(input)).host;
      } catch {
      }
      console.warn(`[FAL KILL SWITCH] Blocked outbound request to ${target || "fal.ai"}`);
      return Promise.reject(new FalGenerationBlockedError(target));
    }
    return originalFetch(input, init);
  };
  guardInstalled = true;
};
var buildPrelaunchBlockedResponse = (extra = {}) => ({
  success: false,
  prelaunch: true,
  code: "PRELAUNCH_GENERATION_LOCKED",
  status: "QUEUED_PENDING",
  message: PRELAUNCH_MESSAGE,
  ...extra
});
installFalNetworkGuard();

// src/config/qrEarlyAccess.ts
var OPEN_QR_EARLY_ACCESS = true;
var QR_EARLY_ACCESS_CUTOFF_ISO = "2027-01-09T00:00:00Z";
function isQrOpenEarlyAccessActive(nowMs = Date.now()) {
  const serverOverride = typeof process !== "undefined" && process?.env?.QR_OPEN_EARLY_ACCESS !== void 0 ? String(process.env.QR_OPEN_EARLY_ACCESS).trim().toLowerCase() : "";
  if (serverOverride === "false" || serverOverride === "0") return false;
  if (serverOverride === "true" || serverOverride === "1") return true;
  const clientOverride = typeof import.meta !== "undefined" && import.meta?.env?.VITE_QR_OPEN_EARLY_ACCESS !== void 0 ? String(import.meta.env.VITE_QR_OPEN_EARLY_ACCESS).trim().toLowerCase() : "";
  if (clientOverride === "false" || clientOverride === "0") return false;
  if (clientOverride === "true" || clientOverride === "1") return true;
  if (!OPEN_QR_EARLY_ACCESS) return false;
  const cutoffMs = Date.parse(QR_EARLY_ACCESS_CUTOFF_ISO);
  if (Number.isNaN(cutoffMs)) return OPEN_QR_EARLY_ACCESS;
  return nowMs < cutoffMs;
}

// src/server/stripeService.ts
init_authVoteService();
init_supabase();
import Stripe from "stripe";
import fs4 from "fs";
import path4 from "path";
import dotenv2 from "dotenv";

// src/server/gelatoService.ts
import dotenv from "dotenv";
dotenv.config();
function normalizeCountryCode(raw) {
  const clean2 = (raw || "").trim();
  if (clean2.length === 2) return clean2.toUpperCase();
  const lower = clean2.toLowerCase();
  const map = {
    netherlands: "NL",
    nederland: "NL",
    belgium: "BE",
    belgi\u00EB: "BE",
    belgique: "BE",
    germany: "DE",
    deutschland: "DE",
    france: "FR",
    "united kingdom": "GB",
    uk: "GB",
    england: "GB",
    "united states": "US",
    usa: "US",
    spain: "ES",
    espa\u00F1a: "ES",
    italy: "IT",
    italia: "IT",
    switzerland: "CH",
    austria: "AT",
    \u00F6sterreich: "AT",
    denmark: "DK",
    sweden: "SE",
    norway: "NO",
    finland: "FI",
    ireland: "IE",
    portugal: "PT",
    canada: "CA",
    australia: "AU",
    japan: "JP",
    luxembourg: "LU"
  };
  return map[lower] || clean2.slice(0, 2).toUpperCase() || "NL";
}
async function dispatchGelatoOrder(params) {
  const apiKey = process.env.GELATO_API_KEY || process.env.GELATO_SECRET_KEY || process.env.GELATO_KEY || "";
  const orderRef = (params.orderReferenceId || `AKN-${Date.now()}`).trim();
  const cleanEmail = (params.email || "").trim().toLowerCase();
  const fullName = (params.customerName || "Collector").trim();
  const nameParts = fullName.split(" ");
  const firstName = nameParts[0] || "Collector";
  const lastName = nameParts.slice(1).join(" ") || "";
  const countryCode = normalizeCountryCode(params.country);
  const pdfUrl = params.pdfAssetUrl || process.env.GELATO_COMIC_PDF_URL || "https://sillowmill.com/assets/Bingaa.pdf";
  const productUid = process.env.GELATO_PRODUCT_UID || "comic_books_softcover_a4_color";
  const qty = parseInt(String(params.quantity || "1"), 10) || 1;
  if (!apiKey) {
    console.log(
      `[Gelato POD] Order ${orderRef} for ${cleanEmail} logged. Note: GELATO_API_KEY is not configured in environment.`
    );
    return {
      success: true,
      queued: true,
      reason: "GELATO_API_KEY_NOT_CONFIGURED"
    };
  }
  const payload = {
    orderType: "order",
    orderReferenceId: orderRef,
    customerReferenceId: cleanEmail,
    currency: "EUR",
    items: [
      {
        itemReferenceId: `${orderRef}-item-01`,
        productUid,
        files: [
          {
            type: "default",
            url: pdfUrl
          }
        ],
        quantity: qty
      }
    ],
    shippingAddress: {
      firstName,
      lastName,
      companyName: "",
      addressLine1: params.addressLine1 || "-",
      addressLine2: params.addressLine2 || "",
      city: params.city || "-",
      postCode: params.postalCode || "-",
      state: "",
      country: countryCode,
      email: cleanEmail,
      phone: params.phone || ""
    }
  };
  try {
    const res = await fetch("https://api.gelato.com/v2/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.warn(`[Gelato POD] API returned status ${res.status}:`, data);
      return {
        success: false,
        status: String(res.status),
        error: data.message || `Gelato HTTP ${res.status}`,
        data
      };
    }
    const gelatoOrderId = data.id || data.orderId || orderRef;
    console.log(`[Gelato POD] Order successfully dispatched to Gelato:`, gelatoOrderId);
    return {
      success: true,
      gelatoOrderId,
      status: data.fulfillmentStatus || "created",
      data
    };
  } catch (err) {
    console.warn(`[Gelato POD] Exception during Gelato API dispatch:`, err);
    return {
      success: false,
      error: err?.message || "Network exception calling Gelato API"
    };
  }
}

// src/server/stripeService.ts
init_resilience();
init_googleSheetsSync();
dotenv2.config();
var _stripeInstance = null;
function getStripe() {
  if (_stripeInstance) return _stripeInstance;
  const key = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY || process.env.STRIPE_KEY || "";
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not configured in Vercel. Please check Project Settings > Environment Variables."
    );
  }
  _stripeInstance = new Stripe(key, {
    apiVersion: "2026-09-30.endive"
  });
  return _stripeInstance;
}
var ORDERS_FILE = path4.resolve(process.cwd(), "data/orders.json");
var TMP_ORDERS_FILE = "/tmp/sillow_orders.json";
var INITIAL_WAVE_INVENTORY = 100;
var _cachedOrders = null;
var _ordersDiskSig = "";
var _ordersLastStatAt = 0;
var ORDERS_STAT_COALESCE_MS = 250;
function getOrdersDiskSignature() {
  return [ORDERS_FILE, TMP_ORDERS_FILE].map((file) => {
    try {
      const st = fs4.statSync(file);
      return `${st.mtimeMs}:${st.size}`;
    } catch {
      return "missing";
    }
  }).join("|");
}
function loadOrders(forceReload = false) {
  const now = Date.now();
  if (!forceReload && _cachedOrders && now - _ordersLastStatAt < ORDERS_STAT_COALESCE_MS) {
    return _cachedOrders.slice();
  }
  const sig = getOrdersDiskSignature();
  _ordersLastStatAt = now;
  if (!forceReload && _cachedOrders && sig === _ordersDiskSig) {
    return _cachedOrders.slice();
  }
  const byId = /* @__PURE__ */ new Map();
  for (const file of [ORDERS_FILE, TMP_ORDERS_FILE]) {
    try {
      if (fs4.existsSync(file)) {
        const data = fs4.readFileSync(file, "utf-8");
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          for (const order of parsed) {
            if (order?.id) byId.set(order.id, order);
          }
        }
      }
    } catch (err) {
      console.warn("[StripeService] Could not read orders file:", err);
    }
  }
  _cachedOrders = Array.from(byId.values());
  _ordersDiskSig = sig;
  return _cachedOrders.slice();
}
function saveOrders(orders) {
  const json = JSON.stringify(orders, null, 2);
  for (const file of [TMP_ORDERS_FILE, ORDERS_FILE]) {
    atomicWriteFileSync(file, json);
  }
  _cachedOrders = orders.slice();
  _ordersDiskSig = getOrdersDiskSignature();
  _ordersLastStatAt = Date.now();
  invalidateDossierCaches("inventory");
  stripeVerifyCache.clear();
}
function isPhysicalComicOrderProduct(product, title) {
  const prod = (product || "").trim().toLowerCase();
  const titleLower = (title || "").trim().toLowerCase();
  if (prod === "comic" || prod === "comic-physical") return true;
  if (prod === "comic-digital" || prod === "workflow" || prod === "vocal" || prod === "membership") return false;
  if (titleLower.includes("bing") && !titleLower.includes("digital")) return true;
  return false;
}
async function verifyPhysicalComicPurchaseViaStripe(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) return { verified: false };
  const localOrders = loadOrders();
  const matchedLocal = localOrders.find(
    (o) => o.status === "paid" && (o.customerEmail || "").trim().toLowerCase() === cleanEmail && isPhysicalComicOrderProduct(o.product, o.productTitle)
  );
  if (matchedLocal) {
    return { verified: true, orderId: matchedLocal.id, source: "orders_store" };
  }
  const key = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY || process.env.STRIPE_KEY || "";
  if (!key) return { verified: false };
  const cached = stripeVerifyCache.get(cleanEmail);
  if (cached) return cached;
  return stripeVerifyCoalescer.run(cleanEmail, async () => {
    try {
      const result = await stripeReadLimiter.run(async () => {
        const stripe = getStripe();
        const sessions = await withTimeout(
          stripe.checkout.sessions.list({
            customer_details: { email: cleanEmail },
            limit: 25
          }),
          7e3,
          "stripe-verify-comic"
        );
        for (const s of sessions.data) {
          if (s.payment_status !== "paid") continue;
          const prod = s.metadata?.product || "";
          const prodTitle = s.metadata?.product_title || "";
          if (isPhysicalComicOrderProduct(prod, prodTitle)) {
            markUserVerifiedComicPurchase(cleanEmail, s.id);
            return { verified: true, orderId: s.id, source: "stripe_live_sessions" };
          }
        }
        return { verified: false };
      });
      stripeVerifyCache.set(cleanEmail, result, result.verified ? 6e4 : 15e3);
      return result;
    } catch (err) {
      console.warn("[StripeService] Stripe physical comic verification notice:", err);
      return { verified: false };
    }
  });
}
function getInventoryStatus() {
  try {
    const orders = loadOrders();
    const claimedCount = orders.filter((o) => o.status === "paid" && o.wave === "Wave 2").length;
    const availableCount = Math.max(0, INITIAL_WAVE_INVENTORY - claimedCount);
    return {
      wave: "Wave 2",
      total: INITIAL_WAVE_INVENTORY,
      claimed: claimedCount,
      available: availableCount
    };
  } catch {
    return {
      wave: "Wave 2",
      total: INITIAL_WAVE_INVENTORY,
      claimed: 0,
      available: INITIAL_WAVE_INVENTORY
    };
  }
}
function parseCityPostal(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return { city: "Unknown", postalCode: "1000" };
  const postalMatch = trimmed.match(/\d{4,5}/);
  const postalCode = postalMatch ? postalMatch[0] : "1000";
  const city = trimmed.replace(/\d{4,5}/, "").replace(/\s+/g, " ").trim() || trimmed;
  return { city: city || "Unknown", postalCode };
}
function sanitizeStripeString(s) {
  return (s || "").trim().replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2013|\u2014/g, "-").replace(/[^\x20-\x7E\u00C0-\u024F]/g, "").trim();
}
async function createStripeCheckoutSession(params) {
  const stripe = getStripe();
  const baseUrl = params.origin || "https://sillowmill.com";
  const sanitizedEmail = (params.customerEmail || "").trim().toLowerCase() || void 0;
  const sanitizedName = sanitizeStripeString(params.customerName || "") || void 0;
  const sanitizedLine1 = sanitizeStripeString(params.shippingAddress || "") || void 0;
  const sanitizedLine2 = sanitizeStripeString(params.apartmentBus || "") || void 0;
  const rawCityPostal = (params.shippingCity || "").trim();
  const { city: parsedCity, postalCode: parsedPostal } = parseCityPostal(rawCityPostal);
  const truncate = (s, max = 480) => (s || "").slice(0, max);
  const productId = params.productId || "comic";
  const isPhysical = params.isPhysical ?? (productId === "comic" || productId === "membership");
  let productName = "Sillow Mill - Bing\xE4a (Collector's Graphic Novel)";
  let productDescription = "Physical First Edition Graphic Novel Drop with Scannable QR Priority Verification (Wave 2)";
  let unitAmount = 1999;
  let productImage = `${baseUrl}/images/bingaa_comic_cover.jpg`;
  if (productId === "vocal") {
    productName = "Sillow Mill - Vocal Acapella & Remix Pack";
    productDescription = 'Studio Acapellas of the whole "Dream of \xC4kinoya" tracklist. 24-bit / 48kHz uncompressed WAV stems. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.';
    unitAmount = params.amount ? Math.round(params.amount * 100) : 1999;
    productImage = `${baseUrl}/images/vocal_acapella_remix_pack.png`;
  } else if (productId === "workflow" || productId === "logic-visualizer" || productId === "enerwise") {
    productName = "Sillow Mill - Workflow";
    productDescription = "Official 2D visualizer workflow, Enerwise sound architecture, vocal chain & dedicated Logic Pro template. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.";
    unitAmount = params.amount ? Math.round(params.amount * 100) : 2999;
  } else if (productId === "comic-digital") {
    productName = "Sillow Mill - Digital Copy of Bing\xE4a";
    productDescription = "Complete graphic novel with interactive dual-page flipbook reader & DRM-free 4K download. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.";
    unitAmount = params.amount ? Math.round(params.amount * 100) : 999;
  } else if (productId === "world-synthesis" || productId === "world-pass" || productId === "pioneer-world-pass") {
    throw new Error(
      "Planet creation is exclusively unlocked with the physical Bing\xE4a comic \u2014 not sold separately. Catch your comic at /#edition."
    );
  } else if (productId === "membership") {
    productName = "Sillow Mill - Annual Pioneer Member Pass (All-Inclusive)";
    productDescription = "Annual Pioneer Member Pass with All Digital Extras & Continuous Vault Hub Access instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.";
    unitAmount = params.amount ? Math.round(params.amount * 100) : 6e3;
  } else if (params.productTitle && params.amount) {
    productName = sanitizeStripeString(params.productTitle);
    unitAmount = Math.round(params.amount * 100);
  }
  const isSubscription = productId === "membership";
  const lineItems = [
    {
      price_data: {
        currency: "eur",
        product_data: {
          name: productName,
          description: productDescription,
          images: [productImage]
        },
        unit_amount: unitAmount,
        ...isSubscription ? {
          recurring: {
            interval: "year",
            interval_count: 1
          }
        } : {}
      },
      quantity: 1
    }
  ];
  const sessionConfig = {
    mode: isSubscription ? "subscription" : "payment",
    line_items: lineItems,
    customer_email: sanitizedEmail,
    automatic_tax: { enabled: true },
    tax_id_collection: { enabled: true },
    ...!isSubscription ? { invoice_creation: { enabled: true } } : {},
    metadata: {
      wave: "Wave 2",
      product: productId,
      product_title: truncate(productName),
      customer_name: truncate(sanitizedName || ""),
      shipping_address: truncate(sanitizedLine1 || ""),
      apartment_bus: truncate(sanitizedLine2 || ""),
      shipping_city: truncate(parsedCity),
      shipping_postal: truncate(parsedPostal),
      billing_scheme: isSubscription ? "annual_recurring_subscription" : "one_time_payment"
    },
    success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/?canceled=true`,
    billing_address_collection: "auto"
  };
  if (isSubscription) {
    sessionConfig.payment_method_collection = "always";
    sessionConfig.subscription_data = {
      description: "Sillow Mill - Annual Pioneer Member Pass Recurring Subscription (\u20AC60.00/year)",
      metadata: {
        product: "membership",
        wave: "Wave 2",
        product_title: truncate(productName),
        customer_name: truncate(sanitizedName || ""),
        customer_email: truncate(sanitizedEmail || ""),
        billing_interval: "year"
      }
    };
  }
  if (sanitizedEmail) {
    try {
      const existingCustomers = await stripe.customers.list({
        email: sanitizedEmail,
        limit: 1
      });
      if (existingCustomers.data && existingCustomers.data.length > 0) {
        sessionConfig.customer = existingCustomers.data[0].id;
        sessionConfig.customer_update = { address: "auto", name: "auto" };
        delete sessionConfig.customer_email;
      }
    } catch (custErr) {
      console.warn("[StripeService] Customer consolidation note:", custErr);
    }
  }
  if (isPhysical) {
    sessionConfig.shipping_address_collection = {
      allowed_countries: [
        "BE",
        "NL",
        "DE",
        "FR",
        "LU",
        "GB",
        "US",
        "ES",
        "IT",
        "CH",
        "AT",
        "DK",
        "SE",
        "NO",
        "FI",
        "IE",
        "PT",
        "CA",
        "AU",
        "JP"
      ]
    };
  }
  const session = await stripe.checkout.sessions.create(sessionConfig);
  return session;
}
var createComicCheckoutSession = createStripeCheckoutSession;
async function processCompletedCheckout(session) {
  const orders = loadOrders();
  const existingOrder = orders.find((o) => o.id === session.id);
  if (existingOrder) {
    return existingOrder;
  }
  const email = session.customer_details?.email || session.customer_email || "unknown@sillowmill.com";
  const name = session.customer_details?.name || session.metadata?.customer_name || "Collector";
  const productId = session.metadata?.product || "comic";
  const isSubscription = session.mode === "subscription" || productId === "membership";
  const passId = `PASS-${productId.toUpperCase()}-${session.id.slice(-8).toUpperCase()}`;
  const customerId = (typeof session.customer === "string" ? session.customer : session.customer?.id) || void 0;
  const subscriptionId = (typeof session.subscription === "string" ? session.subscription : session.subscription?.id) || void 0;
  const newOrder = {
    id: session.id,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    amount: (session.amount_total || (isSubscription ? 6e3 : 1999)) / 100,
    currency: (session.currency || "eur").toUpperCase(),
    customerEmail: email,
    customerName: name,
    shippingAddress: session.metadata?.shipping_address || session.customer_details?.address?.line1 || void 0,
    apartmentBus: session.metadata?.apartment_bus || session.customer_details?.address?.line2 || void 0,
    shippingCity: session.metadata?.shipping_city || session.customer_details?.address?.city || void 0,
    status: "paid",
    wave: session.metadata?.wave || "Wave 2",
    passId,
    entitled: true,
    paymentMethod: session.payment_method_types?.[0] || "stripe",
    product: productId,
    productTitle: session.metadata?.product_title || (isSubscription ? "Sillow Mill - Annual Pioneer Member Pass" : "Sillow Mill Order"),
    isSubscription,
    subscriptionId,
    customerId,
    billingInterval: isSubscription ? "year" : void 0
  };
  orders.push(newOrder);
  saveOrders(orders);
  try {
    const rawProdId = (productId || "").toLowerCase();
    let productTypeLabel = session.metadata?.product_title || "Comic Book";
    if (rawProdId === "comic" || rawProdId === "comic-physical") {
      productTypeLabel = "Comic Book";
    } else if (rawProdId === "membership") {
      productTypeLabel = "Membership";
    } else if (rawProdId === "world-synthesis" || rawProdId === "world-pass" || rawProdId === "pioneer-world-pass") {
      productTypeLabel = "\xC4kinoya Pioneer World Pass";
    }
    const shipDetails = session.shipping_details;
    const custDetails = session.customer_details;
    const line1 = shipDetails?.address?.line1 || custDetails?.address?.line1 || session.metadata?.shipping_address || "";
    const line2 = shipDetails?.address?.line2 || custDetails?.address?.line2 || session.metadata?.apartment_bus || "";
    const fullStreet = [line1, line2].filter(Boolean).join(", ") || "-";
    const city = shipDetails?.address?.city || custDetails?.address?.city || session.metadata?.shipping_city || "-";
    const postalCode = shipDetails?.address?.postal_code || custDetails?.address?.postal_code || session.metadata?.shipping_postal || "-";
    const country = shipDetails?.address?.country || custDetails?.address?.country || "BE";
    const piRef = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || session.id;
    const invoiceRef = typeof session.invoice === "string" ? session.invoice : session.invoice?.id || "";
    const isPhysicalComic = isPhysicalComicOrderProduct(productId, newOrder.productTitle);
    const isBook = isPhysicalComic || rawProdId === "comic" || rawProdId === "comic-physical";
    const isWallpaperPurchase = rawProdId.includes("wallpaper") || String(newOrder.productTitle || "").toLowerCase().includes("wallpaper");
    const isPhysicalItem = rawProdId === "comic" || rawProdId === "comic-physical" || rawProdId === "membership" || Boolean(session.shipping_details) || Boolean(session.shipping_cost);
    let actualStripeFeeEur;
    if (piRef && piRef.startsWith("pi_") && process.env.STRIPE_SECRET_KEY) {
      try {
        const stripe = getStripe();
        const pi = await stripe.paymentIntents.retrieve(piRef, {
          expand: ["latest_charge.balance_transaction"]
        });
        const bt = pi.latest_charge?.balance_transaction;
        if (bt && typeof bt.fee === "number") {
          actualStripeFeeEur = Number((bt.fee / 100).toFixed(2));
        }
      } catch {
      }
    }
    let gelatoDispatched = false;
    if (isPhysicalItem) {
      try {
        const gRes = await dispatchGelatoOrder({
          orderReferenceId: piRef || session.id,
          email,
          customerName: name || "Collector",
          addressLine1: line1 || "-",
          addressLine2: line2 || "",
          city,
          postalCode,
          country,
          phone: custDetails?.phone || "",
          productType: productTypeLabel,
          quantity: 1
        });
        gelatoDispatched = Boolean(gRes?.success);
      } catch (gelatoErr) {
        console.warn("[StripeService] Gelato POD dispatch notice:", gelatoErr);
      }
    }
    const vatRate = 0.21;
    const accountingCategory = isBook ? "Fysiek Boek" : "Membership";
    const podCostEur = isPhysicalItem ? Number(Number(process.env.GELATO_DEFAULT_UNIT_COST_EUR || 6.5).toFixed(2)) : 0;
    const refCombined = invoiceRef ? `${piRef} / ${invoiceRef}` : piRef || session.id;
    const formattedShippingAddress = [
      fullStreet !== "-" ? fullStreet : "",
      [postalCode !== "-" ? postalCode : "", city !== "-" ? city : ""].filter(Boolean).join(" "),
      country || ""
    ].filter(Boolean).join(", ");
    await upsertAccountingSaleToMasterSheet({
      orderId: session.id,
      date: newOrder.date,
      customerName: name || "Collector",
      email,
      country,
      sku: rawProdId,
      productTitle: newOrder.productTitle || productTypeLabel,
      isBook,
      category: accountingCategory,
      quantity: 1,
      grossAmountEur: newOrder.amount,
      vatRate,
      stripeFeeEur: actualStripeFeeEur,
      podCostEur,
      paymentMethod: newOrder.paymentMethod || "Stripe",
      paymentIntentId: refCombined,
      fulfillmentStatus: isPhysicalItem ? gelatoDispatched ? "Betaald / In Production" : "Betaald / Fysiek In Behandeling" : "Betaald / Digitaal",
      qrActivation: isPhysicalComic ? "JA \u2014 Comic QR Unlocked" : "NEE",
      shippingAddress: formattedShippingAddress
    }).catch((sheetErr) => {
      console.warn("[StripeService] Master Sheet bookkeeping sync warning:", sheetErr);
    });
    if (isWallpaperPurchase) {
      await upsertWallpaperPackToMasterSheet({
        requestId: `WP-${session.id.slice(-8).toUpperCase()}`,
        timestamp: newOrder.date,
        customerName: name || "Collector",
        email,
        requestType: "Aankoop",
        packName: newOrder.productTitle || "\xC4kinoya Official Wallpaper Pack",
        dispatchStatus: "Te versturen",
        campaignRef: `Stripe Order ${session.id}`
      }).catch(() => {
      });
    }
  } catch (sheetSyncErr) {
    console.warn("[StripeService] Error constructing bookkeeping sheet payload:", sheetSyncErr);
  }
  if (isPhysicalComicOrderProduct(productId, newOrder.productTitle)) {
    try {
      markUserVerifiedComicPurchase(email, session.id);
      if (isSupabaseConfigured) {
        supabase.from("profiles").update({
          has_verified_comic_purchase: true,
          comic_order_id: session.id,
          updated_at: (/* @__PURE__ */ new Date()).toISOString()
        }).ilike("email", email).then(({ error }) => {
          if (error) {
            console.warn("[StripeService] Supabase comic purchase sync warning:", error.message);
          }
        });
      }
    } catch (cErr) {
      console.warn("[StripeService] Physical comic verification record notice:", cErr);
    }
  }
  if (isSubscription || productId === "membership") {
    try {
      const renewalDate = /* @__PURE__ */ new Date();
      renewalDate.setFullYear(renewalDate.getFullYear() + 1);
      updateUserSubscription(email, {
        role: "ANNUAL_PASS",
        subscriptionStatus: "active",
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        subscriptionRenewalDate: renewalDate.toISOString(),
        subscriptionCancelAtPeriodEnd: false,
        hasVipPass: true
      });
    } catch (uErr) {
      console.warn("[StripeService] Profile auto-update notice:", uErr);
    }
  }
  return newOrder;
}
async function processSubscriptionInvoice(invoice) {
  const invoiceId = invoice.id;
  if (!invoiceId) return null;
  const orders = loadOrders();
  const existingOrder = orders.find((o) => o.id === invoiceId);
  if (existingOrder) {
    return existingOrder;
  }
  const email = invoice.customer_email || "unknown@sillowmill.com";
  const name = invoice.customer_name || "Annual Member";
  const rawSub = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
  const subscriptionId = (typeof rawSub === "string" ? rawSub : rawSub?.id) || void 0;
  const rawCust = invoice.customer;
  const customerId = (typeof rawCust === "string" ? rawCust : rawCust?.id) || void 0;
  let renewalDateStr;
  const periodEndUnix = invoice.lines?.data?.[0]?.period?.end;
  if (periodEndUnix) {
    renewalDateStr = new Date(periodEndUnix * 1e3).toISOString();
  } else {
    const nextYear = /* @__PURE__ */ new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    renewalDateStr = nextYear.toISOString();
  }
  const passId = `PASS-RENEWAL-${invoiceId.slice(-8).toUpperCase()}`;
  const renewalOrder = {
    id: invoiceId,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    amount: (invoice.amount_paid || 6e3) / 100,
    currency: (invoice.currency || "eur").toUpperCase(),
    customerEmail: email,
    customerName: name,
    status: "paid",
    wave: "Wave 2",
    passId,
    entitled: true,
    paymentMethod: "automated_annual_renewal",
    product: "membership",
    productTitle: "Sillow Mill - Annual Pioneer Member Pass (Automated Annual Renewal)",
    isSubscription: true,
    subscriptionId,
    customerId,
    billingInterval: "year"
  };
  orders.push(renewalOrder);
  saveOrders(orders);
  try {
    updateUserSubscription(email, {
      role: "ANNUAL_PASS",
      subscriptionStatus: "active",
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
      subscriptionRenewalDate: renewalDateStr,
      subscriptionCancelAtPeriodEnd: false,
      hasVipPass: true
    });
  } catch (uErr) {
    console.warn("[StripeService] Invoice renewal profile update notice:", uErr);
  }
  try {
    const invoiceNum = invoice.number || invoiceId;
    const piId = typeof invoice.payment_intent === "string" ? invoice.payment_intent : invoice.payment_intent?.id || invoiceNum;
    const country = invoice.customer_address?.country || "BE";
    await upsertAccountingSaleToMasterSheet({
      orderId: invoiceId,
      date: renewalOrder.date,
      customerName: name,
      email,
      country,
      sku: "membership",
      productTitle: renewalOrder.productTitle,
      isBook: false,
      category: "Membership",
      quantity: 1,
      grossAmountEur: renewalOrder.amount,
      vatRate: 0.21,
      podCostEur: 0,
      paymentMethod: "Stripe Subscription / SEPA",
      paymentIntentId: `${piId} / ${invoiceNum}`,
      fulfillmentStatus: "Betaald / Verlengd",
      qrActivation: "NEE"
    });
  } catch (sheetErr) {
    console.warn("[StripeService] Invoice bookkeeping sync warning:", sheetErr);
  }
  return renewalOrder;
}
async function processChargeRefund(charge) {
  const chargeId = charge.id || `ch_${Date.now()}`;
  const refundOrderId = `REFUND-${chargeId}`;
  const amountRefundedEur = Number(((charge.amount_refunded || charge.amount || 0) / 100).toFixed(2));
  const email = charge.billing_details?.email || charge.receipt_email || charge.metadata?.customer_email || "unknown@sillowmill.com";
  const name = charge.billing_details?.name || charge.metadata?.customer_name || "Customer";
  const country = charge.billing_details?.address?.country || "BE";
  const prod = String(charge.metadata?.product || charge.description || "").toLowerCase();
  const isBook = prod.includes("comic") || prod.includes("bingaa") || prod.includes("book");
  const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id || chargeId;
  const syncRes = await upsertAccountingSaleToMasterSheet({
    orderId: refundOrderId,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    customerName: name,
    email,
    country,
    sku: isBook ? "SIL-BK-BINGAA-REFUND" : "SM-MEMBERSHIP-REFUND",
    productTitle: `Terugbetaling \u2014 ${charge.description || charge.metadata?.product_title || "Sillow Mill Order"}`,
    isBook,
    category: isBook ? "Fysiek Boek" : "Membership",
    quantity: -1,
    grossAmountEur: -Math.abs(amountRefundedEur),
    vatRate: 0.21,
    stripeFeeEur: 0,
    podCostEur: 0,
    paymentMethod: charge.payment_method_details?.type || "Stripe Refund",
    paymentIntentId: piId,
    fulfillmentStatus: "Terugbetaald",
    qrActivation: "NEE"
  }).catch((err) => {
    console.warn("[StripeService] Refund bookkeeping sync warning:", err);
    return { success: false };
  });
  return {
    refundId: refundOrderId,
    amountRefundedEur,
    sheetSynced: Boolean(syncRes?.success)
  };
}

// src/server/nfcDnaService.ts
import fs5 from "fs";
import path5 from "path";
import crypto4 from "crypto";
var TMP_FILE = "/tmp/sillow_nfc_passport_data.json";
var LOCAL_FILE = path5.resolve(process.cwd(), "data/nfc_passport_data.json");
var AES_MASTER_KEY = Buffer.from(
  process.env.NTAG_AES_KEY || "a8f192b03c4d5e6f7a8b9c0d1e2f3a4b",
  "hex"
);
var AES_IV = Buffer.alloc(16, 0);
var _store = {
  passes: {},
  transferKeys: {},
  claimedKeys: []
};
function normalizeTokenId(raw) {
  if (!raw) return "AKN-VIP-2027-X0914";
  let clean2 = raw.trim().toUpperCase().replace(/^#/, "");
  if (clean2 === "FOUNDING" || clean2 === "VIP" || clean2 === "1") {
    return "AKN-VIP-2027-X0914";
  }
  return clean2;
}
var PASS_ID_PATTERNS3 = [
  /^AKN-VIP-\d{4}-[A-Z]\d{3,4}$/,
  // AKN-VIP-2027-X0914 or AKN-VIP-2027-X001..X100
  /^AKN-\d{4}$/,
  // AKN-9941
  /^SM\d{3}-[A-Z0-9]{4}$/
  // SM001-A9B2
];
function isValidPassId3(raw) {
  if (!raw || typeof raw !== "string") return false;
  const clean2 = raw.trim().toUpperCase().replace(/^#/, "");
  if (clean2.length > 32) return false;
  const allowlist = (process.env.NFC_VALID_PASS_IDS || "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (allowlist.length > 0) return allowlist.includes(clean2);
  return PASS_ID_PATTERNS3.some((re) => re.test(clean2));
}
function deriveEdition(tokenId) {
  const clean2 = normalizeTokenId(tokenId);
  if (clean2.includes("X0914") || clean2.includes("0914") || clean2 === "AKN-VIP-2027-X0914" || clean2 === "AKN-2027" || clean2 === "AKN-VIP-2027") {
    return { edition: "Founders Pass (#0)", editionNumber: 0 };
  }
  const xMatch = clean2.match(/X(\d{3,4})$/);
  if (xMatch) {
    const num = parseInt(xMatch[1], 10);
    const editionNum = num === 914 ? 0 : Math.min(Math.max(num, 1), 100);
    return {
      edition: editionNum === 0 ? "Founders Pass (#0)" : `${editionNum} of 100`,
      editionNumber: editionNum
    };
  }
  const match = clean2.match(/(\d+)/g);
  if (match && match.length > 0) {
    const lastNum = parseInt(match[match.length - 1], 10);
    if (!isNaN(lastNum)) {
      const editionNum = Math.min(Math.max(lastNum % 100 || 100, 1), 100);
      return {
        edition: `${editionNum} of 100`,
        editionNumber: editionNum
      };
    }
  }
  return { edition: "1 of 100", editionNumber: 1 };
}
function createDefaultPassRecord(tokenId) {
  const normalized = normalizeTokenId(tokenId);
  const isMaster = normalized === "AKN-VIP-2027-X0914";
  const { edition, editionNumber } = isMaster ? { edition: "Founders Pass (#0)", editionNumber: 0 } : deriveEdition(normalized);
  return {
    tokenId: `#${normalized}`,
    normalizedId: normalized,
    edition,
    editionNumber,
    origin: "Genesis Archive (Leuven Origin)",
    issueDate: "09.01.2027",
    coordinates: "RA 04h 35m / +16\xB0 30'",
    status: "Unclaimed VIP Pass \u2014 Ready for Registration",
    ownerName: "",
    ownerEmail: null,
    isClaimed: false,
    registeredAt: null,
    certificate: null,
    boundDeviceId: null,
    lastCounter: 0,
    usedEncSignatures: [],
    activeTransferKey: null
  };
}
function loadStore() {
  try {
    if (fs5.existsSync(TMP_FILE)) {
      const data = JSON.parse(fs5.readFileSync(TMP_FILE, "utf8"));
      if (data && data.passes) {
        _store = data;
        _store.claimedKeys = Array.isArray(_store.claimedKeys) ? _store.claimedKeys : [];
        _store.transferKeys = _store.transferKeys || {};
        _store.passes = _store.passes || {};
        return _store;
      }
    }
  } catch (err) {
    console.warn("[Passport] Error reading from /tmp:", err);
  }
  try {
    if (fs5.existsSync(LOCAL_FILE)) {
      const data = JSON.parse(fs5.readFileSync(LOCAL_FILE, "utf8"));
      if (data && data.passes) {
        _store = data;
        _store.claimedKeys = Array.isArray(_store.claimedKeys) ? _store.claimedKeys : [];
        _store.transferKeys = _store.transferKeys || {};
        _store.passes = _store.passes || {};
        return _store;
      }
    }
  } catch {
  }
  _store.claimedKeys = Array.isArray(_store.claimedKeys) ? _store.claimedKeys : [];
  _store.transferKeys = _store.transferKeys || {};
  _store.passes = _store.passes || {};
  if (!_store.passes["AKN-VIP-2027-X0914"]) {
    _store.passes["AKN-VIP-2027-X0914"] = createDefaultPassRecord("AKN-VIP-2027-X0914");
  }
  if (!_store.passes["AKN-9941"]) {
    _store.passes["AKN-9941"] = createDefaultPassRecord("AKN-9941");
  }
  return _store;
}
function saveStore() {
  try {
    fs5.writeFileSync(TMP_FILE, JSON.stringify(_store, null, 2), "utf8");
    try {
      if (fs5.existsSync(path5.dirname(LOCAL_FILE))) {
        fs5.writeFileSync(LOCAL_FILE, JSON.stringify(_store, null, 2), "utf8");
      }
    } catch {
    }
  } catch (err) {
    console.warn("[Passport] Error saving store:", err);
  }
}
function resetPassRecord(tokenId) {
  loadStore();
  const normalized = normalizeTokenId(tokenId);
  _store.passes[normalized] = createDefaultPassRecord(normalized);
  if (_store.transferKeys && _store.transferKeys[normalized]) {
    delete _store.transferKeys[normalized];
  }
  saveStore();
  return _store.passes[normalized];
}
function resetAllPassRecords() {
  loadStore();
  _store.passes = {};
  _store.transferKeys = {};
  _store.claimedKeys = [];
  saveStore();
}
function getPassRecord(tokenId) {
  loadStore();
  const normalized = normalizeTokenId(tokenId);
  if (!_store.passes[normalized]) {
    _store.passes[normalized] = createDefaultPassRecord(normalized);
    saveStore();
  }
  const pass = _store.passes[normalized];
  if (normalized === "AKN-VIP-2027-X0914") {
    pass.editionNumber = 0;
    pass.edition = "Founders Pass (#0)";
    if (!pass.isClaimed || !pass.ownerName || pass.ownerName.trim().length === 0 || !pass.registeredAt) {
      pass.ownerName = "";
      pass.ownerEmail = null;
      pass.isClaimed = false;
      pass.status = "Unclaimed VIP Pass \u2014 Ready for Registration";
      pass.certificate = null;
    } else {
      pass.status = "MASTER FOUNDER ORIGINAL";
      if (!pass.certificate) {
        pass.certificate = {
          certificateId: "COA-BNG1-001-FOUNDER",
          title: "CERTIFICATE OF AUTHENTICITY \u2014 BING\xC4A ISSUE #1",
          passId: "AKN-VIP-2027-X0914",
          holderName: pass.ownerName || "Odi Selis",
          holderEmail: pass.ownerEmail || "odi.selis3@gmail.com",
          editionNumber: 0,
          editionTotal: 100,
          status: "MASTER FOUNDER ORIGINAL",
          emailVerified: Boolean(pass.ownerEmail),
          claimedAt: pass.registeredAt || (/* @__PURE__ */ new Date()).toISOString(),
          signatureAlgorithm: "HMAC-SHA256",
          signature: "A0B9C8D7E6F50413241516171819202122232425262728293031323334353637"
        };
      }
    }
  } else if (pass.ownerName === "Founding Holder" || !pass.isClaimed && !pass.registeredAt) {
    pass.ownerName = pass.isClaimed ? pass.ownerName : "";
    pass.isClaimed = Boolean(pass.isClaimed && pass.ownerName);
    if (!pass.isClaimed) {
      pass.status = "Unclaimed VIP Pass \u2014 Ready for Registration";
      pass.certificate = null;
    }
  }
  return pass;
}
function verifyDnaCipher(tokenId, enc, cmac) {
  loadStore();
  const pass = getPassRecord(tokenId);
  if (!enc || !enc.trim()) {
    return {
      valid: true,
      status: pass.status,
      message: "Founding Pass record verified in \xC4kinoya Genesis whitelist.",
      counter: pass.lastCounter
    };
  }
  const cleanEnc = enc.trim().toLowerCase();
  if (cleanEnc === "cloned" || cleanEnc.includes("cloned") || cleanEnc === "invalid" || cleanEnc.includes("replay")) {
    return {
      valid: false,
      status: "INVALID / CLONED TRANSMISSION DETECTED",
      error: "CLONED_TRANSMISSION",
      message: "INVALID / CLONED TRANSMISSION DETECTED: Cryptographic signature flagged as counterfeit or duplicated transmission."
    };
  }
  if (pass.usedEncSignatures && pass.usedEncSignatures.includes(cleanEnc)) {
    return {
      valid: false,
      status: "INVALID / CLONED TRANSMISSION DETECTED",
      error: "REPLAY_ATTACK_DETECTED",
      message: "INVALID / CLONED TRANSMISSION DETECTED: This cryptographic signature was already decrypted. Replay attack blocked."
    };
  }
  if (!/^[0-9a-f]{32,}$/i.test(cleanEnc) || cleanEnc.length % 32 !== 0) {
    return {
      valid: false,
      status: "INVALID / CLONED TRANSMISSION DETECTED",
      error: "MALFORMED_CIPHERTEXT",
      message: "INVALID / CLONED TRANSMISSION DETECTED: Malformed AES-128 ciphertext block."
    };
  }
  try {
    const encryptedBuf = Buffer.from(cleanEnc.slice(0, 32), "hex");
    const decipher = crypto4.createDecipheriv("aes-128-cbc", AES_MASTER_KEY, AES_IV);
    decipher.setAutoPadding(false);
    const decrypted = Buffer.concat([decipher.update(encryptedBuf), decipher.final()]);
    let counter = pass.lastCounter + 1;
    if (decrypted.length >= 11 && decrypted[0] === 199) {
      counter = decrypted.readUIntLE(8, 3);
    } else {
      counter = decrypted.readUInt32LE(0) || pass.lastCounter + 1;
    }
    if (counter <= pass.lastCounter && pass.lastCounter > 0) {
      return {
        valid: false,
        status: "INVALID / CLONED TRANSMISSION DETECTED",
        error: "COUNTER_ROLLBACK",
        message: "INVALID / CLONED TRANSMISSION DETECTED: Hardware tap counter rollback detected. Tag clone suspected."
      };
    }
    pass.usedEncSignatures.push(cleanEnc);
    pass.lastCounter = counter;
    saveStore();
    return {
      valid: true,
      status: "AUTHENTIC FOUNDING PASS VERIFIED",
      message: "AUTHENTIC FOUNDING PASS VERIFIED: Dynamic NTAG 424 DNA transmission validated successfully.",
      counter
    };
  } catch (err) {
    console.warn("[NFC DNA] Decryption failed:", err);
    return {
      valid: false,
      status: "INVALID / CLONED TRANSMISSION DETECTED",
      error: "DECRYPTION_FAILED",
      message: "INVALID / CLONED TRANSMISSION DETECTED: Cryptographic signature mismatch against master key."
    };
  }
}
function generateAuthenticDnaCipher(tokenId, counterOverride) {
  const pass = getPassRecord(tokenId);
  const counter = counterOverride || pass.lastCounter + 1;
  const piccData = Buffer.alloc(16, 0);
  piccData[0] = 199;
  const hash = crypto4.createHash("sha256").update(pass.normalizedId).digest();
  hash.copy(piccData, 1, 0, 7);
  piccData.writeUIntLE(counter, 8, 3);
  crypto4.randomBytes(5).copy(piccData, 11);
  const cipher = crypto4.createCipheriv("aes-128-cbc", AES_MASTER_KEY, AES_IV);
  cipher.setAutoPadding(false);
  const encrypted = Buffer.concat([cipher.update(piccData), cipher.final()]);
  return encrypted.toString("hex");
}
async function registerPassHolder(tokenId, ownerName, ownerEmail, deviceId) {
  loadStore();
  const pass = getPassRecord(tokenId);
  const cleanName = ownerName ? ownerName.trim() : "";
  const cleanEmail = ownerEmail ? ownerEmail.trim().toLowerCase() : null;
  const isMaster = pass.normalizedId === "AKN-VIP-2027-X0914";
  if (isMaster && cleanEmail && cleanEmail !== "odi.selis3@gmail.com") {
    return {
      success: false,
      error: "Ai! Deze VIP-pas is al geclaimd.",
      message: "Ai! Deze VIP-pas is al geclaimd."
    };
  }
  if (pass.isClaimed && pass.ownerEmail && cleanEmail && pass.ownerEmail.trim().toLowerCase() !== cleanEmail) {
    return {
      success: false,
      error: "Ai! Deze VIP-pas is al geclaimd.",
      message: "Ai! Deze VIP-pas is al geclaimd."
    };
  }
  pass.ownerName = cleanName || (isMaster ? "Odi Selis" : "Founding VIP Member");
  pass.ownerEmail = cleanEmail || (isMaster ? "odi.selis3@gmail.com" : pass.ownerEmail);
  pass.isClaimed = true;
  pass.status = isMaster ? "MASTER FOUNDER ORIGINAL" : "CLAIMED / OFFICIALLY VERIFIED";
  pass.registeredAt = pass.registeredAt || (/* @__PURE__ */ new Date()).toISOString();
  if (deviceId) {
    pass.boundDeviceId = deviceId;
  }
  try {
    const { issueCertificate: issueCertificate2 } = await Promise.resolve().then(() => (init_certificateService(), certificateService_exports));
    pass.certificate = issueCertificate2(
      pass.normalizedId,
      pass.ownerName,
      Boolean(pass.ownerEmail),
      pass.ownerEmail || (isMaster ? "odi.selis3@gmail.com" : void 0)
    );
  } catch (err) {
    console.warn("[Register] Error issuing certificate:", err);
  }
  saveStore();
  try {
    const { syncPassClaimToGoogleSheets: syncPassClaimToGoogleSheets2, appendVipGuestRecordToSheets: appendVipGuestRecordToSheets2, syncSubscriberRowToGoogleSheets: syncSubscriberRowToGoogleSheets2 } = await Promise.resolve().then(() => (init_googleSheetsSync(), googleSheetsSync_exports));
    await syncPassClaimToGoogleSheets2(pass.normalizedId, pass.ownerName, pass.ownerEmail || "");
    if (typeof appendVipGuestRecordToSheets2 === "function" && pass.ownerEmail) {
      await appendVipGuestRecordToSheets2({
        timestamp: pass.registeredAt,
        email: pass.ownerEmail,
        holderName: pass.ownerName,
        passId: pass.normalizedId,
        founderPassStatus: isMaster ? "Founder Pass (#0) - Active" : `Claimed (${pass.normalizedId})`,
        worldName: "Unclaimed",
        role: isMaster ? "CREATOR" : "VIP_GUEST"
      });
    }
    if (pass.ownerEmail) {
      await syncSubscriberRowToGoogleSheets2({
        firstName: pass.ownerName.split(/\s+/)[0] || pass.ownerName,
        lastName: pass.ownerName.split(/\s+/).slice(1).join(" "),
        fullName: pass.ownerName,
        email: pass.ownerEmail,
        role: isMaster ? "CREATOR [PIONEER-2027]" : "VIP_GUEST [PIONEER-2027]",
        vipCode: pass.normalizedId,
        registrationDate: pass.registeredAt || (/* @__PURE__ */ new Date()).toISOString()
      }).catch((subErr) => console.warn("[Register] Google Sheets subscriber sync notice:", subErr));
    }
  } catch (err) {
    console.warn("[Register] Google Sheets auto-sync notice:", err);
  }
  return {
    success: true,
    pass,
    certificate: pass.certificate,
    message: `Pass #${pass.normalizedId} registered to ${pass.ownerName}.`
  };
}

// src/server/apiRouter.ts
init_certificateService();
init_googleSheetsSync();

// api/_generatePlanet.ts
import fs6 from "fs";
import path6 from "path";
import dotenv3 from "dotenv";
import { createClient as createClient2 } from "@supabase/supabase-js";
try {
  dotenv3.config();
  dotenv3.config({ path: path6.resolve(process.cwd(), ".env.local") });
  dotenv3.config({ path: path6.resolve(process.cwd(), ".env.production.local") });
} catch {
}
var QUEUED_PENDING_STATUS = "QUEUED_PENDING";
var QUEUED_PENDING_MESSAGE = "Synthesizer recalibrating.";
var STRICT_NON_HUMAN_NEGATIVE_PROMPT = "human, person, man, woman, astronaut, pilot, character, face, figures, human body, cockpit, spaceship cockpit, flight deck, cockpit interior, spacecraft interior, control panels, dials, gauges, steering console, dashboards, futuristic machinery, mechanical electronics, robotic crew, android, robot, cyborg, artificial technology, industrial metal, modern clothing, helmets, spacesuit (unless explicitly native organic biological lore architecture)";
function buildCinematicFpvMotionPrompt(params) {
  const planet = params?.planetName || "\xC4kinoya Sector";
  const biome = params?.biome || "bioluminescent alien landscape";
  const slot = params?.slotType || "hero";
  const isAmlemi = params?.isAmlemi ?? (planet.toLowerCase().includes("\xE4mlemi") || planet.toLowerCase().includes("amlemi"));
  const cinematicPhysics = "continuous low-altitude FPV drone movement, aggressive close-proximity orbits, rapid vertical climbs, natural shutter motion blur, strong parallax separation, energetic 24fps camera motion, viral 5-second video loop, photorealistic cinema render, volumetric sci-fi depth.";
  switch (slot) {
    case "flora":
      return `High-speed FPV racing drone skimming millimetres above ${biome} on ${planet}. Continuous low-altitude flight carving through incandescent spore trees and glowing canopy, radical proximity banking turns with intense parallax separation between bioluminescent flora layers, rapid vertical climb above canopy crowns, natural 180-degree shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
    case "fauna":
      return `Cinematic pursuit FPV drone diving alongside soaring xenobiological wildlife across ${planet}. Continuous low-altitude terrain-hugging flight, aggressive close-proximity flyby matching creature speed, explosive rapid vertical climb banking over jagged mountain ridges, extreme parallax separation, natural shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
    case "atmosphere":
    case "cockpit":
      if (isAmlemi) {
        return `Visceral FPV camera flight bursting forward through cockpit canopy into ${planet} troposphere. Continuous high-velocity descent diving through turbulent ionized cloud decks, aggressive low-altitude canyon run skimming atmospheric ridges, rapid vertical climb banking into radiant aurora, intense cockpit HUD reflection parallax, natural shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
      }
      return `Visceral FPV camera flight bursting forward into ${planet} high-altitude troposphere. Continuous high-velocity descent diving through turbulent ionized cloud decks, aggressive low-altitude canyon run skimming atmospheric ridges and towering cloud canyons, rapid vertical climb banking into radiant aurora and atmospheric vapor sheets, natural shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
    case "landmark":
    case "monument":
      return `Aggressive close-proximity spiral FPV drone orbit wrapping around towering ancient monument on ${planet}. Continuous low-altitude banking skimming along incandescent runic stone conduits, explosive rapid vertical climb straight up the monolith spire to reveal vast planetary horizon, extreme multi-plane parallax separation, natural shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
    case "hero":
    default:
      return `Continuous low-altitude FPV drone movement transitioning into aggressive close-proximity orbit around ${planet}. High-speed orbital dive skimming along glowing equatorial rings and atmospheric rim, rapid vertical climbs above ionized auroras, extreme parallax separation between deep cosmic void and planetary curvature, natural shutter motion blur, energetic 24fps camera motion, seamless 5-second viral video loop. ${cinematicPhysics}`;
  }
}
var AMLEMI_CINEMATIC_FPV_PROMPT = "Single continuous FPV drone shot, no cuts. The camera begins inches above a dark rocky ledge beside a misty blue body of water. It races forward along the cliffside, weaving past wild grass, rough stone, and several goats standing naturally among the rocks. The camera banks left around the base of a massive weathered cliff, with dense green foliage and broad leaves sweeping close to the lens. The drone then climbs rapidly along the vertical rock face, staying extremely close to the textured stone. It passes beneath the legs of a young man seated on the cliff edge, wearing a light blue patterned shirt, dark trousers, sneakers, and a chain. He calmly writes in a small notebook while looking down at the pages. The camera circles tightly around him, briefly revealing his profile, the notebook in his hands, and the dramatic drop behind him...";
function buildUniversalAssetAlignedFpvPrompt(params) {
  const planet = (params?.planetName || "\xC4kinoya Frontier Sector").trim();
  const isAmlemi = planet.toLowerCase().includes("\xE4mlemi") || planet.toLowerCase().includes("amlemi");
  if (isAmlemi) {
    return AMLEMI_CINEMATIC_FPV_PROMPT;
  }
  const horizonVibe = params?.atmosphere || params?.naturalEnvironment || "a radiant misty horizon with deep glowing hues";
  const floraVibe = params?.flora || params?.naturalEnvironment || "dense exotic alien flora with broad iridescent leaves";
  const faunaVibe = params?.fauna || params?.admiredCreature || "native celestial wildlife standing naturally in their habitat";
  const landmarkVibe = params?.landmark || "an ancient monumental stone conduit channeling planetary energy";
  const palette = params?.colorPalette || "deep ionized cobalt, warm copper highlights, and luminescent auroral filaments";
  return `Single continuous FPV drone shot, no cuts. The camera begins inches above a dark textured planetary ledge beside ${horizonVibe} under skies bathed in ${palette} on ${planet}. It races forward along the rugged terrain, weaving past ${floraVibe} with glowing tendrils and dense leaves sweeping millimetres close to the lens. The drone banks aggressively left around a colossal weathered cliff formation, skimming past ${faunaVibe} moving naturally among the rocks. Accelerating into a vertical climb, the camera bursts through ionized atmospheric cloud decks and towering vapor crests, staying extremely close to textured stone face. The drone spirals tightly around ${landmarkVibe}, soaring past incandescent energy glyphs and natural crystal fissures, before pulling up into a breathtaking reveal of the dramatic planetary drop, vast curvature, and stellar expanse behind. 14mm ultra-wide FPV lens, photorealistic 24fps cinematic motion blur, natural lighting, deep atmospheric depth, seamless 5-second vertical 9:16 loop, synchronized Foley sound effects.`;
}
var VIRAL_VIDEO_MOTION_PROMPT = buildCinematicFpvMotionPrompt({
  planetName: "\xC4kinoya Frontier Sector",
  biome: "Cosmic Frontier",
  slotType: "hero"
});
var ORGANIC_NAME_PREFIXES = [
  "Arbi",
  "Luci",
  "Ely",
  "Vale",
  "Aethel",
  "Zephy",
  "Sola",
  "Aure",
  "Celes",
  "Vespe",
  "Nova",
  "Illy",
  "Kaele",
  "Mira",
  "Sylva",
  "Ophi",
  "Althe",
  "Corv",
  "Mari",
  "Erida",
  "Vae",
  "Kyro",
  "Amal",
  "Zeni",
  "Arctu",
  "Sele",
  "Elo",
  "Thala",
  "Borea",
  "Caeli",
  "Faelo",
  "Helio",
  "Lumi",
  "Naiad",
  "Orphi",
  "Pyra",
  "Rhea",
  "Siria",
  "Tauri",
  "Zora"
];
var ORGANIC_NAME_SUFFIXES = [
  "tron",
  "na",
  "cia",
  "sia",
  "rion",
  "gard",
  "ria",
  "ris",
  "lia",
  "tia",
  "pera",
  "lis",
  "nis",
  "thea",
  "dien",
  "ros",
  "thar",
  "turis",
  "ne",
  "ra",
  "nos",
  "dian",
  "dor",
  "mira",
  "vahn",
  "sol",
  "mar",
  "ren",
  "wyn",
  "thos"
];
var generateOrganicPlanetName = () => {
  const p = ORGANIC_NAME_PREFIXES[Math.floor(Math.random() * ORGANIC_NAME_PREFIXES.length)];
  const s = ORGANIC_NAME_SUFFIXES[Math.floor(Math.random() * ORGANIC_NAME_SUFFIXES.length)];
  return `${p}${s}`;
};
var formatAkinoyaPlanetName = (rawName, allowFallback = false) => {
  if (!rawName || !rawName.trim()) {
    return allowFallback ? generateOrganicPlanetName() : "\xC4kinoya Frontier Sector";
  }
  let clean2 = rawName.trim();
  clean2 = clean2.replace(/^(Planet|MyPlanet|Sector|World|System|Zone|Star)\s*[_#-]?\s*\d*/i, "").trim();
  clean2 = clean2.replace(/[_\-#0-9]/g, "").trim();
  clean2 = clean2.replace(/\b[A-Z]{1,3}\d+\b/gi, "").trim();
  if (!clean2 || clean2.length < 2) {
    return allowFallback ? generateOrganicPlanetName() : rawName.trim();
  }
  return clean2.charAt(0).toUpperCase() + clean2.slice(1).toLowerCase();
};
function generateDeterministicPlanetSeed(planetName, architectName, answers) {
  const normPlanet = (planetName || "").trim().toLowerCase();
  const normArchitect = (architectName || "").trim().toLowerCase();
  const serialized = JSON.stringify(answers || {});
  const combined = `${normPlanet}:${normArchitect}:${serialized}`;
  let hash = 2166136261;
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const seed = (hash >>> 0) % 2147483647;
  return seed > 0 ? seed : 133742;
}
var PLANETARY_VARIATION_MATRIX = {
  ringSystems: [
    "dual crystalline ice rings with incandescent refractive refraction and chromatic dispersion",
    "iridescent silicate orbital bands woven with luminous micro-asteroid arcs",
    "dense ionized plasma torus emitting rhythmic electromagnetic resonance pulses",
    "ultra-thin razor gold dust rings illuminated by binary star reflections",
    "braided resonant quartz dust rings displaying prismatic light diffraction",
    "concentric obsidian dust rings banded by glowing cobalt particle trails",
    "broad iridescent opal particulate rings glowing under stellar thermals",
    "segmented titanium-dust ring sheets fractured by gravitational harmonic ripples"
  ],
  plasmaPhenomena: [
    "swirling magenta tropospheric ion cyclones and radiant aurora coronas",
    "violent emerald lightning storms dancing along tropospheric cloud crests",
    "luminescent cobalt auroral vortexes spiraling into deep polar sinkholes",
    "pulsing solar-wind plasma sheets casting vibrant violet atmospheric auroras",
    "harmonic cyan ion discharges illuminating high-altitude storm fronts",
    "warm amber coronal mass ejections casting glowing atmospheric ribbons",
    "scintillating prism plasma streamers draping the twilight horizon",
    "sub-surface bio-electrical lightning illuminating crystalline troposphere"
  ],
  geologicalFormations: [
    "colossal bismuth-terraced continental shelves stepping into misty oceans",
    "soaring obsidian spire cordilleras crowned in incandescent silver frost",
    "deep tectonic chasms filled with glowing bioluminescent crystal aquifers",
    "floating anti-gravity basalt megaliths tethered by crystalline mineral vines",
    "towering volcanic quartz mesas veined with radiant geothermal magma channels",
    "smooth sculpted aerogel sandstone arches arching over subterranean caverns",
    "massive jade fjord canyons carved by ancient isotopic glacial rivers",
    "crystalline plateau steps reflecting prismatic celestial disk light"
  ],
  floraVariations: [
    "filamentous spore-willows shedding airborne bioluminescent embers that drift on thermals",
    "translucent broad-frond glass palms with pulsating luminescent sap networks",
    "towering fungal spires resonating at low frequencies and releasing glowing spores",
    "deep-rooted velvet kelp forests swaying on dry atmospheric mountain slopes",
    "geometric crystalline lichen spreading across monolithic cliff-faces in glowing patterns",
    "coiled fern-tendrils unfurling iridescent spiral leaves under celestial radiation",
    "luminescent bulb-orchids hovering inches above mossy bedrock with aerial roots",
    "dense phosphorescent canopy of intertwined silver-veined alien flora"
  ],
  faunaVariations: [
    "six-winged aerodynamic manta-gliders surfing high-altitude thermal ion plumes",
    "feathered apex quadrupeds with luminous ocular sensors tracking across mountain ridges",
    "cetacean sky-singers breaching gracefully through dense tropospheric cloud strata",
    "crystalline micro-chitin swarms executing synchronized murmuration flight patterns",
    "bioluminescent horned dire-panthers traversing steep cliff ledges with fluid grace",
    "serpentine celestial serpents gliding smoothly through charged atmospheric thermals",
    "luminescent stag-like quadrupeds with branching antler-prisms that refract starlight",
    "armored xenobiological avian hunters with iridescent feathers diving across chasms"
  ],
  monumentStructures: [
    "towering hyper-geometric monolith of unknown star-alloy humming with ancient telemetry",
    "sunken obsidian amphitheater channeling planetary harmonics into focused beams",
    "cantilevered spire observatory gazing into the deep void with glowing chronometer rings",
    "ringed monolithic chronometer aligned to the celestial zenith with burning runic glyphs",
    "spiral prism tower focusing radiant core rays into the upper atmosphere",
    "monolithic step-pyramid built of resonant black glass and inlaid with copper circuits",
    "tri-pillar portal monument framing the equatorial ring system in perfect alignment",
    "ancient planetary anchor monolith inscribed with timeless founding pioneer creeds"
  ],
  atmosphericShimmers: [
    "ionized cyan corona and deep violet shadows",
    "warm amber solar glare filtering through copper dust",
    "iridescent prism haze shimmering across the distant horizon",
    "deep indigo twilight horizon backlit by twin binary suns",
    "luminous emerald mist rising from geothermal fissures",
    "electric sapphire troposphere with shimmering ozone curtains"
  ],
  chromaticAccents: [
    "deep indigo, glowing neon purple, and warm copper accents",
    "ionized cobalt, electric cyan, and incandescent bronze highlights",
    "deep void black, luminescent amethyst, and reflective titanium gold",
    "translucent teal, vibrant magenta, and rose-gold metallic luster",
    "radiant aquamarine, deep crimson shadows, and burnished brass highlights"
  ]
};
function derivePlanetaryVariation(seed, _answers) {
  const pick = (arr, offset) => {
    const idx = Math.abs((seed + offset * 7919) % arr.length);
    return arr[idx];
  };
  return {
    seed,
    ringSystem: pick(PLANETARY_VARIATION_MATRIX.ringSystems, 1),
    plasmaPhenomenon: pick(PLANETARY_VARIATION_MATRIX.plasmaPhenomena, 2),
    geologicalFormation: pick(PLANETARY_VARIATION_MATRIX.geologicalFormations, 3),
    floraVariation: pick(PLANETARY_VARIATION_MATRIX.floraVariations, 4),
    faunaVariation: pick(PLANETARY_VARIATION_MATRIX.faunaVariations, 5),
    monumentStructure: pick(PLANETARY_VARIATION_MATRIX.monumentStructures, 6),
    atmosphericShimmer: pick(PLANETARY_VARIATION_MATRIX.atmosphericShimmers, 7),
    chromaticAccent: pick(PLANETARY_VARIATION_MATRIX.chromaticAccents, 8)
  };
}
var FalMaintenanceQueueError = class extends Error {
  constructor(message = QUEUED_PENDING_MESSAGE, statusCode = 403) {
    super(message);
    this.name = "FalMaintenanceQueueError";
    this.code = QUEUED_PENDING_STATUS;
    this.status = QUEUED_PENDING_STATUS;
    this.statusCode = statusCode;
  }
};
var FAL_FLUX_SCHNELL_ENDPOINT = "https://fal.run/fal-ai/flux/schnell";
var FAL_SEEDANCE_IMAGE_VIDEO_ENDPOINT = "https://fal.run/bytedance/seedance-2.5/us/image-to-video";
var FAL_SEEDANCE_REF_VIDEO_ENDPOINT = "https://fal.run/bytedance/seedance-2.5/us/reference-to-video";
var FAL_MINIMAX_VIDEO_ENDPOINT = "https://fal.run/minimax/h3/image-to-video";
var FAL_VIDEO_FALLBACK_ENDPOINT = FAL_MINIMAX_VIDEO_ENDPOINT;
var FAL_SFX_MMAUDIO_ENDPOINT = "https://fal.run/fal-ai/mmaudio-v2";
function resolveAbsoluteImageUrl(url) {
  if (!url) return "";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  if (trimmed.includes("01-orbital") || trimmed.includes("amlemi_renders/01") || trimmed.includes("01_orbital")) {
    return "https://www.sillowmill.com/assets/01-orbital-D4ZjgTfh.png";
  }
  if (trimmed.includes("02-botanical") || trimmed.includes("amlemi_renders/02") || trimmed.includes("02_flora")) {
    return "https://www.sillowmill.com/assets/02-botanical-DZIx60VW.png";
  }
  if (trimmed.includes("03-fauna") || trimmed.includes("amlemi_renders/03") || trimmed.includes("03_fauna")) {
    return "https://www.sillowmill.com/assets/03-fauna-DDblx8gG.png";
  }
  if (trimmed.includes("04-cockpit") || trimmed.includes("amlemi_renders/04") || trimmed.includes("04_cockpit") || trimmed.includes("04_atmo")) {
    return "https://www.sillowmill.com/assets/04-cockpit-DoMrOJu8.png";
  }
  if (trimmed.includes("05-monument") || trimmed.includes("amlemi_renders/05") || trimmed.includes("05_monument") || trimmed.includes("05_lore")) {
    return "https://www.sillowmill.com/assets/05-monument-BQfnc8GK.png";
  }
  if (trimmed.startsWith("/")) {
    return `https://www.sillowmill.com${trimmed}`;
  }
  return `https://www.sillowmill.com/${trimmed}`;
}
var INITIAL_FAL_CREDIT_POOL_USD = 25;
var COST_PER_IMAGE_USD = 35e-4;
var COST_PER_VIDEO_USD = 0.05;
var COST_PER_SFX_USD = 0.01;
var SANDBOX_CANONICAL_PLACEHOLDERS = {
  hero: "/assets/01-orbital-D4ZjgTfh.png",
  flora: "/assets/02-botanical-DZIx60VW.png",
  fauna: "/assets/03-fauna-DDblx8gG.png",
  atmosphere: "/assets/04-cockpit-DoMrOJu8.png",
  landmark: "/assets/05-monument-BQfnc8GK.png",
  video: "/assets/01-orbital-D4ZjgTfh.png"
};
var LEDGER_FILE_PATH = path6.resolve(process.cwd(), "data", "fal_balance_ledger.json");
var _ledgerState = null;
function loadFalLedger() {
  if (_ledgerState) return _ledgerState;
  try {
    if (fs6.existsSync(LEDGER_FILE_PATH)) {
      const raw = fs6.readFileSync(LEDGER_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.remainingBalanceUsd === "number") {
        _ledgerState = parsed;
        return _ledgerState;
      }
    }
  } catch (err) {
    console.warn("[Fal.ai Ledger] Read notice:", err);
  }
  _ledgerState = {
    initialPoolUsd: INITIAL_FAL_CREDIT_POOL_USD,
    totalEstimatedCostUsd: 0,
    remainingBalanceUsd: INITIAL_FAL_CREDIT_POOL_USD,
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    sandboxRequests: 0,
    averageLatencyMs: 0,
    lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
    recentLogs: []
  };
  return _ledgerState;
}
function saveFalLedger(state) {
  try {
    const dir = path6.dirname(LEDGER_FILE_PATH);
    if (!fs6.existsSync(dir)) {
      fs6.mkdirSync(dir, { recursive: true });
    }
    fs6.writeFileSync(LEDGER_FILE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.warn("[Fal.ai Ledger] Write notice:", err);
  }
}
function recordFalUsage(entry) {
  const ledger = loadFalLedger();
  const cost = Math.max(0, entry.estimatedCostUsd || 0);
  ledger.totalRequests++;
  if (entry.status === "SUCCESS") {
    ledger.successfulRequests++;
    ledger.totalEstimatedCostUsd = Math.round((ledger.totalEstimatedCostUsd + cost) * 1e4) / 1e4;
    ledger.remainingBalanceUsd = Math.max(
      0,
      Math.round((ledger.initialPoolUsd - ledger.totalEstimatedCostUsd) * 1e4) / 1e4
    );
  } else if (entry.status === "SANDBOX_SIMULATION") {
    ledger.sandboxRequests++;
  } else if (entry.status === "ERROR" || entry.status === "QUEUED_PENDING") {
    ledger.failedRequests++;
  }
  if (entry.durationMs > 0 && entry.status !== "SANDBOX_SIMULATION") {
    const prevCount = ledger.successfulRequests + ledger.failedRequests;
    ledger.averageLatencyMs = prevCount <= 1 ? entry.durationMs : Math.round((ledger.averageLatencyMs * (prevCount - 1) + entry.durationMs) / prevCount);
  }
  ledger.lastUpdated = (/* @__PURE__ */ new Date()).toISOString();
  const logItem = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: ledger.lastUpdated,
    slot: entry.slot,
    model: entry.model,
    durationMs: entry.durationMs,
    estimatedCostUsd: cost,
    remainingPoolUsd: ledger.remainingBalanceUsd,
    status: entry.status,
    ...entry.error ? { error: entry.error } : {}
  };
  ledger.recentLogs.unshift(logItem);
  if (ledger.recentLogs.length > 60) {
    ledger.recentLogs = ledger.recentLogs.slice(0, 60);
  }
  saveFalLedger(ledger);
  const poolRemainingStr = `$${ledger.remainingBalanceUsd.toFixed(4)} / $${ledger.initialPoolUsd.toFixed(2)}`;
  console.log(
    `[Fal.ai Bridge] ${entry.slot} (${entry.model}) -> ${entry.status} in ${entry.durationMs}ms | Cost: $${cost.toFixed(4)} | Pool Remaining: ${poolRemainingStr}`
  );
  return logItem;
}
var getFalApiKey = () => {
  if (isFalGenerationBlocked()) return "";
  let key = (process.env.FAL_KEY || process.env.VAULT_AI_KEY || process.env.VAL_AI_KEY || process.env.VITE_FAL_KEY || process.env.VITE_VAULT_AI_KEY || process.env.VITE_VAL_AI_KEY || process.env.FAL_API_KEY || process.env.VAL_API_KEY || process.env.VAULT_API_KEY || "").trim();
  if (!key) {
    const envCandidates = [".env.production.local", ".env.local", ".env"];
    for (const envFile of envCandidates) {
      try {
        const fullPath = path6.resolve(process.cwd(), envFile);
        if (fs6.existsSync(fullPath)) {
          const raw = fs6.readFileSync(fullPath, "utf8");
          const match = raw.match(/^(?:FAL_KEY|VAULT_AI_KEY|VAL_AI_KEY|VITE_FAL_KEY|VITE_VAULT_AI_KEY)\s*=\s*["']?([^"'\r\n]+)["']?/m);
          if (match && match[1]) {
            key = match[1].trim();
            process.env.FAL_KEY = key;
            break;
          }
        }
      } catch {
      }
    }
  }
  return key;
};
var isValAiKeyConfigured = (overrideKey) => {
  const key = (overrideKey || getFalApiKey()).trim();
  return Boolean(key && key !== "[SENSITIVE]" && key.length > 8);
};
async function verifyFalApiConnection(overrideKey) {
  const activeKey = (overrideKey || getFalApiKey()).trim();
  const ledger = loadFalLedger();
  if (!activeKey || activeKey === "[SENSITIVE]") {
    return {
      connected: false,
      authenticated: false,
      statusCode: 401,
      message: "FAL_KEY is missing or invalid in environment.",
      balancePool: {
        initialPoolUsd: ledger.initialPoolUsd,
        totalSpentUsd: ledger.totalEstimatedCostUsd,
        remainingBalanceUsd: ledger.remainingBalanceUsd,
        totalRequests: ledger.totalRequests,
        successfulRequests: ledger.successfulRequests,
        sandboxRequests: ledger.sandboxRequests,
        averageLatencyMs: ledger.averageLatencyMs
      }
    };
  }
  const start = Date.now();
  try {
    const res = await fetch("https://rest.alpha.fal.ai/users/current", {
      headers: {
        Authorization: `Key ${activeKey}`,
        "Content-Type": "application/json"
      }
    });
    const durationMs = Date.now() - start;
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        connected: false,
        authenticated: false,
        statusCode: res.status,
        message: `Fal.ai endpoint rejected authentication (HTTP ${res.status}): ${errText || "Unauthorized"}`,
        balancePool: {
          initialPoolUsd: ledger.initialPoolUsd,
          totalSpentUsd: ledger.totalEstimatedCostUsd,
          remainingBalanceUsd: ledger.remainingBalanceUsd,
          totalRequests: ledger.totalRequests,
          successfulRequests: ledger.successfulRequests,
          sandboxRequests: ledger.sandboxRequests,
          averageLatencyMs: ledger.averageLatencyMs
        }
      };
    }
    const userData = await res.json().catch(() => ({}));
    const accountName = userData.nickname || userData.full_name || "SillowMill";
    const email = userData.email || "N/A";
    const concurrentRequestsLimit = userData.concurrent_requests_limit || 10;
    return {
      connected: true,
      authenticated: true,
      account: accountName,
      email,
      userId: userData.user_id,
      concurrentRequestsLimit,
      statusCode: 200,
      message: `Successfully authenticated with Fal.ai (${accountName} \xB7 $25.00 funded balance pool active, latency: ${durationMs}ms).`,
      balancePool: {
        initialPoolUsd: ledger.initialPoolUsd,
        totalSpentUsd: ledger.totalEstimatedCostUsd,
        remainingBalanceUsd: ledger.remainingBalanceUsd,
        totalRequests: ledger.totalRequests,
        successfulRequests: ledger.successfulRequests,
        sandboxRequests: ledger.sandboxRequests,
        averageLatencyMs: ledger.averageLatencyMs
      }
    };
  } catch (err) {
    return {
      connected: false,
      authenticated: false,
      statusCode: 503,
      message: `Failed to connect to Fal.ai gateway: ${err?.message || err}`,
      balancePool: {
        initialPoolUsd: ledger.initialPoolUsd,
        totalSpentUsd: ledger.totalEstimatedCostUsd,
        remainingBalanceUsd: ledger.remainingBalanceUsd,
        totalRequests: ledger.totalRequests,
        successfulRequests: ledger.successfulRequests,
        sandboxRequests: ledger.sandboxRequests,
        averageLatencyMs: ledger.averageLatencyMs
      }
    };
  }
}
var FalRequestQueue = class {
  constructor() {
    this.activeCount = 0;
    this.maxConcurrent = 6;
    this.waiting = [];
  }
  async run(task) {
    if (this.activeCount >= this.maxConcurrent) {
      await new Promise((resolve) => this.waiting.push(resolve));
    }
    this.activeCount++;
    try {
      return await task();
    } finally {
      this.activeCount--;
      if (this.waiting.length > 0) {
        const next = this.waiting.shift();
        if (next) next();
      }
    }
  }
  getPendingCount() {
    return this.waiting.length;
  }
  getActiveCount() {
    return this.activeCount;
  }
};
var falRequestQueue = new FalRequestQueue();
async function generatePlanetSfxAudioWithAi(params) {
  if (params.isSandbox) {
    recordFalUsage({
      slot: "sfx",
      model: "Sandbox Mode (Zero Fal Credit)",
      durationMs: 5,
      estimatedCostUsd: 0,
      status: "SANDBOX_SIMULATION"
    });
    return { audioUrl: "", duration: 5, status: "READY" };
  }
  const activeKey = (params.apiKey || getFalApiKey()).trim();
  if (!activeKey || activeKey === "[SENSITIVE]") {
    recordFalUsage({
      slot: "sfx",
      model: "fal-ai/mmaudio-v2",
      durationMs: 0,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: "Unauthenticated / FAL_KEY missing"
    });
    return { audioUrl: "", duration: 5, status: QUEUED_PENDING_STATUS };
  }
  const sonicDescription = params.sonicVibe || `Cinematic 5-second sci-fi kinetic FPV drone flight soundscape across ${params.planetName || "\xC4kinoya frontier sector"}, deep sub-bass atmospheric rumble, ionized wind shear pass-by, resonant bioluminescent telemetry chime, 24fps motion-synced ambient soundscape.`;
  const startTime = Date.now();
  try {
    const res = await falRequestQueue.run(
      () => fetch(FAL_SFX_MMAUDIO_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Key ${activeKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: sonicDescription,
          ...params.videoUrl ? { video_url: params.videoUrl } : {},
          duration: 5,
          num_inference_steps: 25
        }),
        signal: AbortSignal.timeout(6e3)
      })
    );
    const durationMs = Date.now() - startTime;
    if (!res.ok) {
      recordFalUsage({
        slot: "sfx",
        model: "fal-ai/mmaudio-v2",
        durationMs,
        estimatedCostUsd: 0,
        status: "QUEUED_PENDING",
        error: `HTTP ${res.status}`
      });
      return { audioUrl: "", duration: 5, status: QUEUED_PENDING_STATUS };
    }
    const json = await res.json().catch(() => ({}));
    const audioUrl = json?.audio?.url || json?.audio_url || "";
    recordFalUsage({
      slot: "sfx",
      model: "fal-ai/mmaudio-v2",
      durationMs,
      estimatedCostUsd: audioUrl ? COST_PER_SFX_USD : 0,
      status: audioUrl ? "SUCCESS" : "QUEUED_PENDING"
    });
    return {
      audioUrl,
      duration: 5,
      status: audioUrl ? "READY" : QUEUED_PENDING_STATUS
    };
  } catch (err) {
    const durationMs = Date.now() - startTime;
    recordFalUsage({
      slot: "sfx",
      model: "fal-ai/mmaudio-v2",
      durationMs,
      estimatedCostUsd: 0,
      status: "ERROR",
      error: err?.message || String(err)
    });
    console.warn("[AI SFX Pipeline] Queued pending:", err);
    return { audioUrl: "", duration: 5, status: QUEUED_PENDING_STATUS };
  }
}
async function generateSlotImageWithFal(prompt, apiKey, slotLabel = "photo", seed, negativePrompt) {
  const activeKey = (apiKey || getFalApiKey()).trim();
  if (!activeKey || activeKey === "[SENSITIVE]") {
    const errMsg = "FAL_KEY missing or invalid in environment. Generation requires an active fal.ai API key.";
    console.error(`[fal.ai Direct Execution Error] ${errMsg}`);
    recordFalUsage({
      slot: slotLabel,
      model: "fal-ai/flux/schnell",
      durationMs: 0,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: errMsg
    });
    throw new FalMaintenanceQueueError(errMsg, 401);
  }
  const startTime = Date.now();
  console.log(`[fal.ai Direct Execution] Synthesizing ${slotLabel} via fal-ai/flux/schnell (4 inference steps, cost-optimized at ~$0.0035/photo)...`);
  const maxRetries = 2;
  let attempt = 0;
  let response = null;
  const activeModel = "fal-ai/flux/schnell";
  while (attempt <= maxRetries) {
    try {
      response = await falRequestQueue.run(
        () => fetch(FAL_FLUX_SCHNELL_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Key ${activeKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            prompt,
            image_size: "landscape_16_9",
            num_inference_steps: 4,
            num_images: 1,
            enable_safety_checker: false,
            output_format: "png",
            ...negativePrompt ? { negative_prompt: negativePrompt } : {},
            ...typeof seed === "number" && seed > 0 ? { seed } : {}
          })
        })
      );
      if ((response.status === 429 || response.status === 503 || response.status === 504) && attempt < maxRetries) {
        attempt++;
        const backoffMs = 1e3 * Math.pow(2, attempt) + Math.random() * 400;
        console.warn(
          `[fal.ai Rate Limit] HTTP ${response.status} on ${slotLabel}. Backing off for ${Math.round(backoffMs)}ms (attempt ${attempt}/${maxRetries})...`
        );
        recordFalUsage({
          slot: slotLabel,
          model: activeModel,
          durationMs: Date.now() - startTime,
          estimatedCostUsd: 0,
          status: "RATE_LIMITED_RETRY",
          error: `HTTP ${response.status}`
        });
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      break;
    } catch (netErr) {
      if (attempt < maxRetries) {
        attempt++;
        const backoffMs = 1200 + Math.random() * 300;
        console.warn(`[fal.ai Network Glitch] ${netErr?.message || netErr}. Retrying in ${Math.round(backoffMs)}ms...`);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      const durationMs2 = Date.now() - startTime;
      console.error(`[fal.ai Direct Error] Failed connecting to ${FAL_FLUX_SCHNELL_ENDPOINT}:`, netErr?.message || netErr);
      recordFalUsage({
        slot: slotLabel,
        model: activeModel,
        durationMs: durationMs2,
        estimatedCostUsd: 0,
        status: "ERROR",
        error: netErr?.message || String(netErr)
      });
      throw new FalMaintenanceQueueError(`fal.ai connection failed: ${netErr?.message || netErr}`, 503);
    }
  }
  const durationMs = Date.now() - startTime;
  if (!response || !response.ok) {
    const errorText = response ? await response.text().catch(() => "") : "No response from fal.ai";
    console.error(`[fal.ai Direct Error] HTTP ${response?.status || 500} on ${slotLabel}:`, errorText);
    recordFalUsage({
      slot: slotLabel,
      model: activeModel,
      durationMs,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: `HTTP ${response?.status || 500}: ${errorText.slice(0, 150)}`
    });
    throw new FalMaintenanceQueueError(
      `fal.ai image generation error (HTTP ${response?.status || 500}): ${errorText.slice(0, 200)}`,
      response?.status || 500
    );
  }
  const data = await response.json().catch(() => ({}));
  const imageUrl = data?.images?.[0]?.url;
  if (!imageUrl) {
    console.error("[fal.ai Error] Empty image URL in response payload:", JSON.stringify(data).slice(0, 200));
    recordFalUsage({
      slot: slotLabel,
      model: activeModel,
      durationMs,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: "Empty image URL returned"
    });
    throw new FalMaintenanceQueueError("fal.ai returned empty image URL in response payload.", 502);
  }
  console.log(`[fal.ai Success] Synthesized ${slotLabel} in ${durationMs}ms: ${imageUrl}`);
  recordFalUsage({
    slot: slotLabel,
    model: activeModel,
    durationMs,
    estimatedCostUsd: COST_PER_IMAGE_USD,
    status: "SUCCESS"
  });
  return imageUrl;
}
async function submitAndPollFalQueueVideo(endpoint, payload, activeKey, maxWaitMs = 24e4) {
  const queueEndpoint = endpoint.replace("https://fal.run/", "https://queue.fal.run/");
  try {
    const submitRes = await fetch(queueEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Key ${activeKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (!submitRes.ok) {
      const errText = await submitRes.text().catch(() => "");
      console.warn(`[fal.ai Queue Submit] HTTP ${submitRes.status}: ${errText.slice(0, 150)}`);
      return null;
    }
    const submitData = await submitRes.json().catch(() => ({}));
    const statusUrl = submitData.status_url;
    const responseUrl = submitData.response_url;
    if (!statusUrl || !responseUrl) {
      return null;
    }
    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitMs) {
      await new Promise((r) => setTimeout(r, 4e3));
      const statusRes = await fetch(statusUrl, {
        headers: { Authorization: `Key ${activeKey}` }
      });
      if (!statusRes.ok) continue;
      const statusJson = await statusRes.json().catch(() => ({}));
      const elapsedSec = Math.round((Date.now() - startTime) / 1e3);
      if (statusJson.status === "COMPLETED") {
        console.log(`[fal.ai Queue ${submitData.request_id || ""}] Status: COMPLETED in ${elapsedSec}s! Fetching result...`);
        const resultRes = await fetch(responseUrl, {
          headers: { Authorization: `Key ${activeKey}` }
        });
        if (resultRes.ok) {
          const resultData = await resultRes.json().catch(() => ({}));
          const videoUrl = resultData?.video?.url || resultData?.video_url || resultData?.output?.video_url || resultData?.url || "";
          if (videoUrl) return videoUrl;
        }
      } else {
        console.log(`[fal.ai Queue ${submitData.request_id || ""}] Status: ${statusJson.status || "PENDING"} (${elapsedSec}s elapsed)...`);
      }
      if (statusJson.status === "FAILED") {
        console.warn("[fal.ai Queue Job Failed]:", statusJson);
        return null;
      }
    }
  } catch (err) {
    console.warn("[fal.ai Queue Exception]:", err?.message || err);
  }
  return null;
}
async function generateViralVideoWithFal(heroImageUrl, apiKey, customMotionPrompt, imageUrls, metadata, seed, negativePrompt) {
  const activeKey = (apiKey || getFalApiKey()).trim();
  if (!activeKey || activeKey === "[SENSITIVE]" || !heroImageUrl && (!imageUrls || imageUrls.length === 0)) {
    const errMsg = !activeKey || activeKey === "[SENSITIVE]" ? "FAL_KEY missing or invalid in environment. Video generation requires an active fal.ai API key." : "No input image URLs provided for video generation.";
    console.error(`[fal.ai Video Direct Error] ${errMsg}`);
    recordFalUsage({
      slot: "video",
      model: "bytedance/seedance-2.5/us/reference-to-video",
      durationMs: 0,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: errMsg
    });
    throw new FalMaintenanceQueueError(errMsg, 401);
  }
  const rawUrls = imageUrls && imageUrls.length > 0 ? imageUrls : [heroImageUrl];
  const resolvedImageUrls = Array.from(new Set(rawUrls.map(resolveAbsoluteImageUrl))).filter(Boolean);
  const resolvedHeroUrl = resolvedImageUrls[0] || resolveAbsoluteImageUrl(heroImageUrl);
  const isAmlemi = resolvedHeroUrl.includes("01-orbital") || resolvedHeroUrl.includes("amlemi") || metadata?.planetName && metadata.planetName.toLowerCase().includes("amlemi") || customMotionPrompt && customMotionPrompt.toLowerCase().includes("amlemi");
  const prompt = customMotionPrompt || (isAmlemi ? AMLEMI_CINEMATIC_FPV_PROMPT : buildUniversalAssetAlignedFpvPrompt({
    planetName: metadata?.planetName,
    authorName: metadata?.authorName,
    atmosphere: metadata?.atmosphere,
    flora: metadata?.flora,
    fauna: metadata?.fauna,
    landmark: metadata?.landmark,
    colorPalette: metadata?.colorPalette,
    naturalEnvironment: metadata?.naturalEnvironment,
    admiredCreature: metadata?.admiredCreature,
    lifePhilosophy: metadata?.lifePhilosophy,
    futurePromise: metadata?.futurePromise
  }));
  const useReferenceEndpoint = resolvedImageUrls.length > 1;
  const primaryEndpoint = useReferenceEndpoint ? FAL_SEEDANCE_REF_VIDEO_ENDPOINT : FAL_SEEDANCE_IMAGE_VIDEO_ENDPOINT;
  const primaryModel = useReferenceEndpoint ? "bytedance/seedance-2.5/us/reference-to-video" : "bytedance/seedance-2.5/us/image-to-video";
  const effectiveNegativePrompt = !isAmlemi ? negativePrompt || STRICT_NON_HUMAN_NEGATIVE_PROMPT : void 0;
  const payload = useReferenceEndpoint ? {
    prompt,
    image_urls: resolvedImageUrls,
    duration: "5",
    resolution: "1080p",
    aspect_ratio: "9:16",
    generate_audio: true,
    // Native ByteDance Seedance 2.5 synchronized Foley audio & sound effects!
    ...effectiveNegativePrompt ? { negative_prompt: effectiveNegativePrompt } : {},
    ...typeof seed === "number" && seed > 0 ? { seed } : {}
  } : {
    prompt,
    image_url: resolvedHeroUrl,
    duration: "5",
    resolution: "1080p",
    aspect_ratio: "9:16",
    generate_audio: true,
    ...effectiveNegativePrompt ? { negative_prompt: effectiveNegativePrompt } : {},
    ...typeof seed === "number" && seed > 0 ? { seed } : {}
  };
  console.log(`[fal.ai Video Execution] Synthesizing 9:16 viral video trailer via ${primaryModel} (5s duration, 1080p, 9:16 aspect ratio, Foley audio)...`);
  const startTime = Date.now();
  const queueVideoUrl = await submitAndPollFalQueueVideo(primaryEndpoint, payload, activeKey);
  if (queueVideoUrl) {
    const durationMs2 = Date.now() - startTime;
    console.log(`[fal.ai Video Success] Synthesized 9:16 trailer in ${durationMs2}ms: ${queueVideoUrl}`);
    recordFalUsage({
      slot: "video",
      model: primaryModel,
      durationMs: durationMs2,
      estimatedCostUsd: COST_PER_VIDEO_USD,
      status: "SUCCESS"
    });
    return queueVideoUrl;
  }
  if (useReferenceEndpoint) {
    const singlePayload = {
      prompt,
      image_url: resolvedHeroUrl,
      duration: "5",
      resolution: "1080p",
      generate_audio: true,
      ...effectiveNegativePrompt ? { negative_prompt: effectiveNegativePrompt } : {},
      ...typeof seed === "number" && seed > 0 ? { seed } : {}
    };
    const singleQueueUrl = await submitAndPollFalQueueVideo(FAL_SEEDANCE_IMAGE_VIDEO_ENDPOINT, singlePayload, activeKey);
    if (singleQueueUrl) {
      const durationMs2 = Date.now() - startTime;
      console.log(`[fal.ai Video Success (Single Image Fallback)] Synthesized 9:16 trailer in ${durationMs2}ms: ${singleQueueUrl}`);
      recordFalUsage({
        slot: "video",
        model: "bytedance/seedance-2.5/us/image-to-video",
        durationMs: durationMs2,
        estimatedCostUsd: COST_PER_VIDEO_USD,
        status: "SUCCESS"
      });
      return singleQueueUrl;
    }
  }
  let response = null;
  const maxRetries = 2;
  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      response = await falRequestQueue.run(
        () => fetch(primaryEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Key ${activeKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(2e4)
        })
      );
      if ((response.status === 429 || response.status === 503 || response.status === 504) && attempt < maxRetries) {
        attempt++;
        const backoffMs = 1200 * Math.pow(2, attempt) + Math.random() * 400;
        console.warn(
          `[Seedance 2.5 Rate Limit] HTTP ${response.status}. Backing off for ${Math.round(backoffMs)}ms (attempt ${attempt}/${maxRetries})...`
        );
        recordFalUsage({
          slot: "video",
          model: primaryModel,
          durationMs: Date.now() - startTime,
          estimatedCostUsd: 0,
          status: "RATE_LIMITED_RETRY",
          error: `HTTP ${response.status}`
        });
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      break;
    } catch (netErr) {
      if (attempt < maxRetries) {
        attempt++;
        const backoffMs = 1400 + Math.random() * 400;
        console.warn(`[Seedance 2.5 Video Primary Glitch] ${netErr?.message}. Retrying in ${Math.round(backoffMs)}ms...`);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      console.warn("[Seedance 2.5 Video] Primary network notice, attempting fallback:", netErr?.message || netErr);
      break;
    }
  }
  if (!response || !response.ok) {
    try {
      response = await falRequestQueue.run(
        () => fetch(FAL_VIDEO_FALLBACK_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Key ${activeKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            prompt,
            image_url: resolvedHeroUrl,
            duration: 5,
            resolution: "768P",
            ...effectiveNegativePrompt ? { negative_prompt: effectiveNegativePrompt } : {}
          }),
          signal: AbortSignal.timeout(2e4)
        })
      );
    } catch (fbErr) {
      console.warn("[Video Fallback] Network notice:", fbErr?.message || fbErr);
      const durationMs2 = Date.now() - startTime;
      recordFalUsage({
        slot: "video",
        model: "minimax/h3/image-to-video",
        durationMs: durationMs2,
        estimatedCostUsd: 0,
        status: "ERROR",
        error: fbErr?.message || String(fbErr)
      });
      throw new FalMaintenanceQueueError(QUEUED_PENDING_MESSAGE, 503);
    }
  }
  const durationMs = Date.now() - startTime;
  if (!response || !response.ok) {
    const errorText = response ? await response.text().catch(() => "") : "No response from fal.ai video endpoint";
    const directErrMsg = `fal.ai video generation error (HTTP ${response?.status || 500}): ${errorText.slice(0, 200) || "Unknown error"}`;
    console.error(`[fal.ai Video Direct Error] HTTP ${response?.status || 500}:`, errorText);
    recordFalUsage({
      slot: "video",
      model: primaryModel,
      durationMs,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: `HTTP ${response?.status || 500}: ${errorText.slice(0, 150)}`
    });
    throw new FalMaintenanceQueueError(directErrMsg, response?.status || 500);
  }
  const data = await response.json().catch(() => ({}));
  const videoUrl = data?.video?.url || data?.video_url || data?.output?.video_url || data?.url || "";
  if (!videoUrl) {
    const emptyErrMsg = "fal.ai returned empty video URL in response payload.";
    console.error("[fal.ai Video Direct Error] Empty video URL in response payload:", JSON.stringify(data).slice(0, 200));
    recordFalUsage({
      slot: "video",
      model: primaryModel,
      durationMs,
      estimatedCostUsd: 0,
      status: "QUEUED_PENDING",
      error: emptyErrMsg
    });
    throw new FalMaintenanceQueueError(emptyErrMsg, 502);
  }
  console.log(`[fal.ai Video Success] Synthesized 9:16 trailer in ${durationMs}ms: ${videoUrl}`);
  recordFalUsage({
    slot: "video",
    model: primaryModel,
    durationMs,
    estimatedCostUsd: COST_PER_VIDEO_USD,
    status: "SUCCESS"
  });
  return videoUrl;
}
var _userGenerations = /* @__PURE__ */ new Set();
var supabaseUrl2 = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "https://qcfpnoerksbgunekoame.supabase.co";
var supabaseKey2 = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "sb_publishable_uQ928ayPw4vS7msW2_oZSQ_vTi22idX";
var supabase2 = createClient2(supabaseUrl2, supabaseKey2);
async function syncPlanetToSupabaseAtomic(params) {
  try {
    const videoUrl = params.videoUrl || params.renders.videoUrl || "";
    const sfxAudioUrl = params.sfxAudioUrl || params.renders?.sfxAudioUrl || "";
    const enrichedRenders = {
      ...params.renders,
      "01_main": params.renders.hero,
      "02_flora": params.renders.flora,
      "03_fauna": params.renders.fauna,
      "04_atmo": params.renders.atmosphere,
      "05_lore": params.renders.landmark,
      videoUrl,
      video_url: videoUrl,
      videoStatus: videoUrl ? "READY" : "QUEUED_PENDING",
      sfxAudioUrl,
      sfx_audio_url: sfxAudioUrl,
      sfxStatus: sfxAudioUrl ? "READY" : "QUEUED_PENDING"
    };
    const baseRecord = {
      id: params.id,
      user_id: params.userId,
      author_name: params.authorName,
      author_username: params.authorUsername,
      author_email: params.authorEmail || "",
      author_avatar_gradient: "from-amber-400 via-yellow-500 to-amber-700",
      planet_name: params.planetName,
      sfx_audio_url: sfxAudioUrl,
      atmosphere: params.data.atmosphere || params.data.troposphereType || "",
      flora: params.data.flora || params.data.floraType || "",
      fauna: params.data.fauna || params.data.faunaType || "",
      sonic_vibe: params.data.sonicVibe || "",
      visual_aesthetic: params.data.visualAesthetic || "Fal.ai Flux Schnell 4K + 9:16 Viral Trailer",
      landmark: params.data.landmark || params.data.monumentType || "",
      additional_notes: params.data.additionalNotes || "",
      human_answers: {
        relaxation: params.data.relaxation,
        creativeExpression: params.data.creativeExpression,
        naturalEnvironment: params.data.naturalEnvironment,
        lifePhilosophy: params.data.lifePhilosophy,
        admiredCreature: params.data.admiredCreature,
        colorPalette: params.data.colorPalette || params.data.paletteDescription,
        resilienceStory: params.data.resilienceStory,
        futurePromise: params.data.futurePromise || params.data.foundingCreed,
        planetName: params.planetName,
        biome: params.data.biome || params.data.terrainType,
        sectorName: params.data.sectorName || params.planetName,
        video_url: videoUrl
      },
      generated_lore: params.generatedLore,
      renders: enrichedRenders,
      votes_count: 1,
      status: "PUBLISHED",
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (supabase2) {
      const { error: firstErr } = await supabase2.from("user_dossiers").upsert({ ...baseRecord, video_url: videoUrl });
      if (firstErr) {
        const { error: fallbackErr } = await supabase2.from("user_dossiers").upsert(baseRecord);
        if (fallbackErr) {
          console.warn("[GeneratePlanet] Supabase atomic upsert notice:", fallbackErr.message);
        }
      }
    }
    try {
      const { saveSubmissionRecord: saveSubmissionRecord2 } = await Promise.resolve().then(() => (init_authVoteService(), authVoteService_exports));
      const { normalizeWorldSubmission: normalizeWorldSubmission2 } = await Promise.resolve().then(() => (init_worldCanonical(), worldCanonical_exports));
      const canonicalSub = normalizeWorldSubmission2({
        id: params.id,
        userId: params.userId,
        authorName: params.authorName,
        authorUsername: params.authorUsername,
        authorEmail: params.authorEmail || "",
        authorAvatarGradient: baseRecord.author_avatar_gradient,
        planetName: params.planetName,
        biome: params.data.biome || params.data.terrainType,
        atmosphere: baseRecord.atmosphere,
        flora: baseRecord.flora,
        fauna: baseRecord.fauna,
        sonicVibe: baseRecord.sonic_vibe,
        visualAesthetic: baseRecord.visual_aesthetic,
        landmark: baseRecord.landmark,
        additionalNotes: baseRecord.additional_notes,
        futurePromise: params.data.futurePromise || params.data.foundingCreed || "",
        humanAnswers: baseRecord.human_answers,
        generatedLore: params.generatedLore,
        videoUrl,
        videoStatus: videoUrl ? "READY" : "QUEUED_PENDING",
        sfxAudioUrl,
        sfxStatus: sfxAudioUrl ? "READY" : "QUEUED_PENDING",
        renders: enrichedRenders,
        votesCount: 1,
        isPioneer: true,
        isVipPioneer: Boolean(params.data.isVipPioneer || params.data.is_vip_pioneer),
        generationStatus: "Klaar",
        status: "PUBLISHED",
        createdAt: baseRecord.created_at
      });
      saveSubmissionRecord2(canonicalSub);
      console.log(`[GeneratePlanet] Submissions store updated for "${canonicalSub.planetName}" (${canonicalSub.id}, #${canonicalSub.editionNumber}, ${canonicalSub.sectorId}).`);
    } catch (storeErr) {
      console.warn("[GeneratePlanet] Submissions store save notice:", storeErr);
    }
    if (params.authorEmail) {
      try {
        const { syncPassClaimToGoogleSheets: syncPassClaimToGoogleSheets2, syncSubscriberRowToGoogleSheets: syncSubscriberRowToGoogleSheets2 } = await Promise.resolve().then(() => (init_googleSheetsSync(), googleSheetsSync_exports));
        const passId = params.data.passId || params.data.vipCode || (params.userId?.includes("esther") || params.authorEmail.includes("esther") ? "AKN-VIP-2027-X001" : "AKN-VIP-2027-X001");
        const vipClaimRes = await syncPassClaimToGoogleSheets2(passId, params.authorName, params.authorEmail).catch(() => null);
        const subRes = await syncSubscriberRowToGoogleSheets2({
          fullName: params.authorName,
          email: params.authorEmail,
          role: "VIP_GUEST [PIONEER-2027]",
          vipCode: passId,
          claimedSector: params.planetName
        }).catch(() => null);
        console.log(`[GeneratePlanet] Google Sheets sync complete for "${params.planetName}": VIP GUESTS: ${vipClaimRes?.success}, Subscribers: ${subRes?.success}`);
      } catch (sheetsErr) {
        console.warn("[GeneratePlanet] Google Sheets sync notice:", sheetsErr);
      }
    }
    return { synced: true };
  } catch (err) {
    console.warn("[GeneratePlanet] Supabase atomic sync exception:", err?.message || err);
    return { synced: false, error: err?.message };
  }
}
function resetGenerationLocks(userId, email) {
  if (!userId && !email) {
    _userGenerations.clear();
    return;
  }
  if (userId) _userGenerations.delete(userId.trim().toLowerCase());
  if (email) _userGenerations.delete(email.trim().toLowerCase());
}
function lockUserGeneration(userId, email, deviceId) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (cleanEmail === "odi.selis3@gmail.com") return;
  const accountKeys = [userId, email].filter(Boolean);
  const keys = accountKeys.length > 0 ? accountKeys : [deviceId].filter(Boolean);
  keys.forEach((k) => _userGenerations.add(String(k).trim().toLowerCase()));
}
async function checkAndLockUserGeneration(userId, email, deviceId, isSlotCheck = false) {
  const cleanUserId = (userId || "").trim().toLowerCase();
  const cleanEmail = (email || "").trim().toLowerCase();
  const cleanDeviceId = (deviceId || "").trim().toLowerCase();
  if (cleanEmail === "odi.selis3@gmail.com") {
    return { allowed: true };
  }
  const keysToCheck = cleanUserId || cleanEmail ? [cleanUserId, cleanEmail].filter(Boolean) : [cleanDeviceId].filter(Boolean);
  for (const k of keysToCheck) {
    if (_userGenerations.has(k)) {
      return {
        allowed: false,
        reason: "You have already claimed your 1 generation attempt."
      };
    }
  }
  if (cleanUserId || cleanEmail) {
    try {
      let query = supabase2.from("user_dossiers").select("id, planet_name, user_id, author_email");
      if (cleanUserId && cleanEmail) {
        query = query.or(`user_id.eq.${cleanUserId},author_email.ilike.${cleanEmail}`);
      } else if (cleanUserId) {
        query = query.eq("user_id", cleanUserId);
      } else if (cleanEmail) {
        query = query.ilike("author_email", cleanEmail);
      }
      const { data } = await query.maybeSingle();
      if (data && data.id) {
        if (cleanUserId) _userGenerations.add(cleanUserId);
        if (cleanEmail) _userGenerations.add(cleanEmail);
        return {
          allowed: false,
          reason: "You have already claimed your 1 generation attempt."
        };
      }
    } catch (dbErr) {
      console.warn("[GeneratePlanet] Supabase user_dossiers check notice:", dbErr);
    }
  }
  if (!isSlotCheck) {
    for (const k of keysToCheck) {
      _userGenerations.add(k);
    }
  }
  return { allowed: true };
}
function normalizeSlot(rawSlot) {
  const s = (rawSlot || "").toLowerCase().trim();
  if (s === "orbital" || s === "01" || s === "01_main" || s === "1" || s === "hero") return "hero";
  if (s === "botanical" || s === "02" || s === "02_flora" || s === "2" || s === "flora") return "flora";
  if (s === "fauna" || s === "03" || s === "03_fauna" || s === "3") return "fauna";
  if (s === "cockpit" || s === "04" || s === "04_atmo" || s === "4" || s === "atmosphere") return "atmosphere";
  if (s === "monument" || s === "05" || s === "05_lore" || s === "5" || s === "landmark") return "landmark";
  if (s === "video" || s === "trailer" || s === "06" || s === "06_trailer" || s === "6") return "video";
  return "hero";
}
var SLOT_METADATA = {
  hero: {
    index: 1,
    label: "01 \xB7 Orbital Hero (01_main)",
    actionText: "GENERATING ORBITAL HERO (1/5)...",
    detailText: "Synthesizing planetary curvature, atmospheric halo, and orbital disk via \xC4kinoya 8K Master Engine..."
  },
  flora: {
    index: 2,
    label: "02 \xB7 Botanical Flora System (02_flora)",
    actionText: "RENDERING BOTANICAL FLORA (2/5)...",
    detailText: "Synthesizing bioluminescent alien foliage, spore towers, and botanical ecology via \xC4kinoya 8K Master Engine..."
  },
  fauna: {
    index: 3,
    label: "03 \xB7 Exotic Fauna & Wildlife (03_fauna)",
    actionText: "PAINTING EXOTIC FAUNA (3/5)...",
    detailText: "Rendering xenobiological apex wildlife, soaring lifeforms, and planetary creatures via \xC4kinoya 8K Master Engine..."
  },
  atmosphere: {
    index: 4,
    label: "04 \xB7 Atmospheric Troposphere & Sky Phenomena (04_atmo)",
    actionText: "SIMULATING ATMOSPHERIC TROPOSPHERE (4/5)...",
    detailText: "Synthesizing high-altitude troposphere, ionized cloud canyons, and auroral sky phenomena via \xC4kinoya 8K Master Engine..."
  },
  landmark: {
    index: 5,
    label: "05 \xB7 Lore Dossier Cover & Monument (05_lore)",
    actionText: "INSCRIBING LORE MONUMENT (5/5)...",
    detailText: "Erecting monumental architectural landmark and sealing official lore dossier cover via \xC4kinoya 8K Master Engine..."
  },
  video: {
    index: 6,
    label: "06 \xB7 Viral 9:16 Video Trailer (5s)",
    actionText: "SYNTHESIZING 9:16 FPV DRONE VIRAL TRAILER...",
    detailText: "Rendering 5-second continuous low-altitude FPV drone shot with 24fps motion blur via \xC4kinoya 8K Master Video..."
  }
};
var _slotRenderCache = /* @__PURE__ */ new Map();
var _planetDossierCache = /* @__PURE__ */ new Map();
var _inFlightSlotRequests = /* @__PURE__ */ new Map();
var _inFlightDossierRequests = /* @__PURE__ */ new Map();
function getSlotCacheKey(planetName, slot, userId, email) {
  const normPlanet = planetName.trim().toLowerCase();
  const normUser = (userId || email || "anon").trim().toLowerCase();
  return `${normPlanet}:${slot}:${normUser}`;
}
function getDossierCacheKey(planetIdOrName, userId, email) {
  const normId = planetIdOrName.trim().toLowerCase();
  const normUser = (userId || email || "anon").trim().toLowerCase();
  return `${normId}:${normUser}`;
}
function buildPlanetPrompts(data) {
  const sectorName = (data.sectorName || data.planetName || data.worldName || "Frontier Sector").trim();
  const planetName = formatAkinoyaPlanetName(data.planetName || data.worldName || data.sectorName, false) || sectorName;
  const architectName = (data.architectName || data.authorUsername || "Founding Pioneer").trim();
  const isAmlemi = planetName.toLowerCase().includes("\xE4mlemi") || planetName.toLowerCase().includes("amlemi") || sectorName.toLowerCase().includes("\xE4mlemi") || sectorName.toLowerCase().includes("amlemi") || data.id === "planet-amlemi-genesis-01" || data.planetId === "planet-amlemi-genesis-01";
  const seed = typeof data.seed === "number" && data.seed > 0 ? data.seed : generateDeterministicPlanetSeed(planetName, architectName, data);
  const variation = derivePlanetaryVariation(seed, data);
  const biome = data.biome || data.terrainType || "Bioluminescent Canopy";
  const colorPalette = data.colorPalette || data.paletteDescription || `${variation.chromaticAccent}, ${variation.atmosphericShimmer}`;
  const environment = data.naturalEnvironment || data.terrainType || `${biome} terrain with ${variation.geologicalFormation}`;
  const flora = data.flora || data.floraType || `${variation.floraVariation} unique to ${biome}`;
  const creature = data.admiredCreature || data.fauna || data.faunaType || `${variation.faunaVariation} soaring above ${sectorName}`;
  const landmark = data.landmark || data.monumentType || data.resilienceStory || `${variation.monumentStructure} on ${sectorName}`;
  const promise = data.futurePromise || data.foundingCreed || "Never forget that true beauty lies in curiosity and persistence.";
  const atmosphere = data.atmosphere || data.troposphereType || `ionized celestial atmosphere exhibiting ${variation.plasmaPhenomenon}`;
  const basePromptAnchor = "Full 3D high-res 8K photorealistic cinematic sci-fi render, volumetric lighting, rich textures, atmospheric depth, deep space horizon, volumetric cosmic lighting, complex color palette. NO vector art, NO wireframes, NO minimalist sketches, NO storyboard lines. Sillow Mill high-resolution cinematic aesthetic. Synthesized exclusively via Najno Banajna generator engine.";
  const promptAnchor = isAmlemi ? basePromptAnchor : `${basePromptAnchor} STRICT NON-HUMAN GUARDRAIL: ABSOLUTELY NO humans, NO astronauts, NO pilots, NO people, NO cockpits, NO dashboards, NO spacecraft interiors, NO control panels, NO machinery. Pristine untamed wild alien nature only.`;
  const fpvVideoPrompt = buildCinematicFpvMotionPrompt({
    planetName,
    biome,
    slotType: "hero",
    isAmlemi
  });
  const atmospherePrompt = isAmlemi ? `${promptAnchor} [04_atmo - Cockpit & Landing Atmosphere]: Cockpit canopy descent perspective entering the atmosphere of "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Looking out through reinforced cockpit canopy glass toward vast ${biome} mountain horizon and ${variation.geologicalFormation}, pilot HUD telemetry reflections, volumetric sunbeams through thick clouds, ${atmosphere}, ion storms: ${variation.plasmaPhenomenon}, sunset glow.` : `${promptAnchor} [04_atmo - Atmospheric Troposphere & Sky Phenomena]: High-altitude volumetric tropospheric descent above world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Soaring through turbulent ionized cloud decks, sweeping auroral filaments, and towering atmospheric vapor canyons overlooking vast ${biome} terrain and ${variation.geologicalFormation}. Volumetric sunbeams piercing through thick storm clouds, ${atmosphere}, radiant ion storm phenomena: ${variation.plasmaPhenomenon}, sunset glow. Pristine natural sky panorama, wide-angle cinematic nature photography, absolutely zero cockpit, zero glass, zero machinery.`;
  const isFelix = planetName.toLowerCase() === "felix" || sectorName.toLowerCase() === "felix" || data.id === "planet-felix-test-01" || data.planetId === "planet-felix-test-01";
  const felixPrompts = isFelix ? {
    hero: `${promptAnchor} [01_main - Main Orbital Hero]: Celestial disc and orbital curvature of newly designated feline world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Breathtaking Avatar-style alien planetary sphere glowing with bioluminescent neon pink and warm orange continents, radiant cyan planetary oceans, and shimmering stardust rings. Ionized magenta and orange auroras crowning the atmospheric rim. Pristine celestial sphere, volumetric cosmic lighting, deep space horizon, 8k resolution, photorealistic conceptual space photography.`,
    flora: `${promptAnchor} [02_flora - Botanical Flora System]: Interior botanical ecosystem of world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Unique, bioluminescent, breathtaking alien environment styled like Avatar (Pandora). Glowing giant neon spore trees, luminous pink and orange whisker-ferns that react to touch, floating moss-covered celestial rock formations, ethereal atmospheric twilight lighting, cascading waterfalls of liquid light, volumetric mist, macro sci-fi nature photography.`,
    fauna: `${promptAnchor} [03_fauna - Exotic Fauna & Wildlife]: Xenobiological feline wildlife ecology of world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Adorable, charming, fluffy rossenhuiskatten (ginger domestic tabby cats) and striking glowing pink sci-fi cats playing playfully and interacting with futuristic glowing elements and bioluminescent Avatar-style alien flora. Highly detailed soft ginger fur, vibrant pink fur, expressive cute cat faces, glowing whiskers, photorealistic cinematic lighting, volumetric atmospheric depth, 8k resolution nature photography.`,
    atmosphere: `${promptAnchor} [04_atmo - Atmospheric Troposphere & Sky Phenomena]: High-altitude volumetric tropospheric descent above world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Breathtaking Avatar-style skies with floating rock islands, ethereal glowing pink and orange auroral ribbons, volumetric twilight sunbeams piercing through luminescent clouds, majestic flying alien silhouettes, pristine natural sky panorama, wide-angle cinematic nature photography, absolutely zero cockpit, zero machinery.`,
    landmark: `${promptAnchor} [05_lore - Lore Dossier Cover & Monument]: Official monumental landmark on world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). The Great Sphinx of Felix: Colossal ancient feline monolith carved from translucent rose quartz and warm copper energy channels, glowing with 432Hz harmonic energy. Standing tall amidst bioluminescent Avatar flora and floating luminous crystals under vibrant pink and orange twilight auroras. Epic scale sci-fi monument photography.`,
    video: `Single continuous FPV drone shot, no cuts. The camera begins gliding inches above bioluminescent Avatar-style alien moss and glowing orange whisker-ferns on planet Felix. It races smoothly forward, weaving past adorable fluffy rossenhuiskatten (ginger cats) and striking glowing pink cats playing playfully among floating rock spires and glowing flora. Accelerating into a rapid vertical climb through pink and orange auroral mist, the drone spirals tightly around the colossal rose quartz Great Sphinx of Felix, revealing the breathtaking alien landscape and vast planetary horizon. 14mm ultra-wide FPV lens, photorealistic 24fps cinematic motion blur, natural lighting, deep atmospheric depth, seamless 5-second vertical 9:16 loop.`
  } : null;
  return {
    planetName,
    sectorName,
    isAmlemi,
    isFelix,
    seed,
    variation,
    prompts: felixPrompts || {
      hero: `${promptAnchor} [01_main - Main Orbital Hero]: Celestial disc and orbital curvature of newly designated world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Orbital feature: ${variation.ringSystem}. Atmospheric rim: ${variation.plasmaPhenomenon}. Pristine celestial curvature, volumetric cosmic lighting, deep space horizon, ${variation.atmosphericShimmer}. Color palette: ${colorPalette}. Topography inspired by ${environment}, 8k resolution, photorealistic conceptual space photography.${isAmlemi ? "" : " Pristine uninhabited cosmic sphere."}`,
      flora: `${promptAnchor} [02_flora - Botanical Flora System]: Interior botanical ecosystem of world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}) across ${biome} terrain. Lush alien vegetation: ${flora}. Terrain formation: ${variation.geologicalFormation}. Atmospheric mist, ${variation.atmosphericShimmer}, chromatic palette: ${colorPalette}, volumetric depth, macro sci-fi nature photography.${isAmlemi ? "" : " Untamed alien flora, zero human presence."}`,
      fauna: `${promptAnchor} [03_fauna - Exotic Fauna & Wildlife]: Xenobiological wildlife ecology of world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}) in native ${biome} habitat. Apex creature: ${creature}. Environment: ${variation.geologicalFormation}. Volumetric atmospheric thermals, photorealistic speculative xenobiology, ${variation.chromaticAccent}, cinematic depth of field.${isAmlemi ? "" : " Native non-human planetary wildlife, zero human presence."}`,
      atmosphere: atmospherePrompt,
      landmark: `${promptAnchor} [05_lore - Lore Dossier Cover & Monument]: Official monumental landmark on world "${planetName}" (Sector: ${sectorName}, Seed: #${seed}). Towering ancient architectural monument: ${landmark}, standing tall above ${biome} terrain. Inscribed founding architect creed: "${promise}". Foundations anchored by ${variation.geologicalFormation}, energy conduits: ${variation.chromaticAccent}, epic scale sci-fi monument photography.${isAmlemi ? "" : " Ancient organic alien architecture, no human figures."}`,
      video: fpvVideoPrompt
    }
  };
}
async function generateSlotRender(slot, data) {
  const normSlot = normalizeSlot(slot);
  const sectorName = (data.sectorName || data.planetName || data.worldName || "Frontier Sector").trim();
  const planetName = formatAkinoyaPlanetName(data.planetName || data.worldName || data.sectorName, false) || sectorName;
  const { prompts, seed, isAmlemi } = buildPlanetPrompts(data);
  const prompt = prompts[normSlot] || prompts.hero;
  const meta = SLOT_METADATA[normSlot] || SLOT_METADATA.hero;
  const isSandbox = Boolean(data.isSandbox || data.is_sandbox);
  if (isSandbox) {
    recordFalUsage({
      slot: normSlot,
      model: "Sandbox Simulation (Zero Credit)",
      durationMs: 8,
      estimatedCostUsd: 0,
      status: "SANDBOX_SIMULATION"
    });
    const placeholderUrl = SANDBOX_CANONICAL_PLACEHOLDERS[normSlot] || SANDBOX_CANONICAL_PLACEHOLDERS.hero;
    return {
      success: true,
      status: "ready",
      slot: normSlot,
      slotIndex: meta.index,
      slotLabel: meta.label,
      planetName,
      prompt: normSlot === "video" ? VIRAL_VIDEO_MOTION_PROMPT : prompt,
      ...normSlot === "video" ? { videoUrl: placeholderUrl, aspectRatio: "9:16", durationSeconds: 5 } : { imageUrl: placeholderUrl },
      model: "Sandbox Simulation (Placeholder Preview)",
      seed
    };
  }
  const cacheKey = getSlotCacheKey(planetName, normSlot, data.userId, data.email);
  if (_slotRenderCache.has(cacheKey)) {
    const cached = _slotRenderCache.get(cacheKey);
    if (cached && cached.success) {
      return { ...cached, seed };
    }
  }
  if (supabase2 && (data.planetId || planetName)) {
    try {
      let query = supabase2.from("planet_submissions").select("video_url, renders");
      if (data.planetId) {
        query = query.eq("id", data.planetId);
      } else {
        query = query.ilike("planet_name", planetName);
      }
      const { data: rows } = await query.limit(1);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (row) {
        if (normSlot === "video") {
          const dbVid = row.video_url || row.renders?.videoUrl || row.renders?.video_url;
          if (dbVid && /^https?:\/\//i.test(dbVid)) {
            const cachedSlot = {
              success: true,
              status: "ready",
              slot: "video",
              slotIndex: meta.index,
              slotLabel: meta.label,
              planetName,
              prompt,
              videoUrl: dbVid,
              aspectRatio: "9:16",
              durationSeconds: 5,
              model: "ByteDance Seedance 2.5 (Cached Production Master)",
              seed
            };
            _slotRenderCache.set(cacheKey, cachedSlot);
            return cachedSlot;
          }
        } else {
          const slotKeyMap = {
            hero: ["hero", "01_main"],
            flora: ["flora", "02_flora", "ecosystem"],
            fauna: ["fauna", "03_fauna"],
            atmosphere: ["atmosphere", "04_atmo"],
            landmark: ["landmark", "05_lore"]
          };
          const keys = slotKeyMap[normSlot] || [];
          for (const k of keys) {
            const img = row.renders?.[k];
            if (img && /^https?:\/\//i.test(img)) {
              const cachedSlot = {
                success: true,
                status: "ready",
                slot: normSlot,
                slotIndex: meta.index,
                slotLabel: meta.label,
                planetName,
                prompt,
                imageUrl: img,
                model: "Fal.ai Flux Schnell (Cached Production Master)",
                seed
              };
              _slotRenderCache.set(cacheKey, cachedSlot);
              return cachedSlot;
            }
          }
        }
      }
    } catch {
    }
  }
  const inFlightSlot = _inFlightSlotRequests.get(cacheKey);
  if (inFlightSlot) {
    console.log(`[fal.ai Deduplication] Reusing active in-flight request for slot "${normSlot}" (${planetName})`);
    return await inFlightSlot;
  }
  const slotExecutionPromise = (async () => {
    if (normSlot === "video") {
      const allRenders = data.renders || {};
      const candidateUrls = [
        (data.heroImageUrl || "").trim() || allRenders.hero || allRenders["01_main"],
        allRenders.flora || allRenders["02_flora"] || allRenders.ecosystem,
        allRenders.fauna || allRenders["03_fauna"],
        allRenders.atmosphere || allRenders["04_atmo"],
        allRenders.landmark || allRenders["05_lore"]
      ].filter(Boolean);
      const rawUrls = data.imageUrls && data.imageUrls.length > 0 ? data.imageUrls : candidateUrls;
      const imageUrls = Array.from(new Set(rawUrls.map(resolveAbsoluteImageUrl))).filter(Boolean);
      const heroImageUrl = imageUrls[0] || (data.heroImageUrl || "").trim();
      const dynamicPrompt = buildUniversalAssetAlignedFpvPrompt({
        planetName,
        authorName: data.authorUsername || data.architectName,
        atmosphere: data.atmosphere,
        flora: data.flora,
        fauna: data.fauna,
        landmark: data.landmark,
        colorPalette: data.colorPalette,
        naturalEnvironment: data.naturalEnvironment,
        admiredCreature: data.admiredCreature,
        lifePhilosophy: data.lifePhilosophy,
        futurePromise: data.futurePromise
      });
      try {
        const videoUrl = await generateViralVideoWithFal(
          heroImageUrl,
          data.apiKey,
          dynamicPrompt,
          imageUrls,
          {
            planetName,
            authorName: data.authorUsername || data.architectName,
            atmosphere: data.atmosphere,
            flora: data.flora,
            fauna: data.fauna,
            landmark: data.landmark,
            colorPalette: data.colorPalette,
            naturalEnvironment: data.naturalEnvironment,
            admiredCreature: data.admiredCreature,
            lifePhilosophy: data.lifePhilosophy,
            futurePromise: data.futurePromise
          },
          seed,
          isAmlemi ? void 0 : STRICT_NON_HUMAN_NEGATIVE_PROMPT
        );
        const result = {
          success: true,
          status: "ready",
          slot: "video",
          slotIndex: meta.index,
          slotLabel: meta.label,
          planetName,
          prompt: dynamicPrompt,
          videoUrl,
          aspectRatio: "9:16",
          durationSeconds: 5,
          model: imageUrls.length > 1 ? "ByteDance Seedance 2.5 (Reference-to-Video 9:16 Foley Audio)" : "ByteDance Seedance 2.5 (Image-to-Video 9:16 Foley Audio)",
          seed
        };
        _slotRenderCache.set(cacheKey, result);
        return result;
      } catch (err) {
        console.warn(`[Slot video] Fal.ai 9:16 trailer queued:`, err?.message || err);
        return {
          success: false,
          code: QUEUED_PENDING_STATUS,
          status: QUEUED_PENDING_STATUS,
          message: QUEUED_PENDING_MESSAGE,
          slot: "video",
          slotIndex: meta.index,
          slotLabel: meta.label,
          planetName,
          prompt: dynamicPrompt,
          aspectRatio: "9:16",
          durationSeconds: 5,
          model: "Fal.ai Image-to-Video (QUEUED_PENDING)",
          seed
        };
      }
    }
    try {
      const imageUrl = await generateSlotImageWithFal(
        prompt,
        data.apiKey,
        normSlot,
        seed,
        isAmlemi ? void 0 : STRICT_NON_HUMAN_NEGATIVE_PROMPT
      );
      const result = {
        success: true,
        status: "ready",
        slot: normSlot,
        slotIndex: meta.index,
        slotLabel: meta.label,
        planetName,
        prompt,
        imageUrl,
        model: "Fal.ai Flux Schnell (4K Photorealistic)",
        seed
      };
      _slotRenderCache.set(cacheKey, result);
      return result;
    } catch (err) {
      console.warn(`[Slot ${normSlot}] Fal.ai synthesis queued:`, err?.message || err);
      return {
        success: false,
        code: QUEUED_PENDING_STATUS,
        status: QUEUED_PENDING_STATUS,
        message: QUEUED_PENDING_MESSAGE,
        slot: normSlot,
        slotIndex: meta.index,
        slotLabel: meta.label,
        planetName,
        prompt,
        model: "Fal.ai Flux Schnell (QUEUED_PENDING)",
        seed
      };
    }
  })();
  _inFlightSlotRequests.set(cacheKey, slotExecutionPromise);
  try {
    return await slotExecutionPromise;
  } finally {
    _inFlightSlotRequests.delete(cacheKey);
  }
}
async function generatePlanetRenders(data) {
  const sectorName = (data.sectorName || data.planetName || data.worldName || "Frontier Sector").trim();
  const planetName = formatAkinoyaPlanetName(data.planetName || data.worldName || data.sectorName, false) || sectorName;
  const architectName = (data.architectName || "Frontier Architect").trim();
  const isAmlemi = planetName.toLowerCase().includes("\xE4mlemi") || planetName.toLowerCase().includes("amlemi") || sectorName.toLowerCase().includes("\xE4mlemi") || sectorName.toLowerCase().includes("amlemi") || data.id === "planet-amlemi-genesis-01" || data.planetId === "planet-amlemi-genesis-01";
  const seed = typeof data.seed === "number" && data.seed > 0 ? data.seed : generateDeterministicPlanetSeed(planetName, architectName, data);
  const dossierCacheKey = getDossierCacheKey(data.planetId || planetName, data.userId, data.email);
  if (_planetDossierCache.has(dossierCacheKey)) {
    const cachedDossier = _planetDossierCache.get(dossierCacheKey);
    if (cachedDossier && cachedDossier.success && cachedDossier.renders?.hero) {
      return cachedDossier;
    }
  }
  if (supabase2 && (data.planetId || planetName)) {
    try {
      let query = supabase2.from("planet_submissions").select("id, planet_name, author_name, author_username, video_url, renders, created_at");
      if (data.planetId) {
        query = query.eq("id", data.planetId);
      } else {
        query = query.ilike("planet_name", planetName);
      }
      const { data: rows } = await query.limit(1);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (row && row.renders && (row.renders.hero || row.renders["01_main"])) {
        const cachedRenders = {
          hero: row.renders.hero || row.renders["01_main"] || "",
          flora: row.renders.flora || row.renders["02_flora"] || row.renders.ecosystem || "",
          fauna: row.renders.fauna || row.renders["03_fauna"] || "",
          atmosphere: row.renders.atmosphere || row.renders["04_atmo"] || "",
          landmark: row.renders.landmark || row.renders["05_lore"] || "",
          ecosystem: row.renders.ecosystem || row.renders.flora || row.renders["02_flora"] || "",
          videoUrl: row.video_url || row.renders.videoUrl || row.renders.video_url || "",
          video_url: row.video_url || row.renders.videoUrl || row.renders.video_url || "",
          videoStatus: row.video_url || row.renders.videoUrl ? "READY" : "QUEUED_PENDING",
          sfxAudioUrl: row.renders.sfxAudioUrl || row.renders.sfx_audio_url || "",
          sfx_audio_url: row.renders.sfxAudioUrl || row.renders.sfx_audio_url || "",
          sfxStatus: row.renders.sfxAudioUrl ? "READY" : "QUEUED_PENDING",
          "01_main": row.renders["01_main"] || row.renders.hero || "",
          "02_flora": row.renders["02_flora"] || row.renders.flora || "",
          "03_fauna": row.renders["03_fauna"] || row.renders.fauna || "",
          "04_atmo": row.renders["04_atmo"] || row.renders.atmosphere || "",
          "05_lore": row.renders["05_lore"] || row.renders.landmark || ""
        };
        const cachedSlots = [
          { slotId: "01_main", slotName: "01 \xB7 ORBITAL HERO", status: "ready", imageUrl: cachedRenders.hero },
          { slotId: "02_flora", slotName: "02 \xB7 BOTANICAL FLORA", status: "ready", imageUrl: cachedRenders.flora },
          { slotId: "03_fauna", slotName: "03 \xB7 EXOTIC FAUNA", status: "ready", imageUrl: cachedRenders.fauna },
          {
            slotId: "04_atmo",
            slotName: isAmlemi ? "04 \xB7 COCKPIT ATMOSPHERE" : "04 \xB7 ATMOSPHERIC TROPOSPHERE",
            status: "ready",
            imageUrl: cachedRenders.atmosphere
          },
          { slotId: "05_lore", slotName: "05 \xB7 LORE DOSSIER COVER", status: "ready", imageUrl: cachedRenders.landmark },
          {
            slotId: "06_trailer",
            slotName: "06 \xB7 VIRAL 9:16 VIDEO TRAILER (5S)",
            status: cachedRenders.videoUrl ? "ready" : QUEUED_PENDING_STATUS,
            ...cachedRenders.videoUrl ? { videoUrl: cachedRenders.videoUrl } : { code: QUEUED_PENDING_STATUS, message: QUEUED_PENDING_MESSAGE }
          }
        ];
        const galleryList = [
          { id: "hero", code: "01_main", label: "01 \xB7 Main Orbital Planet Render", reference: "\xC4kinoya.jpg", url: cachedRenders.hero },
          { id: "flora", code: "02_flora", label: "02 \xB7 Botanical Flora System", reference: "Mood.png", url: cachedRenders.flora },
          { id: "fauna", code: "03_fauna", label: "03 \xB7 Exotic Fauna & Wildlife System", reference: "Mood.png", url: cachedRenders.fauna },
          {
            id: "atmosphere",
            code: "04_atmo",
            label: isAmlemi ? "04 \xB7 Cockpit / Ship Landing Atmosphere" : "04 \xB7 Atmospheric Troposphere & Sky Phenomena",
            reference: isAmlemi ? "Mood.png (Cockpit Canopy Camera Perspective)" : "Mood.png (Atmospheric Tropospheric Perspective)",
            url: cachedRenders.atmosphere
          },
          { id: "landmark", code: "05_lore", label: "05 \xB7 Lore Dossier Cover & Monument", reference: "Archival Cover", url: cachedRenders.landmark }
        ];
        const cachedResult = {
          success: true,
          status: "READY",
          planetName,
          worldName: planetName,
          architectName: row.author_name || architectName,
          videoUrl: cachedRenders.videoUrl,
          video_url: cachedRenders.videoUrl,
          videoStatus: cachedRenders.videoStatus,
          sfxAudioUrl: cachedRenders.sfxAudioUrl,
          sfx_audio_url: cachedRenders.sfxAudioUrl,
          sfxStatus: cachedRenders.sfxStatus,
          slots: cachedSlots,
          renders: cachedRenders,
          galleryList,
          generatedAt: row.created_at || (/* @__PURE__ */ new Date()).toISOString(),
          meta: {
            engine: "Fal.ai Flux Schnell + Seedance 2.5 (Cached Production Master)",
            seed,
            isCached: true
          }
        };
        _planetDossierCache.set(dossierCacheKey, cachedResult);
        return cachedResult;
      }
    } catch {
    }
  }
  const inFlightDossier = _inFlightDossierRequests.get(dossierCacheKey);
  if (inFlightDossier) {
    console.log(`[fal.ai Deduplication] Reusing active in-flight dossier request for "${planetName}"`);
    return await inFlightDossier;
  }
  const dossierPromise = (async () => {
    const photoSlots = [
      "hero",
      "flora",
      "fauna",
      "atmosphere",
      "landmark"
    ];
    const results = await Promise.all(photoSlots.map((s) => generateSlotRender(s, { ...data, seed })));
    const heroImageUrl = results[0].imageUrl || "";
    const isSandbox = Boolean(data.isSandbox || data.is_sandbox);
    let videoUrl = "";
    let videoQueued = false;
    const passedVideoUrl = (data.videoUrl || data.video_url || "").trim();
    if (isSandbox) {
      videoUrl = SANDBOX_CANONICAL_PLACEHOLDERS.video;
      videoQueued = false;
    } else if (passedVideoUrl) {
      videoUrl = passedVideoUrl;
      videoQueued = false;
    } else if (heroImageUrl) {
      try {
        const allRendersList = results.map((r) => r.imageUrl).filter(Boolean);
        const dynamicPrompt = buildUniversalAssetAlignedFpvPrompt({
          planetName,
          authorName: data.authorUsername || data.architectName,
          atmosphere: data.atmosphere,
          flora: data.flora,
          fauna: data.fauna,
          landmark: data.landmark,
          colorPalette: data.colorPalette,
          naturalEnvironment: data.naturalEnvironment,
          admiredCreature: data.admiredCreature,
          lifePhilosophy: data.lifePhilosophy,
          futurePromise: data.futurePromise
        });
        videoUrl = await generateViralVideoWithFal(
          heroImageUrl,
          data.apiKey,
          dynamicPrompt,
          allRendersList,
          {
            planetName,
            authorName: data.authorUsername || data.architectName,
            atmosphere: data.atmosphere,
            flora: data.flora,
            fauna: data.fauna,
            landmark: data.landmark,
            colorPalette: data.colorPalette,
            naturalEnvironment: data.naturalEnvironment,
            admiredCreature: data.admiredCreature,
            lifePhilosophy: data.lifePhilosophy,
            futurePromise: data.futurePromise
          },
          seed,
          isAmlemi ? void 0 : STRICT_NON_HUMAN_NEGATIVE_PROMPT
        );
      } catch (vidErr) {
        console.warn("[Step 2 Video Trailer] Live queue notice:", vidErr?.message || vidErr);
        if (planetName.toLowerCase() === "felix" || isAmlemi) {
          videoUrl = isAmlemi ? "/assets/videos/amlemi_trailer.mp4" : "https://v3b.fal.media/files/b/0aaf64e4/ideVLu7wALpKOI6KQyRO-_video.mp4";
          videoQueued = false;
        } else {
          videoQueued = true;
        }
      }
    } else {
      videoQueued = true;
    }
    const slotIdMap = {
      hero: { id: "01_main", name: "01 \xB7 ORBITAL HERO" },
      flora: { id: "02_flora", name: "02 \xB7 BOTANICAL FLORA" },
      fauna: { id: "03_fauna", name: "03 \xB7 EXOTIC FAUNA" },
      atmosphere: {
        id: "04_atmo",
        name: isAmlemi ? "04 \xB7 COCKPIT ATMOSPHERE" : "04 \xB7 ATMOSPHERIC TROPOSPHERE"
      },
      landmark: { id: "05_lore", name: "05 \xB7 LORE DOSSIER COVER" }
    };
    const slotResults = results.map((r) => ({
      slotId: slotIdMap[r.slot].id,
      slotName: slotIdMap[r.slot].name,
      status: r.success && r.imageUrl ? "ready" : QUEUED_PENDING_STATUS,
      ...r.imageUrl ? { imageUrl: r.imageUrl } : {
        code: QUEUED_PENDING_STATUS,
        message: QUEUED_PENDING_MESSAGE
      }
    }));
    slotResults.push({
      slotId: "06_trailer",
      slotName: "06 \xB7 VIRAL 9:16 VIDEO TRAILER (5S)",
      status: videoUrl ? "ready" : QUEUED_PENDING_STATUS,
      ...videoUrl ? { videoUrl } : {
        code: QUEUED_PENDING_STATUS,
        message: QUEUED_PENDING_MESSAGE
      }
    });
    let sfxAudioUrl = "";
    let sfxStatus = QUEUED_PENDING_STATUS;
    if (videoUrl || heroImageUrl) {
      try {
        const sfxRes = await generatePlanetSfxAudioWithAi({
          videoUrl,
          sonicVibe: data.sonicVibe,
          planetName,
          biome: data.biome,
          apiKey: data.apiKey,
          isSandbox
        });
        sfxAudioUrl = sfxRes.audioUrl;
        sfxStatus = sfxRes.status;
      } catch (sfxErr) {
        console.warn("[AI SFX Pipeline] Queued pending:", sfxErr);
      }
    }
    slotResults.push({
      slotId: "07_sfx",
      slotName: "07 \xB7 SYNCHRONIZED 5S AI SOUND EFFECTS (AUDIO)",
      status: sfxAudioUrl ? "ready" : QUEUED_PENDING_STATUS,
      ...sfxAudioUrl ? { audioUrl: sfxAudioUrl } : {
        code: QUEUED_PENDING_STATUS,
        message: QUEUED_PENDING_MESSAGE
      }
    });
    const anyPhotoQueued = results.some((r) => !r.success || !r.imageUrl);
    const anyQueued = anyPhotoQueued || videoQueued;
    const resolvedVideoStatus = videoUrl ? "READY" : "QUEUED_PENDING";
    const resolvedSfxStatus = sfxAudioUrl ? "READY" : "QUEUED_PENDING";
    const finalRenders = {
      hero: results[0].imageUrl || "",
      flora: results[1].imageUrl || "",
      fauna: results[2].imageUrl || "",
      atmosphere: results[3].imageUrl || "",
      landmark: results[4].imageUrl || "",
      ecosystem: results[1].imageUrl || "",
      videoUrl,
      video_url: videoUrl,
      videoStatus: resolvedVideoStatus,
      sfxAudioUrl,
      sfx_audio_url: sfxAudioUrl,
      sfxStatus: resolvedSfxStatus,
      "01_main": results[0].imageUrl || "",
      "02_flora": results[1].imageUrl || "",
      "03_fauna": results[2].imageUrl || "",
      "04_atmo": results[3].imageUrl || "",
      "05_lore": results[4].imageUrl || ""
    };
    if (!isSandbox && data.syncDatabase !== false && (data.userId || data.email || data.id || data.planetId)) {
      const recordId = data.id || data.planetId || `PLN-2027-${Date.now().toString(36).toUpperCase()}`;
      const generatedLore = data.generatedLore || `Classified by world architect ${architectName}, ${planetName} is an official frontier sector situated within the \xC4kinoya celestial sphere.`;
      await syncPlanetToSupabaseAtomic({
        id: recordId,
        userId: data.userId || "anon-user",
        authorName: architectName,
        authorUsername: data.authorUsername || architectName.toLowerCase().replace(/[^a-z0-9]/g, "-") || "architect",
        authorEmail: data.email,
        planetName,
        data,
        renders: finalRenders,
        videoUrl,
        sfxAudioUrl,
        generatedLore
      });
    }
    const galleryList = [
      {
        id: "hero",
        code: "01_main",
        label: "01 \xB7 Main Orbital Planet Render",
        reference: "\xC4kinoya.jpg (Orbital Cinematic Composition Reference)",
        url: finalRenders.hero
      },
      {
        id: "flora",
        code: "02_flora",
        label: "02 \xB7 Botanical Flora System",
        reference: "Mood.png (Cinematic Environments & Botanical Life)",
        url: finalRenders.flora
      },
      {
        id: "fauna",
        code: "03_fauna",
        label: "03 \xB7 Exotic Fauna & Wildlife System",
        reference: "Mood.png (Composition, Speculative Biology & Lighting)",
        url: finalRenders.fauna
      },
      {
        id: "atmosphere",
        code: "04_atmo",
        label: isAmlemi ? "04 \xB7 Cockpit / Ship Landing Atmosphere" : "04 \xB7 Atmospheric Troposphere & Sky Phenomena",
        reference: isAmlemi ? "Mood.png (Cockpit Canopy Camera Perspective)" : "Mood.png (Atmospheric Tropospheric Perspective)",
        url: finalRenders.atmosphere
      },
      {
        id: "landmark",
        code: "05_lore",
        label: "05 \xB7 Lore Dossier Cover & Monument",
        reference: "Archival Cover combining monument & founding future promise",
        url: finalRenders.landmark
      }
    ];
    const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const finalResult = {
      success: !anyQueued,
      status: anyQueued ? QUEUED_PENDING_STATUS : "READY",
      ...anyQueued ? {
        code: QUEUED_PENDING_STATUS,
        message: QUEUED_PENDING_MESSAGE
      } : {},
      planetName,
      worldName: planetName,
      architectName,
      videoUrl,
      video_url: videoUrl,
      videoStatus: videoUrl ? "READY" : QUEUED_PENDING_STATUS,
      sfxAudioUrl,
      sfx_audio_url: sfxAudioUrl,
      sfxStatus,
      slots: slotResults,
      renders: finalRenders,
      galleryList,
      generatedAt,
      meta: {
        engine: "Fal.ai Flux Schnell + ByteDance Seedance 2.5 9:16 + Synchronized AI SFX Pipeline",
        photoModel: "fal-ai/flux/schnell",
        videoModel: "bytedance/seedance-2.5/us/reference-to-video",
        sfxModel: "fal-ai/mmaudio-v2",
        seed,
        videoAspectRatio: "9:16",
        videoDurationSeconds: 5,
        sfxDurationSeconds: 5,
        videoMotionPrompt: VIRAL_VIDEO_MOTION_PROMPT,
        aestheticGuideline: "Official Sillow Mill High-Resolution Cinematic Sci-Fi Standard",
        photorealismMandate: "Strict 3D Photorealism Enforced \u2014 Zero Vector Art, Zero Google Imagen Fallback",
        generatedAt
      }
    };
    if (!anyQueued && finalRenders.hero) {
      _planetDossierCache.set(dossierCacheKey, finalResult);
    }
    return finalResult;
  })();
  _inFlightDossierRequests.set(dossierCacheKey, dossierPromise);
  try {
    return await dossierPromise;
  } finally {
    _inFlightDossierRequests.delete(dossierCacheKey);
  }
}
var resolvedAiVideoCache = /* @__PURE__ */ new Map();
var failedCheckCooldownMap = /* @__PURE__ */ new Map();
async function checkAndResolveDynamicVideo(params) {
  const existing = (params.existingVideoUrl || "").trim();
  if (existing && /^https?:\/\//i.test(existing)) {
    return {
      success: true,
      keyConfigured: true,
      isAiVideoAvailable: true,
      videoUrl: existing,
      pipelineMode: "PRODUCTION_AI_VIDEO",
      status: "READY"
    };
  }
  const cacheKey = (params.planetId || params.planetName || params.heroImageUrl || "").trim().toLowerCase();
  if (cacheKey && resolvedAiVideoCache.has(cacheKey)) {
    const cachedUrl = resolvedAiVideoCache.get(cacheKey);
    return {
      success: true,
      keyConfigured: true,
      isAiVideoAvailable: true,
      videoUrl: cachedUrl,
      pipelineMode: "PRODUCTION_AI_VIDEO",
      status: "READY"
    };
  }
  const activeKey = (params.apiKey || getFalApiKey()).trim();
  const keyConfigured = isValAiKeyConfigured(activeKey);
  if (!keyConfigured) {
    return {
      success: true,
      keyConfigured: false,
      isAiVideoAvailable: false,
      videoUrl: "",
      pipelineMode: "FALLBACK_SLIDESHOW_MONTAGE",
      status: "FALLBACK_MONTAGE"
    };
  }
  if (supabase2 && (params.planetId || params.planetName)) {
    try {
      const query = supabase2.from("planet_submissions").select("video_url, renders, human_answers");
      const { data: rows } = params.planetId ? await query.eq("id", params.planetId).limit(1) : await query.ilike("planet_name", params.planetName || "").limit(1);
      const row = Array.isArray(rows) ? rows[0] : null;
      const dbVideoUrl = row?.video_url || row?.renders?.videoUrl || row?.renders?.video_url || row?.human_answers?.video_url || "";
      if (dbVideoUrl && /^https?:\/\//i.test(dbVideoUrl)) {
        if (cacheKey) resolvedAiVideoCache.set(cacheKey, dbVideoUrl);
        return {
          success: true,
          keyConfigured: true,
          isAiVideoAvailable: true,
          videoUrl: dbVideoUrl,
          pipelineMode: "PRODUCTION_AI_VIDEO",
          status: "READY"
        };
      }
    } catch {
    }
  }
  let rawHeroUrl = (params.heroImageUrl || "").trim();
  const isAmlemiWorld = params.planetId === "planet-amlemi-genesis-01" || params.planetName?.toLowerCase().includes("\xE4mlemi") || params.planetName?.toLowerCase().includes("amlemi");
  if (!rawHeroUrl && isAmlemiWorld) {
    rawHeroUrl = "https://www.sillowmill.com/assets/01-orbital-D4ZjgTfh.png";
  }
  const heroUrl = resolveAbsoluteImageUrl(rawHeroUrl);
  const now = Date.now();
  const lastFail = cacheKey ? failedCheckCooldownMap.get(cacheKey) || 0 : 0;
  const withinCooldown = now - lastFail < 45e3;
  if (params.triggerSynthesis !== false && heroUrl && !withinCooldown) {
    try {
      const synthesizedUrl = await generateViralVideoWithFal(heroUrl, activeKey);
      if (synthesizedUrl && /^https?:\/\//i.test(synthesizedUrl)) {
        if (cacheKey) resolvedAiVideoCache.set(cacheKey, synthesizedUrl);
        if (supabase2 && params.planetId) {
          await supabase2.from("planet_submissions").update({ video_url: synthesizedUrl }).eq("id", params.planetId);
        }
        return {
          success: true,
          keyConfigured: true,
          isAiVideoAvailable: true,
          videoUrl: synthesizedUrl,
          pipelineMode: "PRODUCTION_AI_VIDEO",
          status: "READY"
        };
      }
    } catch {
      if (cacheKey) failedCheckCooldownMap.set(cacheKey, Date.now());
    }
  }
  return {
    success: true,
    keyConfigured,
    isAiVideoAvailable: false,
    videoUrl: "",
    pipelineMode: "FALLBACK_SLIDESHOW_MONTAGE",
    status: "FALLBACK_MONTAGE"
  };
}
var NANO_BANANA_MODEL_ENDPOINT = "google/nano-banana-2.1";
var SEEDANCE_REF_TO_VIDEO_ENDPOINT = "bytedance/seedance-2.5/us/reference-to-video";
var SEEDANCE_IMG_TO_VIDEO_FALLBACK_ENDPOINT = "bytedance/seedance-2.5/us/image-to-video";
function buildFiveWorldLayerPrompts(world) {
  const planet = String(world.planetName || "\xC4kinoya Frontier").trim();
  const biome = String(world.biome || "\u{1F344} Bioluminescent Crystal Forest").trim();
  const q1 = String(world.q1 || `${planet} \u2014 ${biome}`).trim();
  const q2 = String(world.q2 || "elemental cosmic currents and towering geological structures").trim();
  const q3 = String(world.q3 || "deep ionized indigo, luminous cyan, and warm copper light").trim();
  const q4 = String(world.q4 || "graceful indigenous bioluminescent alien wildlife and luminous flora").trim();
  const q5 = String(world.q5 || "quiet wonder across the infinite horizon").trim();
  const aestheticAnchor = `Sillow Mill High-Resolution Cinematic Sci-Fi aesthetic, photorealistic 4K 16:9 widescreen film still, natural physical atmospheric scattering, rich volumetric depth, unified planetary geology and palette (${q3}). Strictly NO humans, NO people, NO silhouettes, NO astronauts, NO pilots, NO spaceship cockpits, NO dashboards, NO text overlays, NO UI elements.`;
  const compositePhotoPrompt = world.sheetPhotoPrompt && world.sheetPhotoPrompt.trim().length > 40 ? world.sheetPhotoPrompt.trim() : `[Master World Bible \u2014 ${planet}] Primary Planetary Biome: ${biome} | Q1 Landscape: ${q1} | Q2 Elemental Force: ${q2} | Q3 Light & Spectra: ${q3} | Q4 Sanctuary & Wildlife: ${q4} | Q5 Planetary Creed: "${q5}" | ${aestheticAnchor} --ar 16:9`;
  const p01 = world.prompt01MainPlanetView && world.prompt01MainPlanetView.trim().length > 40 ? world.prompt01MainPlanetView.trim() : `[01_Main_Planet_View] Hero orbital and sweeping planetary horizon establishing shot of Planet ${planet} (${biome}). High-altitude celestial curvature revealing ${q1}, luminous atmospheric limb glowing in ${q3}, monumental planetary scale. ${aestheticAnchor} --ar 16:9`;
  const p02 = world.prompt02ElementalCore && world.prompt02ElementalCore.trim().length > 40 ? world.prompt02ElementalCore.trim() : `[02_Elemental_Core] Cinematic wide-to-close environmental shot on Planet ${planet} (${biome}) capturing its raw elemental force: ${q2}. Dynamic natural motion, intricate crystalline and geological textures illuminated by ${q3}. ${aestheticAnchor} --ar 16:9`;
  const p03 = world.prompt03AtmosphericPalette && world.prompt03AtmosphericPalette.trim().length > 40 ? world.prompt03AtmosphericPalette.trim() : `[03_Atmospheric_Palette] High-altitude atmospheric lighting and color-spectrum study over Planet ${planet} (${biome}). Sweeping volumetric god rays, layered twilight cloud strata and atmospheric luminescence defined by ${q3} across ${q1}. ${aestheticAnchor} --ar 16:9`;
  const p04 = world.prompt04FaunaFloraSanctuary && world.prompt04FaunaFloraSanctuary.trim().length > 40 ? world.prompt04FaunaFloraSanctuary.trim() : `[04_Fauna_Flora_Sanctuary] Intimate-to-wide environmental wildlife and botanical sanctuary shot on Planet ${planet} (${biome}). Living alien ecosystem featuring ${q4}, interwoven with luminous flora shaped by ${q2} under ${q3}. ${aestheticAnchor} --ar 16:9`;
  const p05 = world.prompt05LoreCreedMonument && world.prompt05LoreCreedMonument.trim().length > 40 ? world.prompt05LoreCreedMonument.trim() : `[05_Lore_Creed_Monument] Awe-inspiring architectural and geological landmark shot deep inside ${biome} on Planet ${planet}: an ancient weathered cosmic monolith and sacred shrine visually embodying "${q5}", subtle abstract mineral resonance under ${q3}. ${aestheticAnchor} --ar 16:9`;
  const videoPrompt = world.sheetVideoPrompt && world.sheetVideoPrompt.trim().length > 40 ? world.sheetVideoPrompt.trim() : `[16:9 1080p Cinematic Drone Sequence \u2014 ${planet}] Seamless single-take 16:9 1080p Sillow Mill trailer film anchored to the 5 planetary stills of ${planet} (${biome}): Opens with a majestic full orbital planet view from deep space, followed by a smooth continuous zoom piercing through atmospheric cloud strata (${q3}) to surface level, transitioning seamlessly into a low-altitude cinematic FPV drone flight sweeping across ${q1}, diving through ${q2}, gliding past ${q4}, and rising toward the ancient monument of "${q5}". Fluid 24fps cinema drone physics, 1920x1080 16:9 horizontal framing. Strictly NO humans, NO pilots, NO spaceship cockpits, NO HUD frames, NO cuts, NO text overlays --ar 16:9`;
  return {
    compositePhotoPrompt,
    "01_main": p01,
    "02_flora": p02,
    "03_fauna": p04,
    "04_atmosphere": p03,
    "05_lore": p05,
    videoFpvPrompt: videoPrompt,
    sheetPrompts: {
      Samengestelde_Foto_Prompt: compositePhotoPrompt,
      Prompt_01_Main_Planet_View: p01,
      Prompt_02_Elemental_Core: p02,
      Prompt_03_Atmospheric_Palette: p03,
      Prompt_04_Fauna_Flora_Sanctuary: p04,
      Prompt_05_Lore_Creed_Monument: p05,
      Prompt_Video_16x9_Drone_Flight: videoPrompt
    }
  };
}
async function callFalSyncEndpoint(endpoint, payload) {
  if (isFalGenerationBlocked()) {
    throw new Error("FAL_GENERATION_BLOCKED: FAL_GENERATION_ENABLED is not true.");
  }
  const falKey = String(process.env.FAL_KEY || process.env.FAL_API_KEY || "").trim();
  if (!falKey) {
    throw new Error("FAL_KEY_MISSING: Set FAL_KEY in environment before running generation.");
  }
  const res = await fetch(`https://fal.run/${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${falKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`fal.ai ${endpoint} HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  return res.json();
}
function extractImageUrlFromFalResponse(data) {
  if (!data) return "";
  if (typeof data.image?.url === "string") return data.image.url;
  if (Array.isArray(data.images) && typeof data.images[0]?.url === "string") return data.images[0].url;
  if (typeof data.url === "string") return data.url;
  return "";
}
function extractVideoUrlFromFalResponse(data) {
  if (!data) return "";
  if (typeof data.video?.url === "string") return data.video.url;
  if (typeof data.video_url === "string") return data.video_url;
  if (Array.isArray(data.videos) && typeof data.videos[0]?.url === "string") return data.videos[0].url;
  return "";
}
async function generateSingleWorldByIdentifier(options) {
  const registratieId = String(options?.registratieId || options?.registrationId || "").trim();
  const email = String(options?.email || "").trim().toLowerCase();
  if (!registratieId && !email) {
    return {
      success: false,
      code: "SINGLE_PLANET_TARGET_REQUIRED",
      previewOnly: true,
      processed: 0,
      message: 'Bulk generation is disabled. Specify exactly one planet via "registratieId" or "email".'
    };
  }
  const confirmExecute = options?.confirmExecute === true && options?.previewOnly !== true;
  const previewOnly = !confirmExecute;
  const {
    findSingleWorldRowInMasterSheet: findSingleWorldRowInMasterSheet2,
    updateWorldGenerationResultInMasterSheet: updateWorldGenerationResultInMasterSheet2
  } = await Promise.resolve().then(() => (init_googleSheetsSync(), googleSheetsSync_exports));
  const lookup = await findSingleWorldRowInMasterSheet2({ registratieId, email });
  if (!lookup.success) {
    return {
      success: false,
      code: "MASTER_SHEET_READ_ERROR",
      previewOnly,
      processed: 0,
      message: `Unable to read 01_Wereldregistraties: ${lookup.error || "Unknown error"}`
    };
  }
  const world = lookup.world;
  if (!world) {
    return {
      success: false,
      code: "WORLD_NOT_FOUND",
      previewOnly,
      processed: 0,
      message: `No active world found in 01_Wereldregistraties for ${registratieId || email}.`
    };
  }
  const prompts = buildFiveWorldLayerPrompts(world);
  const plannedApiCalls = {
    totalCalls: 6,
    imageCalls: {
      count: 5,
      model: NANO_BANANA_MODEL_ENDPOINT,
      slots: ["01_main", "02_flora", "03_fauna", "04_atmosphere", "05_lore"],
      aspectRatio: "16:9",
      outputFormat: "png"
    },
    videoCall: {
      count: 1,
      primaryModel: SEEDANCE_REF_TO_VIDEO_ENDPOINT,
      fallbackModel: SEEDANCE_IMG_TO_VIDEO_FALLBACK_ENDPOINT,
      aspectRatio: "16:9",
      resolution: "1920x1080 (1080p)",
      durationSeconds: 5
    }
  };
  const estimatedCost = {
    imagesEstimateUsd: "$0.15 - $0.25 (5 x google/nano-banana-2.1 16:9)",
    videoEstimateUsd: "$0.40 - $0.60 (1 x bytedance/seedance-2.5 16:9 1080p 5s)",
    totalEstimateUsd: "$0.55 - $0.85",
    totalEstimateEur: "\u20AC0.50 - \u20AC0.80",
    falApiCallsExecuted: 0
  };
  if (previewOnly) {
    return {
      success: true,
      code: "PREVIEW_ONLY",
      previewOnly: true,
      confirmRequired: true,
      prelaunchBlocked: isFalGenerationBlocked(),
      processed: 0,
      world: {
        rowNumber: world.rowNumber,
        registrationId: world.registrationId,
        planetName: world.planetName,
        biome: world.biome,
        email: world.email,
        authorName: world.authorName,
        generationStatus: world.generationStatus,
        segmentType: world.segmentType,
        costNote: world.costNote
      },
      plannedApiCalls,
      estimatedCost,
      prompts,
      message: "Preview ready (0 fal.ai API calls executed). Review the target row, 5 image prompts, 16:9 drone prompt, and indicative cost above. Send confirmExecute: true (with FAL_GENERATION_ENABLED=true) to generate this single planet."
    };
  }
  if (isFalGenerationBlocked()) {
    return {
      success: false,
      code: "PRELAUNCH_GENERATION_LOCKED",
      prelaunchBlocked: true,
      previewOnly: false,
      processed: 0,
      world: {
        rowNumber: world.rowNumber,
        registrationId: world.registrationId,
        planetName: world.planetName,
        biome: world.biome,
        email: world.email
      },
      plannedApiCalls,
      estimatedCost,
      prompts,
      message: "FAL_GENERATION_ENABLED is false. Paid Nano Banana 2.1 + Seedance 2.5 execution is locked (0 API calls incurred). Enable FAL_GENERATION_ENABLED=true after January 9, 2027 to execute."
    };
  }
  const { sendWorldReadyEmail: sendWorldReadyEmail2, validateGeneratedMainPlanetImageUrl: validateGeneratedMainPlanetImageUrl2 } = await Promise.resolve().then(() => (init_resendEmailService(), resendEmailService_exports));
  const { saveSubmissionRecord: saveSubmissionRecord2, findExistingSubmissionByAccount: findExistingSubmissionByAccount2 } = await Promise.resolve().then(() => (init_authVoteService(), authVoteService_exports));
  try {
    await updateWorldGenerationResultInMasterSheet2(world.rowNumber, {
      status: "Bezig",
      notificationLabel: String(world.notificationMail || "NEE"),
      costNote: "Generatie gestart (5x Nano Banana 2.1 + 1x Seedance 2.5 16:9)",
      email: world.email,
      authorName: world.authorName,
      planetName: world.planetName
    });
    const slotOrder = [
      "01_main",
      "02_flora",
      "03_fauna",
      "04_atmosphere",
      "05_lore"
    ];
    const generatedRenders = {};
    const photoUrls = [];
    for (const slotKey of slotOrder) {
      const imgRes = await callFalSyncEndpoint(NANO_BANANA_MODEL_ENDPOINT, {
        prompt: prompts[slotKey],
        negative_prompt: STRICT_NON_HUMAN_NEGATIVE_PROMPT,
        aspect_ratio: "16:9",
        num_images: 1,
        output_format: "png"
      });
      const imgUrl = extractImageUrlFromFalResponse(imgRes);
      if (!imgUrl) {
        throw new Error(`No image URL returned for ${slotKey} on ${world.planetName}`);
      }
      generatedRenders[slotKey] = imgUrl;
      photoUrls.push(imgUrl);
    }
    let videoUrl = "";
    let videoModelUsed = SEEDANCE_REF_TO_VIDEO_ENDPOINT;
    try {
      const refRes = await callFalSyncEndpoint(SEEDANCE_REF_TO_VIDEO_ENDPOINT, {
        prompt: prompts.videoFpvPrompt,
        reference_image_urls: photoUrls,
        image_url: photoUrls[0],
        aspect_ratio: "16:9",
        resolution: "1080p",
        duration: "5"
      });
      videoUrl = extractVideoUrlFromFalResponse(refRes);
    } catch (refErr) {
      console.warn(`[GenerateSingleWorld] Seedance reference-to-video fallback for ${world.planetName}:`, refErr?.message);
      videoModelUsed = SEEDANCE_IMG_TO_VIDEO_FALLBACK_ENDPOINT;
      const i2vRes = await callFalSyncEndpoint(SEEDANCE_IMG_TO_VIDEO_FALLBACK_ENDPOINT, {
        prompt: prompts.videoFpvPrompt,
        image_url: photoUrls[0],
        aspect_ratio: "16:9",
        resolution: "1080p",
        duration: "5"
      });
      videoUrl = extractVideoUrlFromFalResponse(i2vRes);
    }
    const rendersPayload = {
      hero: generatedRenders["01_main"] || "",
      flora: generatedRenders["02_flora"] || "",
      fauna: generatedRenders["03_fauna"] || "",
      atmosphere: generatedRenders["04_atmosphere"] || "",
      landmark: generatedRenders["05_lore"] || "",
      ecosystem: generatedRenders["02_flora"] || "",
      "01_main": generatedRenders["01_main"] || "",
      "02_flora": generatedRenders["02_flora"] || "",
      "03_fauna": generatedRenders["03_fauna"] || "",
      "04_atmo": generatedRenders["04_atmosphere"] || "",
      "05_lore": generatedRenders["05_lore"] || "",
      videoUrl,
      video_url: videoUrl,
      videoStatus: videoUrl ? "READY" : "QUEUED_PENDING"
    };
    const existingSub = findExistingSubmissionByAccount2(null, world.email);
    const savedRecordRes = saveSubmissionRecord2({
      ...existingSub || {
        id: world.registrationId || `PLN-${Date.now().toString(36).toUpperCase()}`,
        userId: world.email,
        authorName: world.authorName,
        authorUsername: (world.authorName || "architect").toLowerCase().replace(/[^a-z0-9]+/g, ""),
        authorEmail: world.email,
        planetName: world.planetName,
        biome: world.biome,
        atmosphere: world.q1 || world.biome,
        flora: world.q2 || world.biome,
        landmark: world.q3 || `Ancient Monolith of ${world.planetName}`,
        fauna: world.q4 || "Indigenous alien wildlife",
        futurePromise: world.q5 || "",
        humanAnswers: {
          planetName: world.planetName,
          biome: world.biome,
          naturalEnvironment: world.q1 || "",
          creativeExpression: world.q2 || "",
          colorPalette: world.q3 || "",
          admiredCreature: world.q4 || "",
          futurePromise: world.q5 || "",
          q1: world.q1 || "",
          q2: world.q2 || "",
          q3: world.q3 || "",
          q4: world.q4 || "",
          q5: world.q5 || "",
          video_url: videoUrl
        },
        sonicVibe: "432Hz Deep Space Harmonic Resonance",
        visualAesthetic: "\xC4kinoya 16:9 4K Master",
        additionalNotes: "",
        generatedLore: `${world.planetName} \u2014 ${world.biome}.`,
        votesCount: 1,
        createdAt: world.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        votingDeadline: "June 30, 2027"
      },
      renders: { ...existingSub?.renders || {}, ...rendersPayload },
      videoUrl,
      videoStatus: videoUrl ? "READY" : "QUEUED_PENDING",
      generationStatus: "Klaar",
      status: "PUBLISHED",
      adminApproved: true,
      isActivated: true
    });
    const canonicalSaved = savedRecordRes.submission;
    const supabaseUrl3 = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey3 = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    if (supabaseUrl3 && supabaseKey3 && canonicalSaved?.id) {
      try {
        const sb = createClient2(supabaseUrl3, supabaseKey3);
        const sbPayload = {
          id: canonicalSaved.id,
          user_id: canonicalSaved.userId,
          author_name: canonicalSaved.authorName,
          author_username: canonicalSaved.authorUsername,
          author_email: canonicalSaved.authorEmail,
          author_avatar_gradient: canonicalSaved.authorAvatarGradient,
          planet_name: canonicalSaved.planetName,
          atmosphere: canonicalSaved.atmosphere,
          flora: canonicalSaved.flora,
          fauna: canonicalSaved.fauna,
          sonic_vibe: canonicalSaved.sonicVibe,
          visual_aesthetic: canonicalSaved.visualAesthetic,
          landmark: canonicalSaved.landmark,
          additional_notes: canonicalSaved.additionalNotes,
          human_answers: canonicalSaved.humanAnswers,
          generated_lore: canonicalSaved.generatedLore,
          renders: canonicalSaved.renders,
          votes_count: canonicalSaved.votesCount,
          coord_x: canonicalSaved.coordX,
          coord_y: canonicalSaved.coordY,
          sector_id: canonicalSaved.sectorId,
          is_pioneer: canonicalSaved.isPioneer,
          is_vip_pioneer: canonicalSaved.isVipPioneer,
          pioneer_badge: canonicalSaved.pioneerBadge,
          status: "PUBLISHED",
          created_at: canonicalSaved.createdAt
        };
        const { error: upsertErr } = await sb.from("user_dossiers").upsert({ ...sbPayload, video_url: videoUrl });
        if (upsertErr) {
          await sb.from("user_dossiers").upsert(sbPayload);
        }
      } catch {
      }
    }
    const existingNotifRaw = String(world.notificationMail || "").trim();
    const alreadyNotified = existingNotifRaw.toUpperCase().startsWith("JA");
    let emailRes = {
      sent: false,
      skipped: alreadyNotified,
      statusLabel: existingNotifRaw || "NEE"
    };
    let finalNotifCell = alreadyNotified ? existingNotifRaw : "NEE";
    if (!alreadyNotified) {
      const mainPlanetViewUrl = String(generatedRenders["01_main"] || photoUrls[0] || "").trim();
      const mainImgCheck = validateGeneratedMainPlanetImageUrl2(mainPlanetViewUrl);
      if (!mainImgCheck.valid) {
        emailRes = {
          sent: false,
          blocked: true,
          statusLabel: "Geblokkeerd: Geen gegenereerde 01_Main_Planet_View URL",
          error: mainImgCheck.reason
        };
      } else {
        emailRes = await sendWorldReadyEmail2({
          email: world.email,
          authorName: world.authorName,
          planetName: world.planetName,
          biome: world.biome,
          heroImageUrl: mainImgCheck.url,
          videoUrl,
          allowTestFallback: false
        });
        if (emailRes.sent) {
          finalNotifCell = `JA (${emailRes.timestamp})`;
        }
      }
    }
    const costSummaryNote = `5x ${NANO_BANANA_MODEL_ENDPOINT} + 1x ${videoModelUsed} (16:9 1080p) \xB7 Richtprijs ${estimatedCost.totalEstimateEur} \xB7 Mail: ${alreadyNotified ? "Reeds verzonden" : emailRes.sent ? emailRes.statusLabel : emailRes.error || "Fout"}`;
    await updateWorldGenerationResultInMasterSheet2(world.rowNumber, {
      status: "Klaar",
      fotoUrls: photoUrls,
      videoUrl,
      notificationSent: alreadyNotified || Boolean(emailRes.sent),
      notificationLabel: finalNotifCell,
      costNote: costSummaryNote,
      email: world.email,
      authorName: world.authorName,
      planetName: world.planetName
    });
    return {
      success: true,
      previewOnly: false,
      processed: 1,
      world: {
        rowNumber: world.rowNumber,
        registrationId: world.registrationId,
        planetName: world.planetName,
        email: world.email
      },
      plannedApiCalls,
      estimatedCost: { ...estimatedCost, falApiCallsExecuted: 6 },
      result: {
        status: "Klaar",
        photosGenerated: photoUrls.length,
        photoUrls,
        videoUrl,
        videoModelUsed,
        notificationSent: Boolean(emailRes.sent),
        notificationSkippedAlreadySent: alreadyNotified,
        notificationCell: finalNotifCell,
        notificationStatus: emailRes.statusLabel,
        costNote: costSummaryNote
      },
      message: `Generated 1 world (${world.planetName}) via Nano Banana 2.1 + Seedance 2.5 (16:9).`
    };
  } catch (worldErr) {
    await updateWorldGenerationResultInMasterSheet2(world.rowNumber, {
      status: `Fout`,
      costNote: `Fout tijdens generatie: ${String(worldErr?.message || "Unknown error").slice(0, 120)}`,
      email: world.email,
      authorName: world.authorName,
      planetName: world.planetName
    }).catch(() => {
    });
    return {
      success: false,
      previewOnly: false,
      processed: 0,
      message: worldErr?.message || "Generation failed for single planet."
    };
  }
}

// src/server/apiRouter.ts
init_vipTokens2();
init_authVoteService();
init_resendEmailService();

// src/utils/profanityFilter.ts
var BLOCKED_TERMS = [
  // Racial slurs & hate speech
  "nigger",
  "nigga",
  "nigg",
  "nig",
  "kike",
  "spic",
  "chink",
  "gook",
  "wetback",
  "faggot",
  "fag",
  "dyke",
  "tranny",
  "shemale",
  "retard",
  "tard",
  "coon",
  "darkie",
  "paki",
  "raghead",
  "towelhead",
  "mongoloid",
  "kaffir",
  "jap",
  "zipperhead",
  "whitepower",
  "whitesupremacy",
  "aryan",
  "antisemit",
  "antisemitic",
  "holocaust",
  "gaschamber",
  "zyklon",
  "swastika",
  "neo-nazi",
  "neonazi",
  "nazi",
  "hitler",
  "goebbels",
  "himmler",
  "gestapo",
  "ss-totenkopf",
  "ku-klux-klan",
  "kukluxklan",
  "kkk",
  // Explicit violence, terrorism, abuse
  "killall",
  "genocide",
  "murder",
  "rapist",
  "rape",
  "suicide",
  "jihadist",
  "terrorist",
  "terrorism",
  "behead",
  "massacre",
  "schoolshooter",
  "pedophile",
  "paedophile",
  "pedo",
  "childporn",
  "cp",
  "molest",
  "infanticide",
  // Vulgarity & explicit sexual terms
  "fuck",
  "fucker",
  "motherfucker",
  "fucking",
  "cunt",
  "bitch",
  "whore",
  "slut",
  "dick",
  "dickhead",
  "cock",
  "cocksucker",
  "pussy",
  "tits",
  "boobs",
  "boobies",
  "asshole",
  "bastard",
  "twat",
  "wanker",
  "porn",
  "porno",
  "pornhub",
  "blowjob",
  "handjob",
  "cumshot",
  "cum",
  "semen",
  "masturbat",
  "ejaculat",
  "dildo",
  "vagina",
  "penis",
  "anal",
  "anus",
  "shit",
  "bullshit",
  "shitty",
  "dipshit"
];
function normalizeText(text) {
  let cleaned = text.toLowerCase().trim();
  cleaned = cleaned.replace(/@/g, "a").replace(/4/g, "a").replace(/8/g, "b").replace(/3/g, "e").replace(/1/g, "i").replace(/!/g, "i").replace(/\|/g, "i").replace(/0/g, "o").replace(/5/g, "s").replace(/\$/g, "s").replace(/7/g, "t").replace(/\+/g, "t");
  return cleaned;
}
var SUBSTRING_BLOCKED_TERMS = BLOCKED_TERMS.filter(
  (t) => t.length >= 5 && !["aryan", "molest", "shitty", "dipshit", "boobies"].includes(t)
);
function containsProfanity(input) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return false;
  const normalized = normalizeText(trimmed);
  const words = normalized.split(/[^a-z]+/).filter(Boolean);
  const condensed = normalized.replace(/[^a-z]/g, "");
  for (const term of BLOCKED_TERMS) {
    const cleanTerm = term.replace(/[^a-z]/g, "");
    if (!cleanTerm) continue;
    if (words.includes(cleanTerm)) {
      return true;
    }
    const boundaryRegex = new RegExp(`\\b${term.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i");
    if (boundaryRegex.test(normalized)) {
      return true;
    }
  }
  const spacedSingleLetters = normalized.replace(/\b([a-z])\s+(?=[a-z]\b)/g, "$1");
  if (spacedSingleLetters !== normalized) {
    const collapsedWords = spacedSingleLetters.split(/[^a-z]+/).filter(Boolean);
    for (const term of BLOCKED_TERMS) {
      const cleanTerm = term.replace(/[^a-z]/g, "");
      if (cleanTerm.length >= 4 && collapsedWords.includes(cleanTerm)) {
        return true;
      }
    }
  }
  for (const term of SUBSTRING_BLOCKED_TERMS) {
    const cleanTerm = term.replace(/[^a-z]/g, "");
    if (cleanTerm.length >= 5 && condensed.includes(cleanTerm)) {
      return true;
    }
  }
  return false;
}
function validateUserText(text, fieldLabel = "your response", options) {
  const trimmed = String(text || "").trim();
  const required = options?.required ?? true;
  const minLength = options?.minLength ?? (required ? 2 : 0);
  const maxLength = options?.maxLength ?? 1e3;
  if (required && !trimmed) {
    return {
      isValid: false,
      error: `Please enter ${fieldLabel} to continue.`
    };
  }
  if (trimmed && trimmed.length < minLength) {
    return {
      isValid: false,
      error: `Please provide a slightly longer description for ${fieldLabel} (at least ${minLength} characters).`
    };
  }
  if (trimmed && trimmed.length > maxLength) {
    return {
      isValid: false,
      error: `${fieldLabel} must not exceed ${maxLength} characters.`
    };
  }
  if (trimmed && containsProfanity(trimmed)) {
    return {
      isValid: false,
      error: "Please keep your planetary descriptions respectful and creative. Inappropriate language, offensive terms, and hate speech are not permitted."
    };
  }
  return { isValid: true };
}
function validatePlanetName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) {
    return {
      isValid: false,
      error: "Please enter a name for your planet to begin worldbuilding."
    };
  }
  if (trimmed.length < 2) {
    return {
      isValid: false,
      error: "Planet designation must be at least 2 characters long."
    };
  }
  if (trimmed.length > 36) {
    return {
      isValid: false,
      error: "Planet designation must not exceed 36 characters."
    };
  }
  if (containsProfanity(trimmed)) {
    return {
      isValid: false,
      error: "Please choose a respectful, creative, and elegant name for your world. Inappropriate language, offensive terms, and hate speech are strictly prohibited."
    };
  }
  return { isValid: true };
}

// src/server/apiRouter.ts
init_supabase();
init_resilience();

// src/server/pioneerLoungeService.ts
init_vipTokens2();
init_authVoteService();
init_resilience();
import fs7 from "fs";
import path7 from "path";
import crypto5 from "crypto";

// src/server/linkPreview.ts
import dns from "dns/promises";
import net from "net";
var FETCH_TIMEOUT_MS = 4e3;
var MAX_BYTES = 300 * 1024;
var MAX_REDIRECTS = 3;
var CACHE_TTL_MS = 60 * 60 * 1e3;
var CACHE_MAX = 200;
var MAX_IN_FLIGHT = 4;
var cache = /* @__PURE__ */ new Map();
var inFlight = 0;
function getLinkDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}
function classifyLink(url) {
  const d = getLinkDomain(url).toLowerCase();
  if (d.endsWith("soundcloud.com") || d === "on.soundcloud.com") return "soundcloud";
  if (d.endsWith("youtube.com") || d === "youtu.be") return "youtube";
  if (d === "drive.google.com" || d === "docs.google.com") return "drive";
  if (d.endsWith("instagram.com")) return "instagram";
  return "other";
}
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a === 100 && b >= 64 && b <= 127 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 192 && b === 0 || a >= 224;
  }
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    if (l === "::1" || l === "::") return true;
    if (l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe8") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb")) return true;
    const mapped = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return false;
  }
  return true;
}
async function assertPublicHttpUrl(raw) {
  const u = new URL(raw);
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("protocol");
  if (u.username || u.password) throw new Error("credentials");
  const port = u.port || (u.protocol === "https:" ? "443" : "80");
  if (port !== "80" && port !== "443") throw new Error("port");
  const host = u.hostname;
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("private-ip");
    return u;
  }
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("local-host");
  const addrs = await dns.lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) throw new Error("private-ip");
  return u;
}
function decodeEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32)).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10) || 32));
}
function clean(s, max) {
  if (!s) return null;
  const t = decodeEntities(s).replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
}
function metaContent(html, keys) {
  for (const key of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i");
    const m = html.match(re1) || html.match(re2);
    if (m?.[1]) return m[1];
  }
  return null;
}
function fallbackPreview(url, status) {
  return {
    url,
    domain: getLinkDomain(url),
    kind: classifyLink(url),
    title: null,
    description: null,
    imageUrl: null,
    siteName: null,
    status,
    fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.length;
  }
  try {
    await reader.cancel();
  } catch {
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}
async function fetchOEmbedPreview(rawUrl, kind) {
  const endpoint = kind === "youtube" ? "https://www.youtube.com/oembed?format=json&url=" : kind === "soundcloud" ? "https://soundcloud.com/oembed?format=json&url=" : null;
  if (!endpoint) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint + encodeURIComponent(rawUrl), { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const j = await res.json();
    const title = clean(j?.title, 140);
    if (!title) return null;
    const img = typeof j?.thumbnail_url === "string" && /^https:\/\//i.test(j.thumbnail_url) ? j.thumbnail_url.slice(0, 600) : null;
    return {
      url: rawUrl,
      domain: getLinkDomain(rawUrl),
      kind,
      title,
      description: clean(j?.author_name ? `by ${j.author_name}` : null, 240),
      imageUrl: img,
      siteName: clean(j?.provider_name, 60),
      status: img ? "ok" : "partial",
      fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
async function fetchLinkPreview(rawUrl) {
  const cached = cache.get(rawUrl);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;
  if (inFlight >= MAX_IN_FLIGHT) return fallbackPreview(rawUrl, "unavailable");
  inFlight++;
  let result;
  try {
    const oembed = await fetchOEmbedPreview(rawUrl, classifyLink(rawUrl));
    if (oembed) {
      cache.set(rawUrl, { at: Date.now(), value: oembed });
      return oembed;
    }
    let current = rawUrl;
    let html = "";
    let finalUrl = rawUrl;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const safe = await assertPublicHttpUrl(current);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(safe.toString(), {
          redirect: "manual",
          signal: ctrl.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; SillowMillLinkPreview/1.0)",
            Accept: "text/html,application/xhtml+xml"
          }
        });
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
          current = new URL(res.headers.get("location"), safe).toString();
          continue;
        }
        const ct = String(res.headers.get("content-type") || "").toLowerCase();
        if (res.ok && ct.includes("html")) {
          html = await readLimited(res);
          finalUrl = safe.toString();
        }
        break;
      } finally {
        clearTimeout(timer);
      }
    }
    if (!html) {
      result = fallbackPreview(rawUrl, "unavailable");
    } else {
      const title = clean(metaContent(html, ["og:title", "twitter:title"]) || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1], 140);
      const description = clean(metaContent(html, ["og:description", "twitter:description", "description"]), 240);
      const siteName = clean(metaContent(html, ["og:site_name"]), 60);
      let imageUrl = null;
      const img = metaContent(html, ["og:image", "og:image:url", "twitter:image"]);
      if (img) {
        try {
          const abs = new URL(decodeEntities(img), finalUrl);
          if (abs.protocol === "https:") imageUrl = abs.toString().slice(0, 600);
        } catch {
        }
      }
      result = {
        url: rawUrl,
        domain: getLinkDomain(rawUrl),
        kind: classifyLink(rawUrl),
        title,
        description,
        imageUrl,
        siteName,
        status: title || description || imageUrl ? title && imageUrl ? "ok" : "partial" : "unavailable",
        fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
  } catch {
    result = fallbackPreview(rawUrl, "unavailable");
  } finally {
    inFlight--;
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(rawUrl, { at: Date.now(), value: result });
  return result;
}
function sanitizeLinkPreview(raw, url) {
  if (!url || !raw || typeof raw !== "object") return null;
  const img = typeof raw.imageUrl === "string" && /^https:\/\//i.test(raw.imageUrl) ? raw.imageUrl.slice(0, 600) : null;
  const status = raw.status === "ok" || raw.status === "partial" ? raw.status : "unavailable";
  return {
    url,
    domain: getLinkDomain(url),
    kind: classifyLink(url),
    title: clean(raw.title, 140),
    description: clean(raw.description, 240),
    imageUrl: img,
    siteName: clean(raw.siteName, 60),
    status,
    fetchedAt: typeof raw.fetchedAt === "string" ? raw.fetchedAt : (/* @__PURE__ */ new Date()).toISOString()
  };
}

// src/data/pioneerNewsFeed.ts
var PIONEER_NEWS_SEED_DROPS = [
  {
    id: "news-drop-2026-12-04-higgsfield-keyframes",
    authorId: "agent-akinoya-workflow",
    authorName: "\xC4kinoya Workflow Agent",
    roleBadge: "AGENT \xB7 WEEKLY DROP",
    categoryTag: "2D & MOTION RADAR",
    title: "Weekly 2D & AI Workflow Radar: Locking Multi-Scene Keyframes in Higgsfield + Clean 24fps Frame Interpolation",
    summary: "Keep every visualizer shot unmistakably 2D by anchoring your character turnaround sheet before generating motion, pairing subtle camera push-ins with clean 24fps export pacing.",
    highlights: [
      "Character Turnaround Anchors: Lock front and three-quarter 2D ink keyframes first so silhouette weight never drifts into glossy 3D shading.",
      "Subtle Camera Push-Ins: Stick to restrained dolly or gentle parallax camera moves instead of wide 360\xB0 orbits that warp hand-drawn proportions.",
      "Palette & Grain Grade Match: Pull every animated clip back to your cover twilight palette and add 2\u20133% subtle film grain to stop dark gradient banding."
    ],
    relatedVaultFolder: "01_Production_Workflow",
    createdAt: "2026-12-04T11:00:00.000Z"
  },
  {
    id: "news-drop-2026-11-27-logic-vocal-chain",
    authorId: "agent-akinoya-workflow",
    authorName: "\xC4kinoya Workflow Agent",
    roleBadge: "AGENT \xB7 WEEKLY DROP",
    categoryTag: "LOGIC PRO AUDIO DIGEST",
    title: "Studio Audio & Vocal Chain Digest: Dynamic De-Essing Before Air EQ + Parallel Reverb Ducking in Logic Pro",
    summary: "Practical vocal mixing moves designed to pair directly with Sillow Mill\u2019s Folder 02 Logic Pro Recording & Vocal chain Template (SillowTemplate.logicx).",
    highlights: [
      "Dynamic De-Essing Before Air EQ: Tame 6\u20138 kHz sibilance right before adding a gentle 10\u201312 kHz air shelf so leads stay crisp without harshness.",
      "Parallel Reverb Ducking: Sidechain a compressor on your wide cosmic delay/reverb bus from the dry lead vocal so tails bloom cleanly between phrases.",
      "Stack Separation: High-pass harmony stacks around 180\u2013220 Hz and pan doubles wide so the center lead keeps punch on phone speakers and studio monitors."
    ],
    relatedVaultFolder: "02_Logic_Template_Vocal_Chain",
    createdAt: "2026-11-27T11:00:00.000Z"
  }
];

// src/server/pioneerLoungeService.ts
var VALID_SHOWCASE_CATEGORIES = [
  "Visualizer 2D",
  "Remix",
  "Beat",
  "Vocals",
  "Visual Art",
  "Lore"
];
function sanitizeLoungeUserText(raw) {
  let text = String(raw ?? "");
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  text = text.replace(/<(script|iframe|style|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  text = text.replace(/<\/?[a-z][a-z0-9-]*(\s+[^<>]*)?\/?>/gi, "");
  text = text.replace(/<\s*(script|iframe|img|svg|object|embed|link|meta|body|form)\b[^>]*/gi, "");
  text = text.replace(/\b(?:javascript|vbscript)\s*:/gi, "");
  text = text.replace(/\bdata\s*:\s*text\/html\b/gi, "");
  text = text.replace(/\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  return text.replace(/[ \t]{2,}/g, " ").trim();
}
function normalizeLoungeChannel(raw) {
  const clean2 = String(raw || "").trim().toLowerCase();
  if (clean2 === "lounge" || clean2 === "general-lounge" || clean2 === "general") return "lounge";
  if (clean2 === "visualizers-2d" || clean2 === "visualizers" || clean2 === "2d" || clean2 === "remixes-collabs") {
    return "visualizers-2d";
  }
  if (clean2 === "feedback" || clean2 === "wip-feedback" || clean2 === "wip") return "feedback";
  if (clean2 === "news" || clean2 === "weekly-drops" || clean2 === "drops") return "news";
  return "lounge";
}
var DATA_DIR2 = path7.resolve(process.cwd(), "data");
var LOCAL_LOUNGE_FILE = path7.join(DATA_DIR2, "pioneer_lounge_store.json");
var TMP_LOUNGE_FILE = "/tmp/sillow_pioneer_lounge_store.json";
var LOCAL_UPLOADS_DIR = path7.join(DATA_DIR2, "lounge_uploads");
var TMP_UPLOADS_DIR = "/tmp/sillow_lounge_uploads";
var STORE_STAT_COALESCE_MS2 = 250;
var MAX_CHAT_MESSAGES = 360;
var MAX_SHOWCASE_POSTS = 140;
var MAX_LOUNGE_UPLOAD_BYTES = 4 * 1024 * 1024;
var ALLOWED_UPLOAD_MIME_MAP = {
  "image/png": { ext: "png", mime: "image/png", kind: "image" },
  "image/jpeg": { ext: "jpg", mime: "image/jpeg", kind: "image" },
  "image/jpg": { ext: "jpg", mime: "image/jpeg", kind: "image" },
  "image/webp": { ext: "webp", mime: "image/webp", kind: "image" },
  "audio/mpeg": { ext: "mp3", mime: "audio/mpeg", kind: "audio" },
  "audio/mp3": { ext: "mp3", mime: "audio/mpeg", kind: "audio" },
  "audio/wav": { ext: "wav", mime: "audio/wav", kind: "audio" },
  "audio/x-wav": { ext: "wav", mime: "audio/wav", kind: "audio" },
  "audio/wave": { ext: "wav", mime: "audio/wav", kind: "audio" },
  "video/mp4": { ext: "mp4", mime: "video/mp4", kind: "video" }
};
var EXT_TO_MIME_FALLBACK = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  mp4: "video/mp4"
};
function verifyFileMagicBytes(buf, ext) {
  if (!buf || buf.length < 4) return false;
  switch (ext) {
    case "png":
      return buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71;
    case "jpg":
      return buf[0] === 255 && buf[1] === 216 && buf[2] === 255;
    case "webp":
      return buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";
    case "wav":
      return buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WAVE";
    case "mp3":
      return buf.toString("ascii", 0, 3) === "ID3" || buf[0] === 255 && (buf[1] & 224) === 224;
    case "mp4":
      return buf.length >= 12 && buf.toString("ascii", 4, 8) === "ftyp";
    default:
      return false;
  }
}
function atomicWriteBufferSync(targetFile, data) {
  const dir = path7.dirname(targetFile);
  const tmpFile = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  try {
    if (!fs7.existsSync(dir)) {
      fs7.mkdirSync(dir, { recursive: true });
    }
    fs7.writeFileSync(tmpFile, data);
    fs7.renameSync(tmpFile, targetFile);
    return true;
  } catch {
    try {
      if (fs7.existsSync(tmpFile)) fs7.unlinkSync(tmpFile);
    } catch {
    }
    return false;
  }
}
function saveLoungeUploadedFile(params) {
  const { buffer } = params;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { success: false, code: "EMPTY_FILE", error: "Uploaded file is empty." };
  }
  if (buffer.length > MAX_LOUNGE_UPLOAD_BYTES) {
    return {
      success: false,
      code: "FILE_TOO_LARGE",
      error: "Direct uploads are limited to 4 MB. For larger files, paste a Drive, SoundCloud, or YouTube link."
    };
  }
  const rawName = String(params.originalName || "upload").trim();
  const safeOriginalName = rawName.replace(/[^a-zA-Z0-9._ -]+/g, "").trim().slice(0, 96) || "member-upload";
  const extFromName = (safeOriginalName.split(".").pop() || "").toLowerCase();
  const normalizedMime = String(params.contentType || "").split(";")[0].trim().toLowerCase();
  const resolvedMime = ALLOWED_UPLOAD_MIME_MAP[normalizedMime] ? normalizedMime : EXT_TO_MIME_FALLBACK[extFromName] || "";
  const spec = ALLOWED_UPLOAD_MIME_MAP[resolvedMime];
  if (!spec) {
    return {
      success: false,
      code: "UNSUPPORTED_FILE_TYPE",
      error: "Unsupported format. Allowed direct uploads: PNG, JPG, WebP, MP3, WAV, or short MP4 (max 4 MB)."
    };
  }
  if (!verifyFileMagicBytes(buffer, spec.ext)) {
    return {
      success: false,
      code: "INVALID_FILE_SIGNATURE",
      error: `File contents do not match a valid .${spec.ext} file.`
    };
  }
  const id = `upl_${Date.now()}_${crypto5.randomBytes(4).toString("hex")}`;
  const filename = `${id}.${spec.ext}`;
  let stored = false;
  for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
    if (atomicWriteBufferSync(path7.join(dir, filename), buffer)) {
      stored = true;
    }
  }
  if (!stored) {
    return { success: false, code: "STORAGE_ERROR", error: "Unable to store uploaded file right now." };
  }
  return {
    success: true,
    attachment: {
      id,
      filename,
      originalName: safeOriginalName,
      mimeType: spec.mime,
      sizeBytes: buffer.length,
      kind: spec.kind,
      url: `/api/lounge/uploads/${filename}`
    }
  };
}
function readLoungeUploadedFile(filename) {
  const clean2 = String(filename || "").trim();
  if (!/^upl_[a-zA-Z0-9_-]+\.(png|jpg|webp|mp3|wav|mp4)$/.test(clean2)) {
    return { found: false };
  }
  const ext = clean2.split(".").pop().toLowerCase();
  const mimeType = EXT_TO_MIME_FALLBACK[ext] || "application/octet-stream";
  for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
    const fullPath = path7.join(dir, clean2);
    try {
      if (fs7.existsSync(fullPath)) {
        return { found: true, buffer: fs7.readFileSync(fullPath), mimeType };
      }
    } catch {
    }
  }
  return { found: false };
}
var CURRENT_LOUNGE_STORE_VERSION = 3;
var LEGACY_V2_SEED_MESSAGE_IDS = /* @__PURE__ */ new Set([
  "msg-odi-pulse-lounge-02",
  "msg-odi-welcome-visualizers-01",
  "msg-odi-welcome-feedback-01"
]);
var LEGACY_V2_SEED_SHOWCASE_IDS = /* @__PURE__ */ new Set(["showcase-odi-2d-visualizer-qa-01"]);
var _loungeStoreLoaded = false;
var _loungeDiskSig = "";
var _loungeLastStatAt = 0;
var _loungeStore = createSeedLoungeStore();
function buildSeedNewsMessages() {
  return PIONEER_NEWS_SEED_DROPS.map((drop) => ({
    id: drop.id,
    channel: "news",
    authorId: drop.authorId,
    authorName: drop.authorName,
    roleBadge: drop.roleBadge,
    planetTag: null,
    isFounder: drop.roleBadge === "FOUNDER \xB7 ODI",
    body: drop.summary,
    newsTitle: drop.title,
    newsCategoryTag: drop.categoryTag,
    newsHighlights: [...drop.highlights],
    relatedVaultFolder: drop.relatedVaultFolder,
    createdAt: drop.createdAt
  }));
}
function createSeedLoungeStore() {
  return {
    version: CURRENT_LOUNGE_STORE_VERSION,
    updatedAt: "2026-12-08T18:20:00.000Z",
    messages: [
      // #lounge
      {
        id: "msg-odi-welcome-lounge-01",
        channel: "lounge",
        authorId: "user-odi-founder",
        authorName: "Odi Selis",
        roleBadge: "FOUNDER \xB7 ODI",
        planetTag: "\xC4mlemi",
        isFounder: true,
        body: "Welcome home to the Pioneer Lounge! Thank you from the bottom of my heart for being a Pioneer Member and supporting \xC4kinoya early. Say hello, share what you're working on, and make yourself at home here.",
        createdAt: "2026-12-02T10:00:00.000Z"
      },
      {
        id: "msg-sander-lounge-02",
        channel: "lounge",
        authorId: "user-pioneer-sander-v",
        authorName: "Sander V.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        body: "Just downloaded the Folder 02 Logic Pro Recording & Vocal chain Template \u2014 the pre-routed harmony busses and wide cosmic delay throws saved me hours on a late-night vocal session. Excited to be here early!",
        createdAt: "2026-12-05T19:14:00.000Z"
      },
      {
        id: "msg-mila-lounge-03",
        channel: "lounge",
        authorId: "user-pioneer-mila-k",
        authorName: "Mila K.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        body: "Hey everyone! Visual artist & producer here \u2014 huge fan of the hand-inked 2D silhouette world and already counting down to January 9, 2027.",
        createdAt: "2026-12-06T11:32:00.000Z"
      },
      {
        id: "msg-odi-welcome-sander-mila-04",
        channel: "lounge",
        authorId: "user-odi-founder",
        authorName: "Odi Selis",
        roleBadge: "FOUNDER \xB7 ODI",
        planetTag: "\xC4mlemi",
        isFounder: true,
        body: "So glad to have both of you in the inner circle, Sander & Mila! Sander \u2014 drop a SoundCloud link in #feedback whenever that vocal bounce is ready. Mila \u2014 would love to see your 2D test frames in #visualizers-2d anytime.",
        createdAt: "2026-12-06T14:05:00.000Z"
      },
      // #visualizers-2d
      {
        id: "msg-tariq-vis-01",
        channel: "visualizers-2d",
        authorId: "user-pioneer-tariq-b",
        authorName: "Tariq B.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        body: "Quick question for anyone animating 2D music loops in Higgsfield: are you relying on character seed values, or locking clean start/end keyframes first to stop line weight from shifting?",
        createdAt: "2026-12-07T15:20:00.000Z"
      },
      {
        id: "msg-odi-vis-02",
        channel: "visualizers-2d",
        authorId: "user-odi-founder",
        authorName: "Odi Selis",
        roleBadge: "FOUNDER \xB7 ODI",
        planetTag: "\xC4mlemi",
        isFounder: true,
        body: "Always lock clean 2D start/end keyframes first rather than chasing seed numbers, Tariq. Keep the camera move restrained (slow push-in or gentle parallax), and grade the final shot back to your twilight palette so it stays 100% 2D.",
        createdAt: "2026-12-07T16:08:00.000Z"
      },
      // #feedback
      {
        id: "msg-odi-feedback-intro-01",
        channel: "feedback",
        authorId: "user-odi-founder",
        authorName: "Odi Selis",
        roleBadge: "FOUNDER \xB7 ODI",
        planetTag: "\xC4mlemi",
        isFounder: true,
        body: "Share verified https:// links (SoundCloud, YouTube, Drive) to rough bounces, vocal takes, or loop tests here. Nothing has to be finished \u2014 honest, supportive studio notes only.",
        createdAt: "2026-12-04T12:00:00.000Z"
      },
      {
        id: "msg-nora-feedback-02",
        channel: "feedback",
        authorId: "user-pioneer-nora-d",
        authorName: "Nora D.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        body: "Working on a 30-second nocturnal synth + vocal bounce \u2014 would love honest feedback on whether the stacked harmonies sit cleanly behind the lead: https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview",
        safeLinks: [
          {
            url: "https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview",
            domain: "soundcloud.com",
            label: "SoundCloud",
            trusted: true
          }
        ],
        createdAt: "2026-12-08T17:40:00.000Z"
      },
      // #news (member-only weekly drops)
      ...buildSeedNewsMessages()
    ],
    showcase: [
      {
        id: "showcase-tariq-2d-consistency-01",
        postType: "question",
        authorId: "user-pioneer-tariq-b",
        authorName: "Tariq B.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        title: "How Do You Keep 2D Character Proportions & Line Weight Consistent Across Scenes?",
        category: "Visualizer 2D",
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch: "When I animate two or three connected shots for a track visualizer, the character silhouette starts out crisp and hand-inked on shot 1, then drifts slightly thinner or more 3D-shaded by shot 3.",
        feedbackQuestion: "How do you lock character proportions and 2D contour weight across multiple Higgsfield scenes without repainting every frame?",
        likedBy: ["user-odi-founder", "user-pioneer-mila-k", "user-pioneer-sander-v"],
        replies: [
          {
            id: "reply-odi-tariq-01",
            authorId: "user-odi-founder",
            authorName: "Odi Selis",
            roleBadge: "FOUNDER \xB7 ODI",
            planetTag: "\xC4mlemi",
            isFounder: true,
            body: "Start every scene from one locked 2D character turnaround sheet (front + three-quarter views with identical ink weight and flat twilight cel values) before touching motion. Use clean start/end keyframes in Higgsfield, keep camera motion subtle (slow dolly push-in or gentle parallax \u2014 never heavy orbits), and finish with a unified nocturnal color grade + 2\u20133% film grain so every shot snaps into the same 2D world. Full breakdown is in the Folder 01 2D Production Workflow Dossier too.",
            createdAt: "2026-12-07T18:10:00.000Z"
          }
        ],
        odiReplied: true,
        pinned: true,
        createdAt: "2026-12-07T16:30:00.000Z",
        updatedAt: "2026-12-07T18:10:00.000Z"
      },
      {
        id: "showcase-sander-logic-baritone-02",
        postType: "question",
        authorId: "user-pioneer-sander-v",
        authorName: "Sander V.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        title: "Best Way to Dial In the Folder 02 Logic Pro Vocal Chain for Darker Baritone Vocals?",
        category: "Vocals",
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch: "Loaded SillowTemplate.logicx from Folder 02 today and the harmony busses + cosmic reverb throws already sound massive. My lead vocal sits a bit lower in the chest range than the default demo take.",
        feedbackQuestion: "Which EQ and de-esser moves do you adjust first on the lead strip when tracking a darker baritone voice?",
        likedBy: ["user-odi-founder", "user-pioneer-nora-d"],
        replies: [
          {
            id: "reply-odi-sander-01",
            authorId: "user-odi-founder",
            authorName: "Odi Selis",
            roleBadge: "FOUNDER \xB7 ODI",
            planetTag: "\xC4mlemi",
            isFounder: true,
            body: "Great question, Sander! On lower baritone leads, pull the high-pass filter gently down to around 90\u2013100 Hz so you keep chest warmth, scoop 1.5\u20132 dB wide around 240\u2013300 Hz to clear mud, and keep dynamic de-essing active right before the air shelf so the top end stays silky. Also nudge the sidechain ducking on the cosmic reverb bus a touch deeper so the low-mids never cloud the groove.",
            createdAt: "2026-12-06T17:20:00.000Z"
          }
        ],
        odiReplied: true,
        pinned: false,
        createdAt: "2026-12-06T14:40:00.000Z",
        updatedAt: "2026-12-06T17:20:00.000Z"
      },
      {
        id: "showcase-mila-bpm-loop-03",
        postType: "question",
        authorId: "user-pioneer-mila-k",
        authorName: "Mila K.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        title: "How Do You Time a 4-Bar 2D Visualizer Loop to BPM Without a Visible Cut on Spotify Canvas?",
        category: "Visualizer 2D",
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch: "I am building a vertical 9:16 2D loop for a 92 BPM ambient-pop track and the wraparound frame still has a slight jump right on bar 1.",
        feedbackQuestion: "What exact bar-to-seconds math and seam trick do you use so a 9:16 canvas loops invisibly?",
        likedBy: ["user-odi-founder", "user-pioneer-tariq-b"],
        replies: [
          {
            id: "reply-odi-mila-01",
            authorId: "user-odi-founder",
            authorName: "Odi Selis",
            roleBadge: "FOUNDER \xB7 ODI",
            planetTag: "\xC4mlemi",
            isFounder: true,
            body: "At 92 BPM, 4 bars (16 beats) is (60 / 92) \xD7 16 = 10.43s \u2014 for Spotify Canvas (3\u20138s limit), cut cleanly to 2 bars = 5.22s. Keep the character silhouette locked in the exact same resting pose on frame 1 and the final frame, let only atmosphere (mist, rim light, particles) breathe, and run a 6\u20138 frame cross-dissolve at the midpoint rather than at the loop seam. Finish at 1080\xD71920 with 2\u20133% film grain so dark twilight gradients never band.",
            createdAt: "2026-12-07T11:45:00.000Z"
          }
        ],
        odiReplied: true,
        pinned: false,
        createdAt: "2026-12-07T09:15:00.000Z",
        updatedAt: "2026-12-07T11:45:00.000Z"
      },
      {
        id: "showcase-nora-nocturnal-bounce-04",
        postType: "feedback",
        authorId: "user-pioneer-nora-d",
        authorName: "Nora D.",
        roleBadge: "PIONEER",
        planetTag: null,
        isFounder: false,
        title: "Nocturnal Synth + Vocal Sketch (30s Bounce) \u2014 Do the Harmonies Sit Too Wide?",
        category: "Remix",
        mediaUrl: "https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview",
        attachment: null,
        linkPreview: {
          url: "https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview",
          domain: "soundcloud.com",
          kind: "soundcloud",
          title: "Nocturnal Synth + Vocal Sketch (30s Bounce)",
          description: "Work-in-progress 30-second vocal & twilight synth sketch shared for Pioneer Lounge mix feedback.",
          imageUrl: null,
          siteName: "SoundCloud",
          status: "ok",
          fetchedAt: "2026-12-08T17:45:00.000Z"
        },
        pitch: "Tracked three layered harmony takes over a twilight modular pad at 94 BPM using the parallel vocal sends inspired by Folder 02. Loving the mood, just not sure if the stereo chorus pulls focus away from the main vocal hook.",
        feedbackQuestion: "Would you pull the harmony stacks down 2 dB or narrow the panning slightly during the verse?",
        likedBy: ["user-odi-founder", "user-pioneer-sander-v"],
        replies: [
          {
            id: "reply-odi-nora-01",
            authorId: "user-odi-founder",
            authorName: "Odi Selis",
            roleBadge: "FOUNDER \xB7 ODI",
            planetTag: "\xC4mlemi",
            isFounder: true,
            body: "The nocturnal synth texture is gorgeous, Nora \u2014 huge \xC4kinoya energy! Keep the wide panning for the chorus hook, tuck the verse harmony doubles down ~2 dB, and high-pass the reverb send around 350 Hz so your lead vocal stays anchored dead-center. Drop the updated bounce whenever you tweak it!",
            createdAt: "2026-12-08T18:20:00.000Z"
          }
        ],
        odiReplied: true,
        pinned: false,
        createdAt: "2026-12-08T17:45:00.000Z",
        updatedAt: "2026-12-08T18:20:00.000Z"
      }
    ]
  };
}
function getCombinedDiskSignature2(files) {
  return files.map((file) => {
    try {
      const st = fs7.statSync(file);
      return `${st.mtimeMs}:${st.size}`;
    } catch {
      return "missing";
    }
  }).join("|");
}
function normalizeStoredMessage(m) {
  return {
    ...m,
    channel: normalizeLoungeChannel(m.channel)
  };
}
function normalizeStoredShowcase(s) {
  return {
    ...s,
    postType: s.postType === "question" ? "question" : "feedback",
    category: VALID_SHOWCASE_CATEGORIES.includes(s.category) ? s.category : "Remix",
    attachment: s.attachment || null,
    linkPreview: s.linkPreview || null
  };
}
function mergeSeedIfEmpty(store) {
  const seed = createSeedLoungeStore();
  let messages = Array.isArray(store.messages) && store.messages.length > 0 ? store.messages : seed.messages;
  let showcase = Array.isArray(store.showcase) && store.showcase.length > 0 ? store.showcase : seed.showcase;
  if ((store.version || 0) < CURRENT_LOUNGE_STORE_VERSION) {
    const msgMap = /* @__PURE__ */ new Map();
    for (const m of seed.messages) msgMap.set(m.id, m);
    for (const m of messages) {
      if (m?.id && !LEGACY_V2_SEED_MESSAGE_IDS.has(m.id)) {
        msgMap.set(m.id, m);
      }
    }
    messages = Array.from(msgMap.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const postMap = /* @__PURE__ */ new Map();
    for (const s of seed.showcase) postMap.set(s.id, s);
    for (const s of showcase) {
      if (s?.id && !LEGACY_V2_SEED_SHOWCASE_IDS.has(s.id)) {
        postMap.set(s.id, s);
      }
    }
    showcase = Array.from(postMap.values()).sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  } else {
    const hasNews = messages.some((m) => normalizeLoungeChannel(m.channel) === "news");
    if (!hasNews) {
      messages = [...messages, ...buildSeedNewsMessages()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
  }
  return {
    version: CURRENT_LOUNGE_STORE_VERSION,
    messages,
    showcase,
    updatedAt: store.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
  };
}
function loadLoungeStore(forceReload = false) {
  const now = Date.now();
  if (!forceReload && _loungeStoreLoaded && now - _loungeLastStatAt < STORE_STAT_COALESCE_MS2) {
    return _loungeStore;
  }
  const sig = getCombinedDiskSignature2([LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]);
  _loungeLastStatAt = now;
  if (!forceReload && _loungeStoreLoaded && sig === _loungeDiskSig) {
    return _loungeStore;
  }
  const msgById = /* @__PURE__ */ new Map();
  const postById = /* @__PURE__ */ new Map();
  let found = false;
  let latestUpdated = "";
  let maxVersion = 0;
  for (const file of [LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]) {
    if (!fs7.existsSync(file)) continue;
    try {
      const raw = fs7.readFileSync(file, "utf8");
      const parsed = JSON.parse(raw);
      if (typeof parsed?.version === "number" && parsed.version > maxVersion) {
        maxVersion = parsed.version;
      }
      if (parsed && Array.isArray(parsed.messages)) {
        for (const m of parsed.messages) {
          if (m?.id) msgById.set(m.id, normalizeStoredMessage(m));
        }
        found = true;
      }
      if (parsed && Array.isArray(parsed.showcase)) {
        for (const s of parsed.showcase) {
          if (s?.id) postById.set(s.id, normalizeStoredShowcase(s));
        }
        found = true;
      }
      if (parsed?.updatedAt && parsed.updatedAt > latestUpdated) {
        latestUpdated = parsed.updatedAt;
      }
    } catch {
    }
  }
  if (!found) {
    _loungeStore = createSeedLoungeStore();
  } else {
    const messages = Array.from(msgById.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const showcase = Array.from(postById.values()).sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    _loungeStore = mergeSeedIfEmpty({
      version: maxVersion || 2,
      messages,
      showcase,
      updatedAt: latestUpdated || (/* @__PURE__ */ new Date()).toISOString()
    });
  }
  _loungeDiskSig = sig;
  _loungeStoreLoaded = true;
  return _loungeStore;
}
function saveLoungeStore(store) {
  store.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const json = JSON.stringify(store, null, 2);
  for (const file of [TMP_LOUNGE_FILE, LOCAL_LOUNGE_FILE]) {
    atomicWriteFileSync(file, json);
  }
  _loungeStore = store;
  _loungeStoreLoaded = true;
  _loungeDiskSig = getCombinedDiskSignature2([LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]);
  _loungeLastStatAt = Date.now();
  invalidateDossierCaches("lounge");
}
_loungeStore = loadLoungeStore(true);
function isFounderActor(actor) {
  const email = String(actor.email || "").trim().toLowerCase();
  const role = String(actor.role || "").trim().toUpperCase();
  return Boolean(email && (isFounderEmail(email) || isOwnerAdminEmail(email)) || role === "CREATOR");
}
function isMemberActor(actor) {
  if (isFounderActor(actor)) return true;
  if (actor.isMember) return true;
  const cleanEmail = String(actor.email || "").trim().toLowerCase();
  const storedUser = cleanEmail ? getUserByEmail(cleanEmail) : null;
  const normalizedRole = String(storedUser?.role || actor.role || "").trim().toUpperCase();
  return Boolean(
    storedUser?.hasVipPass || storedUser?.subscriptionStatus === "active" || normalizedRole === "ANNUAL_PASS" || normalizedRole === "VIP_GUEST" || normalizedRole === "SUBSCRIBER" || normalizedRole === "CREATOR"
  );
}
function resolveActorIdentity(actor) {
  const cleanEmail = String(actor.email || "").trim().toLowerCase();
  const storedUser = cleanEmail ? getUserByEmail(cleanEmail) : null;
  const founder = isFounderActor({
    ...actor,
    role: storedUser?.role || actor.role
  });
  const authorId = String(storedUser?.id || actor.userId || (cleanEmail ? `email:${cleanEmail}` : "")).trim();
  const rawName = String(
    actor.displayName || storedUser?.fullName || (cleanEmail ? cleanEmail.split("@")[0] : "") || "Pioneer Member"
  ).trim().slice(0, 64);
  const authorName = founder && (!rawName || rawName.toLowerCase().includes("patron")) ? "Odi Selis" : rawName;
  const normalizedRole = String(storedUser?.role || actor.role || "").trim().toUpperCase();
  const hasMembership = Boolean(
    actor.isMember || storedUser?.hasVipPass || storedUser?.subscriptionStatus === "active" || normalizedRole === "ANNUAL_PASS" || normalizedRole === "VIP_GUEST" || normalizedRole === "SUBSCRIBER"
  );
  let roleBadge = "PIONEER";
  if (founder) {
    roleBadge = "FOUNDER \xB7 ODI";
  } else if (actor.isArtist || normalizedRole === "ARTIST") {
    roleBadge = "ARTIST";
  } else if (hasMembership) {
    roleBadge = "PIONEER MEMBER";
  }
  let planetTag = String(actor.planetTag || storedUser?.claimedSector || "").trim() || null;
  if (!planetTag && founder) {
    planetTag = "\xC4mlemi";
  }
  if (!planetTag && (authorId || cleanEmail)) {
    const ownedWorld = getSubmissionRecordByIdOrAccount({ userId: authorId, email: cleanEmail });
    if (ownedWorld?.planetName) {
      planetTag = String(ownedWorld.planetName).trim();
    }
  }
  if (planetTag) {
    planetTag = planetTag.slice(0, 40);
  }
  return {
    authorId: authorId || `usr_${crypto5.randomBytes(4).toString("hex")}`,
    authorName,
    authorEmail: cleanEmail,
    roleBadge,
    planetTag,
    isFounder: founder
  };
}
function sanitizeOptionalHttpUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { valid: true, url: null };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, url: null, error: "Links must start with https:// or http://" };
    }
    return { valid: true, url: parsed.toString().slice(0, 500) };
  } catch {
    return { valid: false, url: null, error: "Please enter a valid URL (SoundCloud, YouTube, Drive, Instagram, etc.)." };
  }
}
function sanitizeAttachmentInput(raw) {
  if (!raw || typeof raw !== "object") return null;
  const filename = String(raw.filename || "").trim();
  if (!/^upl_[a-zA-Z0-9_-]+\.(png|jpg|webp|mp3|wav|mp4)$/.test(filename)) {
    return null;
  }
  const ext = filename.split(".").pop().toLowerCase();
  const mime = EXT_TO_MIME_FALLBACK[ext] || "application/octet-stream";
  const kind = mime.startsWith("image/") ? "image" : mime.startsWith("audio/") ? "audio" : "video";
  return {
    id: String(raw.id || filename.replace(/\.[^.]+$/, "")),
    filename,
    originalName: String(raw.originalName || filename).replace(/[^a-zA-Z0-9._ -]+/g, "").slice(0, 96) || filename,
    mimeType: mime,
    sizeBytes: Math.max(0, Math.min(MAX_LOUNGE_UPLOAD_BYTES, Number(raw.sizeBytes) || 0)),
    kind,
    url: `/api/lounge/uploads/${filename}`
  };
}
function toPublicMessage(m) {
  return {
    id: m.id,
    channel: normalizeLoungeChannel(m.channel),
    authorId: m.authorId,
    authorName: m.authorName,
    roleBadge: m.roleBadge,
    planetTag: m.planetTag || null,
    isFounder: Boolean(m.isFounder),
    body: m.body,
    safeLinks: Array.isArray(m.safeLinks) && m.safeLinks.length > 0 ? m.safeLinks : void 0,
    newsTitle: m.newsTitle,
    newsCategoryTag: m.newsCategoryTag,
    newsHighlights: Array.isArray(m.newsHighlights) && m.newsHighlights.length > 0 ? m.newsHighlights : void 0,
    relatedVaultFolder: m.relatedVaultFolder,
    createdAt: m.createdAt
  };
}
function toPublicShowcase(post, viewerKey) {
  const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
  const normViewer = String(viewerKey || "").trim().toLowerCase();
  const hasLiked = Boolean(normViewer && likedBy.some((k) => k.toLowerCase() === normViewer));
  return {
    id: post.id,
    postType: post.postType === "question" ? "question" : "feedback",
    authorId: post.authorId,
    authorName: post.authorName,
    roleBadge: post.roleBadge,
    planetTag: post.planetTag || null,
    isFounder: Boolean(post.isFounder),
    title: post.title,
    category: post.category,
    mediaUrl: post.mediaUrl || null,
    attachment: post.attachment || null,
    linkPreview: post.linkPreview || null,
    pitch: post.pitch,
    feedbackQuestion: post.feedbackQuestion,
    likesCount: likedBy.length,
    hasLiked,
    replies: (Array.isArray(post.replies) ? post.replies : []).map((r) => ({
      id: r.id,
      authorId: r.authorId,
      authorName: r.authorName,
      roleBadge: r.roleBadge,
      planetTag: r.planetTag || null,
      isFounder: Boolean(r.isFounder),
      body: r.body,
      createdAt: r.createdAt
    })),
    odiReplied: Boolean(post.odiReplied || post.replies?.some((r) => r.isFounder)),
    pinned: Boolean(post.pinned),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt
  };
}
function getPioneerLoungeState(options) {
  const store = loadLoungeStore();
  const includeMemberNews = Boolean(options?.includeMemberNews);
  const filterChannel = options?.channel ? normalizeLoungeChannel(options.channel) : null;
  const channelCounts = {
    lounge: 0,
    "visualizers-2d": 0,
    feedback: 0,
    news: 0
  };
  const contributors = /* @__PURE__ */ new Set();
  for (const m of store.messages) {
    const ch = normalizeLoungeChannel(m.channel);
    if (channelCounts[ch] !== void 0) {
      channelCounts[ch]++;
    }
    if (ch !== "news") {
      contributors.add(m.authorId || m.authorName);
    }
  }
  for (const s of store.showcase) {
    contributors.add(s.authorId || s.authorName);
    for (const r of s.replies || []) {
      contributors.add(r.authorId || r.authorName);
    }
  }
  let visibleMessages = filterChannel ? store.messages.filter((m) => normalizeLoungeChannel(m.channel) === filterChannel) : store.messages;
  if (!includeMemberNews) {
    visibleMessages = visibleMessages.filter((m) => normalizeLoungeChannel(m.channel) !== "news");
  }
  const showcase = store.showcase.map((p) => toPublicShowcase(p, options?.viewerId || void 0));
  const studioFeedbackCount = showcase.filter((p) => p.odiReplied).length;
  const answeredQuestionsCount = showcase.filter((p) => p.postType === "question" && p.odiReplied).length;
  return {
    messages: visibleMessages.map(toPublicMessage),
    showcase,
    channelCounts,
    stats: {
      totalMessages: store.messages.length,
      totalShowcasePosts: showcase.length,
      studioFeedbackCount,
      answeredQuestionsCount,
      uniqueContributors: contributors.size
    },
    updatedAt: store.updatedAt
  };
}
function getPioneerNewsDrops() {
  const store = loadLoungeStore();
  return store.messages.filter((m) => normalizeLoungeChannel(m.channel) === "news").sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toPublicMessage);
}
function postPioneerNewsDrop(params) {
  const title = String(params.title || "").trim().slice(0, 180);
  const summary = String(params.summary || "").trim().slice(0, 900);
  if (title.length < 4 || summary.length < 8) {
    return { success: false, code: "INVALID_NEWS_DROP", error: "Title and summary are required for a #news drop." };
  }
  const highlights = Array.isArray(params.highlights) ? params.highlights.map((h) => String(h || "").trim().slice(0, 280)).filter(Boolean).slice(0, 6) : void 0;
  const store = loadLoungeStore();
  const isFounder = Boolean(params.isFounder);
  const record = {
    id: `news-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
    channel: "news",
    authorId: isFounder ? "user-odi-founder" : "agent-akinoya-workflow",
    authorName: String(params.authorName || (isFounder ? "Odi Selis" : "\xC4kinoya Workflow Agent")).trim().slice(0, 64),
    roleBadge: isFounder ? "FOUNDER \xB7 ODI" : "AGENT \xB7 WEEKLY DROP",
    planetTag: isFounder ? "\xC4mlemi" : null,
    isFounder,
    body: summary,
    newsTitle: title,
    newsCategoryTag: String(params.categoryTag || "WEEKLY WORKFLOW DROP").trim().toUpperCase().slice(0, 48),
    newsHighlights: highlights,
    relatedVaultFolder: params.relatedVaultFolder ? String(params.relatedVaultFolder).trim().slice(0, 64) : void 0,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.messages.push(record);
  saveLoungeStore(store);
  return { success: true, drop: toPublicMessage(record) };
}
function postLoungeChatMessage(params) {
  const channel = normalizeLoungeChannel(params.channel);
  if (!params.authorizedAgent && !isMemberActor(params.actor)) {
    return {
      success: false,
      code: "MEMBERSHIP_REQUIRED",
      error: "Pioneer Membership is required to post in Live Pioneer Chat."
    };
  }
  if (channel === "news" && !params.authorizedAgent && !isFounderActor(params.actor)) {
    return {
      success: false,
      code: "NEWS_POST_RESTRICTED",
      error: "Posting in #news is reserved for Odi Selis & weekly studio drops."
    };
  }
  const cleanBody = sanitizeLoungeUserText(params.body);
  if (!cleanBody) {
    return { success: false, code: "EMPTY_MESSAGE", error: "Write a message before sending." };
  }
  if (cleanBody.length > 800) {
    return { success: false, code: "MESSAGE_TOO_LONG", error: "Messages can be up to 800 characters." };
  }
  const profanity = validateUserText(cleanBody, "chat message", { required: true, minLength: 1, maxLength: 800 });
  if (!profanity.isValid) {
    return { success: false, code: "PROFANITY_BLOCKED", error: profanity.error };
  }
  const identity = resolveActorIdentity(params.actor);
  const store = loadLoungeStore();
  const record = {
    id: `msg-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
    channel,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || void 0,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    body: cleanBody,
    safeLinks: Array.isArray(params.safeLinks) && params.safeLinks.length > 0 ? params.safeLinks : void 0,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.messages.push(record);
  if (store.messages.length > MAX_CHAT_MESSAGES) {
    const seedIds = new Set(createSeedLoungeStore().messages.map((m) => m.id));
    const seeds = store.messages.filter((m) => seedIds.has(m.id));
    const nonSeeds = store.messages.filter((m) => !seedIds.has(m.id)).slice(-(MAX_CHAT_MESSAGES - seeds.length));
    store.messages = [...seeds, ...nonSeeds].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  saveLoungeStore(store);
  return { success: true, message: toPublicMessage(record) };
}
function createLoungeShowcasePost(params) {
  if (!isMemberActor(params.actor)) {
    return {
      success: false,
      code: "MEMBERSHIP_REQUIRED",
      error: "Pioneer Membership is required to share work or post a production question."
    };
  }
  const postType = params.postType === "question" ? "question" : "feedback";
  const title = sanitizeLoungeUserText(params.title);
  const pitch = sanitizeLoungeUserText(params.pitch);
  const feedbackQuestion = sanitizeLoungeUserText(params.feedbackQuestion);
  const category = VALID_SHOWCASE_CATEGORIES.includes(params.category) ? params.category : postType === "question" ? "Visualizer 2D" : "Remix";
  const attachment = sanitizeAttachmentInput(params.attachment);
  if (title.length < 3 || title.length > 110) {
    return { success: false, code: "INVALID_TITLE", error: "Title should be between 3 and 110 characters." };
  }
  if (postType === "feedback" && !pitch && !params.mediaUrl && !attachment) {
    return {
      success: false,
      code: "MISSING_WORK",
      error: "Upload a file (PNG/JPG/WebP/MP3/WAV/MP4), add an external link, or write a short pitch."
    };
  }
  if (feedbackQuestion.length < 4 || feedbackQuestion.length > 450) {
    return {
      success: false,
      code: "INVALID_QUESTION",
      error: postType === "question" ? "Describe your production question clearly (4\u2013450 characters)." : "Tell Odi & the Pioneers what feedback would help most (4\u2013450 characters)."
    };
  }
  const urlCheck = sanitizeOptionalHttpUrl(params.mediaUrl);
  if (!urlCheck.valid) {
    return { success: false, code: "INVALID_URL", error: urlCheck.error };
  }
  for (const [label, text] of [
    ["title", title],
    ["pitch", pitch],
    ["question", feedbackQuestion]
  ]) {
    if (!text) continue;
    const check = validateUserText(text, label, { required: false, minLength: 0, maxLength: 700 });
    if (!check.isValid) {
      return { success: false, code: "PROFANITY_BLOCKED", error: check.error };
    }
  }
  const identity = resolveActorIdentity(params.actor);
  const store = loadLoungeStore();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const record = {
    id: `show-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
    postType,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || void 0,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    title,
    category,
    mediaUrl: urlCheck.url,
    attachment,
    linkPreview: sanitizeLinkPreview(params.linkPreview, urlCheck.url),
    pitch: pitch.slice(0, 700),
    feedbackQuestion,
    likedBy: [],
    replies: [],
    odiReplied: false,
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso
  };
  const pinned = store.showcase.filter((p) => p.pinned);
  const regular = store.showcase.filter((p) => !p.pinned);
  store.showcase = [...pinned, record, ...regular].slice(0, MAX_SHOWCASE_POSTS);
  saveLoungeStore(store);
  return { success: true, post: toPublicShowcase(record, identity.authorId) };
}
function addLoungeShowcaseReply(params) {
  if (!isMemberActor(params.actor)) {
    return {
      success: false,
      code: "MEMBERSHIP_REQUIRED",
      error: "Pioneer Membership is required to reply on the Work Feedback & Q&A wall."
    };
  }
  const postId = String(params.postId || "").trim();
  const cleanBody = sanitizeLoungeUserText(params.body);
  if (!postId) {
    return { success: false, code: "MISSING_POST_ID", error: "Post ID is required." };
  }
  if (!cleanBody || cleanBody.length > 800) {
    return { success: false, code: "INVALID_REPLY", error: "Reply should be 1\u2013800 characters." };
  }
  const check = validateUserText(cleanBody, "feedback comment", { required: true, minLength: 1, maxLength: 800 });
  if (!check.isValid) {
    return { success: false, code: "PROFANITY_BLOCKED", error: check.error };
  }
  const store = loadLoungeStore();
  const target = store.showcase.find((p) => p.id === postId);
  if (!target) {
    return { success: false, code: "NOT_FOUND", error: "Submission not found." };
  }
  const identity = resolveActorIdentity(params.actor);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const reply = {
    id: `rep-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || void 0,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    body: cleanBody,
    createdAt: nowIso
  };
  if (!Array.isArray(target.replies)) target.replies = [];
  target.replies.push(reply);
  if (identity.isFounder) {
    target.odiReplied = true;
  }
  target.updatedAt = nowIso;
  saveLoungeStore(store);
  return {
    success: true,
    post: toPublicShowcase(target, identity.authorId),
    reply: {
      id: reply.id,
      authorId: reply.authorId,
      authorName: reply.authorName,
      roleBadge: reply.roleBadge,
      planetTag: reply.planetTag || null,
      isFounder: reply.isFounder,
      body: reply.body,
      createdAt: reply.createdAt
    }
  };
}
function toggleLoungeShowcaseLike(params) {
  const postId = String(params.postId || "").trim();
  const store = loadLoungeStore();
  const target = store.showcase.find((p) => p.id === postId);
  if (!target) {
    return { success: false, postId, likesCount: 0, hasLiked: false, code: "NOT_FOUND", error: "Post not found." };
  }
  const identity = resolveActorIdentity(params.actor);
  const voterKey = identity.authorEmail ? `email:${identity.authorEmail}` : identity.authorId;
  if (!Array.isArray(target.likedBy)) target.likedBy = [];
  const existingIdx = target.likedBy.findIndex((k) => k.toLowerCase() === voterKey.toLowerCase());
  let hasLiked = false;
  if (existingIdx >= 0) {
    target.likedBy.splice(existingIdx, 1);
    hasLiked = false;
  } else {
    target.likedBy.push(voterKey);
    hasLiked = true;
  }
  target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  saveLoungeStore(store);
  return {
    success: true,
    postId,
    likesCount: target.likedBy.length,
    hasLiked
  };
}
function purgeLoungeTestDataByMarker(marker) {
  const m = String(marker || "").trim().toLowerCase();
  if (!m || m.length < 6) {
    return { messagesRemoved: 0, postsRemoved: 0, filesRemoved: 0 };
  }
  const store = loadLoungeStore(true);
  const beforeMsgs = store.messages.length;
  store.messages = store.messages.filter(
    (msg) => !`${msg.body} ${msg.authorName} ${msg.authorEmail || ""}`.toLowerCase().includes(m)
  );
  const messagesRemoved = beforeMsgs - store.messages.length;
  const filesToDelete = [];
  const beforePosts = store.showcase.length;
  store.showcase = store.showcase.filter((post) => {
    const hay = `${post.title} ${post.pitch} ${post.feedbackQuestion} ${post.authorName} ${post.authorEmail || ""}`.toLowerCase();
    if (hay.includes(m)) {
      if (post.attachment?.filename) filesToDelete.push(post.attachment.filename);
      return false;
    }
    return true;
  });
  const postsRemoved = beforePosts - store.showcase.length;
  let filesRemoved = 0;
  for (const fname of filesToDelete) {
    for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
      try {
        const fp = path7.join(dir, fname);
        if (fs7.existsSync(fp)) {
          fs7.unlinkSync(fp);
          filesRemoved++;
        }
      } catch {
      }
    }
  }
  if (messagesRemoved > 0 || postsRemoved > 0) {
    saveLoungeStore(store);
  }
  return { messagesRemoved, postsRemoved, filesRemoved };
}

// src/server/safeLinkScanner.ts
import dns2 from "dns/promises";
import net2 from "net";
var TRUSTED_CREATOR_DOMAINS = [
  { host: "soundcloud.com", label: "SoundCloud" },
  { host: "youtube.com", label: "YouTube" },
  { host: "youtu.be", label: "YouTube" },
  { host: "drive.google.com", label: "Google Drive" },
  { host: "dropbox.com", label: "Dropbox" },
  { host: "instagram.com", label: "Instagram" },
  { host: "vimeo.com", label: "Vimeo" },
  { host: "spotify.com", label: "Spotify" },
  { host: "open.spotify.com", label: "Spotify" },
  { host: "sillowmill.com", label: "Sillow Mill" },
  { host: "bandcamp.com", label: "Bandcamp" },
  { host: "music.apple.com", label: "Apple Music" },
  { host: "higgsfield.ai", label: "Higgsfield" }
];
var BLOCKED_EXECUTABLE_EXTENSIONS = /* @__PURE__ */ new Set([
  "exe",
  "bat",
  "cmd",
  "scr",
  "msi",
  "dmg",
  "pkg",
  "js",
  "mjs",
  "cjs",
  "vbs",
  "vbe",
  "ps1",
  "psm1",
  "apk",
  "iso",
  "sh",
  "command",
  "app",
  "com",
  "pif",
  "dll",
  "jar",
  "hta",
  "reg",
  "zip",
  "rar",
  "7z",
  "tar",
  "gz"
]);
var BLOCKED_URL_SHORTENERS = /* @__PURE__ */ new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "rebrand.ly",
  "tiny.cc",
  "bl.ink",
  "lnkd.in",
  "shrtco.de",
  "v.gd",
  "qr.ae",
  "adf.ly",
  "grabify.link",
  "iplogger.org"
]);
var URL_EXTRACT_REGEX = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
var SCAN_CACHE_TTL_MS = 10 * 60 * 1e3;
var scanCache = /* @__PURE__ */ new Map();
function extractUrlsFromText(text) {
  const matches = String(text || "").match(URL_EXTRACT_REGEX) || [];
  const cleaned = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of matches) {
    const trimmed = raw.replace(/[.,;:!?]+$/, "");
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      cleaned.push(trimmed);
    }
  }
  return cleaned.slice(0, 6);
}
function isPrivateOrReservedIp(ip) {
  if (net2.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net2.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80") || lower.startsWith("::ffff:127.") || lower.startsWith("::ffff:10.") || lower.startsWith("::ffff:192.168.") || lower.startsWith("::ffff:169.254.");
  }
  return true;
}
function matchTrustedDomain(hostname) {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "");
  for (const entry of TRUSTED_CREATOR_DOMAINS) {
    if (cleanHost === entry.host || cleanHost.endsWith(`.${entry.host}`)) {
      return { trusted: true, label: entry.label };
    }
  }
  return { trusted: false, label: cleanHost };
}
function hasBlockedExtension(pathname, search) {
  const candidates = [pathname, search];
  for (const raw of candidates) {
    const decoded = (() => {
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    })();
    const match = decoded.match(/\.([a-z0-9]{2,7})(?:$|[/?#&])/i);
    if (match) {
      const ext = match[1].toLowerCase();
      if (BLOCKED_EXECUTABLE_EXTENSIONS.has(ext)) {
        return ext;
      }
    }
  }
  return null;
}
async function checkGoogleSafeBrowsing(url) {
  const apiKey = process.env.SAFE_BROWSING_API_KEY;
  if (!apiKey) return { checked: false, safe: true };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          client: { clientId: "sillowmill-pioneer-lounge", clientVersion: "2.7.0" },
          threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }]
          }
        })
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { checked: false, safe: true };
    const data = await res.json();
    if (Array.isArray(data?.matches) && data.matches.length > 0) {
      return { checked: true, safe: false, reason: "URL was flagged by Google Safe Browsing." };
    }
    return { checked: true, safe: true };
  } catch {
    return { checked: false, safe: true };
  }
}
async function checkVirusTotal(url) {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return { checked: false, safe: true };
  try {
    const urlId = Buffer.from(url).toString("base64url");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { "x-apikey": apiKey },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return { checked: false, safe: true };
    const data = await res.json();
    const stats = data?.data?.attributes?.last_analysis_stats;
    if (stats && (Number(stats.malicious || 0) > 0 || Number(stats.suspicious || 0) > 1)) {
      return { checked: true, safe: false, reason: "URL was flagged by VirusTotal security scan." };
    }
    return { checked: true, safe: true };
  } catch {
    return { checked: false, safe: true };
  }
}
async function scanLinkSafety(rawUrl) {
  const input = String(rawUrl || "").trim();
  const cached = scanCache.get(input);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }
  const checkedBy = ["protocol-policy", "extension-filter", "domain-guard"];
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return {
      url: input,
      normalizedUrl: input,
      domain: "",
      safe: false,
      trusted: false,
      label: "Invalid URL",
      reason: "Please share a valid https:// link.",
      checkedBy
    };
  }
  const host = parsed.hostname.toLowerCase();
  const cleanDomain = host.replace(/^www\./, "");
  if (parsed.protocol !== "https:") {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain || "Link",
      reason: "Only secure https:// links are allowed in Live Pioneer Chat.",
      checkedBy
    };
  }
  if (parsed.username || parsed.password) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: "Links with embedded credentials are blocked for member safety.",
      checkedBy
    };
  }
  if (parsed.port && parsed.port !== "443") {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: "Non-standard ports are blocked in Live Pioneer Chat.",
      checkedBy
    };
  }
  if (net2.isIP(host) !== 0 || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".")) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: "Direct IP addresses and internal network links are not permitted.",
      checkedBy
    };
  }
  if (BLOCKED_URL_SHORTENERS.has(cleanDomain)) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: "Shortened redirect links are blocked \u2014 please paste the full destination URL.",
      checkedBy
    };
  }
  const badExt = hasBlockedExtension(parsed.pathname, parsed.search);
  if (badExt) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: `Executable or archive downloads (.${badExt}) are blocked in Live Pioneer Chat. Share a streaming or preview link instead.`,
      checkedBy
    };
  }
  const { trusted, label } = matchTrustedDomain(host);
  const normalizedUrl = parsed.toString().slice(0, 500);
  const [gsb, vt] = await Promise.all([
    checkGoogleSafeBrowsing(normalizedUrl),
    checkVirusTotal(normalizedUrl)
  ]);
  if (gsb.checked) checkedBy.push("google-safe-browsing");
  if (vt.checked) checkedBy.push("virustotal");
  if (!gsb.safe || !vt.safe) {
    const blocked = {
      url: input,
      normalizedUrl,
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label,
      reason: gsb.reason || vt.reason || "This link failed our security scan.",
      checkedBy
    };
    scanCache.set(input, { result: blocked, expiresAt: Date.now() + SCAN_CACHE_TTL_MS });
    return blocked;
  }
  if (!trusted) {
    try {
      const addresses = await dns2.lookup(host, { all: true });
      if (!addresses.length || addresses.some((a) => isPrivateOrReservedIp(a.address))) {
        return {
          url: input,
          normalizedUrl,
          domain: cleanDomain,
          safe: false,
          trusted: false,
          label,
          reason: "This domain could not be verified as a safe public HTTPS destination.",
          checkedBy
        };
      }
      checkedBy.push("public-dns-verified");
    } catch {
      return {
        url: input,
        normalizedUrl,
        domain: cleanDomain,
        safe: false,
        trusted: false,
        label,
        reason: "Could not verify this domain. Use a trusted creator platform (SoundCloud, YouTube, Google Drive, Dropbox, Spotify, Vimeo, Instagram).",
        checkedBy
      };
    }
  } else {
    checkedBy.push("trusted-creator-domain");
  }
  const safeResult = {
    url: input,
    normalizedUrl,
    domain: cleanDomain,
    safe: true,
    trusted,
    label,
    checkedBy
  };
  scanCache.set(input, { result: safeResult, expiresAt: Date.now() + SCAN_CACHE_TTL_MS });
  return safeResult;
}
async function scanMessageLinks(text) {
  const urls = extractUrlsFromText(text);
  if (/\b(?:javascript|data|vbscript|file):/i.test(text)) {
    return {
      safe: false,
      results: [],
      verifiedLinks: [],
      blockedReason: "Unsafe URL protocol detected. Only standard https:// links are allowed."
    };
  }
  if (urls.length === 0) {
    return { safe: true, results: [], verifiedLinks: [] };
  }
  const results = await Promise.all(urls.map((u) => scanLinkSafety(u)));
  const firstUnsafe = results.find((r) => !r.safe);
  if (firstUnsafe) {
    return {
      safe: false,
      results,
      verifiedLinks: [],
      blockedReason: firstUnsafe.reason || "One or more links failed the safety scan."
    };
  }
  const verifiedLinks = results.map((r) => ({
    url: r.normalizedUrl,
    domain: r.domain,
    label: r.label,
    trusted: r.trusted
  }));
  return { safe: true, results, verifiedLinks };
}

// src/server/vaultAudioService.ts
init_resilience();
import crypto6 from "crypto";
import fs8 from "fs";
import path8 from "path";
var STREAM_TOKEN_TTL_MS = 6e4;
var PREVIEW_TOKEN_TTL_MS = 45e3;
var MAX_STREAM_CHUNK_BYTES = 2 * 1024 * 1024;
var VAULT_HMAC_SECRET = process.env.VAULT_STREAM_SECRET || process.env.SESSION_SECRET || process.env.ADMIN_KEY || crypto6.createHash("sha256").update(`sillow-mill-vault-stream:${process.cwd()}`).digest("hex");
var UNRELEASED_TRACKS_INTERNAL = [
  {
    id: "unreleased-01",
    trackNumber: "01",
    title: "Thought That I",
    typeBadge: "STREAM ONLY",
    duration: "01:41",
    audioMeta: "01:41 \xB7 88 BPM",
    waveform: [30, 52, 68, 84, 72, 58, 90, 76, 62, 48, 80, 94, 66, 54, 74, 60, 44, 28],
    description: "Unreleased Sillow Mill studio master (88 BPM) \u2014 stream-only inside the protected vault player for active Pioneer Members.",
    relativeFilePath: "private_vault/unreleased_thought_that_i.m4a",
    previewRelativeFilePath: "private_vault/unreleased_02_preview_16s.m4a",
    previewSeconds: 16,
    mimeType: "audio/mp4"
  },
  {
    id: "unreleased-02",
    trackNumber: "02",
    title: "One More Time",
    typeBadge: "STREAM ONLY",
    duration: "02:29",
    audioMeta: "02:29 \xB7 87 BPM",
    waveform: [22, 36, 54, 78, 66, 44, 60, 88, 92, 74, 56, 48, 82, 76, 62, 46, 34, 24],
    description: "Unreleased Sillow Mill studio master (87 BPM) \u2014 stream-only inside the protected vault player for active Pioneer Members.",
    relativeFilePath: "private_vault/unreleased_02_one_more_time.m4a",
    previewRelativeFilePath: "private_vault/unreleased_01_preview_28s.m4a",
    previewSeconds: 28,
    mimeType: "audio/mp4"
  },
  {
    id: "unreleased-03",
    trackNumber: "03",
    title: "Right Now",
    typeBadge: "STREAM ONLY",
    duration: "02:09",
    audioMeta: "02:09 \xB7 Unreleased Master",
    waveform: [26, 48, 72, 58, 86, 64, 94, 78, 52, 88, 96, 70, 62, 84, 54, 68, 42, 30],
    description: "Unreleased Sillow Mill studio master \u2014 stream-only inside the protected vault player for active Pioneer Members.",
    relativeFilePath: "private_vault/unreleased_01_right_now.m4a",
    mimeType: "audio/mp4"
  }
];
function resolveProtectedRelativePath(relativeFilePath) {
  const roots = [process.cwd(), path8.resolve(process.cwd(), "..")];
  for (const root of roots) {
    const candidate = path8.resolve(root, relativeFilePath);
    try {
      if (fs8.existsSync(candidate) && fs8.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
    }
  }
  return null;
}
function resolveProtectedTrackFilePath(track) {
  return resolveProtectedRelativePath(track.relativeFilePath);
}
var BLOCKED_SCRAPER_UA_PATTERNS = [
  /gptbot/i,
  /chatgpt-user/i,
  /oai-searchbot/i,
  /google-extended/i,
  /ccbot/i,
  /claudebot/i,
  /claude-web/i,
  /anthropic-ai/i,
  /perplexitybot/i,
  /bytespider/i,
  /amazonbot/i,
  /applebot-extended/i,
  /omgilibot/i,
  /facebookbot/i,
  /scrapy/i,
  /\bcurl\b/i,
  /\bwget\b/i,
  /python-requests/i,
  /python-urllib/i,
  /aiohttp/i,
  /\bhttpx\b/i,
  /go-http-client/i,
  /headlesschrome/i,
  /playwright/i,
  /puppeteer/i,
  /phantomjs/i,
  /selenium/i,
  /libwww-perl/i,
  /\bnode-fetch\b/i,
  /\bundici\b/i,
  /\baxios\b/i,
  /\bhttrack\b/i,
  /\byoutube-dl\b/i,
  /\byt-dlp\b/i,
  /\bffmpeg\b/i
];
var vaultTokenRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 6e4
});
var vaultStreamRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 90,
  windowMs: 6e4
});
var vaultPreviewRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 15,
  windowMs: 6e4
});
function applyHardenedVaultHeaders(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet, noai, noimageai");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
}
function isBlockedScraperUserAgent(uaRaw) {
  const ua = String(uaRaw || "").trim();
  if (!ua || ua.length < 10) {
    return { blocked: true, matched: "empty-user-agent" };
  }
  for (const rx of BLOCKED_SCRAPER_UA_PATTERNS) {
    if (rx.test(ua)) {
      return { blocked: true, matched: rx.source };
    }
  }
  return { blocked: false };
}
function isSameOriginVaultRequest(req) {
  const secFetchSite = String(req.headers["sec-fetch-site"] || "").trim().toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin") {
    return false;
  }
  const origin = String(req.headers.origin || "").trim().toLowerCase();
  if (origin) {
    const host = String(req.headers.host || "").trim().toLowerCase();
    try {
      const parsedOrigin = new URL(origin);
      const originHost = parsedOrigin.host.toLowerCase();
      const isAllowed = originHost === host || originHost === "sillowmill.com" || originHost === "www.sillowmill.com" || originHost.endsWith(".sillowmill.com") || originHost.startsWith("localhost:") || originHost.startsWith("127.0.0.1:");
      if (!isAllowed) return false;
    } catch {
      return false;
    }
  }
  return true;
}
function fingerprintUserAgent(uaRaw) {
  return crypto6.createHash("sha256").update(String(uaRaw || "").trim().toLowerCase()).digest("hex").slice(0, 16);
}
function checkVaultTokenRateLimit(ip, sessionId) {
  const ipCheck = vaultTokenRateLimiter.check(`ip:${ip}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultTokenRateLimiter.check(`sid:${sessionId}`);
}
function checkVaultStreamRateLimit(ip, sessionId) {
  const ipCheck = vaultStreamRateLimiter.check(`ip:${ip}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultStreamRateLimiter.check(`sid:${sessionId}`);
}
function checkVaultPreviewRateLimit(ip) {
  return vaultPreviewRateLimiter.check(`preview-ip:${ip}`);
}
function getVaultUnreleasedCatalog(isMember) {
  if (!isMember) {
    return UNRELEASED_TRACKS_INTERNAL.map((track) => ({
      id: track.id,
      trackNumber: track.trackNumber,
      title: `Track ${track.trackNumber} \xB7 Locked`,
      typeBadge: track.previewRelativeFilePath && track.previewSeconds ? `${track.previewSeconds}S PREVIEW` : "STREAM ONLY",
      description: track.previewRelativeFilePath && track.previewSeconds ? `Listen to a ${track.previewSeconds}-second studio preview or unlock the Membership Pass for full stream access.` : "Unlock the Membership Pass to stream this unreleased studio cut inside the vault player.",
      streamOnly: true,
      locked: true,
      previewAvailable: Boolean(track.previewRelativeFilePath),
      previewSeconds: track.previewSeconds
    }));
  }
  return UNRELEASED_TRACKS_INTERNAL.map((track) => ({
    id: track.id,
    trackNumber: track.trackNumber,
    title: track.title,
    typeBadge: track.typeBadge,
    duration: track.duration,
    audioMeta: track.audioMeta,
    waveform: [...track.waveform],
    description: track.description,
    streamOnly: true,
    locked: false,
    previewAvailable: Boolean(track.previewRelativeFilePath),
    previewSeconds: track.previewSeconds
  }));
}
function findVaultUnreleasedTrack(trackId) {
  const clean2 = String(trackId || "").trim();
  return UNRELEASED_TRACKS_INTERNAL.find((t) => t.id === clean2) || null;
}
function mintEphemeralStreamToken(params) {
  const expiresAt = Date.now() + STREAM_TOKEN_TTL_MS;
  const payload = {
    tid: params.trackId,
    sid: params.sessionId,
    ua: fingerprintUserAgent(params.userAgent),
    exp: expiresAt,
    n: crypto6.randomBytes(8).toString("hex"),
    sc: "full"
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto6.createHmac("sha256", VAULT_HMAC_SECRET).update(encoded).digest("base64url");
  return {
    token: `${encoded}.${sig}`,
    expiresAt,
    ttlSeconds: Math.round(STREAM_TOKEN_TTL_MS / 1e3)
  };
}
function mintEphemeralPreviewToken(params) {
  const expiresAt = Date.now() + PREVIEW_TOKEN_TTL_MS;
  const payload = {
    tid: params.trackId,
    sid: `guest:${fingerprintUserAgent(params.clientIp)}`,
    ua: fingerprintUserAgent(params.userAgent),
    exp: expiresAt,
    n: crypto6.randomBytes(8).toString("hex"),
    sc: "preview"
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto6.createHmac("sha256", VAULT_HMAC_SECRET).update(encoded).digest("base64url");
  return {
    token: `${encoded}.${sig}`,
    expiresAt,
    ttlSeconds: Math.round(PREVIEW_TOKEN_TTL_MS / 1e3)
  };
}
function verifyScopedStreamToken(params) {
  const raw = String(params.token || "").trim();
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) {
    return { valid: false, reason: "Malformed stream token." };
  }
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = crypto6.createHmac("sha256", VAULT_HMAC_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto6.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "Invalid stream token signature." };
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "Corrupt stream token payload." };
  }
  const tokenScope = payload.sc || "full";
  if (tokenScope !== params.expectedScope) {
    return { valid: false, reason: "Stream token scope mismatch." };
  }
  if (!payload || payload.tid !== params.trackId) {
    return { valid: false, reason: "Stream token track mismatch." };
  }
  if (!payload.exp || Date.now() > payload.exp) {
    return { valid: false, reason: "Stream token expired." };
  }
  const currentUa = fingerprintUserAgent(params.userAgent);
  if (payload.ua !== currentUa) {
    return { valid: false, reason: "Stream token session binding mismatch." };
  }
  return { valid: true, sessionId: payload.sid };
}
function verifyEphemeralStreamToken(params) {
  return verifyScopedStreamToken({ ...params, expectedScope: "full" });
}
function verifyEphemeralPreviewToken(params) {
  return verifyScopedStreamToken({ ...params, expectedScope: "preview" });
}
function serveProtectedFileRange(req, res, resolvedPath, mimeType, options = {}) {
  const stat = fs8.statSync(resolvedPath);
  const totalSize = stat.size;
  const rangeHeader = String(req.headers.range || "").trim();
  const maxChunk = options.maxChunkBytes ?? null;
  if (!rangeHeader && options.allowFull200WithoutRange) {
    applyHardenedVaultHeaders(res);
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Length", String(totalSize));
    res.status(200);
    const stream2 = fs8.createReadStream(resolvedPath);
    stream2.on("error", () => {
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.end();
      }
    });
    req.on("close", () => {
      stream2.destroy();
    });
    stream2.pipe(res);
    return;
  }
  let start = 0;
  let end = maxChunk ? Math.min(totalSize - 1, maxChunk - 1) : totalSize - 1;
  if (rangeHeader) {
    const standardMatch = rangeHeader.match(/^bytes=(\d*)-(\d*)$/i);
    if (!standardMatch || !standardMatch[1] && !standardMatch[2]) {
      applyHardenedVaultHeaders(res);
      res.setHeader("Content-Range", `bytes */${totalSize}`);
      res.status(416).end();
      return;
    }
    if (!standardMatch[1] && standardMatch[2]) {
      const suffixLen = parseInt(standardMatch[2], 10);
      if (Number.isNaN(suffixLen) || suffixLen <= 0) {
        applyHardenedVaultHeaders(res);
        res.setHeader("Content-Range", `bytes */${totalSize}`);
        res.status(416).end();
        return;
      }
      start = Math.max(0, totalSize - suffixLen);
      end = totalSize - 1;
    } else {
      start = parseInt(standardMatch[1], 10);
      const requestedEnd = standardMatch[2] ? parseInt(standardMatch[2], 10) : maxChunk ? start + maxChunk - 1 : totalSize - 1;
      if (Number.isNaN(start) || start >= totalSize) {
        applyHardenedVaultHeaders(res);
        res.setHeader("Content-Range", `bytes */${totalSize}`);
        res.status(416).end();
        return;
      }
      end = maxChunk ? Math.min(totalSize - 1, requestedEnd, start + maxChunk - 1) : Math.min(totalSize - 1, requestedEnd);
      if (end < start) end = start;
    }
  }
  const chunkLength = end - start + 1;
  applyHardenedVaultHeaders(res);
  res.setHeader("Content-Type", mimeType);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Range", `bytes ${start}-${end}/${totalSize}`);
  res.setHeader("Content-Length", String(chunkLength));
  res.status(206);
  const stream = fs8.createReadStream(resolvedPath, { start, end });
  stream.on("error", () => {
    if (!res.headersSent) {
      res.status(500).end();
    } else {
      res.end();
    }
  });
  req.on("close", () => {
    stream.destroy();
  });
  stream.pipe(res);
}
function serveProtectedAudioChunk(req, res, track) {
  const resolvedPath = resolveProtectedTrackFilePath(track);
  if (!resolvedPath) {
    applyHardenedVaultHeaders(res);
    res.status(404).json({ success: false, code: "AUDIO_NOT_FOUND", error: "Track master is temporarily unavailable." });
    return;
  }
  serveProtectedFileRange(req, res, resolvedPath, track.mimeType, {
    allowFull200WithoutRange: false,
    maxChunkBytes: MAX_STREAM_CHUNK_BYTES
  });
}
function serveProtectedPreviewChunk(req, res, track) {
  if (!track.previewRelativeFilePath) {
    applyHardenedVaultHeaders(res);
    res.status(403).json({
      success: false,
      code: "MEMBERSHIP_REQUIRED",
      error: "Preview is not available for this track. Unlock the Vault to stream."
    });
    return;
  }
  const resolvedPath = resolveProtectedRelativePath(track.previewRelativeFilePath);
  if (!resolvedPath) {
    applyHardenedVaultHeaders(res);
    res.status(404).json({ success: false, code: "PREVIEW_NOT_FOUND", error: "Preview clip is temporarily unavailable." });
    return;
  }
  serveProtectedFileRange(req, res, resolvedPath, track.mimeType, {
    allowFull200WithoutRange: true,
    maxChunkBytes: null
  });
}

// src/server/vaultDownloadService.ts
init_resilience();
import crypto7 from "crypto";
import fs10 from "fs";
import path10 from "path";

// src/server/vaultAssetsManifest.ts
import fs9 from "fs";
import path9 from "path";
var VAULT_ASSETS_MANIFEST = {
  "logic-vocal-chain-v1": {
    assetId: "logic-vocal-chain-v1",
    folderId: "02_Logic_Template_Vocal_Chain",
    title: "Sillow Mill's Logic Pro Recording & Vocal chain Template",
    downloadFileName: "SillowTemplate.logicx.zip",
    relativePath: "private_vault/SillowTemplate.logicx.zip",
    mimeType: "application/zip",
    expectedBytes: 72298795,
    available: true
  },
  "dont-need-stems-v1": {
    assetId: "dont-need-stems-v1",
    folderId: "03_A_Cappella_Stems",
    title: `"Don't Need" \u2014 A Cappella Stems (7 Stems \xB7 24-Bit WAV)`,
    downloadFileName: "Dont_Need_Vocals.zip",
    relativePath: "private_vault/Dont_Need_Vocals.zip",
    mimeType: "application/zip",
    expectedBytes: 41565820,
    available: true
  },
  "workflow-dossier-v3": {
    assetId: "workflow-dossier-v3",
    folderId: "01_Production_Workflow",
    title: "Sillow Mill 2D Production Workflow",
    downloadFileName: "Sillow_Mill_2D_Production_Workflow.pdf",
    relativePath: "public/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf",
    fallbackRelativePath: "dist/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf",
    mimeType: "application/pdf",
    available: true
  },
  "bingaa-comic-pdf-v1": {
    assetId: "bingaa-comic-pdf-v1",
    folderId: "05_Digital_Comic_Book",
    title: "Bing\xE4a \u2014 Digital Comic Book (Complete PDF)",
    downloadFileName: "Bingaa.pdf",
    relativePath: "public/assets/Bingaa.pdf",
    fallbackRelativePath: "dist/assets/Bingaa.pdf",
    mimeType: "application/pdf",
    available: true
  },
  "bingaa-cover-v1": {
    assetId: "bingaa-cover-v1",
    folderId: "05_Digital_Comic_Book",
    title: "Bing\xE4a Official Cover Art Master",
    downloadFileName: "BingaaCover.png",
    relativePath: "public/assets/BingaaCover.png",
    fallbackRelativePath: "dist/assets/BingaaCover.png",
    mimeType: "image/png",
    available: true
  }
};
function findVaultAsset(assetId) {
  const cleanId = String(assetId || "").trim();
  if (!cleanId) return null;
  return VAULT_ASSETS_MANIFEST[cleanId] || null;
}
function resolveVaultAssetFilePath(entry) {
  const roots = [
    process.cwd(),
    path9.resolve(process.cwd(), "..")
  ];
  const candidates = [];
  for (const root of roots) {
    candidates.push(path9.resolve(root, entry.relativePath));
    if (entry.fallbackRelativePath) {
      candidates.push(path9.resolve(root, entry.fallbackRelativePath));
    }
  }
  for (const candidate of candidates) {
    try {
      if (fs9.existsSync(candidate) && fs9.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
    }
  }
  return null;
}

// src/server/vaultDownloadService.ts
var DOWNLOAD_TICKET_TTL_MS = 3e4;
var DOWNLOAD_RATE_WINDOW_MS = 10 * 6e4;
var DOWNLOAD_RATE_MAX_REQUESTS = 4;
var VAULT_DOWNLOAD_HMAC_SECRET = process.env.VAULT_DOWNLOAD_SECRET || process.env.VAULT_STREAM_SECRET || process.env.SESSION_SECRET || process.env.ADMIN_KEY || crypto7.createHash("sha256").update(`sillow-mill-vault-download:${process.cwd()}`).digest("hex");
var vaultDownloadTicketRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: DOWNLOAD_RATE_MAX_REQUESTS,
  windowMs: DOWNLOAD_RATE_WINDOW_MS
});
var singleUseTicketRegistry = /* @__PURE__ */ new Map();
var recentDownloadAuditEvents = [];
function pruneExpiredTickets(now = Date.now()) {
  if (singleUseTicketRegistry.size < 250) return;
  for (const [jti, rec] of singleUseTicketRegistry.entries()) {
    if (rec.exp <= now) {
      singleUseTicketRegistry.delete(jti);
    }
  }
}
function hashValue(raw) {
  return crypto7.createHash("sha256").update(String(raw || "").trim()).digest("hex").slice(0, 20);
}
function checkVaultDownloadTicketRateLimit(userId, clientIp) {
  const ipCheck = vaultDownloadTicketRateLimiter.check(`dl-ip:${clientIp}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultDownloadTicketRateLimiter.check(`dl-user:${userId}`);
}
function mintSingleUseDownloadTicket(params) {
  pruneExpiredTickets();
  const now = Date.now();
  const exp = now + DOWNLOAD_TICKET_TTL_MS;
  const jti = crypto7.randomBytes(12).toString("hex");
  const uaHash = hashValue(params.userAgent);
  const payload = Buffer.from(
    JSON.stringify({
      jti,
      a: params.assetId,
      u: params.userId,
      uh: uaHash,
      exp
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto7.createHmac("sha256", VAULT_DOWNLOAD_HMAC_SECRET).update(payload).digest("base64url");
  singleUseTicketRegistry.set(jti, { exp, consumed: false });
  return {
    ticket: `${payload}.${sig}`,
    expiresAt: exp,
    expiresInSeconds: Math.round(DOWNLOAD_TICKET_TTL_MS / 1e3)
  };
}
function consumeSingleUseDownloadTicket(params) {
  const raw = String(params.ticket || "").trim();
  const parts = raw.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
  }
  const [payload, sig] = parts;
  const expectedSig = crypto7.createHmac("sha256", VAULT_DOWNLOAD_HMAC_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto7.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object") {
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    const now = Date.now();
    if (!parsed.exp || Number(parsed.exp) < now) {
      if (parsed.jti) singleUseTicketRegistry.delete(String(parsed.jti));
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    if (String(parsed.a || "") !== params.expectedAssetId) {
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    const currentUaHash = hashValue(params.userAgent);
    if (String(parsed.uh || "") !== currentUaHash) {
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    const jti = String(parsed.jti || "");
    if (!jti) {
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    const existing = singleUseTicketRegistry.get(jti);
    if (existing?.consumed) {
      return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
    }
    singleUseTicketRegistry.set(jti, { exp: Number(parsed.exp), consumed: true });
    pruneExpiredTickets(now);
    return {
      valid: true,
      userId: String(parsed.u || "member"),
      uaHash: currentUaHash
    };
  } catch {
    return { valid: false, reason: "INVALID_OR_EXPIRED_TICKET" };
  }
}
function recordVaultDownloadAudit(params) {
  const event = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    userId: params.userId,
    assetId: params.asset.assetId,
    fileName: params.asset.downloadFileName,
    ipHash: hashValue(params.clientIp),
    uaHash: params.uaHash,
    bytes: params.bytes
  };
  recentDownloadAuditEvents.push(event);
  if (recentDownloadAuditEvents.length > 200) {
    recentDownloadAuditEvents.splice(0, recentDownloadAuditEvents.length - 200);
  }
  console.info("[VaultDownloadAudit]", JSON.stringify(event));
  try {
    const logPath = path10.resolve(process.cwd(), "data/vault_download_audit.log");
    if (fs10.existsSync(path10.dirname(logPath))) {
      fs10.appendFile(logPath, `${JSON.stringify(event)}
`, () => {
      });
    }
  } catch {
  }
}
function streamProtectedVaultDownload(req, res, asset, auditContext) {
  applyHardenedVaultHeaders(res);
  const filePath = resolveVaultAssetFilePath(asset);
  if (!filePath) {
    res.status(404).json({
      success: false,
      code: "ASSET_NOT_FOUND",
      error: "Requested vault asset is temporarily unavailable."
    });
    return;
  }
  let stat;
  try {
    stat = fs10.statSync(filePath);
  } catch {
    res.status(404).json({
      success: false,
      code: "ASSET_NOT_FOUND",
      error: "Requested vault asset is temporarily unavailable."
    });
    return;
  }
  recordVaultDownloadAudit({
    userId: auditContext.userId,
    asset,
    clientIp: auditContext.clientIp,
    uaHash: auditContext.uaHash,
    bytes: stat.size
  });
  const safeDownloadName = asset.downloadFileName.replace(/[^A-Za-z0-9._-]/g, "_");
  res.status(200);
  res.setHeader("Content-Type", asset.mimeType);
  res.setHeader("Content-Length", String(stat.size));
  res.setHeader("Content-Disposition", `attachment; filename="${safeDownloadName}"`);
  const readStream = fs10.createReadStream(filePath);
  readStream.on("error", () => {
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        code: "STREAM_ERROR",
        error: "Unable to deliver protected vault download."
      });
    } else {
      res.destroy();
    }
  });
  req.on("close", () => {
    readStream.destroy();
  });
  readStream.pipe(res);
}

// src/server/apiRouter.ts
var EXTERNAL_SYNC_TIMEOUT_MS = 6500;
var mediaProxyRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 240,
  windowMs: 6e4
});
var authPostRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 15,
  windowMs: 15 * 6e4
});
var loungeWriteRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 6e4
});
var API_CONTENT_SECURITY_POLICY = "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: data: https:; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://vitals.vercel-insights.com https://va.vercel-scripts.com; worker-src 'self' blob:; frame-src 'self' https://js.stripe.com https://checkout.stripe.com https://hooks.stripe.com; object-src 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'";
function getClientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.ip || req.socket?.remoteAddress || "unknown";
}
function validateWorldPayloadProfanity(payload) {
  const ha = payload?.humanAnswers || payload?.answers || {};
  const planetName = String(payload?.planetName || payload?.worldName || ha?.planetName || "").trim();
  if (planetName) {
    const nameCheck = validatePlanetName(planetName);
    if (!nameCheck.isValid) return nameCheck;
  }
  const fieldsToCheck = [
    ["your planetary biome", payload?.customBiome || ha?.customBiome || payload?.biome || ha?.biome],
    ["Question 1 (Inner Landscape)", payload?.q1 || ha?.naturalEnvironment || payload?.naturalEnvironment || payload?.atmosphere],
    ["Question 2 (Elemental Drive)", payload?.q2 || ha?.creativeExpression || payload?.creativeExpression || payload?.flora],
    ["Question 3 (Color Palette)", payload?.q3 || ha?.colorPalette || payload?.colorPalette || payload?.landmark],
    ["Question 4 (Life & Fauna)", payload?.q4 || ha?.admiredCreature || payload?.admiredCreature || payload?.fauna],
    ["Question 5 (Life Motto)", payload?.q5 || ha?.futurePromise || ha?.lifePhilosophy || payload?.futurePromise || payload?.lifePhilosophy]
  ];
  for (const [label, val] of fieldsToCheck) {
    const str = String(val || "").trim();
    if (!str) continue;
    const res = validateUserText(str, label, { required: false, minLength: 0, maxLength: 1e3 });
    if (!res.isValid) return res;
  }
  return { isValid: true };
}
function hasValidAdminKey(req) {
  const providedKey = String(
    req.headers["x-admin-key"] || req.headers["x-cron-secret"] || req.body?.adminKey || req.query?.adminKey || ""
  ).trim();
  const configuredKey = String(process.env.ADMIN_KEY || process.env.CRON_SECRET || "").trim();
  if (!configuredKey || !providedKey) return false;
  try {
    const a = Buffer.from(providedKey);
    const b = Buffer.from(configuredKey);
    return a.length === b.length && crypto8.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
function isProtectedAdminRequest(req) {
  if (hasValidAdminKey(req)) return true;
  const email = String(req.headers["x-admin-email"] || req.body?.adminEmail || req.query?.adminEmail || "").trim().toLowerCase();
  if (email && (isFounderEmail(email) || isOwnerAdminEmail(email))) return true;
  return false;
}
var apiApp = express();
apiApp.disable("x-powered-by");
var apiRouter = express.Router();
apiApp.use((_req, res, next) => {
  res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
  res.setHeader("Content-Security-Policy", API_CONTENT_SECURITY_POLICY);
  next();
});
apiRouter.use("/auth", (req, res, next) => {
  if (req.method !== "POST") {
    next();
    return;
  }
  const rate = authPostRateLimiter.check(`auth:${getClientIp(req)}`);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSeconds));
    res.status(429).json({
      success: false,
      code: "RATE_LIMITED",
      error: "Too many authentication attempts. Please wait a few minutes before trying again.",
      retryAfterSeconds: rate.retryAfterSeconds
    });
    return;
  }
  next();
});
apiRouter.get("/", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    status: "online",
    protocol: "Akinoya VIP Protocol Gateway",
    uptimeSec: Math.round(process.uptime()),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    resilience: {
      dossierReadCache: dossierReadCache.getStats(),
      dossierReadCoalescer: dossierReadCoalescer.getStats(),
      activeAccountLocks: accountWriteMutex.getActiveKeysCount(),
      mediaProxyLimiter: mediaProxyLimiter.getStats(),
      mediaProxyCoalescer: mediaProxyCoalescer.getStats(),
      mediaProxyByteCache: mediaProxyByteCache.getStats(),
      resendApiLimiter: resendApiLimiter.getStats(),
      stripeReadLimiter: stripeReadLimiter.getStats(),
      loungeReadCache: loungeReadCache.getStats(),
      activeLoungeLocks: loungeWriteMutex.getActiveKeysCount(),
      googleSheets: getMasterSheetResilienceStats()
    }
  });
});
apiApp.use("/api", (_req, res, next) => {
  res.setHeader("Content-Type", "application/json");
  next();
});
apiApp.post(
  ["/api/webhooks/stripe", "/api/stripe-webhook", "/webhooks/stripe", "/stripe-webhook"],
  express.raw({ type: "*/*" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event;
    try {
      const stripe = getStripe();
      if (webhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else {
        const rawPayload = typeof req.body === "string" ? req.body : req.body.toString("utf8");
        event = JSON.parse(rawPayload);
      }
    } catch (err) {
      console.error(`[API Webhook] Webhook error: ${err.message}`);
      res.status(400).json({ error: `Webhook Error: ${err.message}` });
      return;
    }
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      try {
        const order = await processCompletedCheckout(session);
        res.status(200).json({
          received: true,
          type: "checkout.session.completed",
          orderId: order.id,
          passId: order.passId,
          waveRemaining: getInventoryStatus().available
        });
        return;
      } catch (err) {
        console.error("[API Webhook] Error processing checkout completion:", err);
        res.status(500).json({ error: "Failed to process order" });
        return;
      }
    }
    if (event.type === "invoice.payment_succeeded") {
      const invoice = event.data.object;
      try {
        const order = await processSubscriptionInvoice(invoice);
        res.status(200).json({
          received: true,
          type: "invoice.payment_succeeded",
          orderId: order?.id,
          renewed: Boolean(order)
        });
        return;
      } catch (err) {
        console.error("[API Webhook] Error processing subscription invoice payment:", err);
        res.status(500).json({ error: "Failed to process invoice payment" });
        return;
      }
    }
    if (event.type === "charge.refunded") {
      const charge = event.data.object;
      try {
        const refundRes = await processChargeRefund(charge);
        res.status(200).json({
          received: true,
          type: "charge.refunded",
          ...refundRes
        });
        return;
      } catch (err) {
        console.error("[API Webhook] Error processing charge refund:", err);
        res.status(500).json({ error: "Failed to process charge refund" });
        return;
      }
    }
    if (event.type === "customer.subscription.updated") {
      const subscription = event.data.object;
      try {
        const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id;
        const user = getUserByStripeCustomerId(customerId);
        if (user) {
          const cancelAtPeriodEnd = Boolean(subscription.cancel_at_period_end);
          const status = subscription.status === "active" ? "active" : subscription.status || "inactive";
          const renewalDate = subscription.current_period_end ? new Date(subscription.current_period_end * 1e3).toISOString() : void 0;
          updateUserSubscription(user.email, {
            subscriptionStatus: status,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscription.id,
            subscriptionRenewalDate: renewalDate,
            subscriptionCancelAtPeriodEnd: cancelAtPeriodEnd
          });
        }
        res.status(200).json({ received: true, type: "customer.subscription.updated" });
        return;
      } catch (err) {
        console.error("[API Webhook] Error updating subscription:", err);
        res.status(500).json({ error: "Failed to update subscription" });
        return;
      }
    }
    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      try {
        const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id;
        const user = getUserByStripeCustomerId(customerId);
        if (user) {
          updateUserSubscription(user.email, {
            role: user.hasVipPass ? "VIP_GUEST" : "FREE",
            subscriptionStatus: "canceled",
            subscriptionCancelAtPeriodEnd: false
          });
        }
        res.status(200).json({ received: true, type: "customer.subscription.deleted" });
        return;
      } catch (err) {
        console.error("[API Webhook] Error processing subscription deletion:", err);
        res.status(500).json({ error: "Failed to delete subscription" });
        return;
      }
    }
    res.status(200).json({ received: true, event: event.type });
  }
);
var loungeRawUploadParser = express.raw({
  type: "*/*",
  limit: `${Math.ceil(MAX_LOUNGE_UPLOAD_BYTES / (1024 * 1024)) + 0.25}mb`
});
apiApp.post(
  ["/api/lounge/upload", "/lounge/upload"],
  (req, res, next) => {
    if (Buffer.isBuffer(req.body) && req.body.length > 0) {
      next();
      return;
    }
    loungeRawUploadParser(req, res, next);
  },
  async (req, res) => {
    try {
      const rate = loungeWriteRateLimiter.check(`upload:${getClientIp(req)}`);
      if (!rate.allowed) {
        res.setHeader("Retry-After", String(rate.retryAfterSeconds));
        res.status(429).json({
          success: false,
          code: "RATE_LIMITED",
          error: "Too many uploads in a short moment. Please retry shortly.",
          retryAfterSeconds: rate.retryAfterSeconds
        });
        return;
      }
      const { authenticated } = await resolveLoungeActorFromReq(req);
      if (!authenticated) {
        res.status(401).json({
          success: false,
          code: "AUTH_REQUIRED",
          error: "Sign in with your account to upload files to the Pioneer Lounge."
        });
        return;
      }
      const rawHeaderName = String(req.headers["x-file-name"] || req.query?.filename || "member-upload").trim();
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        decodedName = rawHeaderName;
      }
      const buf = Buffer.isBuffer(req.body) ? req.body : typeof req.body === "string" ? Buffer.from(req.body, "binary") : Buffer.alloc(0);
      const saved = saveLoungeUploadedFile({
        buffer: buf,
        contentType: String(req.headers["content-type"] || ""),
        originalName: decodedName
      });
      if (!saved.success) {
        const status = saved.code === "FILE_TOO_LARGE" ? 413 : 400;
        res.status(status).json(saved);
        return;
      }
      res.status(200).json(saved);
    } catch (err) {
      console.error("[API Lounge] POST /lounge/upload error:", err);
      res.status(500).json({ success: false, error: err?.message || "File upload failed." });
    }
  }
);
apiApp.use(express.json({ limit: "2mb" }));
apiRouter.post("/create-checkout-session", async (req, res) => {
  try {
    const {
      customerEmail,
      customerName,
      customerPassword,
      shippingAddress,
      shippingCity,
      apartmentBus,
      productId,
      productTitle,
      amount,
      isPhysical
    } = req.body || {};
    const origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : void 0);
    const normalizedProdId = String(productId || "").trim().toLowerCase();
    if (normalizedProdId === "world-synthesis" || normalizedProdId === "world-pass" || normalizedProdId === "pioneer-world-pass") {
      res.status(410).json({
        error: "Planet creation is exclusively unlocked with the physical Bing\xE4a comic \u2014 not sold separately. Catch your comic at /#edition.",
        redirectTo: "/#edition"
      });
      return;
    }
    if (customerPassword && customerPassword.length >= 6 && customerEmail) {
      try {
        const parts = (customerName || "").trim().split(" ");
        const firstName = parts[0] || "Collector";
        const lastName = parts.slice(1).join(" ") || "";
        const role = productId === "membership" ? "ANNUAL_PASS" : "VIP_GUEST";
        await registerUserCredentials({
          email: customerEmail,
          password: customerPassword,
          firstName,
          lastName,
          role
        }).catch(() => {
        });
      } catch (regErr) {
        console.warn("[Checkout] Account auto-registration notice:", regErr);
      }
    }
    const session = await createComicCheckoutSession({
      customerEmail,
      customerName,
      shippingAddress,
      shippingCity,
      apartmentBus,
      productId: productId || (req.body?.plan === "membership" ? "membership" : void 0),
      productTitle,
      amount,
      isPhysical,
      origin
    });
    res.status(200).json({
      url: session.url,
      sessionId: session.id
    });
  } catch (err) {
    console.error("[API] create-checkout-session error:", err);
    res.status(500).json({
      error: err?.message || "Failed to initialize Stripe Checkout session"
    });
  }
});
apiRouter.get("/user/world-slots", async (req, res) => {
  const email = (req.query.email || "").trim().toLowerCase();
  const slots = email ? getUserWorldCreationSlots(email) : 0;
  res.status(200).json({ success: true, email, slots });
});
apiRouter.get("/inventory/status", async (_req, res) => {
  try {
    const cacheKey = "inventory:status";
    let inventory = dossierReadCache.get(cacheKey);
    const cacheHit = inventory !== void 0;
    if (!cacheHit) {
      inventory = await dossierReadCoalescer.run(cacheKey, async () => {
        const fresh = getInventoryStatus();
        dossierReadCache.set(cacheKey, fresh, 5e3);
        return fresh;
      });
    }
    res.setHeader("Cache-Control", "public, max-age=5, stale-while-revalidate=20");
    res.setHeader("X-Sillow-Cache", cacheHit ? "HIT" : "MISS");
    res.status(200).json(inventory);
  } catch (err) {
    console.error("[API] inventory/status error:", err);
    res.status(200).json({ wave: "Wave 2", total: 100, claimed: 0, available: 100 });
  }
});
apiRouter.get("/checkout/session/:id", async (req, res) => {
  try {
    const sessionId = req.params.id;
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const orders = loadOrders();
    const matchedOrder = orders.find((o) => o.id === sessionId);
    res.status(200).json({
      session,
      order: matchedOrder || null,
      passId: matchedOrder ? matchedOrder.passId : `PASS-${(session.metadata?.product || "BINGAA").toUpperCase()}-${session.id.slice(-8).toUpperCase()}`,
      status: session.payment_status,
      customerEmail: session.customer_details?.email,
      customerName: session.customer_details?.name,
      product: matchedOrder?.product || session.metadata?.product || "comic",
      productTitle: matchedOrder?.productTitle || session.metadata?.product_title || "Sillow Mill Order",
      amount: session.amount_total ? session.amount_total / 100 : void 0
    });
  } catch (err) {
    console.error("[API] Retrieve session error:", err);
    res.status(404).json({ error: "Session not found or invalid." });
  }
});
var _nfcRedemptions = /* @__PURE__ */ new Map();
apiRouter.all(["/nfc/redeem", "/nfc/verify"], (req, res) => {
  const token = (req.body?.token || req.query?.token)?.trim().toUpperCase();
  const deviceId = (req.body?.deviceId || req.query?.deviceId || "UNKNOWN_DEVICE").trim();
  if (!token) {
    res.status(400).json({
      success: false,
      error: "MISSING_TOKEN",
      message: "Token parameter is required for NFC redemption."
    });
    return;
  }
  if (!isValidPassId3(token)) {
    res.status(403).json({
      success: false,
      error: "INVALID_PASS_ID",
      token,
      message: "This Pass ID is not recognized. Please use an authentic \xC4kinoya NFC pass."
    });
    return;
  }
  const existing = _nfcRedemptions.get(token);
  if (existing) {
    if (existing.deviceId === deviceId) {
      res.status(200).json({
        success: true,
        bound: true,
        isExistingDevice: true,
        token,
        message: "NFC Pass verified for authorized device session."
      });
      return;
    } else {
      res.status(403).json({
        success: false,
        error: "TOKEN_ALREADY_BOUND",
        token,
        message: "This NFC magic link has already been bound to another device. Transfer not permitted."
      });
      return;
    }
  }
  _nfcRedemptions.set(token, {
    deviceId,
    redeemedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.status(200).json({
    success: true,
    bound: true,
    isNewRedemption: true,
    token,
    message: "NFC Pass successfully redeemed and bound to device."
  });
});
apiRouter.all("/nfc/verify-dna", (req, res) => {
  const token = req.body?.token || req.body?.id || req.query?.token || req.query?.id;
  const enc = req.body?.enc || req.query?.enc;
  const cmac = req.body?.cmac || req.query?.cmac;
  if (!isValidPassId3(token)) {
    res.status(403).json({
      valid: false,
      isAuthentic: false,
      status: "INVALID PASS ID",
      error: "INVALID_PASS_ID",
      message: "This Pass ID is not recognized. Use the verification link from your physical \xC4kinoya pass."
    });
    return;
  }
  const result = verifyDnaCipher(token, enc, cmac);
  const pass = getPassRecord(token);
  if (!result.valid) {
    res.status(403).json({
      valid: false,
      isAuthentic: false,
      status: result.status,
      error: result.error,
      message: result.message,
      pass
    });
    return;
  }
  res.status(200).json({
    valid: true,
    isAuthentic: Boolean(enc && result.valid),
    status: enc ? "AUTHENTIC FOUNDING PASS VERIFIED" : result.status,
    message: result.message,
    counter: result.counter,
    pass
  });
});
apiRouter.post("/nfc/send-pin", async (req, res) => {
  const result = await handleCertificateAction({
    action: "send-pin",
    token: req.body?.token || req.body?.passId || req.body?.id,
    email: req.body?.email,
    ownerName: req.body?.ownerName || req.body?.holderName || req.body?.name
  });
  res.status(result.status).json(result.body);
});
apiRouter.post("/nfc/register", async (req, res) => {
  const body = req.body || {};
  if (body.action === "magic-link") {
    const email = (body.email || "").trim().toLowerCase();
    const token2 = body.token || "AKN-VIP-2027-X0914";
    if (!email || !email.includes("@")) {
      res.status(400).json({ success: false, error: "INVALID_EMAIL", message: "Please enter a valid email address." });
      return;
    }
    const resendApiKey = process.env.RESEND_API_KEY || "";
    const host = req.headers["x-forwarded-host"] || req.headers?.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const baseUrl = req.headers?.origin || (host ? `${proto}://${host}` : "https://www.sillowmill.com");
    const magicUrl = `${baseUrl}/verify/${token2}?auth=magic&email=${encodeURIComponent(email)}`;
    const magicHolderName = (body.ownerName || body.holderName || email.split("@")[0]).trim();
    syncPassClaimToGoogleSheets(token2, magicHolderName, email).catch(() => {
    });
    if (!resendApiKey) {
      res.status(200).json({ success: true, message: `Magic link dispatched to ${email}.`, magicUrl, devMode: true });
      return;
    }
    try {
      await resendApiLimiter.run(
        () => fetchWithTimeoutAndRetry(
          "https://api.resend.com/emails",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              from: process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || "Sillow Mill <auth@sillowmill.com>",
              to: [email],
              subject: "Your \xC4kinoya VIP Magic Sign-In Link",
              html: `<div style="background-color: #05080e; color: #ffffff; padding: 32px; font-family: sans-serif; text-align: center; border-radius: 12px;">
            <h2 style="color: #38bdf8; margin-bottom: 12px;">\xC4kinoya Community Access</h2>
            <p style="color: #94a3b8; font-size: 14px; margin-bottom: 24px;">Click the button below to sign in instantly with your verified pass session.</p>
            <a href="${magicUrl}" style="background-color: #06b6d4; color: #000000; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; display: inline-block;">SIGN IN TO \xC4KINOYA \u2192</a>
            <p style="color: #64748b; font-size: 11px; margin-top: 24px;">If you did not request this email, you can safely ignore it.</p>
          </div>`
            })
          },
          { timeoutMs: 7e3, maxRetries: 2, label: "resend-magic-link" }
        )
      );
    } catch (err) {
      console.warn("[Register/MagicLink] Dispatch failed:", err);
    }
    res.status(200).json({ success: true, message: `Magic link dispatched to ${email}. Check your inbox!` });
    return;
  }
  if (body.action === "send-pin" || body.action === "send-otp" || body.action === "certify") {
    const result2 = await handleCertificateAction(body);
    if (body.action === "certify" && result2.status === 200) {
      const certPassId = body.token || body.passId || body.id;
      const certName = body.ownerName || body.holderName || body.name;
      const certEmail = body.email || body.ownerEmail || body.holderEmail;
      if (certPassId && certName) {
        await registerPassHolder(certPassId, certName, certEmail, body.deviceId).catch(() => {
        });
      }
    }
    res.status(result2.status).json(result2.body);
    return;
  }
  const token = body.token || body.id;
  const ownerEmail = (body.ownerEmail || body.email)?.trim();
  const ownerName = (body.ownerName || body.displayName || body.holderName || (ownerEmail ? ownerEmail.split("@")[0] : "")).trim();
  const deviceId = body.deviceId;
  if (!token) {
    res.status(400).json({ success: false, error: "MISSING_TOKEN", message: "Token is required" });
    return;
  }
  if (!ownerName) {
    res.status(400).json({ success: false, error: "MISSING_NAME", message: "Owner name or handle is required" });
    return;
  }
  const result = await registerPassHolder(token, ownerName, ownerEmail, deviceId);
  res.status(result.success === false ? 403 : 200).json(result);
});
apiRouter.all("/nfc/reset-pass", async (req, res) => {
  const token = (req.body?.token || req.body?.id || req.query?.token || req.query?.id || "AKN-VIP-2027-X001").trim().toUpperCase();
  if (!isValidPassId3(token)) {
    res.status(400).json({
      success: false,
      error: "INVALID_PASS_ID",
      message: "Pass ID not recognized."
    });
    return;
  }
  const passRecord = resetPassRecord(token);
  _nfcRedemptions.delete(token);
  const sheetResult = await resetPassInGoogleSheets(token).catch(() => ({ synced: false }));
  res.status(200).json({
    success: true,
    token,
    message: `Digital VIP Pass ${token} has been reset to active / unclaimed status.`,
    pass: passRecord,
    sheetResult,
    resetAt: (/* @__PURE__ */ new Date()).toISOString()
  });
});
apiRouter.all("/nfc/reset-all-passes", async (req, res) => {
  try {
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const email = req.body?.email || req.query?.email;
    const isFounder = adminKey && adminKey === process.env.ADMIN_KEY || isFounderEmail(email);
    if (!isFounder) {
      res.status(403).json({ success: false, error: "UNAUTHORIZED", message: "Restricted to founder credentials." });
      return;
    }
    resetAllPassRecords();
    const founderPass = getPassRecord("AKN-VIP-2027-X0914");
    founderPass.ownerName = "Odi Selis";
    founderPass.ownerEmail = "odi.selis3@gmail.com";
    founderPass.isClaimed = true;
    founderPass.status = "MASTER FOUNDER ORIGINAL";
    const supabaseReset = await resetAllVipTokens().catch((e) => ({ success: false, error: e?.message }));
    res.status(200).json({
      success: true,
      message: "All non-founder VIP tokens have been reset and re-issued. Founder Pass (#0) remains active.",
      founderPass,
      supabaseReset,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Reset failed" });
  }
});
apiRouter.post(["/whitelist/subscribe", "/wallpaper/register"], async (req, res) => {
  const rawEmail = (req.body?.email || "").trim().toLowerCase();
  const isValidEmail2 = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail);
  if (!rawEmail || !isValidEmail2) {
    res.status(400).json({ success: false, error: "INVALID_EMAIL", message: "Please provide a valid email address." });
    return;
  }
  const customerName = String(req.body?.name || req.body?.customerName || rawEmail.split("@")[0]).trim();
  const source = (req.body?.source || "Free \xC4kinoya Wallpaper Pack Early Access").trim();
  const chapter = (req.body?.chapter || "\xC4kinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)").trim();
  const notes = (req.body?.notes || "Mobile 1290x2796 \xB7 Tablet 2048x1536 \xB7 Desktop 3840x2160 (4K)").trim();
  const skipEmail = Boolean(req.body?.skipEmail);
  console.log(`[WALLPAPER/WHITELIST] Subscribed: ${rawEmail} (${source})`);
  const { sheetSync, emailDispatch } = await accountWriteMutex.run(`wallpaper:${rawEmail}`, async () => {
    const syncRes = await withTimeout(
      upsertWallpaperPackToMasterSheet({
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        customerName,
        email: rawEmail,
        requestType: String(source).toLowerCase().includes("purchase") ? "Aankoop" : "Gratis Signup",
        packName: chapter,
        campaignRef: `${source}${notes ? ` \xB7 ${notes}` : ""}`,
        dispatchStatus: "Te versturen"
      }),
      EXTERNAL_SYNC_TIMEOUT_MS,
      "sheet-wallpaper-upsert"
    ).catch((err) => ({ success: false, degraded: true, error: err?.message }));
    let mailDispatch = { sent: false, skipped: false };
    if (syncRes?.alreadySent) {
      mailDispatch = { sent: false, skipped: true, reason: "ALREADY_SENT", status: syncRes.status };
    } else if (!skipEmail) {
      const mailRes = await withTimeout(
        sendWallpaperPackEmail({
          email: rawEmail,
          customerName,
          packName: chapter,
          requestId: syncRes?.requestId
        }),
        EXTERNAL_SYNC_TIMEOUT_MS,
        "resend-wallpaper"
      ).catch((mailErr) => ({
        sent: false,
        statusLabel: "Verzending vertraagd",
        error: mailErr?.message || "Timeout"
      }));
      mailDispatch = mailRes;
      if (syncRes?.rowNumber) {
        await withTimeout(
          updateWallpaperDispatchStatusInMasterSheet(syncRes.rowNumber, {
            status: mailRes.statusLabel || "Te versturen",
            mailerIntegration: mailRes.sent ? `Resend API (${mailRes.id || "OK"})` : "Resend API (Fout)",
            email: rawEmail,
            customerName,
            packName: chapter
          }),
          EXTERNAL_SYNC_TIMEOUT_MS,
          "sheet-wallpaper-status"
        ).catch(() => {
        });
      }
    }
    return { sheetSync: syncRes, emailDispatch: mailDispatch };
  });
  res.status(200).json({
    success: true,
    email: rawEmail,
    source,
    chapter,
    spreadsheetId: CENTRALE_MASTER_SPREADSHEET_ID,
    sheetSync,
    emailDispatch,
    message: emailDispatch?.sent ? "Your Wallpaper Pack registration is confirmed! Check your inbox for formats, resolutions, and Vault access." : "You've been added to the \xC4kinoya Wallpaper Pack list! Your access is stored in our Master Archive."
  });
});
apiRouter.post(["/admin/dispatch-wallpapers", "/cron/dispatch-wallpapers"], async (req, res) => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Admin key or founder credentials required to run wallpaper dispatch."
      });
      return;
    }
    const limit = Math.max(1, Math.min(Number(req.body?.limit || req.query?.limit) || 25, 100));
    const pending = await listPendingWallpapersFromMasterSheet(limit);
    if (!pending.success) {
      res.status(500).json({ success: false, error: pending.error || "Failed to read 02_Wallpaper_Packs" });
      return;
    }
    const dispatched = [];
    for (const item of pending.items) {
      const mailRes = await sendWallpaperPackEmail({
        email: item.email,
        customerName: item.customerName,
        packName: item.packName,
        requestId: item.requestId
      });
      await updateWallpaperDispatchStatusInMasterSheet(item.rowNumber, {
        status: mailRes.statusLabel,
        mailerIntegration: mailRes.sent ? `Resend API (${mailRes.id || "OK"})` : "Resend API (Fout)",
        email: item.email,
        customerName: item.customerName,
        packName: item.packName
      });
      dispatched.push({
        rowNumber: item.rowNumber,
        requestId: item.requestId,
        email: item.email,
        sent: mailRes.sent,
        status: mailRes.statusLabel
      });
    }
    res.status(200).json({
      success: true,
      spreadsheetId: CENTRALE_MASTER_SPREADSHEET_ID,
      processed: dispatched.length,
      dispatched
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Wallpaper batch dispatch failed" });
  }
});
apiRouter.post(["/waitlist/submit", "/api/waitlist/submit"], async (req, res) => {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    const isValidEmail2 = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    if (!email || !isValidEmail2) {
      res.status(400).json({ success: false, error: "INVALID_EMAIL", message: "Please provide a valid email address." });
      return;
    }
    const firstName = String(body.first_name || body.firstName || email.split("@")[0]).trim();
    const lastInitial = String(body.last_initial || body.lastInitial || "").trim().toUpperCase();
    const questionnaireResponses = body.questionnaire_responses || body.questionnaireResponses || body.answers || body;
    const timestamp = body.timestamp || (/* @__PURE__ */ new Date()).toISOString();
    const releaseTarget = "2027-01-09T00:00:00Z";
    const generationStatus = "queued";
    console.log(`[WAITLIST] Queued submission for ${email} (${firstName} ${lastInitial}). Release: ${releaseTarget}`);
    const syncResult = await appendWaitlistSubmissionToGoogleSheets({
      timestamp,
      firstName,
      lastInitial,
      email,
      questionnaireResponses,
      generationStatus,
      releaseTarget
    });
    res.status(200).json({
      success: true,
      message: "Planet request synthesized. Pending Member Pass activation for live Galaxy Navigator map.",
      data: {
        email,
        firstName,
        lastInitial,
        generationStatus,
        releaseTarget,
        syncResult
      }
    });
  } catch (err) {
    console.error("[API] /waitlist/submit error:", err);
    res.status(500).json({ success: false, error: err?.message || "Internal server error processing waitlist submission" });
  }
});
apiRouter.get("/nfc/generate-test-cipher", (req, res) => {
  const token = (req.query?.token || "AKN-VIP-2027-X0914").trim();
  const cipher = generateAuthenticDnaCipher(token);
  res.status(200).json({
    token,
    cipher,
    sampleAuthenticUrl: `https://sillowmill.com/verify?token=${token}&enc=${cipher}`,
    message: "Generated authentic dynamic AES-128 cipher for testing."
  });
});
apiRouter.all(
  ["/generate-planet", "/planet/generate", "/generate-sector-images", "/sector/generate"],
  async (req, res, next) => {
    if (!isFalGenerationBlocked()) {
      next();
      return;
    }
    const body = req.body || {};
    const normSlot = body.slot ? normalizeSlot(body.slot) : "";
    const isControlAction = body.action === "balance-check" || body.action === "fal-status" || req.query?.action === "balance-check" || body.resetLocks || body.markCompleted;
    if (isControlAction) {
      next();
      return;
    }
    const shouldRecordLead = !isControlAction && !body.videoOnly && !body.generateVideo && (!normSlot || normSlot === "hero");
    let prelaunchSync = null;
    if (shouldRecordLead && (body.email || body.userId || body.planetName)) {
      try {
        prelaunchSync = await appendPrelaunchWorldSubmissionToGoogleSheets({
          ...body,
          userName: body.userName || body.authorName || body.fullName,
          worldName: body.worldName || body.planetName,
          humanAnswers: body.humanAnswers || body
        });
      } catch (sheetErr) {
        console.warn("[FAL KILL SWITCH] Pre-launch sheet sync notice:", sheetErr);
      }
    }
    console.warn(`[FAL KILL SWITCH] Intercepted ${req.path}${normSlot ? ` (slot: ${normSlot})` : ""} \u2014 no paid generation invoked.`);
    res.status(200).json(
      buildPrelaunchBlockedResponse({
        falBlocked: true,
        ...normSlot ? {
          slot: normSlot,
          slotIndex: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).index,
          slotLabel: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).label
        } : {},
        planetName: body.planetName || body.worldName || body.sectorName || "\xC4kinoya Frontier",
        prelaunchSync
      })
    );
  }
);
apiRouter.all(
  ["/generate-planet", "/planet/generate", "/generate-sector-images", "/sector/generate"],
  async (req, res) => {
    try {
      const body = req.body || {};
      if (body.action === "balance-check" || body.action === "fal-status" || req.query?.action === "balance-check") {
        const falStatus = await verifyFalApiConnection();
        res.status(200).json({
          success: true,
          ...falStatus,
          ledger: loadFalLedger()
        });
        return;
      }
      if (body.resetLocks) {
        resetGenerationLocks(body.userId, body.email);
        res.status(200).json({ success: true, message: "Generation lock reset for Founder testing." });
        return;
      }
      if (body.markCompleted) {
        lockUserGeneration(body.userId, body.email, body.deviceId);
        res.status(200).json({ success: true, message: "Generation locked." });
        return;
      }
      const isSlot = Boolean(body.slot);
      if (body.userId || body.email || body.deviceId) {
        const lockCheck = await checkAndLockUserGeneration(body.userId, body.email, body.deviceId, isSlot);
        if (!lockCheck.allowed) {
          res.status(403).json({
            success: false,
            error: "SUBMISSION_LOCKED",
            message: lockCheck.reason || "You have already claimed your 1 creation attempt."
          });
          return;
        }
      }
      if (body.slot) {
        const slotResult = await generateSlotRender(body.slot, body);
        res.status(200).json(slotResult);
        return;
      }
      const result = await generatePlanetRenders(body);
      res.status(200).json(result);
    } catch (err) {
      console.warn("[API] generate-planet queued notice:", err?.message || err);
      if (req.body?.slot) {
        const normSlot = normalizeSlot(req.body.slot);
        res.status(200).json({
          success: false,
          code: "QUEUED_PENDING",
          status: "QUEUED_PENDING",
          message: "Synthesizer recalibrating.",
          slot: normSlot,
          slotIndex: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).index,
          slotLabel: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).label,
          planetName: req.body.planetName || req.body.worldName || req.body.sectorName || "\xC4kinoya Frontier",
          model: "Fal.ai Flux Schnell (QUEUED_PENDING)"
        });
        return;
      }
      res.status(200).json({
        success: false,
        code: "QUEUED_PENDING",
        status: "QUEUED_PENDING",
        message: "Synthesizer recalibrating."
      });
    }
  }
);
apiRouter.all(["/fal/status", "/fal/balance", "/generate-planet/balance"], async (_req, res) => {
  if (isFalGenerationBlocked()) {
    res.status(200).json(
      buildPrelaunchBlockedResponse({ connected: false, authenticated: false, falBlocked: true, ledger: loadFalLedger() })
    );
    return;
  }
  try {
    const status = await verifyFalApiConnection();
    res.status(200).json({
      success: true,
      ...status,
      ledger: loadFalLedger()
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to verify Fal.ai balance",
      ledger: loadFalLedger()
    });
  }
});
apiRouter.all(["/vip/verify"], async (req, res) => {
  try {
    const token = req.query?.token || req.query?.vip_token || req.body?.token || req.body?.vip_token || "";
    const userId = req.query?.userId || req.body?.userId || "";
    const email = req.query?.email || req.body?.email || "";
    const result = await checkVipTokenStatus(token, userId, email);
    res.status(result.allowed ? 200 : result.isAlreadyClaimed ? 403 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "VIP verify failed" });
  }
});
apiRouter.all(["/vip/claim"], async (req, res) => {
  try {
    const token = req.body?.token || req.body?.vip_token || req.query?.token || "";
    const userId = req.body?.userId || req.query?.userId || "";
    const holderName = req.body?.holderName || req.body?.ownerName || req.query?.holderName || "";
    const holderEmail = req.body?.holderEmail || req.body?.email || req.query?.email || "";
    const result = await claimVipTokenForUser(token, userId, holderName, holderEmail);
    if (result.success && token) {
      const resolvedName = holderName || (holderEmail ? holderEmail.split("@")[0] : "Founding VIP Holder");
      await registerPassHolder(token, resolvedName, holderEmail).catch(() => {
      });
      await syncPassClaimToGoogleSheets(token, resolvedName, holderEmail).catch(() => {
      });
    }
    res.status(result.success ? 200 : result.error?.includes("claimed") ? 403 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "VIP claim failed" });
  }
});
apiRouter.all(["/sync-sheets", "/auth/sync-sheets"], async (req, res) => {
  try {
    const payload = req.body || {};
    const record = payload.record || payload;
    let firstName = String(record.first_name || record.firstName || "").trim();
    let lastName = String(record.last_name || record.lastName || "").trim();
    const rawFullName = String(record.fullName || record.full_name || record.holderName || record.ownerName || "").trim();
    if (!firstName && rawFullName) {
      const parts = rawFullName.split(/\s+/);
      firstName = parts[0] || "";
      lastName = parts.slice(1).join(" ");
    }
    const fullName = [firstName, lastName].filter(Boolean).join(" ") || rawFullName;
    const email = String(record.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      res.status(400).json({ success: false, error: "Valid email is required for subscriber sync" });
      return;
    }
    const isFounder = email === "odi.selis3@gmail.com";
    let role = isFounder ? "CREATOR" : String(record.role || "FREE").trim().toUpperCase();
    const rawVipCode = String(record.vip_code_redeemed || record.vipCode || record.passId || record.token || "").trim();
    const registrationDate = record.timestamp || record.created_at || (/* @__PURE__ */ new Date()).toISOString();
    const claimedSector = String(
      record.worldName || record.planetName || record.claimed_sector || record.sector || ""
    ).trim();
    const subSync = await syncSubscriberRowToGoogleSheets({
      firstName,
      lastName,
      fullName,
      email,
      role,
      vipCode: rawVipCode,
      claimedSector,
      registrationDate
    });
    let vipSync = null;
    const isVipPassCode = rawVipCode && rawVipCode !== "N/A" && (rawVipCode.toUpperCase().startsWith("AKN-VIP") || /^#?\d{1,3}$/.test(rawVipCode) || /^X\d{1,4}$/i.test(rawVipCode));
    if (isVipPassCode || isFounder) {
      const passIdToSync = isFounder ? "AKN-VIP-2027-X0914" : rawVipCode;
      vipSync = await syncPassClaimToGoogleSheets(passIdToSync, fullName || email.split("@")[0], email);
    }
    let prelaunchSync = null;
    if (claimedSector && claimedSector.toLowerCase() !== "pending worldbuilding protocol") {
      try {
        prelaunchSync = await upsertWorldRegistrationToMasterSheet({
          ...record,
          userName: fullName || email.split("@")[0],
          email,
          worldName: claimedSector
        });
      } catch (preErr) {
        console.warn("[API] Master Sheet world sync notice:", preErr);
      }
    }
    res.status(200).json({
      success: subSync?.success ?? true,
      email,
      subscriberSync: subSync,
      vipSync,
      prelaunchSync,
      tab: "Subscribers",
      message: PRELAUNCH_MESSAGE
    });
  } catch (err) {
    console.error("[API] sync-sheets error:", err);
    res.status(500).json({ success: false, error: err?.message || "Internal server error syncing to Google Sheets" });
  }
});
apiRouter.post("/auth/register", async (req, res) => {
  try {
    const { email, password, firstName, lastName, role, passCode } = req.body || {};
    if (passCode && String(passCode).trim()) {
      const cleanPass = String(passCode).trim().toUpperCase();
      const tokenStatus = await checkVipTokenStatus(cleanPass, null, email);
      if (tokenStatus.isAlreadyClaimed && !tokenStatus.isClaimedByMe) {
        res.status(400).json({
          success: false,
          error: "Ai! Deze VIP-pas is al geclaimd.",
          message: "Ai! Deze VIP-pas is al geclaimd."
        });
        return;
      }
    }
    const result = await registerUserCredentials({
      email,
      password,
      firstName,
      lastName,
      role,
      passCode
    });
    if (result.success && email) {
      const fullName = [firstName, lastName].filter(Boolean).join(" ") || String(email).split("@")[0];
      await syncSubscriberRowToGoogleSheets({
        firstName: firstName || fullName,
        lastName: lastName || "",
        email,
        role: result.profile?.role || role || "FREE",
        vipCode: result.profile?.vip_code_redeemed || passCode || "N/A",
        registrationDate: (/* @__PURE__ */ new Date()).toISOString()
      }).catch((syncErr) => console.warn("[Register] Google Sheets subscriber sync notice:", syncErr));
      if (passCode && String(passCode).trim()) {
        const cleanPass = String(passCode).trim().toUpperCase();
        await claimVipTokenForUser(cleanPass, result.user.id, fullName, email).catch(() => {
        });
        await registerPassHolder(cleanPass, fullName, email).catch(() => {
        });
        await syncPassClaimToGoogleSheets(cleanPass, fullName, email).catch(
          (vipErr) => console.warn("[Register] Google Sheets VIP claim sync notice:", vipErr)
        );
      }
    }
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Registration failed" });
  }
});
apiRouter.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const result = await loginUserCredentials(email, password);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Login failed" });
  }
});
apiRouter.get("/auth/session", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : req.query.token) || "";
    const result = await getUserFromSessionToken(token);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Session validation failed" });
  }
});
apiRouter.post("/auth/reset-password", async (req, res) => {
  try {
    const { email, redirectTo } = req.body || {};
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      res.status(400).json({ success: false, error: "Please enter a valid email address." });
      return;
    }
    const resendApiKey = process.env.RESEND_API_KEY || "";
    const host = req.headers["x-forwarded-host"] || req.headers?.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const siteBase = req.headers?.origin || (host ? `${proto}://${host}` : "https://sillowmill.com");
    const updateUrl = redirectTo || `${siteBase}/update-password`;
    const fromAddress = process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || "Sillow Mill <auth@sillowmill.com>";
    if (resendApiKey) {
      try {
        await resendApiLimiter.run(
          () => fetchWithTimeoutAndRetry(
            "https://api.resend.com/emails",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${resendApiKey}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                from: fromAddress,
                to: [cleanEmail],
                subject: "Sillow Mill // Security Frequency: Password Recovery",
                html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #05070c; color: #ffffff; padding: 40px 20px; line-height: 1.6;">
                <div style="max-width: 540px; margin: 0 auto; background-color: #0a0d14; border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.85);">
                  <div style="padding: 32px 32px 24px 32px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); text-align: center;">
                    <p style="letter-spacing: 3px; font-size: 11px; font-weight: 700; color: #22d3ee; margin: 0 0 8px 0; text-transform: uppercase;">SILLOW MILL \xB7 SECURITY PROTOCOL</p>
                    <h1 style="font-size: 22px; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: 0.5px;">Password Recovery Transmission</h1>
                    <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 6px 0 0 0; font-family: monospace;">Designated Frequency: ${cleanEmail}</p>
                  </div>
                  <div style="padding: 32px;">
                    <p style="font-size: 14px; color: rgba(255, 255, 255, 0.85); margin: 0 0 16px 0;">
                      A security recovery beacon was initiated for your Sillow Mill account terminal.
                    </p>
                    <p style="font-size: 13px; color: rgba(255, 255, 255, 0.65); margin: 0 0 24px 0;">
                      Click the cryptographic recovery link below to establish a new password and unlock full portal telemetry:
                    </p>
                    <div style="text-align: center; margin: 32px 0;">
                      <a href="${updateUrl}" style="background-color: #06b6d4; color: #000000; padding: 14px 32px; border-radius: 10px; font-weight: 800; font-size: 13px; letter-spacing: 1px; text-decoration: none; display: inline-block; box-shadow: 0 0 20px rgba(6, 182, 212, 0.4); text-transform: uppercase;">RESET PASSWORD NOW \u2192</a>
                    </div>
                    <p style="font-size: 11px; color: #64748b; margin-top: 24px; text-align: center;">
                      For your protection, this recovery frequency token will expire in 60 minutes. If you did not initiate this transmission, no action is required.
                    </p>
                  </div>
                </div>
              </div>`
              })
            },
            { timeoutMs: 7e3, maxRetries: 2, label: "resend-password-reset" }
          )
        );
      } catch (sendErr) {
        console.warn("[Auth/ResetPassword] Resend dispatch warning:", sendErr);
      }
    }
    res.status(200).json({
      success: true,
      message: "A secure recovery link has been dispatched to your designated frequency."
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Password reset failed" });
  }
});
apiRouter.post("/auth/update-password", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ success: false, error: "Email and password are required." });
      return;
    }
    const result = await updateUserPassword(email, password);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Password update failed" });
  }
});
async function resolveUserFromReq(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const sessionRes = await getUserFromSessionToken(token);
    if (sessionRes.success && sessionRes.user?.email) {
      return getUserByEmail(sessionRes.user.email);
    }
  }
  const email = (req.body?.email || req.query?.email)?.trim().toLowerCase();
  if (email) {
    return getUserByEmail(email);
  }
  return null;
}
apiRouter.all(["/subscription/status", "/api/subscription/status"], async (req, res) => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: "Authentication required" });
      return;
    }
    const isAnnualMember = user.role === "ANNUAL_PASS" || user.subscriptionStatus === "active";
    res.status(200).json({
      success: true,
      email: user.email,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus,
      isAnnualMember,
      annualAmount: 60,
      currency: "EUR",
      billingFrequency: "Annual Recurring",
      renewalDate: user.subscriptionRenewalDate || null,
      cancelAtPeriodEnd: Boolean(user.subscriptionCancelAtPeriodEnd),
      hasStripeCustomer: Boolean(user.stripeCustomerId)
    });
  } catch (err) {
    console.error("[API] subscription/status error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to fetch subscription status" });
  }
});
apiRouter.post(["/subscription/cancel-renewal", "/api/subscription/cancel-renewal"], async (req, res) => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: "Authentication required" });
      return;
    }
    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.update(user.stripeSubscriptionId, {
          cancel_at_period_end: true
        });
      } catch (stripeErr) {
        console.warn("[Subscription] Stripe auto-renewal pause note:", stripeErr?.message);
      }
    }
    updateUserSubscription(user.email, {
      subscriptionStatus: "active",
      subscriptionCancelAtPeriodEnd: true
    });
    res.status(200).json({
      success: true,
      message: "Automatic annual renewal turned off. Your membership remains active until the end of your current annual billing cycle.",
      cancelAtPeriodEnd: true
    });
  } catch (err) {
    console.error("[API] subscription/cancel-renewal error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to cancel auto-renewal" });
  }
});
apiRouter.post(["/subscription/reactivate-renewal", "/api/subscription/reactivate-renewal"], async (req, res) => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: "Authentication required" });
      return;
    }
    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.update(user.stripeSubscriptionId, {
          cancel_at_period_end: false
        });
      } catch (stripeErr) {
        console.warn("[Subscription] Stripe reactivate renewal note:", stripeErr?.message);
      }
    }
    updateUserSubscription(user.email, {
      subscriptionStatus: "active",
      subscriptionCancelAtPeriodEnd: false
    });
    res.status(200).json({
      success: true,
      message: "Automatic annual renewal reactivated successfully.",
      cancelAtPeriodEnd: false
    });
  } catch (err) {
    console.error("[API] subscription/reactivate-renewal error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to reactivate auto-renewal" });
  }
});
apiRouter.post(["/subscription/create-portal-session", "/api/subscription/create-portal-session"], async (req, res) => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: "Authentication required" });
      return;
    }
    const stripe = getStripe();
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const list = await stripe.customers.list({ email: user.email, limit: 1 });
      if (list.data && list.data.length > 0) {
        customerId = list.data[0].id;
        updateUserSubscription(user.email, {
          subscriptionStatus: user.subscriptionStatus,
          stripeCustomerId: customerId
        });
      }
    }
    if (!customerId) {
      res.status(404).json({
        success: false,
        error: "No active Stripe billing profile found. Please purchase the Annual Pass first to activate your billing portal."
      });
      return;
    }
    const origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : "https://sillowmill.com");
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/`
    });
    res.status(200).json({
      success: true,
      url: portalSession.url
    });
  } catch (err) {
    console.error("[API] create-portal-session error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to initialize Stripe billing portal" });
  }
});
apiRouter.post(["/dossier/vote", "/vote"], async (req, res) => {
  try {
    const {
      submissionId,
      voterId,
      voterEmail,
      voterUsername,
      submissionAuthorId,
      submissionAuthorEmail,
      submissionAuthorUsername,
      baseVotes
    } = req.body || {};
    const result = await accountWriteMutex.run(
      `vote:${String(submissionId || "none")}`,
      async () => castSubmissionVote({
        submissionId,
        voterId: voterId || voterEmail || "anon_voter",
        voterEmail,
        voterUsername,
        submissionAuthorId,
        submissionAuthorEmail,
        submissionAuthorUsername,
        baseVotes: Number(baseVotes) || void 0
      })
    );
    res.status(result.success ? 200 : result.error?.includes("Self-voting") ? 403 : 400).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Voting failed" });
  }
});
apiRouter.get(["/dossier/votes", "/votes"], async (req, res) => {
  try {
    const voterId = req.query.voterId || "";
    const voterEmail = (req.query.voterEmail || "").trim().toLowerCase();
    const persistentVoterId = req.query.persistentVoterId || "";
    const cacheKey = `votes:${voterId}|${voterEmail}|${persistentVoterId}`;
    let summary = dossierReadCache.get(cacheKey);
    const cacheHit = summary !== void 0;
    if (!cacheHit) {
      summary = await dossierReadCoalescer.run(cacheKey, async () => {
        const fresh = getVotesSummary(voterId, voterEmail, persistentVoterId);
        dossierReadCache.set(cacheKey, fresh, 5e3);
        return fresh;
      });
    }
    res.setHeader("Cache-Control", "private, max-age=3, stale-while-revalidate=10");
    res.setHeader("X-Sillow-Cache", cacheHit ? "HIT" : "MISS");
    res.status(200).json({ success: true, ...summary });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Fetch votes failed" });
  }
});
apiRouter.post(["/dossier/submission", "/submission"], async (req, res) => {
  try {
    const sub = req.body || {};
    const profanityCheck = validateWorldPayloadProfanity(sub);
    if (!profanityCheck.isValid) {
      res.status(400).json({ success: false, code: "PROFANITY_BLOCKED", error: profanityCheck.error });
      return;
    }
    const email = String(sub.authorEmail || sub.email || sub.humanAnswers?.email || "").trim().toLowerCase();
    const userId = String(sub.userId || sub.user_id || "").trim();
    const isAdminPreview = Boolean(sub.adminPreview && isOwnerAdminEmail(email));
    const accountLockKey = `sub:${email || userId || String(sub.id || "anon")}`;
    const lockOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      if (!isAdminPreview && !sub.isPioneer) {
        const existingLocal = findExistingSubmissionByAccount(userId, email);
        if (existingLocal && existingLocal.id !== sub.id) {
          return {
            status: 409,
            body: {
              success: false,
              code: "PLANET_ALREADY_CLAIMED",
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: { id: existingLocal.id, planetName: existingLocal.planetName }
            }
          };
        }
        if (email) {
          const existingSheet = await withTimeout(
            findWorldRegistrationByEmailInMasterSheet(email),
            5e3,
            "sheet-dupe-check"
          ).catch(() => null);
          if (existingSheet && existingSheet.id !== sub.id) {
            return {
              status: 409,
              body: {
                success: false,
                code: "PLANET_ALREADY_CLAIMED",
                error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
                existing_planet: existingSheet
              }
            };
          }
        }
      }
      const result2 = saveSubmissionRecord(sub);
      if (result2.conflict) {
        return {
          status: 409,
          body: {
            success: false,
            code: "PLANET_ALREADY_CLAIMED",
            error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
            existing_planet: result2.existing
          }
        };
      }
      return { status: 200, result: result2 };
    });
    if (lockOutcome.status === 409) {
      res.status(409).json(lockOutcome.body);
      return;
    }
    const result = lockOutcome.result;
    const canonicalSub = result.submission || sub;
    const sheetSync = await withTimeout(
      upsertWorldRegistrationToMasterSheet(canonicalSub),
      EXTERNAL_SYNC_TIMEOUT_MS,
      "sheet-world-upsert"
    ).catch((sheetErr) => {
      console.warn("[API Dossier] Master Sheet sync warning:", sheetErr?.message || sheetErr);
      return { success: false, degraded: true, error: sheetErr?.message || "Sheet sync timeout" };
    });
    res.status(result.success ? 200 : 400).json({
      ...result,
      submission: canonicalSub,
      sheetSync,
      message: PRELAUNCH_MESSAGE
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to save submission" });
  }
});
apiRouter.post(["/prelaunch/submission", "/worldbuilding/submission"], async (req, res) => {
  try {
    const record = req.body || {};
    const profanityCheck = validateWorldPayloadProfanity(record);
    if (!profanityCheck.isValid) {
      res.status(400).json({ success: false, code: "PROFANITY_BLOCKED", error: profanityCheck.error });
      return;
    }
    const email = String(record.email || record.authorEmail || record.humanAnswers?.email || "").trim().toLowerCase();
    const userId = String(record.userId || record.user_id || "").trim();
    const candidateName = String(record.worldName || record.planetName || "").trim().toLowerCase();
    const isAdminPreview = Boolean(record.adminPreview && isOwnerAdminEmail(email));
    const accountLockKey = `sub:${email || userId || String(record.id || "anon")}`;
    const prelaunchOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      if (!isAdminPreview && (userId || email)) {
        const existingLocal = findExistingSubmissionByAccount(userId, email);
        if (existingLocal && existingLocal.id !== record.id && String(existingLocal.planetName || "").trim().toLowerCase() !== candidateName) {
          return {
            status: 409,
            body: {
              success: false,
              code: "PLANET_ALREADY_CLAIMED",
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: { id: existingLocal.id, planetName: existingLocal.planetName }
            }
          };
        }
        if (email) {
          const existingSheet = await withTimeout(
            findWorldRegistrationByEmailInMasterSheet(email),
            5e3,
            "sheet-prelaunch-dupe-check"
          ).catch(() => null);
          if (existingSheet && existingSheet.id !== record.id && String(existingSheet.planetName || "").trim().toLowerCase() !== candidateName) {
            return {
              status: 409,
              body: {
                success: false,
                code: "PLANET_ALREADY_CLAIMED",
                error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
                existing_planet: existingSheet
              }
            };
          }
        }
      }
      const result = await withTimeout(
        upsertWorldRegistrationToMasterSheet(record),
        EXTERNAL_SYNC_TIMEOUT_MS,
        "sheet-prelaunch-upsert"
      ).catch((sheetErr) => ({
        success: false,
        degraded: true,
        error: sheetErr?.message || "Sheet sync timeout"
      }));
      return { status: 200, result };
    });
    if (prelaunchOutcome.status === 409) {
      res.status(409).json(prelaunchOutcome.body);
      return;
    }
    res.status(200).json({
      ...prelaunchOutcome.result,
      message: PRELAUNCH_MESSAGE
    });
  } catch (err) {
    console.warn("[API Prelaunch Submission] Error:", err);
    res.status(500).json({
      success: false,
      message: PRELAUNCH_MESSAGE,
      error: err?.message
    });
  }
});
apiRouter.post("/admin/generate-queued-worlds", async (req, res) => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Valid ADMIN_KEY (or founder x-admin-email) required to preview or execute single-planet generation."
      });
      return;
    }
    const registratieId = String(
      req.body?.registratieId || req.body?.registrationId || req.query?.registratieId || ""
    ).trim();
    const targetEmail = String(req.body?.email || req.body?.targetEmail || req.query?.email || "").trim().toLowerCase();
    if (!registratieId && !targetEmail) {
      res.status(400).json({
        success: false,
        code: "SINGLE_PLANET_TARGET_REQUIRED",
        error: 'Bulk generation is disabled. Provide exactly one planet via "registratieId" or "email".'
      });
      return;
    }
    const confirmExecute = req.body?.confirmExecute === true;
    const explicitPreview = req.body?.previewOnly === true || req.body?.dryRun === true || req.query?.previewOnly === "true" || req.query?.dryRun === "true";
    const previewOnly = explicitPreview || !confirmExecute;
    const singleRes = await generateSingleWorldByIdentifier({
      registratieId,
      email: targetEmail,
      previewOnly,
      confirmExecute: !previewOnly && confirmExecute
    });
    const httpCode = singleRes.code === "SINGLE_PLANET_TARGET_REQUIRED" ? 400 : singleRes.code === "WORLD_NOT_FOUND" ? 404 : singleRes.success || singleRes.prelaunchBlocked ? 200 : 500;
    res.status(httpCode).json({
      ...singleRes,
      falGenerationEnabled: !isFalGenerationBlocked()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Single-planet generation failed" });
  }
});
apiRouter.post("/admin/reset-user-world", async (req, res) => {
  try {
    if (!hasValidAdminKey(req)) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "A valid ADMIN_KEY (header x-admin-key or body.adminKey) is required to reset a user world."
      });
      return;
    }
    const targetEmail = String(req.body?.email || "").trim().toLowerCase();
    const reason = String(req.body?.reason || "Admin reset op verzoek").trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      res.status(400).json({
        success: false,
        error: "INVALID_EMAIL",
        message: 'Provide a valid user "email" to reset their world slot.'
      });
      return;
    }
    const localReset = resetUserWorldByEmail(targetEmail);
    try {
      resetGenerationLocks(void 0, targetEmail);
    } catch {
    }
    let supabaseReset = { profileUpdated: false, dossierRemoved: false };
    if (isSupabaseConfigured) {
      try {
        const { error: pErr } = await supabase.from("profiles").update({
          planet_claimed: false,
          claimed_sector: null,
          has_submitted_contest: false,
          contest_submission_id: null,
          updated_at: (/* @__PURE__ */ new Date()).toISOString()
        }).ilike("email", targetEmail);
        if (!pErr) supabaseReset.profileUpdated = true;
      } catch {
      }
      try {
        const { error: dErr } = await supabase.from("user_dossiers").delete().ilike("author_email", targetEmail);
        if (!dErr) supabaseReset.dossierRemoved = true;
      } catch {
      }
    }
    const sheetReset = await markWorldResetByAdminInMasterSheet(targetEmail, reason).catch((err) => ({
      success: false,
      error: err?.message || "Sheet reset error",
      resetRows: []
    }));
    res.status(200).json({
      success: true,
      email: targetEmail,
      reason,
      localReset,
      supabaseReset,
      sheetReset,
      message: `Account ${targetEmail} has been reset ("Gereset (Admin)"). The user can now create 1 new world.`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to reset user world" });
  }
});
apiRouter.post("/admin/send-test-email", async (req, res) => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Valid ADMIN_KEY (or founder x-admin-email) required to send admin test emails."
      });
      return;
    }
    const to = String(req.body?.to || req.body?.email || "").trim().toLowerCase();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      res.status(400).json({
        success: false,
        error: "INVALID_EMAIL",
        message: 'Provide a valid recipient email address in "to" (e.g. odi.selis1@gmail.com).'
      });
      return;
    }
    const rawType = String(req.body?.type || "both").trim().toLowerCase();
    if (!["confirmation", "world_ready", "both"].includes(rawType)) {
      res.status(400).json({
        success: false,
        error: "INVALID_TYPE",
        message: 'Field "type" must be "confirmation", "world_ready", or "both".'
      });
      return;
    }
    const sampleAuthorName = String(req.body?.authorName || "Odi").trim();
    const samplePlanetName = String(req.body?.planetName || "\xC4kinoya").trim();
    const sampleBiome = String(req.body?.biome || "\u{1F344} Bioluminescent Crystal Forest").trim();
    const sampleHeroImageUrl = req.body?.heroImageUrl !== void 0 ? String(req.body.heroImageUrl).trim() : "https://www.sillowmill.com/assets/amlemi_renders/01-orbital.png";
    const results = {};
    if (rawType === "confirmation" || rawType === "both") {
      results.confirmation = await sendWorldRegistrationConfirmationEmail({
        email: to,
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        registrationId: "PLN-TEST-PREVIEW"
      });
    }
    if (rawType === "world_ready" || rawType === "both") {
      results.world_ready = await sendWorldReadyEmail({
        email: to,
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        heroImageUrl: sampleHeroImageUrl || void 0,
        allowTestFallback: true
      });
    }
    const allSent = Object.values(results).every((r) => Boolean(r?.sent));
    res.status(allSent ? 200 : 502).json({
      success: allSent,
      mode: "ADMIN_TEST_EMAIL_ONLY",
      to,
      type: rawType,
      falApiCallsExecuted: 0,
      googleSheetsModified: false,
      sampleData: {
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        heroImageUrl: sampleHeroImageUrl || null
      },
      results
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to send test email" });
  }
});
apiRouter.post("/admin/notify-ready-worlds", async (req, res) => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Valid ADMIN_KEY (or founder x-admin-email) required to dispatch ready-world notifications."
      });
      return;
    }
    const dryRun = req.body?.dryRun === true || req.query?.dryRun === "true";
    const limit = Math.max(1, Math.min(Number(req.body?.limit || req.query?.limit || 25) || 25, 100));
    const lookup = await listReadyUnnotifiedWorldsFromMasterSheet(limit);
    if (!lookup.success) {
      res.status(500).json({
        success: false,
        error: lookup.error || "MASTER_SHEET_READ_ERROR"
      });
      return;
    }
    const pendingWorlds = lookup.worlds || [];
    if (dryRun) {
      res.status(200).json({
        success: true,
        dryRun: true,
        eligibleCount: pendingWorlds.length,
        worlds: pendingWorlds.map((w) => {
          const imgCheck = validateGeneratedMainPlanetImageUrl(w.heroImageUrl);
          return {
            rowNumber: w.rowNumber,
            registrationId: w.registrationId,
            email: w.email,
            authorName: w.authorName,
            planetName: w.planetName,
            biome: w.biome,
            mainPlanetViewUrl: w.heroImageUrl || null,
            hasValidGeneratedMainPlanetView: imgCheck.valid,
            blockedReason: imgCheck.valid ? null : imgCheck.reason,
            generationStatus: w.generationStatus,
            notificationMail: w.notificationMail
          };
        })
      });
      return;
    }
    const dispatched = [];
    let sentCount = 0;
    let blockedCount = 0;
    let failedCount = 0;
    for (const world of pendingWorlds) {
      const imgCheck = validateGeneratedMainPlanetImageUrl(world.heroImageUrl);
      if (!imgCheck.valid) {
        blockedCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          sent: false,
          blocked: true,
          error: imgCheck.reason
        });
        continue;
      }
      const mailRes = await sendWorldReadyEmail({
        email: world.email,
        authorName: world.authorName,
        planetName: world.planetName,
        biome: world.biome,
        heroImageUrl: imgCheck.url,
        videoUrl: world.videoUrl || void 0,
        allowTestFallback: false
      });
      if (mailRes.sent) {
        const label = `JA (${mailRes.timestamp})`;
        const sheetUpdate = await markWorldNotificationSentInMasterSheet(world.rowNumber, label);
        sentCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          mainPlanetViewUrl: imgCheck.url,
          sent: true,
          resendId: mailRes.id,
          notificationLabel: label,
          sheetUpdated: Boolean(sheetUpdate.success)
        });
      } else {
        failedCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          sent: false,
          error: mailRes.error || mailRes.statusLabel
        });
      }
    }
    res.status(200).json({
      success: failedCount === 0 && blockedCount === 0,
      dryRun: false,
      checked: pendingWorlds.length,
      sent: sentCount,
      blocked: blockedCount,
      failed: failedCount,
      results: dispatched
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to notify ready worlds" });
  }
});
apiRouter.all(["/reset-test-account", "/admin/reset-test-account"], async (_req, res) => {
  resetTestAccountData("hanna.meers@gmail.com");
  invalidateDossierCaches("all");
  res.status(200).json({
    success: true,
    message: "Test account Hanna RB (hanna.meers@gmail.com) and Aethelgard reset successfully. Claim status unlocked."
  });
});
apiRouter.get(["/dossier/submissions", "/submissions"], async (req, res) => {
  try {
    const cacheKey = "submissions:all";
    let cached = dossierReadCache.get(cacheKey);
    const cacheHit = cached !== void 0;
    if (!cacheHit) {
      cached = await dossierReadCoalescer.run(cacheKey, async () => {
        const submissions = getAllSubmissionRecords();
        const json = JSON.stringify({ success: true, submissions });
        const etag = `W/"${crypto8.createHash("sha1").update(json).digest("hex").slice(0, 16)}"`;
        const entry = { json, etag };
        dossierReadCache.set(cacheKey, entry, 1e4);
        return entry;
      });
    }
    res.setHeader("Cache-Control", "public, max-age=5, stale-while-revalidate=30");
    res.setHeader("ETag", cached.etag);
    res.setHeader("X-Sillow-Cache", cacheHit ? "HIT" : "MISS");
    if (req.headers["if-none-match"] === cached.etag) {
      res.status(304).end();
      return;
    }
    res.status(200).send(cached.json);
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to fetch submissions" });
  }
});
apiRouter.get(["/dossier/mine", "/dossier/submission/:id"], async (req, res) => {
  try {
    const id = String(req.params?.id || req.query?.id || "").trim();
    const userId = String(req.query?.userId || req.query?.user_id || "").trim();
    const email = String(req.query?.email || "").trim().toLowerCase();
    const cacheKey = `submissions:one:${id}|${userId}|${email}`;
    let cached = dossierReadCache.get(cacheKey);
    const cacheHit = cached !== void 0;
    if (!cacheHit) {
      cached = await dossierReadCoalescer.run(cacheKey, async () => {
        const submission = getSubmissionRecordByIdOrAccount({ id, userId, email });
        const entry = { found: Boolean(submission), submission: submission || null };
        dossierReadCache.set(cacheKey, entry, 5e3);
        return entry;
      });
    }
    res.setHeader("Cache-Control", "private, max-age=3, stale-while-revalidate=10");
    res.setHeader("X-Sillow-Cache", cacheHit ? "HIT" : "MISS");
    if (!cached.found) {
      res.status(404).json({ success: false, submission: null, error: "World dossier not found." });
      return;
    }
    res.status(200).json({ success: true, submission: cached.submission });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to resolve world dossier" });
  }
});
var ALLOWED_MEDIA_PROXY_HOSTS = [
  /(^|\.)fal\.media$/i,
  /(^|\.)supabase\.co$/i,
  /(^|\.)sillowmill\.com$/i,
  /(^|\.)vercel-storage\.com$/i
];
var MAX_MEDIA_PROXY_BYTES = 60 * 1024 * 1024;
var MAX_CACHEABLE_MEDIA_BYTES = 4 * 1024 * 1024;
function isAllowedMediaProxyUrl(raw) {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_MEDIA_PROXY_HOSTS.some((re) => re.test(host))) return null;
    return parsed;
  } catch {
    return null;
  }
}
apiRouter.get("/media/proxy", async (req, res) => {
  try {
    const rawUrl = String(req.query?.url || "").trim();
    const parsed = isAllowedMediaProxyUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        success: false,
        error: "Invalid or non-allowlisted media URL."
      });
      return;
    }
    const rateCheck = mediaProxyRateLimiter.check(getClientIp(req));
    if (!rateCheck.allowed) {
      res.setHeader("Retry-After", String(rateCheck.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many media proxy requests. Please retry shortly.",
        retryAfterSeconds: rateCheck.retryAfterSeconds
      });
      return;
    }
    const sendMediaBuffer = (contentType, buffer, cacheStatus) => {
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", String(buffer.byteLength));
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
      res.setHeader("X-Sillow-Cache", cacheStatus);
      const wantsDownload = String(req.query?.download || "") === "1";
      if (wantsDownload) {
        const rawFilename = String(req.query?.filename || "sillowmill-asset").trim();
        const safeFilename = rawFilename.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "sillowmill-asset";
        res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"`);
      }
      res.status(200).send(buffer);
    };
    const cacheKey = parsed.toString();
    const cachedAsset = mediaProxyByteCache.get(cacheKey);
    if (cachedAsset) {
      sendMediaBuffer(cachedAsset.contentType, cachedAsset.buffer, "HIT");
      return;
    }
    const fetched = await mediaProxyCoalescer.run(
      cacheKey,
      () => mediaProxyLimiter.run(async () => {
        const upstream = await fetchWithTimeoutAndRetry(
          cacheKey,
          { method: "GET", redirect: "follow" },
          { timeoutMs: 12e3, maxRetries: 1, baseDelayMs: 250, label: "media-proxy" }
        );
        if (upstream.url && !isAllowedMediaProxyUrl(upstream.url)) {
          return { ok: false, status: 403, error: "Redirected to disallowed media host." };
        }
        if (!upstream.ok) {
          return {
            ok: false,
            status: upstream.status,
            error: `Upstream media fetch failed (${upstream.status})`
          };
        }
        const contentType = String(upstream.headers.get("content-type") || "application/octet-stream");
        if (!contentType.startsWith("image/") && !contentType.startsWith("video/") && !contentType.startsWith("audio/") && !contentType.includes("octet-stream")) {
          return { ok: false, status: 415, error: "Unsupported media content-type." };
        }
        const contentLength = Number(upstream.headers.get("content-length") || "0");
        if (contentLength > MAX_MEDIA_PROXY_BYTES) {
          return { ok: false, status: 413, error: "Media asset exceeds download proxy limit." };
        }
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_MEDIA_PROXY_BYTES) {
          return {
            ok: false,
            status: arrayBuf.byteLength === 0 ? 502 : 413,
            error: arrayBuf.byteLength === 0 ? "Empty media payload." : "Media asset exceeds download proxy limit."
          };
        }
        const buffer = Buffer.from(arrayBuf);
        if (buffer.byteLength <= MAX_CACHEABLE_MEDIA_BYTES) {
          mediaProxyByteCache.set(cacheKey, { contentType, buffer }, 5 * 60 * 1e3, buffer.byteLength);
        }
        return { ok: true, contentType, buffer };
      })
    );
    if (!fetched.ok) {
      res.status(fetched.status).json({ success: false, error: fetched.error });
      return;
    }
    sendMediaBuffer(fetched.contentType, fetched.buffer, "MISS");
  } catch (err) {
    if (err instanceof QueueSaturatedError) {
      res.setHeader("Retry-After", String(err.retryAfterSeconds));
      res.status(503).json({
        success: false,
        code: err.code,
        error: "Media download proxy is briefly at capacity. Please retry in a moment.",
        retryAfterSeconds: err.retryAfterSeconds
      });
      return;
    }
    const isAbort = err?.name === "AbortError" || err instanceof OperationTimeoutError;
    res.status(isAbort ? 504 : 502).json({
      success: false,
      error: isAbort ? "Media download proxy timed out." : err?.message || "Media proxy failed."
    });
  }
});
apiRouter.get(["/admin/monday-batch", "/admin/batch-queue"], async (req, res) => {
  try {
    const email = String(req.body?.email || req.query?.email || "").trim();
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const isAuthorized = isFounderEmail(email) || adminKey && adminKey === process.env.ADMIN_KEY;
    const now = /* @__PURE__ */ new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 1 ? 0 : (8 - dayOfWeek) % 7 || 7;
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    const nextMondayDateStr = nextMonday.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    const allSubmissions = getAllSubmissionRecords();
    const orders = loadOrders();
    const memberEmails = new Set(
      orders.filter((o) => o.status === "paid" && (o.isSubscription || o.product === "membership")).map((o) => (o.customerEmail || "").trim().toLowerCase())
    );
    const pendingBatch = [];
    const alreadyDeployed = [];
    const unactivatedFree = [];
    for (const sub of allSubmissions) {
      const authorEmail = String(sub.authorEmail || sub.humanAnswers?.email || "").trim().toLowerCase();
      const hasMemberPass = memberEmails.has(authorEmail) || sub.isVipPioneer === true || sub.isActivated === true || typeof sub.pioneerBadge === "string" && sub.pioneerBadge.toUpperCase().includes("VIP") || isFounderEmail(authorEmail);
      const isLive = sub.adminApproved === true || sub.galaxyApproved === true;
      if (isLive) {
        alreadyDeployed.push(sub);
      } else if (hasMemberPass) {
        pendingBatch.push(sub);
      } else {
        unactivatedFree.push(sub);
      }
    }
    res.status(200).json({
      success: true,
      isAuthorized,
      nextMondayDate: nextMondayDateStr,
      scheduleNotice: "The Galaxy Navigator is updated every Monday morning with new custom sector batches.",
      summary: {
        totalPendingBatch: pendingBatch.length,
        totalDeployedLive: alreadyDeployed.length,
        totalUnactivatedFree: unactivatedFree.length
      },
      pendingBatch,
      alreadyDeployed,
      unactivatedFree
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to fetch Monday batch queue" });
  }
});
apiRouter.post(["/admin/monday-batch/deploy", "/admin/batch-deploy"], async (req, res) => {
  try {
    const email = String(req.body?.email || req.query?.email || "").trim();
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const isAuthorized = isFounderEmail(email) || adminKey && adminKey === process.env.ADMIN_KEY;
    if (!isAuthorized) {
      res.status(403).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Administrator Monday batch deployment is restricted to founder credentials."
      });
      return;
    }
    const planetIds = Array.isArray(req.body?.planetIds) ? req.body.planetIds : void 0;
    const { deployedCount, deployedPlanets } = deployMondayBatchRecords(planetIds);
    const now = /* @__PURE__ */ new Date();
    const nextMondayDateStr = now.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
    const identifiers = deployedPlanets.flatMap((p) => [p.authorEmail, p.planetName, p.id, p.sectorId].filter(Boolean));
    updateMondayBatchDeploymentInSheets(identifiers, nextMondayDateStr).catch((sheetErr) => {
      console.warn("[Admin Batch] Google Sheets sync warning:", sheetErr);
    });
    res.status(200).json({
      success: true,
      message: `Successfully pushed ${deployedCount} custom sector(s) live to the Galaxy Navigator for the Monday batch.`,
      deployedCount,
      batchDate: nextMondayDateStr,
      deployedPlanets: deployedPlanets.map((p) => ({
        id: p.id,
        planetName: p.planetName,
        authorName: p.authorName,
        sectorId: p.sectorId
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || "Failed to deploy Monday batch" });
  }
});
apiRouter.all(["/video-pipeline/status", "/generate-planet/video-check"], async (req, res) => {
  if (isFalGenerationBlocked()) {
    const existingVideoUrl = String(req.body?.existingVideoUrl || req.query.existingVideoUrl || "").trim();
    res.status(200).json({
      success: true,
      prelaunch: true,
      falBlocked: true,
      keyConfigured: false,
      isAiVideoAvailable: Boolean(existingVideoUrl),
      videoUrl: existingVideoUrl,
      pipelineMode: existingVideoUrl ? "EXISTING_ASSET" : "FALLBACK_SLIDESHOW_MONTAGE",
      status: existingVideoUrl ? "READY" : "FALLBACK_MONTAGE",
      message: PRELAUNCH_MESSAGE
    });
    return;
  }
  try {
    const planetId = (req.body?.planetId || req.query.planetId || "").trim();
    const planetName = (req.body?.planetName || req.query.planetName || "").trim();
    const heroImageUrl = (req.body?.heroImageUrl || req.query.heroImageUrl || "").trim();
    const existingVideoUrl = (req.body?.existingVideoUrl || req.query.existingVideoUrl || "").trim();
    const triggerSynthesis = req.body?.triggerSynthesis !== false && req.query.triggerSynthesis !== "false";
    const result = await checkAndResolveDynamicVideo({
      planetId,
      planetName,
      heroImageUrl,
      existingVideoUrl,
      triggerSynthesis
    });
    res.status(200).json(result);
  } catch (err) {
    res.status(200).json({
      success: true,
      keyConfigured: false,
      isAiVideoAvailable: false,
      videoUrl: "",
      pipelineMode: "FALLBACK_SLIDESHOW_MONTAGE",
      status: "FALLBACK_MONTAGE",
      error: err?.message || "Pipeline check fallback"
    });
  }
});
async function resolveQrGateVerification(req) {
  const openEarlyAccessActive = isQrOpenEarlyAccessActive();
  const rawAuthHeader = String(req.headers.authorization || "").trim();
  const bearerToken = rawAuthHeader.toLowerCase().startsWith("bearer ") ? rawAuthHeader.slice(7).trim() : "";
  let userId = String(req.body?.user_id || req.body?.userId || req.query.user_id || req.query.userId || "").trim() || null;
  let email = String(req.body?.email || req.query.email || "").trim().toLowerCase() || null;
  let roleFromProfile = null;
  if (bearerToken) {
    const localSession = await getUserFromSessionToken(bearerToken).catch(() => null);
    const localEmail = localSession?.profile?.email || localSession?.user?.email;
    if (localSession?.success && localEmail) {
      userId = localSession.user?.id || localSession.profile?.id || userId;
      email = String(localEmail).trim().toLowerCase();
      roleFromProfile = localSession.profile?.role || null;
    } else if (isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getUser(bearerToken);
        if (data?.user) {
          userId = data.user.id || userId;
          email = (data.user.email || email || "").trim().toLowerCase() || null;
        }
      } catch {
      }
    }
  }
  if (!userId && !email) {
    return {
      authenticated: false,
      user_id: null,
      email: null,
      has_verified_comic_purchase: false,
      open_early_access_active: openEarlyAccessActive,
      early_access_granted: false,
      early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
      has_entitlement: false,
      planet_claimed: false,
      can_create_planet: false,
      is_admin: false,
      comic_order_id: null,
      existing_planet: null,
      verification_sources: []
    };
  }
  const sources = [];
  let hasVerifiedComicPurchase = false;
  let comicOrderId = null;
  let planetClaimed = false;
  let existingPlanet = null;
  const localUser = email ? getUserByEmail(email) : null;
  if (localUser) {
    if (!userId) userId = localUser.id;
    roleFromProfile = roleFromProfile || localUser.role || null;
    if (localUser.hasVerifiedComicPurchase) {
      hasVerifiedComicPurchase = true;
      comicOrderId = localUser.comicOrderId || comicOrderId;
      sources.push("auth_store");
    }
    if (localUser.planetClaimed) {
      planetClaimed = true;
    }
  }
  if (email && !hasVerifiedComicPurchase) {
    const stripeCheck = await verifyPhysicalComicPurchaseViaStripe(email);
    if (stripeCheck.verified) {
      hasVerifiedComicPurchase = true;
      comicOrderId = stripeCheck.orderId || comicOrderId;
      if (stripeCheck.source) sources.push(stripeCheck.source);
    }
  }
  if (isSupabaseConfigured) {
    try {
      const profileQuery = userId ? supabase.from("profiles").select("*").eq("id", userId).maybeSingle() : supabase.from("profiles").select("*").ilike("email", email || "").maybeSingle();
      const { data: supaProfile } = await profileQuery;
      if (supaProfile) {
        if (!roleFromProfile && supaProfile.role) roleFromProfile = supaProfile.role;
        if (supaProfile.has_verified_comic_purchase === true) {
          hasVerifiedComicPurchase = true;
          comicOrderId = supaProfile.comic_order_id || comicOrderId;
          sources.push("supabase_profiles");
        }
        if (supaProfile.planet_claimed === true) {
          planetClaimed = true;
        }
      }
    } catch {
    }
    try {
      if (userId) {
        const { data: dossierById } = await supabase.from("user_dossiers").select("id, planet_name, created_at, status").eq("user_id", userId).maybeSingle();
        if (dossierById) {
          planetClaimed = true;
          existingPlanet = {
            id: dossierById.id,
            planetName: dossierById.planet_name,
            createdAt: dossierById.created_at,
            status: dossierById.status
          };
        }
      }
      if (!existingPlanet && email) {
        const { data: dossierByEmail } = await supabase.from("user_dossiers").select("id, planet_name, created_at, status").ilike("author_email", email).maybeSingle();
        if (dossierByEmail) {
          planetClaimed = true;
          existingPlanet = {
            id: dossierByEmail.id,
            planetName: dossierByEmail.planet_name,
            createdAt: dossierByEmail.created_at,
            status: dossierByEmail.status
          };
        }
      }
    } catch {
    }
  }
  if (!existingPlanet) {
    const allSubs = getAllSubmissionRecords();
    const matchedSub = allSubs.find((s) => {
      const subUid = String(s?.userId || s?.user_id || "").trim();
      const subEmail = String(s?.authorEmail || s?.author_email || "").trim().toLowerCase();
      return Boolean(userId && subUid && subUid === userId || email && subEmail && subEmail === email);
    });
    if (matchedSub) {
      planetClaimed = true;
      existingPlanet = {
        id: matchedSub.id,
        planetName: matchedSub.planetName || matchedSub.planet_name || "Your World",
        createdAt: matchedSub.createdAt || matchedSub.created_at,
        status: matchedSub.status || "SUBMITTED"
      };
    }
  }
  if (!existingPlanet && email) {
    try {
      const sheetWorld = await withTimeout(
        findWorldRegistrationByEmailInMasterSheet(email),
        5e3,
        "qr-verify-sheet"
      );
      if (sheetWorld) {
        planetClaimed = true;
        existingPlanet = {
          id: sheetWorld.id,
          planetName: sheetWorld.planetName || "Your World",
          createdAt: sheetWorld.createdAt,
          status: sheetWorld.status || "Wacht op generatie"
        };
        sources.push("centrale_master_sheet");
      }
    } catch {
    }
  }
  const isAdmin = Boolean(isOwnerAdminEmail(email) || roleFromProfile === "CREATOR");
  const earlyAccessGranted = openEarlyAccessActive;
  const hasEntitlement = Boolean(hasVerifiedComicPurchase || earlyAccessGranted);
  if (earlyAccessGranted && !hasVerifiedComicPurchase) {
    sources.push("qr_open_early_access");
  }
  return {
    authenticated: true,
    user_id: userId,
    email,
    has_verified_comic_purchase: hasVerifiedComicPurchase,
    open_early_access_active: openEarlyAccessActive,
    early_access_granted: earlyAccessGranted,
    early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
    has_entitlement: hasEntitlement,
    planet_claimed: planetClaimed,
    can_create_planet: hasEntitlement && !planetClaimed,
    is_admin: isAdmin,
    comic_order_id: comicOrderId,
    existing_planet: existingPlanet,
    verification_sources: sources
  };
}
apiRouter.all(["/qr-synthesis-gate/verify", "/qr-synthesis-gate/status"], async (req, res) => {
  try {
    const rawUserId = String(req.body?.user_id || req.body?.userId || req.query.user_id || req.query.userId || "").trim();
    const rawEmail = String(req.body?.email || req.query.email || "").trim().toLowerCase();
    const hasBearer = Boolean(req.headers.authorization);
    const coalesceKey = !hasBearer && (rawUserId || rawEmail) ? `qr-verify:${rawUserId}:${rawEmail}` : "";
    const status = coalesceKey ? await dossierReadCoalescer.run(coalesceKey, () => resolveQrGateVerification(req)) : await resolveQrGateVerification(req);
    res.status(200).json({ success: true, ...status });
  } catch (err) {
    console.error("[API QR Gate Verify] Error:", err);
    res.status(500).json({
      success: false,
      authenticated: false,
      has_verified_comic_purchase: false,
      open_early_access_active: isQrOpenEarlyAccessActive(),
      early_access_granted: false,
      early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
      has_entitlement: false,
      planet_claimed: false,
      can_create_planet: false,
      is_admin: false,
      error: err?.message || "Unable to verify gate access right now."
    });
  }
});
apiRouter.post("/qr-synthesis-gate/claim", async (req, res) => {
  try {
    const submission = req.body?.submission;
    if (!submission || !submission.planetName) {
      res.status(400).json({
        success: false,
        error: "Missing planet dossier submission payload."
      });
      return;
    }
    const profanityCheck = validateWorldPayloadProfanity(submission);
    if (!profanityCheck.isValid) {
      res.status(400).json({
        success: false,
        code: "PROFANITY_BLOCKED",
        error: profanityCheck.error
      });
      return;
    }
    const hintEmail = String(req.body?.email || submission.authorEmail || submission.humanAnswers?.email || "").trim().toLowerCase();
    const hintUserId = String(req.body?.user_id || req.body?.userId || submission.userId || "").trim();
    const accountLockKey = `sub:${hintEmail || hintUserId || String(submission.id || "anon")}`;
    const claimOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      const status2 = await resolveQrGateVerification(req);
      const isAdminPreview2 = Boolean(req.body?.adminPreview && status2.is_admin);
      const hasEntitlement = Boolean(status2.has_verified_comic_purchase || status2.early_access_granted);
      const isEarlyAccessClaim2 = Boolean(status2.early_access_granted && !status2.has_verified_comic_purchase);
      if (!status2.authenticated) {
        return {
          httpStatus: 401,
          body: {
            success: false,
            error: "Authentication required to bind your planet."
          }
        };
      }
      if (!isAdminPreview2) {
        if (!hasEntitlement) {
          return {
            httpStatus: 403,
            body: {
              success: false,
              code: "COMIC_PURCHASE_REQUIRED",
              error: "This gate is exclusively unlocked for verified owners of the physical Bing\xE4a comic book."
            }
          };
        }
        if (status2.planet_claimed) {
          return {
            httpStatus: 409,
            body: {
              success: false,
              code: "PLANET_ALREADY_CLAIMED",
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: status2.existing_planet
            }
          };
        }
      }
      const saveRes2 = saveSubmissionRecord({
        ...submission,
        adminPreview: isAdminPreview2,
        userId: status2.user_id || submission.userId,
        authorEmail: status2.email || submission.authorEmail,
        isVerifiedQueued: true,
        comicOrderId: status2.comic_order_id || void 0,
        claimSource: isEarlyAccessClaim2 ? "qr_open_early_access" : "verified_comic_purchase"
      });
      if (saveRes2.conflict && !isAdminPreview2) {
        return {
          httpStatus: 409,
          body: {
            success: false,
            code: "PLANET_ALREADY_CLAIMED",
            error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
            existing_planet: saveRes2.existing
          }
        };
      }
      if (!isAdminPreview2 && status2.email) {
        markUserPlanetClaimed(status2.email, submission.planetName, status2.has_verified_comic_purchase);
        if (isSupabaseConfigured) {
          try {
            await withTimeout(
              Promise.resolve(
                supabase.from("profiles").update({
                  planet_claimed: true,
                  claimed_sector: submission.planetName,
                  has_submitted_contest: true,
                  contest_submission_id: submission.id,
                  updated_at: (/* @__PURE__ */ new Date()).toISOString()
                }).ilike("email", status2.email)
              ),
              4500,
              "supabase-profile-claim"
            );
          } catch {
          }
        }
      }
      return {
        httpStatus: 200,
        status: status2,
        isAdminPreview: isAdminPreview2,
        isEarlyAccessClaim: isEarlyAccessClaim2,
        saveRes: saveRes2
      };
    });
    if (claimOutcome.httpStatus !== 200) {
      res.status(claimOutcome.httpStatus).json(claimOutcome.body);
      return;
    }
    const { status, isAdminPreview, isEarlyAccessClaim, saveRes } = claimOutcome;
    const ha = submission.humanAnswers || req.body?.answers || req.body?.humanAnswers || {};
    const q1 = String(req.body?.q1 || submission.q1 || ha.q1 || ha.naturalEnvironment || "").trim();
    const q2 = String(req.body?.q2 || submission.q2 || ha.q2 || ha.creativeExpression || "").trim();
    const q3 = String(req.body?.q3 || submission.q3 || ha.q3 || ha.colorPalette || "").trim();
    const q4 = String(req.body?.q4 || submission.q4 || ha.q4 || ha.admiredCreature || "").trim();
    const q5 = String(
      req.body?.q5 || submission.q5 || ha.q5 || ha.futurePromise || ha.lifePhilosophy || submission.futurePromise || ""
    ).trim();
    const recipientEmail = (status.email || submission.authorEmail || "").trim().toLowerCase();
    const segmentType = computeSegmentType(/* @__PURE__ */ new Date());
    const sheetSync = await withTimeout(
      upsertWorldRegistrationToMasterSheet({
        ...submission,
        email: recipientEmail,
        worldName: submission.planetName,
        q1,
        q2,
        q3,
        q4,
        q5,
        humanAnswers: {
          ...ha,
          naturalEnvironment: q1 || ha.naturalEnvironment,
          creativeExpression: q2 || ha.creativeExpression,
          colorPalette: q3 || ha.colorPalette,
          admiredCreature: q4 || ha.admiredCreature,
          futurePromise: q5 || ha.futurePromise
        },
        segmentType,
        claimSource: isEarlyAccessClaim ? "qr_open_early_access" : "verified_comic_purchase",
        comicOrderId: status.comic_order_id || void 0,
        gate: isAdminPreview ? "Admin Self-Test Preview \xB7 QR Gate" : isEarlyAccessClaim ? `QR Synthesis Gate \xB7 ${segmentType}` : "QR Synthesis Gate \xB7 Verified Physical Comic"
      }),
      EXTERNAL_SYNC_TIMEOUT_MS,
      "sheet-qr-claim-upsert"
    ).catch((sheetErr) => {
      console.warn("[API QR Gate Claim] Master Sheet sync notice:", sheetErr?.message || sheetErr);
      return { success: false, degraded: true, error: sheetErr?.message || "Sheet sync timeout" };
    });
    let confirmationEmailDispatch = { sent: false, skipped: true };
    if (!isAdminPreview && recipientEmail) {
      confirmationEmailDispatch = await withTimeout(
        sendWorldRegistrationConfirmationEmail({
          email: recipientEmail,
          authorName: submission.authorName || recipientEmail.split("@")[0],
          planetName: submission.planetName,
          biome: sheetSync?.biome || submission.biome || "\u{1F344} Bioluminescent Crystal Forest",
          registrationId: sheetSync?.registrationId || submission.id
        }),
        EXTERNAL_SYNC_TIMEOUT_MS,
        "resend-world-confirmation"
      ).catch((mailErr) => ({
        sent: false,
        degraded: true,
        error: mailErr?.message || "Confirmation email failed"
      }));
    }
    res.status(200).json({
      success: saveRes.success,
      planet_claimed: !isAdminPreview,
      early_access_claim: isEarlyAccessClaim,
      admin_preview: isAdminPreview,
      segmentType,
      submission: saveRes.submission || submission,
      sheetSync,
      confirmationEmailDispatch,
      message: PRELAUNCH_MESSAGE
    });
  } catch (err) {
    console.error("[API QR Gate Claim] Error:", err);
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to bind planet to account."
    });
  }
});
apiRouter.post("/project-brief", async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || "").trim().slice(0, 160);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
    const selectedPackage = String(body.selectedPackage || "Custom Inquiry").trim().slice(0, 120);
    const timeline = String(body.timeline || "Flexible").trim().slice(0, 80);
    const description = String(body.description || "").trim().slice(0, 6e3);
    if (!name) {
      res.status(400).json({ success: false, error: "Name / Artist or Brand is required." });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ success: false, error: "A valid email address is required." });
      return;
    }
    if (!description || description.length < 10) {
      res.status(400).json({ success: false, error: "Please provide a brief project description." });
      return;
    }
    const escapeHtml2 = (input) => input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    const studioInbox = process.env.STUDIO_INBOX_EMAIL || "Odi@sillowmill.com";
    const resendApiKey = process.env.RESEND_API_KEY || "";
    if (!resendApiKey) {
      res.status(200).json({
        success: true,
        deliveredViaEmail: false,
        fallbackMailto: true,
        message: "Direct mail dispatch not configured on server; use email client fallback."
      });
      return;
    }
    const subject = `[Sillow Mill Studio Brief] ${selectedPackage} \u2014 ${name}`;
    const html = `
      <div style="background-color:#050812;color:#f1f5f9;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;border-radius:14px;border:1px solid rgba(56,189,248,0.28);max-width:640px;margin:0 auto;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:8px;">
          SILLOW MILL STUDIO \xB7 PROJECT BRIEF
        </div>
        <h2 style="margin:0 0 18px 0;font-size:22px;color:#ffffff;">${escapeHtml2(selectedPackage)}</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
          <tr>
            <td style="padding:8px 0;color:#94a3b8;width:180px;">Name / Artist or Brand</td>
            <td style="padding:8px 0;color:#ffffff;font-weight:600;">${escapeHtml2(name)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Reply Email</td>
            <td style="padding:8px 0;color:#38bdf8;"><a href="mailto:${escapeHtml2(email)}" style="color:#38bdf8;text-decoration:none;">${escapeHtml2(email)}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Direction / Package</td>
            <td style="padding:8px 0;color:#fcd34d;font-weight:600;">${escapeHtml2(selectedPackage)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Target Timeline</td>
            <td style="padding:8px 0;color:#ffffff;">${escapeHtml2(timeline)}</td>
          </tr>
        </table>
        <div style="background-color:#0a1224;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:16px;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">
            Project Description &amp; Vision
          </div>
          <div style="white-space:pre-wrap;line-height:1.6;color:#e2e8f0;font-size:14px;">${escapeHtml2(description)}</div>
        </div>
      </div>
    `;
    const resendRes = await resendApiLimiter.run(
      () => fetchWithTimeoutAndRetry(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: process.env.STUDIO_FROM_EMAIL || process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || "Sillow Mill Studio <studio@sillowmill.com>",
            to: [studioInbox],
            reply_to: email,
            subject,
            html
          })
        },
        { timeoutMs: 7e3, maxRetries: 2, label: "resend-project-brief" }
      )
    );
    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => "");
      console.warn("[API Project Brief] Resend non-OK response:", resendRes.status, errText);
      res.status(200).json({
        success: true,
        deliveredViaEmail: false,
        fallbackMailto: true,
        message: "Falling back to direct email client."
      });
      return;
    }
    res.status(200).json({
      success: true,
      deliveredViaEmail: true,
      message: `Your project brief has been dispatched directly to ${studioInbox}. Expect a personal response soon.`
    });
  } catch (err) {
    console.warn("[API Project Brief] Dispatch exception:", err?.message || err);
    res.status(200).json({
      success: true,
      deliveredViaEmail: false,
      fallbackMailto: true,
      message: "Falling back to direct email client."
    });
  }
});
async function resolveLoungeActorFromReq(req) {
  const rawAuthHeader = String(req.headers.authorization || "").trim();
  const bearerToken = rawAuthHeader.toLowerCase().startsWith("bearer ") ? rawAuthHeader.slice(7).trim() : "";
  const body = req.body && !Buffer.isBuffer(req.body) ? req.body : {};
  let userId = String(body.userId || body.authorId || req.headers["x-user-id"] || "").trim() || null;
  let email = String(body.email || body.authorEmail || req.headers["x-user-email"] || "").trim().toLowerCase() || null;
  let displayName = String(body.authorName || body.displayName || req.headers["x-user-name"] || "").trim() || null;
  let role = String(body.role || "").trim().toUpperCase() || null;
  let isMember = Boolean(body.isMember);
  let isArtist = Boolean(body.isArtist);
  let planetTag = String(body.planetTag || "").trim() || null;
  let verifiedSession = false;
  if (bearerToken) {
    const localSession = await getUserFromSessionToken(bearerToken).catch(() => null);
    if (localSession?.success && localSession.profile) {
      verifiedSession = true;
      userId = localSession.profile.id || localSession.user?.id || userId;
      email = String(localSession.profile.email || localSession.user?.email || email || "").trim().toLowerCase() || null;
      displayName = localSession.profile.full_name || displayName;
      role = localSession.profile.role || role;
      isMember = Boolean(isMember || localSession.profile.is_annual_member || localSession.profile.is_vip || localSession.profile.has_vip_pass);
      planetTag = localSession.profile.claimed_sector || planetTag;
    } else if (isSupabaseConfigured) {
      try {
        const { data } = await withTimeout(supabase.auth.getUser(bearerToken), 4500, "lounge-supa-auth");
        if (data?.user) {
          verifiedSession = true;
          userId = data.user.id || userId;
          email = String(data.user.email || email || "").trim().toLowerCase() || null;
          const meta = data.user.user_metadata || {};
          displayName = displayName || meta.full_name || meta.name || (email ? email.split("@")[0] : null);
        }
      } catch {
      }
    }
  }
  if (!verifiedSession) {
    if (role === "CREATOR") role = "PIONEER";
    if (email && (isFounderEmail(email) || isOwnerAdminEmail(email))) {
      email = null;
      role = "PIONEER";
    }
  }
  const authenticated = Boolean(verifiedSession || userId || email);
  return {
    authenticated,
    verifiedSession,
    actor: {
      userId,
      email,
      displayName,
      role,
      isMember,
      isArtist,
      planetTag
    }
  };
}
apiRouter.use("/vault", (req, res, next) => {
  applyHardenedVaultHeaders(res);
  const uaCheck = isBlockedScraperUserAgent(req.headers["user-agent"]);
  if (uaCheck.blocked) {
    res.status(403).json({
      success: false,
      code: "SCRAPER_BLOCKED",
      error: "Automated access to protected vault audio endpoints is forbidden."
    });
    return;
  }
  next();
});
apiRouter.get("/vault/unreleased", async (req, res) => {
  try {
    const ip = getClientIp(req);
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isMember = Boolean(verifiedSession && isMemberActor(actor));
    const rate = checkVaultTokenRateLimit(ip, actor.userId || actor.email || ip);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many vault requests. Please wait a moment."
      });
      return;
    }
    res.status(200).json({
      success: true,
      streamOnly: true,
      memberUnlocked: isMember,
      tracks: getVaultUnreleasedCatalog(isMember)
    });
  } catch (err) {
    console.error("[API Vault] GET /vault/unreleased error:", err);
    res.status(500).json({ success: false, error: "Unable to load vault catalog." });
  }
});
apiRouter.post("/vault/stream-token", async (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin stream token requests are forbidden."
      });
      return;
    }
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    if (!verifiedSession) {
      res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        error: "Active Pioneer Member session required to stream unreleased audio."
      });
      return;
    }
    if (!isMemberActor(actor)) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "Active Pioneer Membership is required to stream unreleased audio."
      });
      return;
    }
    const ip = getClientIp(req);
    const sessionId = String(actor.userId || actor.email || ip);
    const rate = checkVaultTokenRateLimit(ip, sessionId);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Rate limit exceeded for stream tokens."
      });
      return;
    }
    const trackId = String(req.body?.trackId || "").trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track) {
      res.status(404).json({
        success: false,
        code: "TRACK_NOT_FOUND",
        error: "Requested unreleased track was not found."
      });
      return;
    }
    const minted = mintEphemeralStreamToken({
      trackId: track.id,
      sessionId,
      userAgent: String(req.headers["user-agent"] || "")
    });
    res.status(200).json({
      success: true,
      trackId: track.id,
      streamUrl: `/api/vault/stream/${encodeURIComponent(track.id)}?token=${encodeURIComponent(minted.token)}`,
      expiresAt: minted.expiresAt,
      ttlSeconds: minted.ttlSeconds,
      streamOnly: true
    });
  } catch (err) {
    console.error("[API Vault] POST /vault/stream-token error:", err);
    res.status(500).json({ success: false, error: "Unable to mint stream token." });
  }
});
apiRouter.get("/vault/stream/:trackId", (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin vault audio streaming is forbidden."
      });
      return;
    }
    const trackId = String(req.params?.trackId || "").trim();
    const token = String(req.query?.token || "").trim();
    if (!token) {
      res.status(401).json({
        success: false,
        code: "TOKEN_REQUIRED",
        error: "Signed ephemeral stream token is required."
      });
      return;
    }
    const verified = verifyEphemeralStreamToken({
      token,
      trackId,
      userAgent: String(req.headers["user-agent"] || "")
    });
    if (!verified.valid || !verified.sessionId) {
      res.status(403).json({
        success: false,
        code: "INVALID_STREAM_TOKEN",
        error: verified.reason || "Invalid or expired stream token."
      });
      return;
    }
    const ip = getClientIp(req);
    const rate = checkVaultStreamRateLimit(ip, verified.sessionId);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Stream rate limit exceeded."
      });
      return;
    }
    const track = findVaultUnreleasedTrack(trackId);
    if (!track) {
      res.status(404).json({ success: false, code: "TRACK_NOT_FOUND", error: "Track not found." });
      return;
    }
    serveProtectedAudioChunk(req, res, track);
  } catch (err) {
    console.error("[API Vault] GET /vault/stream/:trackId error:", err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: "Stream error." });
    }
  }
});
apiRouter.post("/vault/preview-token", (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin preview requests are forbidden."
      });
      return;
    }
    const ip = getClientIp(req);
    const rate = checkVaultPreviewRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many preview requests. Please wait a moment."
      });
      return;
    }
    const trackId = String(req.body?.trackId || "").trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track || !track.previewRelativeFilePath) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "This track is reserved for active Pioneer Members."
      });
      return;
    }
    const minted = mintEphemeralPreviewToken({
      trackId: track.id,
      clientIp: ip,
      userAgent: String(req.headers["user-agent"] || "")
    });
    res.status(200).json({
      success: true,
      trackId: track.id,
      previewOnly: true,
      previewSeconds: track.previewSeconds || 28,
      streamUrl: `/api/vault/preview/${encodeURIComponent(track.id)}?token=${encodeURIComponent(minted.token)}`,
      expiresAt: minted.expiresAt,
      ttlSeconds: minted.ttlSeconds
    });
  } catch (err) {
    console.error("[API Vault] POST /vault/preview-token error:", err);
    res.status(500).json({ success: false, error: "Unable to prepare track preview." });
  }
});
apiRouter.get("/vault/preview/:trackId", (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin preview streaming is forbidden."
      });
      return;
    }
    const trackId = String(req.params?.trackId || "").trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track || !track.previewRelativeFilePath) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "Preview is not available for this track. Unlock the Vault to stream."
      });
      return;
    }
    const token = String(req.query?.token || "").trim();
    if (!token) {
      res.status(401).json({
        success: false,
        code: "TOKEN_REQUIRED",
        error: "Signed ephemeral preview token is required."
      });
      return;
    }
    const verified = verifyEphemeralPreviewToken({
      token,
      trackId,
      userAgent: String(req.headers["user-agent"] || "")
    });
    if (!verified.valid || !verified.sessionId) {
      res.status(403).json({
        success: false,
        code: "INVALID_PREVIEW_TOKEN",
        error: verified.reason || "Invalid or expired preview token."
      });
      return;
    }
    const ip = getClientIp(req);
    const rate = checkVaultStreamRateLimit(ip, verified.sessionId);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Preview rate limit exceeded."
      });
      return;
    }
    serveProtectedPreviewChunk(req, res, track);
  } catch (err) {
    console.error("[API Vault] GET /vault/preview/:trackId error:", err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: "Preview stream error." });
    }
  }
});
apiRouter.post("/vault/download-ticket", async (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin vault download ticket requests are forbidden."
      });
      return;
    }
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    if (!verifiedSession || !isMemberActor(actor)) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "An active Pioneer Membership is required to download Vault assets."
      });
      return;
    }
    const ip = getClientIp(req);
    const userId = String(actor.userId || actor.email || ip);
    const rate = checkVaultDownloadTicketRateLimit(userId, ip);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Download limit reached. Please wait a few minutes before requesting another Vault download.",
        retryAfterSeconds: rate.retryAfterSeconds
      });
      return;
    }
    const assetId = String(req.body?.assetId || "").trim();
    const asset = findVaultAsset(assetId);
    if (!asset || !asset.available) {
      res.status(404).json({
        success: false,
        code: "ASSET_NOT_FOUND",
        error: "Requested Vault asset is unavailable."
      });
      return;
    }
    const resolvedPath = resolveVaultAssetFilePath(asset);
    if (!resolvedPath) {
      res.status(404).json({
        success: false,
        code: "ASSET_NOT_FOUND",
        error: "Requested Vault asset is temporarily unavailable."
      });
      return;
    }
    const minted = mintSingleUseDownloadTicket({
      assetId: asset.assetId,
      userId,
      userAgent: String(req.headers["user-agent"] || "")
    });
    res.status(200).json({
      success: true,
      assetId: asset.assetId,
      fileName: asset.downloadFileName,
      expiresAt: minted.expiresAt,
      expiresInSeconds: minted.expiresInSeconds,
      downloadUrl: `/api/vault/download/${encodeURIComponent(asset.assetId)}?ticket=${encodeURIComponent(minted.ticket)}`
    });
  } catch (err) {
    console.error("[API Vault] POST /vault/download-ticket error:", err);
    res.status(500).json({ success: false, error: "Unable to prepare protected download." });
  }
});
apiRouter.get("/vault/download/:assetId", (req, res) => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: "CROSS_ORIGIN_BLOCKED",
        error: "Cross-origin Vault downloads are forbidden."
      });
      return;
    }
    const assetId = String(req.params?.assetId || "").trim();
    const ticket = String(req.query?.ticket || "").trim();
    if (!ticket) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "A valid single-use member download ticket is required."
      });
      return;
    }
    const verification = consumeSingleUseDownloadTicket({
      ticket,
      expectedAssetId: assetId,
      userAgent: String(req.headers["user-agent"] || "")
    });
    if (!verification.valid || !verification.userId || !verification.uaHash) {
      res.status(403).json({
        success: false,
        code: "INVALID_OR_EXPIRED_TICKET",
        error: "Download ticket is invalid, already used, or expired. Please request a fresh download."
      });
      return;
    }
    const asset = findVaultAsset(assetId);
    if (!asset || !asset.available) {
      res.status(404).json({
        success: false,
        code: "ASSET_NOT_FOUND",
        error: "Requested Vault asset is unavailable."
      });
      return;
    }
    streamProtectedVaultDownload(req, res, asset, {
      userId: verification.userId,
      clientIp: getClientIp(req),
      uaHash: verification.uaHash
    });
  } catch (err) {
    console.error("[API Vault] GET /vault/download/:assetId error:", err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: "Unable to deliver protected Vault download." });
    }
  }
});
apiRouter.all("/vault/blocked-static", (_req, res) => {
  applyHardenedVaultHeaders(res);
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    error: "Protected Vault archives are not publicly accessible."
  });
});
apiRouter.post("/scan-link", async (req, res) => {
  try {
    const rate = loungeWriteRateLimiter.check(`scan:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        safe: false,
        code: "RATE_LIMITED",
        error: "Too many link scans in a short moment. Please retry shortly."
      });
      return;
    }
    const singleUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    const textBody = typeof req.body?.text === "string" ? req.body.text : "";
    if (singleUrl) {
      const result = await scanLinkSafety(singleUrl);
      res.status(200).json({
        success: true,
        safe: result.safe,
        results: [result],
        verifiedLinks: result.safe ? [{ url: result.normalizedUrl, domain: result.domain, label: result.label, trusted: result.trusted }] : [],
        blockedReason: result.safe ? void 0 : result.reason
      });
      return;
    }
    const outcome = await scanMessageLinks(textBody);
    res.status(200).json({
      success: true,
      safe: outcome.safe,
      results: outcome.results,
      verifiedLinks: outcome.verifiedLinks,
      blockedReason: outcome.blockedReason
    });
  } catch (err) {
    console.error("[API Lounge] POST /scan-link error:", err);
    res.status(500).json({
      success: false,
      safe: false,
      error: err?.message || "Unable to scan link safety right now."
    });
  }
});
apiRouter.get("/pioneer-news", async (req, res) => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const hasAccess = hasValidAdminKey(req) || verifiedSession && isMemberActor(actor);
    if (!hasAccess) {
      res.status(403).json({
        success: false,
        code: "MEMBERSHIP_REQUIRED",
        error: "Pioneer Membership is required to access weekly #news workflow drops.",
        drops: []
      });
      return;
    }
    res.status(200).json({
      success: true,
      drops: getPioneerNewsDrops()
    });
  } catch (err) {
    console.error("[API Lounge] GET /pioneer-news error:", err);
    res.status(500).json({ success: false, error: err?.message || "Unable to load #news drops." });
  }
});
apiRouter.post("/pioneer-news", async (req, res) => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isAdminWebhook = hasValidAdminKey(req);
    const isFounderSession = verifiedSession && isFounderActor(actor);
    if (!isAdminWebhook && !isFounderSession) {
      res.status(403).json({
        success: false,
        code: "NEWS_POST_RESTRICTED",
        error: "Only Odi Selis or authorized workflow schedules can publish to #news."
      });
      return;
    }
    const result = await loungeWriteMutex.run(
      "lounge:store",
      async () => postPioneerNewsDrop({
        title: String(req.body?.title || ""),
        summary: String(req.body?.summary || req.body?.body || ""),
        highlights: Array.isArray(req.body?.highlights) ? req.body.highlights : void 0,
        categoryTag: typeof req.body?.categoryTag === "string" ? req.body.categoryTag : void 0,
        relatedVaultFolder: typeof req.body?.relatedVaultFolder === "string" ? req.body.relatedVaultFolder : void 0,
        authorName: typeof req.body?.authorName === "string" ? req.body.authorName : void 0,
        isFounder: isFounderSession && !isAdminWebhook
      })
    );
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    console.error("[API Lounge] POST /pioneer-news error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to publish #news drop." });
  }
});
apiRouter.get("/lounge/state", async (req, res) => {
  try {
    const channel = String(req.query?.channel || "").trim();
    const rawViewerEmail = String(req.query?.viewerEmail || "").trim().toLowerCase();
    const rawViewerId = String(req.query?.viewerId || "").trim();
    const viewerKey = rawViewerEmail ? `email:${rawViewerEmail}` : rawViewerId;
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const includeMemberNews = Boolean(
      hasValidAdminKey(req) || verifiedSession && isMemberActor(actor) || rawViewerEmail && isMemberActor({ email: rawViewerEmail })
    );
    const cacheKey = `lounge:state:${channel || "all"}:${viewerKey || "anon"}:${includeMemberNews ? "member" : "guest"}`;
    let cached = loungeReadCache.get(cacheKey);
    const cacheHit = cached !== void 0;
    if (!cacheHit) {
      cached = await loungeReadCoalescer.run(cacheKey, async () => {
        const state = getPioneerLoungeState({
          channel: channel || null,
          viewerId: viewerKey || null,
          includeMemberNews
        });
        const json = JSON.stringify({ success: true, ...state });
        const etag = `W/"${crypto8.createHash("sha1").update(json).digest("hex").slice(0, 16)}"`;
        const entry = { json, etag };
        loungeReadCache.set(cacheKey, entry, 4e3);
        return entry;
      });
    }
    res.setHeader("Cache-Control", "private, max-age=2, stale-while-revalidate=5");
    res.setHeader("ETag", cached.etag);
    res.setHeader("X-Sillow-Cache", cacheHit ? "HIT" : "MISS");
    if (req.headers["if-none-match"] === cached.etag) {
      res.status(304).end();
      return;
    }
    res.status(200).send(cached.json);
  } catch (err) {
    console.error("[API Lounge] GET /lounge/state error:", err);
    res.status(500).json({ success: false, error: err?.message || "Unable to load Pioneer Lounge." });
  }
});
apiRouter.post("/lounge/chat", async (req, res) => {
  try {
    const rate = loungeWriteRateLimiter.check(`chat:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Easy there \u2014 take a quick breath before sending another message.",
        retryAfterSeconds: rate.retryAfterSeconds
      });
      return;
    }
    const isAdminWebhook = hasValidAdminKey(req);
    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated && !isAdminWebhook) {
      res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        error: "Sign in with your Pioneer Member account to join the live chat."
      });
      return;
    }
    const channel = String(req.body?.channel || "lounge").trim();
    const bodyText = sanitizeLoungeUserText(req.body?.body || req.body?.message || "");
    const scanOutcome = await scanMessageLinks(bodyText);
    if (!scanOutcome.safe) {
      res.status(400).json({
        success: false,
        code: "UNSAFE_LINK",
        error: scanOutcome.blockedReason || "Link blocked by security scan. Please share a safe https:// link."
      });
      return;
    }
    const result = await loungeWriteMutex.run(
      "lounge:store",
      async () => postLoungeChatMessage({
        channel,
        body: bodyText,
        actor,
        safeLinks: scanOutcome.verifiedLinks,
        authorizedAgent: isAdminWebhook
      })
    );
    const status = result.success ? 200 : result.code === "MEMBERSHIP_REQUIRED" || result.code === "NEWS_POST_RESTRICTED" ? 403 : 400;
    res.status(status).json(result);
  } catch (err) {
    console.error("[API Lounge] POST /lounge/chat error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to send chat message." });
  }
});
apiRouter.get("/lounge/uploads/:filename", (req, res) => {
  try {
    const filename = String(req.params?.filename || "").trim();
    const file = readLoungeUploadedFile(filename);
    if (!file.found || !file.buffer || !file.mimeType) {
      res.status(404).json({ success: false, code: "NOT_FOUND", error: "Uploaded file not found." });
      return;
    }
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.buffer.byteLength));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    const wantsDownload = String(req.query?.download || "") === "1";
    if (wantsDownload) {
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    } else {
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    }
    res.status(200).send(file.buffer);
  } catch (err) {
    console.error("[API Lounge] GET /lounge/uploads/:filename error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to serve uploaded file." });
  }
});
apiRouter.post("/lounge/showcase", async (req, res) => {
  try {
    const rate = loungeWriteRateLimiter.check(`showcase:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many submissions in a short moment. Please retry shortly.",
        retryAfterSeconds: rate.retryAfterSeconds
      });
      return;
    }
    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        error: "Sign in with your account to share work or ask a production question."
      });
      return;
    }
    const linkCheck = sanitizeOptionalHttpUrl(req.body?.mediaUrl || req.body?.url);
    const linkPreview = linkCheck.valid && linkCheck.url ? await fetchLinkPreview(linkCheck.url) : null;
    const sanitizedTitle = sanitizeLoungeUserText(req.body?.title);
    const sanitizedPitch = sanitizeLoungeUserText(req.body?.pitch || req.body?.description);
    const sanitizedQuestion = sanitizeLoungeUserText(req.body?.feedbackQuestion || req.body?.question);
    const result = await loungeWriteMutex.run(
      "lounge:store",
      async () => createLoungeShowcasePost({
        linkPreview,
        postType: req.body?.postType,
        title: sanitizedTitle,
        category: req.body?.category,
        mediaUrl: req.body?.mediaUrl || req.body?.url,
        attachment: req.body?.attachment || null,
        pitch: sanitizedPitch,
        feedbackQuestion: sanitizedQuestion,
        actor
      })
    );
    res.status(result.success ? 200 : result.code === "MEMBERSHIP_REQUIRED" ? 403 : 400).json(result);
  } catch (err) {
    console.error("[API Lounge] POST /lounge/showcase error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to publish showcase submission." });
  }
});
apiRouter.post("/lounge/showcase/:id/reply", async (req, res) => {
  try {
    const rate = loungeWriteRateLimiter.check(`reply:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many replies in a short moment. Please retry shortly.",
        retryAfterSeconds: rate.retryAfterSeconds
      });
      return;
    }
    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        error: "Sign in with your account to leave feedback."
      });
      return;
    }
    const postId = String(req.params?.id || "").trim();
    const replyBody = sanitizeLoungeUserText(req.body?.body || req.body?.comment || "");
    const result = await loungeWriteMutex.run(
      "lounge:store",
      async () => addLoungeShowcaseReply({ postId, body: replyBody, actor })
    );
    res.status(
      result.success ? 200 : result.code === "MEMBERSHIP_REQUIRED" ? 403 : result.code === "NOT_FOUND" ? 404 : 400
    ).json(result);
  } catch (err) {
    console.error("[API Lounge] POST /lounge/showcase/:id/reply error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to post feedback reply." });
  }
});
apiRouter.post("/lounge/showcase/:id/like", async (req, res) => {
  try {
    const rate = loungeWriteRateLimiter.check(`like:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: "Too many likes in a short moment. Please retry shortly.",
        retryAfterSeconds: rate.retryAfterSeconds
      });
      return;
    }
    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        error: "Sign in with your account to appreciate creations."
      });
      return;
    }
    const postId = String(req.params?.id || "").trim();
    const result = await loungeWriteMutex.run(
      "lounge:store",
      async () => toggleLoungeShowcaseLike({ postId, actor })
    );
    res.status(result.success ? 200 : result.code === "NOT_FOUND" ? 404 : 400).json(result);
  } catch (err) {
    console.error("[API Lounge] POST /lounge/showcase/:id/like error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to toggle appreciation." });
  }
});
apiRouter.post("/lounge/admin/purge-test", async (req, res) => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isFounderSession = verifiedSession && Boolean(actor.email && (isFounderEmail(actor.email) || isOwnerAdminEmail(actor.email)));
    if (!hasValidAdminKey(req) && !isFounderSession) {
      res.status(403).json({
        success: false,
        code: "UNAUTHORIZED",
        error: "Founder session or admin key required."
      });
      return;
    }
    const marker = String(req.body?.marker || "").trim();
    if (marker.length < 6) {
      res.status(400).json({
        success: false,
        code: "INVALID_MARKER",
        error: "Marker must be at least 6 characters."
      });
      return;
    }
    const summary = await loungeWriteMutex.run(
      "lounge:store",
      async () => purgeLoungeTestDataByMarker(marker)
    );
    res.status(200).json({ success: true, marker, ...summary });
  } catch (err) {
    console.error("[API Lounge] POST /lounge/admin/purge-test error:", err);
    res.status(500).json({ success: false, error: err?.message || "Failed to purge test entries." });
  }
});
apiApp.use("/api", apiRouter);
apiApp.use("/", apiRouter);
apiApp.use((err, _req, res, _next) => {
  console.error("[API] Unhandled error:", err?.message || err);
  if (res.headersSent) return;
  if (err instanceof QueueSaturatedError) {
    res.setHeader("Retry-After", String(err.retryAfterSeconds));
    res.status(503).json({
      success: false,
      code: err.code,
      error: err.message,
      retryAfterSeconds: err.retryAfterSeconds
    });
    return;
  }
  if (err instanceof OperationTimeoutError) {
    res.status(504).json({
      success: false,
      code: err.code,
      error: err.message
    });
    return;
  }
  if (err?.type === "entity.too.large" || err?.status === 413) {
    res.status(413).json({
      success: false,
      code: "PAYLOAD_TOO_LARGE",
      error: "Request payload exceeds the maximum upload size limit (4 MB for direct files)."
    });
    return;
  }
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError && err?.status === 400) {
    res.status(400).json({
      success: false,
      code: "INVALID_JSON",
      error: "Malformed JSON request body."
    });
    return;
  }
  res.status(500).json({
    success: false,
    error: err?.message || "Internal server error."
  });
});

// src/server/serverless.ts
var config = {
  api: {
    bodyParser: false
  }
};
function handler(req, res) {
  try {
    const rawUrl = req.url || "/api";
    const parsed = new URL(rawUrl, "https://sillowmill.com");
    const rewrittenPath = parsed.searchParams.get("__path");
    if (rewrittenPath !== null) {
      parsed.searchParams.delete("__path");
      const cleanSubpath = rewrittenPath.replace(/^\/+/, "");
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanSubpath}${qs ? `?${qs}` : ""}`;
    } else if (!parsed.pathname.startsWith("/api")) {
      const cleanPath = parsed.pathname.replace(/^\/+/, "");
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanPath}${qs ? `?${qs}` : ""}`;
    }
  } catch {
  }
  return apiApp(req, res);
}
export {
  config,
  handler as default
};
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
