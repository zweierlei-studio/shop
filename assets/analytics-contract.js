/* ZWEIERLEI Shop Analytics Contract v2.0 (UMD: classic browser <script> + Node tests)
 * Backwards-compatible SPA pageview & event layer:
 * - Preserves all historical Umami event names (no parallel duplicate events)
 * - Captures allowlisted initial landing UTMs once; never overwritten by internal SPA routes
 * - Separates current virtual route (page_group/route_id/sku/drop_id) from landing attribution
 * - Enforces ?notrack=1 opt-out, Shopify Customer Privacy consent, query sanitization & zero PII
 * - Instant rollback via window.__ZWEIERLEI_ANALYTICS_V2 = false
 */
(function (root, factory) {
  const mod = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = mod;
  }
  if (root && typeof root === "object") {
    root.ZWE_ANALYTICS_MODULE = mod;
    if (typeof root.document !== "undefined" && typeof root.location !== "undefined") {
      root.ZWE_ANALYTICS = mod.createBrowserTracker(root);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = "2.0";

  const ALLOWED_CAMPAIGN_PARAMS = Object.freeze([
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "drop_id",
  ]);

  const INTERNAL_HOSTS = new Set([
    "zweierlei.studio",
    "www.zweierlei.studio",
    "shop.zweierlei.studio",
    "checkout.zweierlei.studio",
  ]);

  const PII_KEY_RE = /^(email|e_mail|mail|customer|customer_id|user_id|client_id|name|first_name|last_name|full_name|address|street|city|zip|postal|phone|tel|mobile|token|checkout_token|cart_token|access_token|payment|card|iban|url|href|query|search)$/i;
  const EMAIL_VALUE_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
  const URL_VALUE_RE = /https?:\/\/|mailto:|tel:/i;
  const LONG_DIGITS_RE = /\d{7,}/;
  const SAFE_PARAM_VALUE_RE = /^[a-z0-9._+-]{1,64}$/;
  const SAFE_SKU_RE = /^ZWE-\d{3,5}$/;

  const EVENT_CONTRACT = Object.freeze({
    page_view: { legacy: null, channel: "umami_pageview", description: "Virtual SPA route view" },
    view_item: { legacy: "stueck-angesehen", channel: "umami_event", description: "Product detail viewed" },
    add_to_cart: { legacy: "in-warenkorb", channel: "umami_event", description: "Item added to Shopify cart" },
    remove_from_cart: { legacy: "aus-warenkorb", channel: "umami_event", description: "Item removed from Shopify cart" },
    begin_checkout: { legacy: "checkout-gestartet", channel: "umami_event", description: "Redirect to Shopify checkout" },
    purchase: { legacy: "bestellung-abgeschlossen", channel: "shopify_authoritative", description: "Paid order (Shopify authoritative, idempotent)" },
    refund: { legacy: "bestellung-erstattet", channel: "shopify_authoritative", description: "Order refund/cancellation adjustment (Shopify authoritative)" },
    newsletter_signup_completed: { legacy: "drop-benachrichtigung", channel: "umami_event", description: "Waitlist signup submitted to Brevo" },
    drop_opened: { legacy: "drop-geoeffnet", channel: "lifecycle", description: "Drop window active" },
    drop_closed: { legacy: "drop-geschlossen", channel: "lifecycle", description: "Drop gate active" },
  });

  const PASSTHROUGH_LEGACY_EVENTS = Object.freeze([
    "merkliste-zu-warenkorb",
    "gemerkt",
    "filter-genutzt",
    "tragebild-angesehen",
    "geteilt",
    "wunsch-gesendet",
    "auswahl-geteilt",
    "design-umgeschaltet",
    "sprache-umgeschaltet",
    "instagram-klick",
    "email-klick",
    "studio-website-klick",
    "pinterest-klick",
  ]);

  const LEGACY_TO_CANONICAL = Object.freeze(
    Object.entries(EVENT_CONTRACT).reduce((acc, [canonical, spec]) => {
      if (spec.legacy) acc[spec.legacy] = canonical;
      return acc;
    }, {})
  );

  const CANONICAL_TO_LEGACY = Object.freeze(
    Object.entries(EVENT_CONTRACT).reduce((acc, [canonical, spec]) => {
      if (spec.legacy) acc[canonical] = spec.legacy;
      return acc;
    }, {})
  );

  function sanitizeCampaignValue(raw) {
    if (raw == null) return null;
    const s = String(raw).trim().toLowerCase();
    if (!s || s.length > 64) return null;
    if (EMAIL_VALUE_RE.test(s) || URL_VALUE_RE.test(s) || LONG_DIGITS_RE.test(s)) return null;
    const cleaned = s.replace(/\s+/g, "-");
    return SAFE_PARAM_VALUE_RE.test(cleaned) ? cleaned : null;
  }

  function sanitizeQueryParams(search) {
    const out = {};
    if (!search) return out;
    let params;
    try {
      params = new URLSearchParams(String(search).startsWith("?") ? search : "?" + search);
    } catch {
      return out;
    }
    for (const key of ALLOWED_CAMPAIGN_PARAMS) {
      const val = sanitizeCampaignValue(params.get(key));
      if (val) out[key] = val;
    }
    return out;
  }

  function isInternalReferrer(referrer, currentHost) {
    if (!referrer) return false;
    try {
      const host = new URL(String(referrer)).hostname.toLowerCase();
      if (!host) return false;
      if (currentHost && host === String(currentHost).toLowerCase()) return true;
      return INTERNAL_HOSTS.has(host) || host.endsWith(".zweierlei.studio");
    } catch {
      return false;
    }
  }

  function classifyReferrer(referrer, currentHost) {
    if (!referrer) return { type: "none", host: null };
    try {
      const host = new URL(String(referrer)).hostname.toLowerCase();
      if (!host) return { type: "none", host: null };
      if (isInternalReferrer(referrer, currentHost)) {
        return { type: "internal", host };
      }
      return { type: "external", host };
    } catch {
      return { type: "none", host: null };
    }
  }

  function sanitizeSku(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    const m = s.match(/^(zwe-\d{3,5})\b/i);
    if (m) return m[1].toUpperCase();
    const upper = s.toUpperCase();
    if (SAFE_SKU_RE.test(upper)) return upper;
    const slug = s.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 48);
    return slug || null;
  }

  function resolveShopRoute(hash, options = {}) {
    if (options.gateLocked) {
      return { virtualPath: "/shop/gate", route_id: "shop_gate", page_group: "gate", sku: null };
    }
    const raw = String(hash || "#/").split("?")[0];
    if (raw === "#/gutschein") {
      return { virtualPath: "/shop/gutschein", route_id: "gift_card", page_group: "gift_card", sku: null };
    }
    if (raw.startsWith("#/stueck/")) {
      let handle = raw.slice("#/stueck/".length);
      try { handle = decodeURIComponent(handle); } catch {}
      const sku = sanitizeSku(handle) || "unknown";
      return { virtualPath: "/shop/" + sku, route_id: "product_detail", page_group: "product", sku };
    }
    if (raw.startsWith("#/auswahl/")) {
      return { virtualPath: "/shop/auswahl", route_id: "shared_selection", page_group: "selection", sku: null };
    }
    return { virtualPath: "/shop", route_id: "shop_catalog", page_group: "catalog", sku: null };
  }

  function resolveDropId(dropCfg, landingAttribution) {
    if (landingAttribution && landingAttribution.drop_id) {
      return landingAttribution.drop_id;
    }
    if (dropCfg && typeof dropCfg.id === "string") {
      const clean = sanitizeCampaignValue(dropCfg.id);
      if (clean) return clean;
    }
    if (dropCfg && typeof dropCfg.startAt === "string") {
      const m = dropCfg.startAt.match(/^(\d{4}-\d{2})/);
      if (m) return "drop-" + m[1];
    }
    return "drop-default";
  }

  function parseLandingAttribution({ search = "", referrer = "", currentHost = "" } = {}) {
    const utms = sanitizeQueryParams(search);
    const ref = classifyReferrer(referrer, currentHost);
    return {
      utms,
      has_utm: Object.keys(utms).length > 0,
      referrer_type: ref.type,
      referrer_host: ref.type === "external" ? ref.host : null,
    };
  }

  function buildCartAttributes(dropId, landingUtms) {
    const attrs = [];
    const cleanDrop = sanitizeCampaignValue(dropId);
    if (cleanDrop) attrs.push({ key: "drop_id", value: cleanDrop });
    if (landingUtms && typeof landingUtms === "object") {
      for (const k of ALLOWED_CAMPAIGN_PARAMS) {
        if (k === "drop_id") continue;
        const v = sanitizeCampaignValue(landingUtms[k]);
        if (v) attrs.push({ key: k, value: v });
      }
    }
    return attrs;
  }

  function buildPageViewUrl(virtualPath, landingUtms, isInitialLanding) {
    const cleanPath = String(virtualPath || "/shop").split("?")[0].split("#")[0] || "/shop";
    if (!isInitialLanding || !landingUtms) return cleanPath;
    const qs = new URLSearchParams();
    for (const key of ALLOWED_CAMPAIGN_PARAMS) {
      if (landingUtms[key]) qs.set(key, landingUtms[key]);
    }
    const str = qs.toString();
    return str ? cleanPath + "?" + str : cleanPath;
  }

  function resolveEventNames(name) {
    const raw = String(name || "").trim();
    if (!raw) return null;
    if (EVENT_CONTRACT[raw]) {
      return { umamiName: EVENT_CONTRACT[raw].legacy || raw, canonicalName: raw };
    }
    if (LEGACY_TO_CANONICAL[raw]) {
      return { umamiName: raw, canonicalName: LEGACY_TO_CANONICAL[raw] };
    }
    return { umamiName: raw, canonicalName: raw };
  }

  function sanitizeEventData(data) {
    const out = {};
    if (!data || typeof data !== "object") return out;
    for (const [k, v] of Object.entries(data)) {
      if (!k || PII_KEY_RE.test(k)) continue;
      if (v == null) continue;
      if (typeof v === "number") {
        if (Number.isFinite(v)) out[k] = v;
      } else if (typeof v === "boolean") {
        out[k] = v;
      } else if (typeof v === "string") {
        const s = v.trim();
        if (!s || s.length > 120) continue;
        if (EMAIL_VALUE_RE.test(s) || URL_VALUE_RE.test(s) || LONG_DIGITS_RE.test(s)) continue;
        out[k] = s;
      }
    }
    return out;
  }

  function isOptedOut(win) {
    try {
      if (win?.localStorage?.getItem("umami.disabled") === "1") return true;
    } catch {}
    try {
      const cookie = String(win?.document?.cookie || "");
      if (/(?:^|;\s*)zweierlei_notrack=1(?:;|$)/.test(cookie)) return true;
    } catch {}
    try {
      const p = new URLSearchParams(String(win?.location?.search || "")).get("notrack");
      if (p === "1" || p === "true") return true;
    } catch {}
    return false;
  }

  function isConsentAllowed(win) {
    try {
      const cp = win?.Shopify?.customerPrivacy;
      if (cp && typeof cp.analyticsProcessingAllowed === "function") {
        return cp.analyticsProcessingAllowed() !== false;
      }
      if (cp && typeof cp.currentVisitorConsent === "function") {
        const consent = cp.currentVisitorConsent();
        if (consent && String(consent.analytics || "").toLowerCase() === "no") return false;
      }
    } catch {}
    return true;
  }

  function isV2Enabled(win) {
    return win?.__ZWEIERLEI_ANALYTICS_V2 !== false;
  }

  function createBrowserTracker(win) {
    const landing = parseLandingAttribution({
      search: win?.location?.search || "",
      referrer: win?.document?.referrer || "",
      currentHost: win?.location?.hostname || "",
    });
    const dropCfg = win?.__ZWEIERLEI_DROP || {};
    const dropId = resolveDropId(dropCfg, landing.utms);
    const initialRouteObj = resolveShopRoute(win?.location?.hash || "#/", {
      gateLocked: Boolean(win?.document?.documentElement?.classList?.contains("gate-locked")),
    });

    const state = {
      schemaVersion: SCHEMA_VERSION,
      dropId,
      initialRoute: initialRouteObj.virtualPath,
      landingAttribution: Object.freeze({ ...landing.utms }),
      landingReferrerType: landing.referrer_type,
      landingReferrerHost: landing.referrer_host,
      currentRoute: initialRouteObj,
      overlay: null,
      lastTrackedKey: null,
      pageViewsSent: 0,
      pendingSeq: 0,
      pendingTimer: null,
    };

    function isAllowed() {
      return !isOptedOut(win) && isConsentAllowed(win);
    }

    function activeContext() {
      if (state.overlay === "cart") {
        return { page_group: "cart", route_id: "cart_drawer", sku: state.currentRoute.sku };
      }
      if (state.overlay === "wishlist") {
        return { page_group: "wishlist", route_id: "wishlist_drawer", sku: state.currentRoute.sku };
      }
      return {
        page_group: state.currentRoute.page_group,
        route_id: state.currentRoute.route_id,
        sku: state.currentRoute.sku,
      };
    }

    function attachAttributionProps(target) {
      for (const [k, v] of Object.entries(state.landingAttribution)) {
        target["landing_" + k] = v;
      }
      return target;
    }

    function setOverlayContext(overlayName) {
      state.overlay = overlayName === "cart" || overlayName === "wishlist" ? overlayName : null;
    }

    function trackPageView(virtualPath, meta = {}) {
      try {
        if (!isAllowed()) return false;

        if (!isV2Enabled(win)) {
          const clean = String(virtualPath || "/shop").split("?")[0];
          if (win?.umami && typeof win.umami.track === "function") {
            win.umami.track((props) => ({ ...props, url: clean }));
            return true;
          }
          return false;
        }

        const resolved = meta && meta.route_id && meta.page_group
          ? {
              virtualPath: String(virtualPath || "/shop").split("?")[0],
              route_id: String(meta.route_id),
              page_group: String(meta.page_group),
              sku: meta.sku ? sanitizeSku(meta.sku) : null,
            }
          : resolveShopRoute(meta?.hash ?? win?.location?.hash ?? "#/", {
              gateLocked: Boolean(meta?.gateLocked || virtualPath === "/shop/gate"),
            });

        const pathToUse = virtualPath ? String(virtualPath).split("?")[0] : resolved.virtualPath;
        const routeObj = { ...resolved, virtualPath: pathToUse };
        const routeKey = `${routeObj.virtualPath}|${routeObj.route_id}`;

        state.currentRoute = routeObj;
        state.overlay = null;

        if (state.lastTrackedKey === routeKey) {
          return false;
        }

        if (state.pendingTimer != null) {
          clearTimeout(state.pendingTimer);
          state.pendingTimer = null;
        }

        const seq = ++state.pendingSeq;
        const isInitial = state.pageViewsSent === 0;
        const pageUrl = buildPageViewUrl(routeObj.virtualPath, state.landingAttribution, isInitial);

        const dispatch = (attempt) => {
          if (seq !== state.pendingSeq) return;
          if (!isAllowed()) return;
          try {
            if (win?.umami && typeof win.umami.track === "function") {
              state.lastTrackedKey = routeKey;
              state.pageViewsSent += 1;
              win.umami.track((props) => {
                const next = { ...props, url: pageUrl };
                if (!isInitial || state.landingReferrerType === "internal") {
                  next.referrer = "";
                }
                return next;
              });
              return;
            }
            if (attempt < 10) {
              state.pendingTimer = setTimeout(() => dispatch(attempt + 1), 250);
            }
          } catch {}
        };

        dispatch(0);
        return true;
      } catch {
        return false;
      }
    }

    function trackEvent(name, data = {}) {
      try {
        if (!isAllowed()) return false;
        if (!win?.umami || typeof win.umami.track !== "function") return false;

        if (!isV2Enabled(win)) {
          win.umami.track(name, sanitizeEventData(data));
          return true;
        }

        const names = resolveEventNames(name);
        if (!names) return false;

        const ctx = activeContext();
        const safeData = sanitizeEventData(data);
        const enriched = {
          ...safeData,
          schema_version: SCHEMA_VERSION,
          canonical_event: names.canonicalName,
          page_group: ctx.page_group,
          route_id: ctx.route_id,
          drop_id: state.dropId,
          initial_route: state.initialRoute,
        };
        if (ctx.sku && !enriched.sku) {
          enriched.sku = ctx.sku;
        }
        attachAttributionProps(enriched);
        win.umami.track(names.umamiName, enriched);
        return true;
      } catch {
        return false;
      }
    }

    function getState() {
      const ctx = activeContext();
      return {
        schema_version: SCHEMA_VERSION,
        drop_id: state.dropId,
        initial_route: state.initialRoute,
        current_route: state.currentRoute.virtualPath,
        page_group: ctx.page_group,
        route_id: ctx.route_id,
        sku: ctx.sku,
        landing_attribution: { ...state.landingAttribution },
        landing_referrer_type: state.landingReferrerType,
        landing_referrer_host: state.landingReferrerHost,
        page_views_sent: state.pageViewsSent,
        tracking_allowed: isAllowed(),
      };
    }

    function getCartAttributionAttributes() {
      try {
        if (!isAllowed() || !isV2Enabled(win)) return [];
        return buildCartAttributes(state.dropId, state.landingAttribution);
      } catch {
        return [];
      }
    }

    return {
      SCHEMA_VERSION,
      EVENT_CONTRACT,
      trackPageView,
      trackEvent,
      setOverlayContext,
      getCartAttributionAttributes,
      isAllowed,
      getState,
    };
  }

  function createIdempotencyStore() {
    const seen = new Map();
    return {
      keyFor(evt) {
        const orderId = String(evt?.order_id || evt?.id || "").trim();
        const topic = String(evt?.topic || evt?.event_type || "unknown").trim().toLowerCase();
        const revision = String(evt?.dedupe_key || evt?.refund_id || evt?.transaction_id || evt?.updated_at || "v1").trim();
        if (!orderId) throw new Error("MISSING_ORDER_ID");
        return `${topic}:${orderId}:${revision}`;
      },
      recordOnce(evt, applyFn) {
        const key = this.keyFor(evt);
        if (seen.has(key)) {
          return { applied: false, duplicate: true, key };
        }
        const result = typeof applyFn === "function" ? applyFn(evt) : true;
        seen.set(key, { appliedAt: Date.now(), result });
        return { applied: true, duplicate: false, key, result };
      },
      has(key) {
        return seen.has(key);
      },
      size() {
        return seen.size;
      },
    };
  }

  function roundEur(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function reconcileShopifyOrders(orders, options = {}) {
    const minSampleSize = Number(options.minSampleSize || 0);
    const asOf = options.asOf || new Date().toISOString();
    const list = Array.isArray(orders) ? orders : [];

    const byId = new Map();
    for (const o of list) {
      if (!o || !o.order_id) continue;
      byId.set(String(o.order_id), o);
    }

    let testOrders = 0;
    let cancelledOrders = 0;
    let paidOrders = 0;
    let refundedOrders = 0;
    let grossPaidEur = 0;
    let refundedEur = 0;
    let itemsNet = 0;

    for (const o of byId.values()) {
      if (o.test === true) {
        testOrders++;
        continue;
      }
      if (o.cancelled === true || o.cancelled_at) {
        cancelledOrders++;
        continue;
      }
      const fin = String(o.financial_status || "").toUpperCase();
      if (!["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(fin)) {
        continue;
      }
      const gross = Math.max(0, Number(o.gross_eur || 0));
      const refund = Math.min(gross, Math.max(0, Number(o.refunded_eur || 0)));
      grossPaidEur += gross;
      refundedEur += refund;
      if (refund > 0) refundedOrders++;
      if (fin !== "REFUNDED" && roundEur(gross - refund) > 0) {
        paidOrders++;
        itemsNet += Math.max(0, Number(o.items_count || 0) - Number(o.refunded_items_count || 0));
      }
    }

    const netRevenueEur = roundEur(grossPaidEur - refundedEur);
    const suppressed = minSampleSize > 0 && paidOrders < minSampleSize;

    return {
      source: "shopify_authoritative_reconciled",
      as_of: asOf,
      schema_version: SCHEMA_VERSION,
      confidence: paidOrders >= 30 ? "high" : paidOrders >= 10 ? "medium" : "low",
      sample_size_suppressed: suppressed,
      metrics: suppressed
        ? null
        : {
            net_paid_orders: paidOrders,
            cancelled_orders: cancelledOrders,
            test_orders_excluded: testOrders,
            refunded_orders: refundedOrders,
            gross_paid_eur: roundEur(grossPaidEur),
            refunded_eur: roundEur(refundedEur),
            net_revenue_eur: netRevenueEur,
            net_aov_eur: paidOrders > 0 ? roundEur(netRevenueEur / paidOrders) : 0,
            net_items_sold: itemsNet,
          },
    };
  }

  return {
    SCHEMA_VERSION,
    ALLOWED_CAMPAIGN_PARAMS,
    EVENT_CONTRACT,
    LEGACY_TO_CANONICAL,
    CANONICAL_TO_LEGACY,
    PASSTHROUGH_LEGACY_EVENTS,
    sanitizeCampaignValue,
    sanitizeQueryParams,
    isInternalReferrer,
    classifyReferrer,
    sanitizeSku,
    resolveShopRoute,
    resolveDropId,
    parseLandingAttribution,
    buildCartAttributes,
    buildPageViewUrl,
    resolveEventNames,
    sanitizeEventData,
    isOptedOut,
    isConsentAllowed,
    createBrowserTracker,
    createIdempotencyStore,
    reconcileShopifyOrders,
  };
});
