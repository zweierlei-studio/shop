/* ZWEIERLEI Studio — Live Shopify Headless Storefront (Tokenless Storefront GraphQL API)
 * Works on Shopify Starter (5 €/Monat) and higher plans. Zero secrets in client code.
 * Ready to host on GitHub Pages (zweierlei.studio/shop/ or shop.zweierlei.studio).
 */
(() => {
  "use strict";

  const CONFIG = {
    shopDomain: "zweierlei.myshopify.com",
    storefrontToken: "6e50fcd185853e070a15c360efe4b5ce",
    giftCardEnabled: true, // Still hidden until Shopify lists the native gift card.
    apiVersion: "2026-07",
    cartStorageKey: "zweierlei_shopify_cart_id_v2",
    wishlistStorageKey: "zweierlei_wishlist_v1",
    taxNote: "zzgl. Versand · kein USt.-Ausweis (§ 19 UStG)",
    shippingSummary: "Versand ausschließlich innerhalb Deutschlands: 5,99 € (ab 99,00 € versandkostenfrei). Wir versenden immer montags (bei Feiertagen am nächsten Werktag).",
    colorGroups: [
      { id: "alle", label: "Alle Farbwelten", hex: "#d8d1c5", tag: "" },
      { id: "schwarz", label: "Schwarz & Anthrazit", hex: "#1f1e1c", tag: "farbe-schwarz" },
      { id: "weiss", label: "Weiß & Creme", hex: "#f3eee4", tag: "farbe-weiss" },
      { id: "kobalt", label: "Blau", hex: "#2646b2", tag: "farbe-kobalt" },
      { id: "gruen", label: "Grün & Petrol", hex: "#4a6b5b", tag: "farbe-gruen" },
      { id: "beere", label: "Rot & Beere", hex: "#8b223a", tag: "farbe-beere" },
      { id: "rose", label: "Rosé & Flieder", hex: "#d48ca3", tag: "farbe-rose" },
      { id: "sonne", label: "Gold, Senf & Braun", hex: "#c8962e", tag: "farbe-sonne" },
    ],
    formGroups: [
      { id: "alle", label: "Alle", tags: [] },
      { id: "creolen", label: "Creolen", tags: ["form-creolen"] },
      { id: "stecker", label: "Stecker", tags: ["form-stecker"] },
      { id: "haenger", label: "Hänger", tags: ["form-haenger"] },
    ],
    // Abgeschätzt anhand der 85 × 55 mm Displaykarte (bzw. baugleichem 30-mm-Goldbügel);
    // kann je Produkt jederzeit per Shopify-Tag "masse-4,5x2,0cm" überschrieben werden.
    estimatedSizes: {
      "zwe-004-bluete-bordeaux": "ca. 5,2 × 2,2 cm",
      "zwe-005-salbei-facette": "ca. 5,0 × 1,9 cm",
      "zwe-009-knoten-himbeere": "ca. 1,3 × 1,3 cm",
      "zwe-012-bluete-taubenblau": "ca. 3,6 × 3,3 cm",
      "zwe-014-blaue-tropfen": "ca. 5,4 × 1,5 cm",
      "zwe-016-marmor-stecker": "ca. 1,1 × 0,7 cm",
      "zwe-017-goldbluete": "ca. 4,4 × 3,2 cm",
      "zwe-018-perlen-creole": "ca. 2,7 × 2,7 cm",
      "zwe-019-salbei-oval": "ca. 4,4 × 1,6 cm",
      "zwe-020-gold-faecher": "ca. 5,0 × 2,2 cm",
      "zwe-021-flieder-mosaik": "ca. 3,6 × 1,0 cm",
      "zwe-022-bordeaux-mix": "ca. 4,8 × 2,2 cm",
      "zwe-023-rose-creole": "ca. 4,0 × 1,7 cm",
      "zwe-024-blau-creme": "ca. 3,7 × 1,8 cm",
      "zwe-025-salbei-ringe": "ca. 4,8 × 2,4 cm",
    },
    aiWearSkus: new Set([
      "ZWE-001", "ZWE-002", "ZWE-003", "ZWE-004", "ZWE-005", "ZWE-006",
      "ZWE-007", "ZWE-008", "ZWE-009", "ZWE-011", "ZWE-012", "ZWE-013",
      "ZWE-014", "ZWE-015", "ZWE-016", "ZWE-017", "ZWE-018", "ZWE-019",
      "ZWE-020", "ZWE-021", "ZWE-022", "ZWE-023", "ZWE-024", "ZWE-025",
    ]),
  };

  const ENDPOINT = `https://${CONFIG.shopDomain}/api/${CONFIG.apiVersion}/graphql.json`;

  const mainEl = document.getElementById("MainContent");
  const headerLeft = document.querySelector("[data-header-left]");
  const backdrop = document.querySelector("[data-drawer-backdrop]");
  const cartDrawer = document.querySelector("[data-cart-drawer]");
  const wishlistDrawer = document.querySelector("[data-wishlist-drawer]");
  const shareSheet = document.querySelector("[data-share-sheet]");
  const shareHeading = document.querySelector("[data-share-heading]");
  const shareSub = document.querySelector("[data-share-sub]");
  const shareBody = document.querySelector("[data-share-body]");
  const checkoutBtn = document.querySelector("[data-checkout-btn]");
  const cartFeedback = document.querySelector("[data-cart-feedback]");
  const wishlistFeedback = document.querySelector("[data-wishlist-feedback]");
  const wishlistAddAllBtn = document.querySelector("[data-wish-add-all]");
  const wishlistOpenCartBtn = document.querySelector("[data-wish-open-cart]");
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImg = document.querySelector("[data-lightbox-img]");
  const lightboxAiNote = document.querySelector("[data-lightbox-ai-note]");
  const photoView = lightbox.querySelector(".sig-modal__view");
  const zoomIn = lightbox.querySelector("[data-zoom-in]");
  const zoomOut = lightbox.querySelector("[data-zoom-out]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  let catalog = [];
  let catalogLoaded = false;
  let shopPolicies = {};
  let cart = null;
  let cartBusy = false;
  let wishlistBulkBusy = false;
  const GALLERY_PAGE_SIZE = 72;
  const POPULARITY_TOP_COUNT = 20;
  const POPULARITY_POOL_SIZE = 45;
  let filterColor = "alle";
  let filterForm = "alle";
  let sortMode = "recommended";
  let visibleLimit = GALLERY_PAGE_SIZE;
  let popularityScores = {};
  const sessionSortSeed = (() => {
    try {
      const k = "zweierlei_sort_seed_v1";
      const existing = Number(sessionStorage.getItem(k));
      if (Number.isFinite(existing) && existing > 0) return existing;
      const fresh = (Math.floor(Math.random() * 0x7fffffff) + 1) >>> 0;
      sessionStorage.setItem(k, String(fresh));
      return fresh;
    } catch {
      return (Math.floor(Math.random() * 0x7fffffff) + 1) >>> 0;
    }
  })();
  let wishlist = loadWishlist();

  async function loadPopularity() {
    try {
      const res = await fetch("assets/popularity.json", { cache: "default" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.scores === "object" && data.scores) {
        popularityScores = data.scores;
      }
    } catch {}
  }

  function hash01(str, seed) {
    let h = (2166136261 ^ seed) >>> 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  function productPriceAmount(p) {
    const v = p.variants?.nodes?.find((x) => x.availableForSale) || p.variants?.nodes?.[0];
    return Number(v?.price?.amount ?? p.priceRange?.minVariantPrice?.amount ?? 0);
  }

  function productPopularity(p) {
    const sku = skuFromHandle(p.handle);
    return Number(popularityScores[sku] || 0);
  }

  function productVarietyKey(p) {
    const tags = (p.tags || []).map((x) => x.toLowerCase());
    const col = tags.find((x) => x.startsWith("farbe-")) || "";
    const form = tags.find((x) => x.startsWith("form-")) || "";
    return { col, form };
  }

  function interleaveVariety(list, lookahead = 10) {
    const pool = list.slice();
    const out = [];
    while (pool.length) {
      const prev = out.length ? productVarietyKey(out[out.length - 1]) : null;
      const prev2 = out.length > 1 ? productVarietyKey(out[out.length - 2]) : null;
      let pickIdx = 0;
      if (prev) {
        const limit = Math.min(pool.length, lookahead);
        let bestIdx = 0;
        let bestPenalty = Infinity;
        for (let i = 0; i < limit; i++) {
          const cur = productVarietyKey(pool[i]);
          let pen = i * 0.15;
          if (cur.col && cur.col === prev.col) pen += 4;
          if (cur.form && cur.form === prev.form) pen += 1.5;
          if (prev2 && cur.col && cur.col === prev2.col) pen += 1.2;
          if (pen < bestPenalty) {
            bestPenalty = pen;
            bestIdx = i;
          }
          if (pen === 0) break;
        }
        pickIdx = bestIdx;
      }
      out.push(pool.splice(pickIdx, 1)[0]);
    }
    return out;
  }

  function sortCatalogList(items, topCount = POPULARITY_TOP_COUNT) {
    if (sortMode === "newest") return items.slice();
    if (sortMode === "price_asc") {
      return items.slice().sort((a, b) => (productPriceAmount(a) - productPriceAmount(b)) || (productPopularity(b) - productPopularity(a)));
    }
    if (sortMode === "price_desc") {
      return items.slice().sort((a, b) => (productPriceAmount(b) - productPriceAmount(a)) || (productPopularity(b) - productPopularity(a)));
    }
    // "recommended" (default): Top 19 (+ Gift Card = 20) or Top 20 popular highlights + weighted session-random discovery
    const withMeta = items.map((p) => ({
      p,
      score: productPopularity(p),
      r: hash01(p.handle, sessionSortSeed),
    }));
    const scored = withMeta
      .filter((x) => x.score > 0)
      .sort((a, b) => (b.score * (0.84 + 0.32 * b.r)) - (a.score * (0.84 + 0.32 * a.r)));

    const topCandidates = scored.slice(0, POPULARITY_POOL_SIZE).map((x) => x.p);
    const zone1 = interleaveVariety(topCandidates).slice(0, topCount);
    const zone1Handles = new Set(zone1.map((p) => p.handle));

    const rest = withMeta
      .filter((x) => !zone1Handles.has(x.p.handle))
      .sort((a, b) => (Math.log1p(b.score) * 0.35 + b.r) - (Math.log1p(a.score) * 0.35 + a.r))
      .map((x) => x.p);
    const zone2 = interleaveVariety(rest);

    return zone1.concat(zone2);
  }

  function loadWishlist() {
    try {
      const raw = localStorage.getItem(CONFIG.wishlistStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  }
  function saveWishlist() {
    try { localStorage.setItem(CONFIG.wishlistStorageKey, JSON.stringify(wishlist)); } catch {}
  }
  function isWished(handle) {
    return wishlist.includes(handle);
  }

  function trackEvent(name, data) {
    try {
      if (window.ZWE_ANALYTICS && typeof window.ZWE_ANALYTICS.trackEvent === "function") {
        window.ZWE_ANALYTICS.trackEvent(name, data);
        return;
      }
      if (window.umami && typeof window.umami.track === "function") {
        window.umami.track(name, data);
      }
    } catch {}
  }

  function trackPageView(virtualPath, meta = {}, attempt = 0) {
    try {
      if (window.ZWE_ANALYTICS && typeof window.ZWE_ANALYTICS.trackPageView === "function") {
        window.ZWE_ANALYTICS.trackPageView(virtualPath, meta);
        return;
      }
      if (window.umami && typeof window.umami.track === "function") {
        window.umami.track((props) => ({ ...props, url: virtualPath }));
        return;
      }
      if (attempt < 10) {
        setTimeout(() => trackPageView(virtualPath, meta, attempt + 1), 250);
      }
    } catch {}
  }

  function skuFromHandle(handle) {
    const m = String(handle || "").match(/^(zwe-\d{3})\b/i);
    return m ? m[1].toUpperCase() : String(handle || "");
  }

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const t = (key, vars) => (window.ZWE_I18N ? window.ZWE_I18N.t(key, vars) : key);
  const getLang = () => (window.ZWE_I18N ? window.ZWE_I18N.getLang() : "de");
  const colorLabel = (cg) => t("color_" + cg.id);
  const formLabel = (fg) => t("form_" + fg.id);

  const formatMoney = (money) => {
    if (!money || money.amount == null) return "";
    return new Intl.NumberFormat(getLang() === "en" ? "en-IE" : "de-DE", {
      style: "currency",
      currency: money.currencyCode || "EUR",
    }).format(Number(money.amount));
  };

  function safeHtml(html) {
    if (!html) return "";
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const allowed = new Set(["P", "BR", "STRONG", "B", "EM", "I", "UL", "OL", "LI", "SPAN"]);
    const walk = (node) => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 1) {
          if (!allowed.has(child.tagName)) {
            child.replaceWith(document.createTextNode(child.textContent || ""));
          } else {
            for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
            walk(child);
          }
        }
      }
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function readThemeCookie() {
    try {
      const m = document.cookie.match(/(?:^|;\s*)zweierlei_theme=(dark|light)(?:;|$)/);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }
  function writeThemeCookie(mode) {
    try {
      const dom = /(^|\.)zweierlei\.studio$/i.test(location.hostname) ? "; domain=.zweierlei.studio" : "";
      const sec = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = "zweierlei_theme=" + mode + dom + "; path=/; max-age=31536000; SameSite=Lax" + sec;
    } catch {}
  }
  function syncStudioThemeLinks(mode) {
    document.querySelectorAll("a[href]").forEach((a) => {
      const raw = (a.getAttribute("href") || "").trim();
      if (!/^https?:\/\/(www\.)?zweierlei\.studio(\/|$|\?)/i.test(raw)) return;
      try {
        const u = new URL(raw);
        u.searchParams.set("theme", mode);
        a.setAttribute("href", u.toString());
      } catch {}
    });
  }
  function applyTheme(t) {
    const mode = t === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", mode);
    try { localStorage.setItem("zweierlei_shop_theme_v2", mode); } catch {}
    writeThemeCookie(mode);
    if (themeMeta) themeMeta.setAttribute("content", mode === "dark" ? "#0b0b0b" : "#ffffff");
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(mode === "dark")));
  }
  applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
  document.querySelectorAll("[data-theme-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      trackEvent("design-umgeschaltet", { modus: next, seite: "/shop" });
    })
  );
  window.addEventListener("pageshow", () => {
    const ck = readThemeCookie();
    if (ck && ck !== document.documentElement.getAttribute("data-theme")) {
      applyTheme(ck);
    }
  });
  window.addEventListener("storage", (e) => {
    if (e.key === "zweierlei_shop_theme_v2" && (e.newValue === "dark" || e.newValue === "light")) {
      applyTheme(e.newValue);
    }
  });

  document.addEventListener("click", (e) => {
    const a = e.target?.closest?.("a[href]");
    if (!a) return;
    const href = (a.getAttribute("href") || "").trim();
    if (/instagram\.com/i.test(href)) {
      trackEvent("instagram-klick", { seite: "/shop" });
    } else if (/^mailto:/i.test(href)) {
      trackEvent("email-klick", { seite: "/shop" });
    } else if (/^https:\/\/zweierlei\.studio\/?$/i.test(href)) {
      trackEvent("studio-website-klick", { seite: "/shop" });
    }
  });

  let activeDrawer = null;
  let drawerTrigger = null;
  const background = new Set();

  function closeDrawers() {
    if (!activeDrawer) return;
    const drawer = activeDrawer;
    activeDrawer = null;
    drawer.inert = true;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    try { window.ZWE_ANALYTICS?.setOverlayContext?.(null); } catch {}
    backdrop.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
    for (const element of background) element.inert = false;
    background.clear();
    const target = drawerTrigger?.isConnected ? drawerTrigger : mainEl;
    drawerTrigger = null;
    target.focus({ preventScroll: true });
  }

  function showDrawer(drawer, trigger) {
    // When switching from wishlist to cart/share, retain the original opener.
    const opener = drawerTrigger || trigger || document.activeElement;
    closeDrawers();
    drawerTrigger = opener;
    activeDrawer = drawer;
    drawer.inert = false;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.classList.add("is-open");
    document.body.classList.add("drawer-open");
    drawer.querySelector("[data-drawer-close]").focus({ preventScroll: true });
    for (const element of document.body.children) {
      if (element === drawer || element === backdrop || element.inert || element.matches("script, style")) continue;
      element.inert = true;
      background.add(element);
    }
  }

  function openCart(trigger) {
    showDrawer(cartDrawer, trigger);
    try { window.ZWE_ANALYTICS?.setOverlayContext?.("cart"); } catch {}
  }
  function openWishlist(trigger) {
    if (!wishlistDrawer) return;
    if (wishlistFeedback) {
      wishlistFeedback.textContent = "";
      wishlistFeedback.dataset.error = "false";
    }
    renderWishlistUI();
    showDrawer(wishlistDrawer, trigger);
    try { window.ZWE_ANALYTICS?.setOverlayContext?.("wishlist"); } catch {}
  }
  const closeCart = closeDrawers;

  const shopActions = document.querySelector(".sig-shop-actions");
  const desktopActionsSlot = shopActions.parentElement;
  const mobileActionsSlot = document.querySelector(".sig-mobile-actions");
  const mobileHeader = window.matchMedia("(max-width: 819px)");

  function placeShopActions(focused = document.activeElement) {
    const toolbar = mobileHeader.matches ? mainEl.querySelector(".sig-toolbar") : null;
    const slot = mobileHeader.matches ? (toolbar || mobileActionsSlot) : desktopActionsSlot;
    if (shopActions.parentElement !== slot) slot.append(shopActions);
    if (focused !== document.activeElement && shopActions.contains(focused)) {
      focused.focus({ preventScroll: true });
    }
  }

  function renderMain(html) {
    // Beim Filterwechsel wird die Toolbar mitsamt den fokussierbaren Aktionen ersetzt.
    const focused = document.activeElement;
    mainEl.innerHTML = html;
    placeShopActions(focused);
  }

  placeShopActions();
  mobileHeader.addEventListener("change", () => placeShopActions());

  document.querySelectorAll("[data-open-cart]").forEach((b) => b.addEventListener("click", () => openCart(b)));
  document.querySelectorAll("[data-open-wishlist]").forEach((b) => b.addEventListener("click", () => openWishlist(b)));
  document.querySelectorAll("[data-share-wishlist]").forEach((b) => b.addEventListener("click", () => openWishlistShareSheet(b)));
  wishlistOpenCartBtn?.addEventListener("click", () => openCart(wishlistOpenCartBtn));
  wishlistAddAllBtn?.addEventListener("click", () => addAllAvailableFromWishlist());
  document.querySelectorAll("[data-drawer-close]").forEach((b) => b.addEventListener("click", closeDrawers));
  backdrop.addEventListener("click", closeDrawers);
  document.addEventListener("keydown", (e) => {
    if (!activeDrawer) return;
    if (e.key === "Escape") closeDrawers();
    if (e.key !== "Tab") return;
    const controls = [...activeDrawer.querySelectorAll(
      'a[href], button:enabled, input:enabled, textarea:enabled, select:enabled, [tabindex="0"]'
    )].filter(el => el.tabIndex >= 0 && el.getClientRects().length);
    if (!controls.length) return;
    // Keep button-only panels reachable even when the browser skips buttons on Tab.
    e.preventDefault();
    const current = controls.indexOf(document.activeElement);
    const next = current < 0 ? (e.shiftKey ? controls.length - 1 : 0)
      : (current + (e.shiftKey ? -1 : 1) + controls.length) % controls.length;
    controls[next].focus();
  });
  let photoZoom = 1;
  let photoTrigger;
  function sizePhoto() {
    if (!lightbox.open || !lightboxImg.naturalWidth) return;
    const ratio = lightboxImg.naturalWidth / lightboxImg.naturalHeight;
    const width = Math.min(photoView.clientWidth, photoView.clientHeight * ratio);
    lightboxImg.style.width = `${width * photoZoom}px`;
    photoView.scrollLeft = (photoView.scrollWidth - photoView.clientWidth) / 2;
    photoView.scrollTop = (photoView.scrollHeight - photoView.clientHeight) / 2;
  }

  function setPhotoZoom(level) {
    photoZoom = level;
    zoomOut.disabled = level === 1;
    zoomIn.disabled = level === 3;
    lightbox.querySelector("[data-zoom-level]").textContent = `${level * 100} %`;
    sizePhoto();
  }

  zoomIn.addEventListener("click", () => setPhotoZoom(photoZoom + 1));
  zoomOut.addEventListener("click", () => setPhotoZoom(photoZoom - 1));
  lightboxImg.addEventListener("load", sizePhoto);
  window.addEventListener("resize", sizePhoto);
  lightbox.querySelector("[data-close-modal]").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("close", () => {
    photoTrigger?.focus({ preventScroll: true });
    photoTrigger = null;
  });

  async function gql(query, variables = {}) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Shopify-Storefront-Access-Token": CONFIG.storefrontToken },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) throw new Error(`Shopify-Anfrage fehlgeschlagen (${res.status}).`);
    const json = await res.json();
    if (json.errors?.length) {
      throw new Error(json.errors[0].message || "Shopify-Fehler beim Laden.");
    }
    return json.data;
  }

  const CART_FIELDS = `
    id
    checkoutUrl
    totalQuantity
    cost { subtotalAmount { amount currencyCode } }
    lines(first: 30) {
      nodes {
        id
        quantity
        cost { totalAmount { amount currencyCode } }
        merchandise {
          ... on ProductVariant {
            id
            title
            availableForSale
            price { amount currencyCode }
            image { url altText }
            product { id handle title tags isGiftCard featuredImage { url altText } }
          }
        }
      }
    }
  `;

  async function loadCatalog() {
    const products = [];
    let cursor = null;
    let firstPage = true;

    while (products.length < 1000) {
      const data = await gql(
        `query Catalog($after: String) @inContext(country: DE, language: DE) {
          ${
            firstPage
              ? `shop {
                  privacyPolicy { url }
                  refundPolicy { url }
                  shippingPolicy { url }
                  termsOfService { url }
                }`
              : ""
          }
          products(first: 250, after: $after, sortKey: CREATED_AT, reverse: true) {
            nodes {
              id handle title description descriptionHtml productType tags isGiftCard availableForSale
              featuredImage { url altText }
              images(first: 6) { nodes { url altText } }
              priceRange { minVariantPrice { amount currencyCode } }
              variants(first: 5) {
                nodes { id title availableForSale price { amount currencyCode } }
              }
            }
            pageInfo { hasNextPage endCursor }
          }
        }`,
        { after: cursor }
      );
      if (firstPage && data.shop) {
        shopPolicies = data.shop;
        updateFooterPolicies();
      }
      firstPage = false;
      products.push(...(data.products?.nodes || []));
      if (!data.products?.pageInfo?.hasNextPage) break;
      cursor = data.products.pageInfo.endCursor;
    }

    catalog = products;
    catalogLoaded = true;
  }

  function updateFooterPolicies() {
    const list = document.querySelector("[data-legal-links]");
    if (!list) return;
    const links = [];
    if (shopPolicies.shippingPolicy?.url) links.push(`<li><a href="${esc(shopPolicies.shippingPolicy.url)}" target="_blank" rel="noopener">${esc(t("policy_shipping"))}</a></li>`);
    links.push(`<li><a href="https://zweierlei.studio/widerruf.html" target="_blank" rel="noopener">${esc(t("policy_refund"))}</a></li>`);
    if (shopPolicies.termsOfService?.url) links.push(`<li><a href="${esc(shopPolicies.termsOfService.url)}" target="_blank" rel="noopener">${esc(t("policy_terms"))}</a></li>`);
    links.push(`<li><a href="https://zweierlei.studio/impressum.html" target="_blank" rel="noopener">${esc(t("policy_imprint"))}</a></li>`);
    const privacyUrl = shopPolicies.privacyPolicy?.url || "https://zweierlei.studio/datenschutz.html";
    links.push(`<li><a href="${esc(privacyUrl)}" target="_blank" rel="noopener">${esc(t("policy_privacy"))}</a></li>`);
    list.innerHTML = links.join("");
    window.ZWE_I18N?.syncStudioLinks?.();
  }

  let cartHydrated = false;
  let lastBadgeQty = 0;
  let lastAnnouncedQty = 0;

  async function restoreCart({ silent = true } = {}) {
    let savedId = null;
    try { savedId = localStorage.getItem(CONFIG.cartStorageKey); } catch {}
    if (!savedId) {
      cart = null;
      renderCartUI({ announce: !silent });
      cartHydrated = true;
      return;
    }
    try {
      const data = await gql(
        `query GetCart($id: ID!) @inContext(country: DE, language: DE) {
          cart(id: $id) { ${CART_FIELDS} }
        }`,
        { id: savedId }
      );
      if (data.cart) {
        cart = data.cart;
      } else {
        cart = null;
        try { localStorage.removeItem(CONFIG.cartStorageKey); } catch {}
      }
    } catch {}
    renderCartUI({ announce: !silent });
    cartHydrated = true;
  }

  function cartVariantIds() {
    const ids = new Set();
    for (const line of cart?.lines?.nodes || []) {
      if (line.merchandise?.id) ids.add(line.merchandise.id);
    }
    return ids;
  }

  function syncWishlistFooterControls() {
    const inCart = cartVariantIds();
    const addable = getAddableWishlistTargets(inCart);
    if (wishlistAddAllBtn) {
      const showBulk = wishlistBulkBusy || addable.length >= 2;
      wishlistAddAllBtn.hidden = !showBulk;
      wishlistAddAllBtn.disabled = wishlistBulkBusy || cartBusy || addable.length < 2;
      wishlistAddAllBtn.textContent = wishlistBulkBusy ? t("wishlist_adding_all") : t("wishlist_add_all_btn");
    }
    if (wishlistOpenCartBtn) {
      const totalQty = cart?.totalQuantity || 0;
      wishlistOpenCartBtn.hidden = totalQty === 0;
      wishlistOpenCartBtn.disabled = wishlistBulkBusy;
      if (totalQty > 0) wishlistOpenCartBtn.textContent = t("wishlist_open_cart_btn", { n: totalQty });
    }
  }

  function syncCartControls() {
    checkoutBtn.disabled = cartBusy || !cart?.lines?.nodes?.length || !cart.checkoutUrl;
    cartDrawer?.querySelectorAll("[data-rec-add]").forEach((b) => {
      b.disabled = cartBusy || wishlistBulkBusy;
    });
    cartDrawer.querySelectorAll("[data-remove-line]").forEach(button => {
      button.disabled = cartBusy;
    });
    wishlistDrawer?.querySelectorAll("[data-wish-to-cart]").forEach(button => {
      button.disabled = cartBusy || wishlistBulkBusy || button.dataset.inCart === "true";
    });
    syncWishlistFooterControls();
  }

  function setCartBusy(busy) {
    cartBusy = busy;
    syncCartControls();
  }

  async function addVariantToCart(variantId, openDrawerAfter = true, giftCard = false, trigger, options = {}) {
    if (cartBusy || !variantId) return { ok: false, message: t("cart_wait") };
    if (cartVariantIds().has(variantId)) {
      if (openDrawerAfter) openCart(trigger);
      return { ok: false, message: giftCard ? giftText("Ein Gutschein mit diesem Betrag liegt schon im Warenkorb.", "A gift card for this amount is already in your cart.") : t("cart_already_in") };
    }
    setCartBusy(true);
    try {
      const cartAttrs = (() => {
        try { return window.ZWE_ANALYTICS?.getCartAttributionAttributes?.() || []; } catch { return []; }
      })();
      let result;
      if (!cart?.id) {
        const data = await gql(
          `mutation CartCreate($lines: [CartLineInput!], $attributes: [AttributeInput!]) @inContext(country: DE, language: DE) {
            cartCreate(input: { lines: $lines, attributes: $attributes }) {
              cart { ${CART_FIELDS} }
              userErrors { code message }
            }
          }`,
          { lines: [{ merchandiseId: variantId, quantity: 1 }], attributes: cartAttrs }
        );
        result = data.cartCreate;
      } else {
        const data = await gql(
          `mutation CartAdd($cartId: ID!, $lines: [CartLineInput!]!) @inContext(country: DE, language: DE) {
            cartLinesAdd(cartId: $cartId, lines: $lines) {
              cart { ${CART_FIELDS} }
              userErrors { code message }
            }
          }`,
          { cartId: cart.id, lines: [{ merchandiseId: variantId, quantity: 1 }] }
        );
        result = data.cartLinesAdd;
      }
      if (result?.userErrors?.length && cart?.id && result.userErrors[0]?.code === "INVALID") {
        // Alte oder kanal-fremde Cart-ID automatisch durch einen frischen Headless-Warenkorb ersetzen
        const existingLines = (cart.lines?.nodes || [])
          .filter((l) => l.merchandise?.id)
          .map((l) => ({ merchandiseId: l.merchandise.id, quantity: l.quantity || 1 }));
        const retryData = await gql(
          `mutation CartRecreate($lines: [CartLineInput!], $attributes: [AttributeInput!]) @inContext(country: DE, language: DE) {
            cartCreate(input: { lines: $lines, attributes: $attributes }) {
              cart { ${CART_FIELDS} }
              userErrors { code message }
            }
          }`,
          { lines: [...existingLines, { merchandiseId: variantId, quantity: 1 }], attributes: cartAttrs }
        );
        result = retryData.cartCreate;
      }
      if (result?.userErrors?.length) {
        const { code, message } = result.userErrors[0];
        return { ok: false, code, message: message || t("cart_add_err") };
      }
      if (result?.cart) {
        cart = result.cart;
        try { localStorage.setItem(CONFIG.cartStorageKey, cart.id); } catch {}
        renderCartUI();
        syncQuickButtons();
        if (!cartVariantIds().has(variantId)) {
          return { ok: false, message: t("cart_check_err") };
        }
        const addedProd = catalog.find((p) => p.variants?.nodes?.some((v) => v.id === variantId));
        if (addedProd) {
          const sku = skuFromHandle(addedProd.handle);
          trackEvent("in-warenkorb", { sku });
          if (options?.fromWishlist) trackEvent("merkliste-zu-warenkorb", { sku });
        }
        if (openDrawerAfter) openCart(trigger);
        return { ok: true, message: t("cart_added") };
      }
      return { ok: false, message: t("cart_update_err") };
    } catch (err) {
      return { ok: false, message: err.message || t("cart_conn_err") };
    } finally {
      setCartBusy(false);
    }
  }

  async function removeLineFromCart(lineId) {
    if (cartBusy || !cart?.id) return;
    const removedLine = cart?.lines?.nodes?.find((l) => l.id === lineId);
    const removedHandle = removedLine?.merchandise?.product?.handle || "";
    cartFeedback.dataset.error = "false";
    cartFeedback.textContent = t("cart_removing");
    setCartBusy(true);
    try {
      const data = await gql(
        `mutation CartRemove($cartId: ID!, $lineIds: [ID!]!) @inContext(country: DE, language: DE) {
          cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
            cart { ${CART_FIELDS} }
            userErrors { code message }
          }
        }`,
        { cartId: cart.id, lineIds: [lineId] }
      );
      const result = data.cartLinesRemove;
      if (result?.userErrors?.length || !result?.cart?.lines?.nodes ||
          result.cart.lines.nodes.some(line => line.id === lineId)) {
        throw new Error("Removal not confirmed");
      }
      cart = result.cart;
      renderCartUI();
      syncQuickButtons();
      if (removedHandle) {
        trackEvent("aus-warenkorb", { sku: skuFromHandle(removedHandle) });
      }
    } catch {
      cartFeedback.dataset.error = "true";
      cartFeedback.textContent = t("cart_remove_error");
    } finally {
      setCartBusy(false);
      if (activeDrawer === cartDrawer && !cartDrawer.contains(document.activeElement)) {
        const retry = [...cartDrawer.querySelectorAll("[data-remove-line]")]
          .find(button => button.dataset.removeLine === lineId);
        (retry || cartDrawer.querySelector("[data-drawer-close]")).focus();
      }
    }
  }

  checkoutBtn?.addEventListener("click", () => {
    if (cartBusy || !cart?.checkoutUrl || !(cart?.lines?.nodes?.length)) return;
    try {
      const url = new URL(cart.checkoutUrl);
      const validHost = url.hostname === CONFIG.shopDomain || url.hostname === "checkout.zweierlei.studio" || url.hostname.endsWith(".myshopify.com") || url.hostname.endsWith(".shopify.com") || url.hostname === "shop.app";
      if (url.protocol !== "https:" || !validHost) {
        throw new Error(t("cart_unexpected_url"));
      }
      if (getLang() === "en") {
        url.searchParams.set("locale", "en");
      } else {
        url.searchParams.set("locale", "de");
      }
      if (cartFeedback) {
        cartFeedback.dataset.error = "false";
        cartFeedback.textContent = t("cart_redirecting");
      }
      trackEvent("checkout-gestartet", {
        anzahl: cart.totalQuantity || 1,
        summe: Number(cart.cost?.subtotalAmount?.amount || 0),
        sprache: getLang(),
      });
      window.location.assign(url.href);
    } catch (err) {
      if (cartFeedback) {
        cartFeedback.dataset.error = "true";
        cartFeedback.textContent = err.message;
      }
    }
  });

  // All three grids share the same card markup. Keep replies with the initiating card.
  mainEl.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-quick-variant]");
    if (!button || button.disabled || button.hasAttribute("aria-busy")) return;
    const status = button.closest(".sig-card").querySelector("[data-quick-feedback]");
    if (cartBusy) {
      status.textContent = t("cart_busy");
      return;
    }
    button.setAttribute("aria-busy", "true");
    status.textContent = t("cart_adding");
    const result = await addVariantToCart(button.dataset.quickVariant, false);
    button.removeAttribute("aria-busy");
    if (result.ok) {
      status.textContent = result.message;
    } else if (["MERCHANDISE_OUT_OF_STOCK", "OUT_OF_STOCK"].includes(result.code)) {
      status.textContent = t("cart_oos");
    } else {
      status.textContent = t("cart_unconfirmed");
    }
  });

  function syncQuickButtons() {
    const inCart = cartVariantIds();
    document.querySelectorAll("[data-quick-variant]").forEach((btn) => {
      const added = inCart.has(btn.dataset.quickVariant);
      if (btn.dataset.added === "true" && !added) {
        btn.closest(".sig-card").querySelector("[data-quick-feedback]").textContent = "";
      }
      btn.dataset.added = String(added);
      btn.setAttribute("aria-label", added ? t("btn_in_cart") : t("btn_add_to_cart"));
      btn.disabled = added;
      const box = btn.querySelector(".sig-quick-add__box");
      if (box) box.textContent = added ? "✓" : "+";
    });
    const pdpBtn = document.querySelector("[data-pdp-variant]");
    if (pdpBtn) {
      const added = inCart.has(pdpBtn.dataset.pdpVariant);
      pdpBtn.textContent = added ? t("btn_in_cart") : t("btn_add_to_cart");
    }
    if (wishlistDrawer?.classList.contains("is-open")) {
      renderWishlistUI();
    }
  }

  function syncWishButtons() {
    const activeHandles = catalogLoaded
      ? wishlist.filter((h) => catalog.some((p) => p.handle === h))
      : wishlist;
    const count = activeHandles.length;
    document.querySelectorAll("[data-wish-count]").forEach((el) => {
      el.textContent = count === 0 ? "" : (count > 99 ? "99+" : String(count));
      el.hidden = count === 0;
    });
    document.querySelectorAll("[data-open-wishlist]").forEach((btn) => {
      btn.dataset.hasItems = String(count > 0);
    });
    document.querySelectorAll("[data-wish-handle]").forEach((btn) => {
      const wished = isWished(btn.dataset.wishHandle);
      btn.dataset.wished = String(wished);
      btn.setAttribute("aria-pressed", String(wished));
      const label = btn.querySelector("[data-wish-label]");
      if (label) label.textContent = wished ? t("btn_wished") : t("btn_wish");
    });
  }

  function toggleWish(handle) {
    if (!handle) return;
    if (isWished(handle)) {
      wishlist = wishlist.filter((h) => h !== handle);
    } else {
      wishlist = [handle, ...wishlist];
      trackEvent("gemerkt", { sku: skuFromHandle(handle) });
    }
    saveWishlist();
    syncWishButtons();
    if (wishlistDrawer?.classList.contains("is-open")) {
      renderWishlistUI();
    }
  }

  function getAddableWishlistTargets(inCart = cartVariantIds()) {
    const seen = new Set();
    const out = [];
    for (const h of wishlist) {
      const p = catalog.find((x) => x.handle === h);
      if (!p) continue;
      const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
      const avail = Boolean(p.availableForSale && variant?.availableForSale && variant?.id);
      if (!avail || inCart.has(variant.id) || seen.has(variant.id)) continue;
      seen.add(variant.id);
      out.push({ p, variantId: variant.id });
    }
    return out;
  }

  async function addAllAvailableFromWishlist() {
    if (wishlistBulkBusy || cartBusy) {
      if (wishlistFeedback) {
        wishlistFeedback.dataset.error = "true";
        wishlistFeedback.textContent = t("cart_busy");
      }
      return;
    }
    const targets = getAddableWishlistTargets();
    if (targets.length < 2) {
      renderWishlistUI();
      return;
    }
    const body = document.querySelector("[data-wishlist-drawer-body]");
    const savedScroll = body ? body.scrollTop : 0;
    wishlistBulkBusy = true;
    syncCartControls();
    if (wishlistFeedback) {
      wishlistFeedback.dataset.error = "false";
      wishlistFeedback.textContent = t("wishlist_adding_all");
    }
    let added = 0;
    let failed = 0;
    try {
      for (const item of targets) {
        if (cartVariantIds().has(item.variantId)) continue;
        const res = await addVariantToCart(item.variantId, false, false, null, { fromWishlist: true });
        if (res.ok) {
          added++;
        } else if (["MERCHANDISE_OUT_OF_STOCK", "OUT_OF_STOCK"].includes(res.code)) {
          failed++;
          item.p.availableForSale = false;
          item.p.variants?.nodes?.forEach((v) => {
            if (v.id === item.variantId) v.availableForSale = false;
          });
        } else if (!cartVariantIds().has(item.variantId)) {
          failed++;
        }
      }
    } finally {
      wishlistBulkBusy = false;
      renderWishlistUI();
      if (body) body.scrollTop = savedScroll;
      syncCartControls();
    }
    if (wishlistFeedback) {
      if (added > 0 && failed === 0) {
        wishlistFeedback.dataset.error = "false";
        wishlistFeedback.textContent = added === 1
          ? t("wishlist_add_all_done_one")
          : t("wishlist_add_all_done_many", { n: added });
      } else if (added > 0 && failed > 0) {
        wishlistFeedback.dataset.error = "true";
        wishlistFeedback.textContent = t("wishlist_add_all_partial", { ok: added, fail: failed });
      } else {
        wishlistFeedback.dataset.error = "true";
        wishlistFeedback.textContent = t("wishlist_add_all_none");
      }
    }
  }

  function renderWishlistUI() {
    const body = document.querySelector("[data-wishlist-drawer-body]");
    const foot = document.querySelector("[data-wishlist-drawer-foot]");
    if (!body) return;
    const prevScrollTop = body.scrollTop;
    const items = wishlist
      .map((h) => catalog.find((p) => p.handle === h))
      .filter(Boolean);

    if (!items.length) {
      body.innerHTML = `<div class="sig-empty"><p>${esc(t("wishlist_empty_title"))}</p><p style="font-size:12.5px;color:var(--muted);max-width:28ch;margin:0 auto;">${esc(t("wishlist_empty_sub"))}</p></div>`;
      if (foot) foot.hidden = true;
      if (wishlistFeedback) {
        wishlistFeedback.textContent = "";
        wishlistFeedback.dataset.error = "false";
      }
      syncWishlistFooterControls();
      return;
    }

    if (foot) foot.hidden = false;
    const inCart = cartVariantIds();
    body.innerHTML = `<ul class="sig-cart-list">${items
      .map((p) => {
        const imgUrl = p.images?.nodes?.[0]?.url || p.featuredImage?.url || "";
        const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
        const price = variant?.price || p.priceRange?.minVariantPrice;
        const avail = Boolean(p.availableForSale && variant?.availableForSale && variant?.id);
        const alreadyInCart = Boolean(variant?.id && inCart.has(variant.id));
        const titleText = p.title || t("cart_item_title");
        return `
          <li class="sig-cart-item" data-wish-item="${esc(p.handle)}">
            <a class="sig-cart-item__img" href="/stueck/${esc(p.handle)}/" data-piece-handle="${esc(p.handle)}" data-drawer-nav>${imgUrl ? `<img src="${esc(imgUrl)}" alt="${esc(titleText)}">` : ""}</a>
            <div class="sig-cart-item__body">
              <a class="sig-cart-item__title" href="/stueck/${esc(p.handle)}/" data-piece-handle="${esc(p.handle)}" data-drawer-nav>${esc(titleText)}</a>
              <span class="sig-cart-item__price">${esc(formatMoney(price))} · ${esc(avail ? t("wishlist_item_avail") : t("wishlist_item_sold"))}</span>
              <div class="sig-wish-actions">
                ${
                  avail
                    ? `<button class="sig-wish-add" type="button" data-wish-to-cart="${esc(variant.id)}" data-wish-handle="${esc(p.handle)}" data-in-cart="${alreadyInCart ? "true" : "false"}" ${alreadyInCart || cartBusy || wishlistBulkBusy ? "disabled" : ""} aria-disabled="${alreadyInCart ? "true" : "false"}">${esc(alreadyInCart ? t("btn_in_cart_check") : t("btn_add_to_cart"))}</button>`
                    : `<span class="sig-wish-status sig-wish-status--sold">${esc(t("pill_sold"))}</span>`
                }
                <button class="sig-remove" type="button" data-remove-wish="${esc(p.handle)}">${esc(t("cart_remove"))}</button>
              </div>
            </div>
          </li>`;
      })
      .join("")}</ul>`;
    body.scrollTop = prevScrollTop;
    syncWishlistFooterControls();

    body.querySelectorAll("[data-remove-wish]").forEach((b) =>
      b.addEventListener("click", () => {
        toggleWish(b.dataset.removeWish);
        (body.querySelector("[data-remove-wish]") || wishlistDrawer.querySelector("[data-drawer-close]")).focus({ preventScroll: true });
      })
    );
    body.querySelectorAll("[data-wish-to-cart]").forEach((b) =>
      b.addEventListener("click", async () => {
        const variantId = b.dataset.wishToCart;
        const handle = b.dataset.wishHandle;
        if (!variantId || b.disabled || b.hasAttribute("aria-busy") || wishlistBulkBusy) return;
        if (cartBusy) {
          if (wishlistFeedback) {
            wishlistFeedback.dataset.error = "true";
            wishlistFeedback.textContent = t("cart_busy");
          }
          return;
        }
        if (cartVariantIds().has(variantId)) {
          renderWishlistUI();
          if (wishlistFeedback) {
            wishlistFeedback.dataset.error = "false";
            wishlistFeedback.textContent = t("cart_already_in");
          }
          return;
        }
        const savedScroll = body.scrollTop;
        b.disabled = true;
        b.setAttribute("aria-busy", "true");
        b.textContent = t("cart_adding");
        if (wishlistFeedback) {
          wishlistFeedback.dataset.error = "false";
          wishlistFeedback.textContent = "";
        }
        const res = await addVariantToCart(variantId, false, false, b, { fromWishlist: true });
        b.removeAttribute("aria-busy");
        if (res.ok) {
          body.scrollTop = savedScroll;
          if (wishlistFeedback) {
            wishlistFeedback.dataset.error = "false";
            wishlistFeedback.textContent = res.message;
          }
          const nextFocus = body.querySelector(`[data-wish-item="${handle}"] [data-remove-wish]`);
          nextFocus?.focus({ preventScroll: true });
          return;
        }
        if (["MERCHANDISE_OUT_OF_STOCK", "OUT_OF_STOCK"].includes(res.code)) {
          const prod = catalog.find((x) => x.handle === handle);
          if (prod) {
            prod.availableForSale = false;
            prod.variants?.nodes?.forEach((v) => {
              if (v.id === variantId) v.availableForSale = false;
            });
          }
          renderWishlistUI();
          body.scrollTop = savedScroll;
          if (wishlistFeedback) {
            wishlistFeedback.dataset.error = "true";
            wishlistFeedback.textContent = t("cart_oos");
          }
          return;
        }
        if (cartVariantIds().has(variantId)) {
          renderWishlistUI();
          body.scrollTop = savedScroll;
          if (wishlistFeedback) {
            wishlistFeedback.dataset.error = "false";
            wishlistFeedback.textContent = t("cart_already_in");
          }
          return;
        }
        b.disabled = false;
        b.textContent = t("btn_add_to_cart");
        if (wishlistFeedback) {
          wishlistFeedback.dataset.error = "true";
          wishlistFeedback.textContent = res.message || t("cart_add_err");
        }
      })
    );
    body.querySelectorAll("[data-drawer-nav]").forEach((a) => a.addEventListener("click", closeDrawers));
  }

  const VALID_COLOR_TAGS = new Set(
    CONFIG.colorGroups.map((g) => g.tag).filter(Boolean)
  );

  function getCartCompanionRecommendations(lines) {
    if (!Array.isArray(lines) || !lines.length || !catalog.length) return [];

    const inCartVariantIds = new Set();
    const inCartHandles = new Set();
    const colorWeights = new Map();
    const colorOrder = [];
    let jewelryCount = 0;

    for (const line of lines) {
      const m = line?.merchandise;
      const prod = m?.product;
      if (m?.id) inCartVariantIds.add(m.id);
      if (prod?.handle) inCartHandles.add(prod.handle);

      const isGift = prod?.isGiftCard === true || prod?.handle === "zweierlei-gutschein";
      if (isGift || !prod) continue;
      jewelryCount++;

      const catProd = catalog.find((p) => p.handle === prod.handle || p.id === prod.id);
      const rawTags = [...(prod.tags || []), ...(catProd?.tags || [])];
      const lineColors = new Set();
      for (const raw of rawTags) {
        const tag = String(raw || "").toLowerCase();
        if (VALID_COLOR_TAGS.has(tag)) lineColors.add(tag);
      }
      for (const tag of lineColors) {
        if (!colorWeights.has(tag)) colorOrder.push(tag);
        colorWeights.set(tag, (colorWeights.get(tag) || 0) + 1);
      }
    }

    if (jewelryCount === 0 || colorWeights.size === 0) return [];

    const seenHandles = new Set();
    const seenVariants = new Set();
    const candidates = [];

    for (const p of catalog) {
      if (!p || p.isGiftCard === true || p.handle === "zweierlei-gutschein") continue;
      if (!p.availableForSale) continue;
      if (inCartHandles.has(p.handle) || seenHandles.has(p.handle)) continue;

      const variant = p.variants?.nodes?.find((v) => v?.availableForSale && v?.id);
      if (!variant || inCartVariantIds.has(variant.id) || seenVariants.has(variant.id)) continue;

      const lowerTags = (p.tags || []).map((x) => String(x || "").toLowerCase());
      if (!lowerTags.includes("form-stecker")) continue;

      const sharedColors = lowerTags.filter((tag) => colorWeights.has(tag));
      if (!sharedColors.length) continue;

      const priceObj = variant.price || p.priceRange?.minVariantPrice;
      const priceAmt = Number(priceObj?.amount || 0);
      if (!(priceAmt > 0)) continue;

      const priceTier = priceAmt <= 15.01 ? 0 : priceAmt <= 17.01 ? 1 : 2;
      const colorScore = sharedColors.reduce((sum, tag) => sum + (colorWeights.get(tag) || 0), 0);
      const primaryColor = colorOrder.find((tag) => sharedColors.includes(tag)) || sharedColors[0];
      const imgUrl = p.featuredImage?.url || p.images?.nodes?.[0]?.url || "";
      if (!imgUrl) continue;

      seenHandles.add(p.handle);
      seenVariants.add(variant.id);
      candidates.push({
        product: p,
        variant,
        priceObj,
        priceAmt,
        priceTier,
        colorScore,
        primaryColor,
        imgUrl,
        popScore: typeof popularityScore === "function" ? popularityScore(p.handle) : 0,
      });
    }

    if (!candidates.length) return [];

    candidates.sort((a, b) =>
      a.priceTier - b.priceTier ||
      b.colorScore - a.colorScore ||
      a.priceAmt - b.priceAmt ||
      b.popScore - a.popScore ||
      a.product.handle.localeCompare(b.product.handle)
    );

    const picked = [];
    const pickedHandles = new Set();

    if (colorOrder.length >= 2) {
      for (const tier of [0, 1, 2]) {
        for (const colorTag of colorOrder) {
          if (picked.length >= 3) break;
          const match = candidates.find(
            (c) => c.priceTier === tier && c.primaryColor === colorTag && !pickedHandles.has(c.product.handle)
          );
          if (match) {
            picked.push(match);
            pickedHandles.add(match.product.handle);
          }
        }
        if (picked.length >= 3) break;
      }
    }

    for (const c of candidates) {
      if (picked.length >= 3) break;
      if (!pickedHandles.has(c.product.handle)) {
        picked.push(c);
        pickedHandles.add(c.product.handle);
      }
    }

    return picked;
  }

  async function addCompanionFromCart(variantId, handle, triggerBtn) {
    if (!variantId || cartBusy || wishlistBulkBusy) return;
    const body = document.querySelector("[data-cart-drawer-body]");
    const savedScroll = body ? body.scrollTop : 0;
    if (triggerBtn) triggerBtn.setAttribute("aria-busy", "true");
    const result = await addVariantToCart(variantId, false, false, triggerBtn);
    if (triggerBtn) triggerBtn.removeAttribute("aria-busy");
    if (!result.ok && ["MERCHANDISE_OUT_OF_STOCK", "OUT_OF_STOCK"].includes(result.code)) {
      const target = catalog.find((p) => p.handle === handle || p.variants?.nodes?.some((v) => v.id === variantId));
      if (target) {
        target.availableForSale = false;
        target.variants?.nodes?.forEach((v) => {
          if (v.id === variantId) v.availableForSale = false;
        });
      }
      renderCartUI({ announce: false });
      if (cartFeedback) {
        cartFeedback.dataset.error = "true";
        cartFeedback.textContent = t("cart_oos");
      }
    } else if (!result.ok && cartFeedback) {
      cartFeedback.dataset.error = "true";
      cartFeedback.textContent = result.message || t("cart_add_err");
    }
    if (body) body.scrollTop = savedScroll;
  }

  function syncCartBadge(totalQty, { announce = true } = {}) {
    const qty = Math.max(0, Number(totalQty) || 0);
    const displayText = qty > 99 ? "99+" : String(qty);
    const ariaLabel = qty === 0
      ? t("cart_aria_empty")
      : qty === 1
        ? t("cart_aria_one")
        : t("cart_aria_many", { n: qty });
    const titleLabel = t("cart_label");
    const shouldBump = cartHydrated && qty > 0 && qty !== lastBadgeQty;

    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      if (qty === 0) {
        el.hidden = true;
        el.textContent = "";
        el.classList.remove("is-bumped");
      } else {
        el.hidden = false;
        el.textContent = displayText;
        if (shouldBump) {
          el.classList.remove("is-bumped");
          void el.offsetWidth;
          el.classList.add("is-bumped");
        }
      }
    });

    document.querySelectorAll("[data-open-cart]").forEach((btn) => {
      btn.setAttribute("aria-label", ariaLabel);
      btn.setAttribute("title", titleLabel);
      btn.dataset.cartQty = String(qty);
    });

    if (announce && cartHydrated && qty !== lastAnnouncedQty) {
      const liveEl = document.querySelector("[data-cart-live]");
      if (liveEl) {
        liveEl.textContent = qty === 0
          ? t("cart_live_empty")
          : qty === 1
            ? t("cart_live_one")
            : t("cart_live_many", { n: qty });
      }
      lastAnnouncedQty = qty;
    } else if (!cartHydrated) {
      lastAnnouncedQty = qty;
    }
    lastBadgeQty = qty;
  }

  function renderCartUI({ announce = true } = {}) {
    const lines = cart?.lines?.nodes || [];
    const totalQty = Math.max(0, Number(cart?.totalQuantity || 0));
    syncCartBadge(totalQty, { announce });

    const body = document.querySelector("[data-cart-drawer-body]");
    const foot = document.querySelector("[data-cart-drawer-foot]");
    const sub = document.querySelector("[data-cart-subtotal]");

    if (!lines.length) {
      body.innerHTML = `<div class="sig-empty"><p>${esc(t("cart_empty"))}</p><a class="sig-btn sig-btn--secondary" href="#/" data-close-empty>${esc(t("cart_browse"))}</a></div>`;
      body.querySelector("[data-close-empty]")?.addEventListener("click", closeCart);
      foot.hidden = true;
      if (sub) sub.textContent = formatMoney({ amount: 0, currencyCode: "EUR" });
      if (checkoutBtn) checkoutBtn.disabled = true;
      if (cartFeedback) cartFeedback.textContent = "";
      syncWishlistFooterControls();
      return;
    }

    foot.hidden = false;
    const giftOnly = lines.every(line => line.merchandise?.product?.isGiftCard === true);
    cartDrawer.querySelector("[data-cart-note]").textContent = t(giftOnly ? "cart_gift_note" : "cart_note");
    cartFeedback.textContent = "";
    sub.textContent = formatMoney(cart.cost?.subtotalAmount);
    const fsWrap = cartDrawer.querySelector("[data-free-ship]");
    const fsText = cartDrawer.querySelector("[data-free-ship-text]");
    const fsFill = cartDrawer.querySelector("[data-free-ship-fill]");
    if (fsWrap && fsText && fsFill) {
      if (giftOnly) {
        fsWrap.hidden = true;
      } else {
        const subAmt = Number(cart.cost?.subtotalAmount?.amount || 0);
        const threshold = 99;
        const remaining = Math.max(0, Math.round((threshold - subAmt) * 100) / 100);
        const pct = Math.min(100, Math.round((subAmt / threshold) * 100));
        fsWrap.hidden = false;
        fsWrap.classList.toggle("is-unlocked", remaining <= 0);
        fsText.textContent = remaining <= 0
          ? t("cart_free_ship_ok")
          : t("cart_free_ship_rem", { amount: formatMoney({ amount: remaining, currencyCode: "EUR" }) });
        fsFill.style.width = `${pct}%`;
      }
    }

    body.innerHTML = `<ul class="sig-cart-list">${lines
      .map((line) => {
        const m = line.merchandise;
        const imgUrl = m.image?.url || m.product?.featuredImage?.url || "";
        const handle = m.product?.handle || "";
        const voucher = m.product?.isGiftCard === true;
        return `
          <li class="sig-cart-item">
            <div class="sig-cart-item__img">${imgUrl ? `<img src="${esc(imgUrl)}" alt="${esc(voucher ? giftText("Gutschein","Gift card") : t("cart_item_title"))}">` : ""}</div>
            <div class="sig-cart-item__body">
              <a class="sig-cart-item__title" href="${voucher ? "#/gutschein" : `/stueck/${esc(handle)}/`}" ${voucher ? "" : `data-piece-handle="${esc(handle)}"`} data-drawer-nav>${voucher ? giftText("Zweierlei Gutschein","Zweierlei gift card") : esc(t("cart_item_title"))}</a>
              <span class="sig-cart-item__price">${esc(formatMoney(line.cost?.totalAmount || m.price))}</span>
              <div class="sig-cart-item__foot">
                <span>${voucher ? `${line.quantity}× ${giftText("Gutschein","Gift card")}` : esc(t("cart_item_qty", { n: line.quantity }))}</span>
                <button class="sig-remove" type="button" data-remove-line="${esc(line.id)}">${esc(t("cart_remove"))}</button>
              </div>
            </div>
          </li>`;
      })
      .join("")}</ul>`;

    const recs = getCartCompanionRecommendations(lines);
    if (recs.length) {
      body.insertAdjacentHTML(
        "beforeend",
        `<section class="sig-cart-rec" data-cart-rec aria-labelledby="CartRecHeading">
          <div class="sig-cart-rec__head">
            <h3 id="CartRecHeading" class="sig-cart-rec__title">${esc(t("cart_rec_title"))}</h3>
            <span class="sig-cart-rec__sub">${esc(t("cart_rec_sub"))}</span>
          </div>
          <ul class="sig-cart-rec__grid">${recs
            .map((r) => {
              const priceStr = formatMoney(r.priceObj);
              const altText = r.product.title || t("cart_item_title");
              return `<li class="sig-cart-rec__card" data-rec-item="${esc(r.product.handle)}" data-rec-color="${esc(r.primaryColor)}">
                <div class="sig-cart-rec__media">
                  <a class="sig-cart-rec__img-link" href="/stueck/${esc(r.product.handle)}/" data-piece-handle="${esc(r.product.handle)}" data-drawer-nav aria-label="${esc(altText)}">
                    <img src="${esc(cdnImg(r.imgUrl, 360))}" alt="${esc(altText)}" width="360" height="450" loading="eager" decoding="async">
                  </a>
                  <button class="sig-cart-rec__add" type="button" data-rec-add="${esc(r.variant.id)}" data-rec-handle="${esc(r.product.handle)}" aria-label="${esc(t("cart_rec_add_aria", { price: priceStr }))}" ${cartBusy || wishlistBulkBusy ? "disabled" : ""}>+</button>
                </div>
                <span class="sig-cart-rec__price">${esc(priceStr)}</span>
              </li>`;
            })
            .join("")}</ul>
        </section>`
      );
    }

    syncCartControls();
    body.querySelectorAll("[data-remove-line]").forEach((b) =>
      b.addEventListener("click", () => removeLineFromCart(b.dataset.removeLine))
    );
    body.querySelectorAll("[data-rec-add]").forEach((b) =>
      b.addEventListener("click", () => addCompanionFromCart(b.dataset.recAdd, b.dataset.recHandle, b))
    );
    body.querySelectorAll("[data-drawer-nav]").forEach((a) => a.addEventListener("click", closeCart));
  }

  function isAiWearImage(img) {
    if (!img) return false;
    const u = String(img.url || "");
    const a = String(img.altText || "");
    return /\/tragebilder\//i.test(u) || /tragebild/i.test(u) || /\b(ki[-\s]?trage|ki[-\s]?generiert|tragebeispiel|ai[-\s]?generated|ai styling|styling example)/i.test(a);
  }

  function productImages(p) {
    const base = p.images?.nodes?.length ? [...p.images.nodes] : p.featuredImage ? [p.featuredImage] : [];
    const m = (p.handle || "").match(/^(zwe-\d{3})\b/i);
    if (m) {
      const sku = m[1].toUpperCase();
      if (CONFIG.aiWearSkus?.has(sku)) {
        const wearImg = { url: `assets/tragebilder/${sku}.jpg`, altText: t("wear_img_alt") };
        if (base.length) base.splice(1, 0, wearImg);
        else base.push(wearImg);
      }
    }
    return base;
  }

  const CAN_HOVER = Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  function cdnImg(rawUrl, width) {
    if (!rawUrl || !width) return rawUrl || "";
    try {
      const u = new URL(rawUrl, location.href);
      if (u.hostname === "cdn.shopify.com") {
        u.searchParams.set("width", String(width));
        return u.href;
      }
    } catch {}
    return rawUrl;
  }

  function cdnSrcset(rawUrl, widths) {
    if (!rawUrl) return "";
    try {
      const u = new URL(rawUrl, location.href);
      if (u.hostname !== "cdn.shopify.com") return "";
      return widths.map((w) => `${cdnImg(rawUrl, w)} ${w}w`).join(", ");
    } catch {
      return "";
    }
  }

  function cardHTML(p, idx = 99) {
    const imgs = productImages(p);
    const primary = imgs[0];
    const secondary = CAN_HOVER ? imgs[1] : null;
    const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
    const price = variant?.price || p.priceRange?.minVariantPrice;
    const eager = typeof idx === "number" && idx < 4;
    const pSrcset = primary ? cdnSrcset(primary.url, [360, 560, 800]) : "";

    return `
      <article class="sig-card">
        <div class="sig-card__media">
          <a class="sig-card__link" href="/stueck/${esc(p.handle)}/" data-piece-handle="${esc(p.handle)}"${typeof idx === "number" ? ` data-grid-pos="${idx + 1}"` : ""} aria-label="${esc(p.title)}">
            ${primary ? `<img class="sig-card__img" src="${esc(cdnImg(primary.url, 560))}"${pSrcset ? ` srcset="${esc(pSrcset)}" sizes="(max-width:740px) 48vw, (max-width:1100px) 32vw, 24vw"` : ""} alt="${esc(primary.altText || p.title)}" width="800" height="1000" loading="${eager ? "eager" : "lazy"}" decoding="async"${idx === 0 ? ' fetchpriority="high"' : ""}>` : ""}
            ${secondary ? `<img class="sig-card__img sig-card__img--alt" src="${esc(cdnImg(secondary.url, 560))}" alt="${esc(secondary.altText || p.title)}" width="800" height="1000" loading="lazy" decoding="async">` : ""}
          </a>
          <button class="sig-wish-btn" type="button" data-wish-handle="${esc(p.handle)}" data-wished="${isWished(p.handle)}" aria-pressed="${isWished(p.handle)}" aria-label="${esc(t("btn_wish_aria"))}">
            <span class="sig-wish-btn__box">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 20.2c4.9-3.1 8-7.1 8-11.8 0-2.7-2.1-4.8-4.7-4.8-1.5 0-2.8.8-3.3 2-.5-1.2-1.8-2-3.3-2C6.1 3.6 4 5.7 4 8.4c0 4.7 3.1 8.7 8 11.8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
              </svg>
            </span>
          </button>
          ${
            variant?.availableForSale
              ? `<button class="sig-quick-add" type="button" data-quick-variant="${esc(variant.id)}" aria-label="${esc(t("btn_add_to_cart"))}">
                  <span class="sig-quick-add__box">+</span>
                </button>`
              : `<span class="sig-card__sold-pill">${esc(t("pill_sold"))}</span>`
          }
        </div>
        <div class="sig-card__meta">
          <a class="sig-card__price" href="/stueck/${esc(p.handle)}/" data-piece-handle="${esc(p.handle)}"${typeof idx === "number" ? ` data-grid-pos="${idx + 1}"` : ""}>${esc(formatMoney(price))}</a>
          <span class="sig-card__feedback" data-quick-feedback role="status" aria-live="polite" aria-atomic="true"></span>
        </div>
      </article>`;
  }

  function giftCardTileHTML(p) {
    const variants = (p?.variants?.nodes || []).filter((v) => v.availableForSale && v.price?.currencyCode === "EUR");
    const minPrice = variants.reduce((min, v) => (!min || Number(v.price.amount) < Number(min.amount) ? v.price : min), null) || p.priceRange?.minVariantPrice;
    const label = giftText("Gutschein", "Gift card");
    const fromPrice = minPrice ? `${giftText("ab", "from")} ${formatMoney(minPrice)}` : "";
    return `
      <article class="sig-card sig-card--gift">
        <div class="sig-card__media">
          <a class="sig-card__link" href="#/gutschein" aria-label="${esc(label)}">
            <img class="sig-card__img sig-card__img--gift" src="assets/zweierlei-gutschein-marmor-560.webp" srcset="assets/zweierlei-gutschein-marmor-560.webp 560w, assets/zweierlei-gutschein-marmor-1122.webp 1122w" sizes="(max-width: 680px) 50vw, 25vw" alt="${esc(giftText("ZWEIERLEI Gutschein", "ZWEIERLEI gift card"))}" width="1122" height="1402" loading="eager" decoding="async">
          </a>
        </div>
        <div class="sig-card__meta">
          <a class="sig-card__price" href="#/gutschein">${esc(label)}${fromPrice ? ` · ${esc(fromPrice)}` : ""}</a>
        </div>
      </article>`;
  }

  function renderGallery() {
    headerLeft.innerHTML = `<a class="sig-header__nav" href="https://www.instagram.com/zweierlei_studio" target="_blank" rel="noopener">Instagram ↗</a><a class="sig-header__nav" href="https://zweierlei.studio/">${esc(t("nav_studio_back"))}</a>`;
    window.ZWE_I18N?.syncStudioLinks?.();
    const available = catalog.filter((p) => p.availableForSale && p.isGiftCard !== true);

    const allTags = new Set(available.flatMap((p) => (p.tags || []).map((t) => t.toLowerCase())));
    const hasColorTags = CONFIG.colorGroups.some((g) => g.tag && allTags.has(g.tag));
    const hasFormTags = CONFIG.formGroups.some((g) => g.tags?.some((t) => allTags.has(t)));
    const isDemoCatalog = available.some((p) => p.handle.includes("demo") || /dummy/i.test(p.description || ""));

    const filtered = available.filter((p) => {
      const tags = (p.tags || []).map((t) => t.toLowerCase());
      if (hasColorTags && filterColor !== "alle") {
        const cg = CONFIG.colorGroups.find((g) => g.id === filterColor);
        if (cg?.tag && !tags.includes(cg.tag)) return false;
      }
      if (hasFormTags && filterForm !== "alle") {
        const fg = CONFIG.formGroups.find((g) => g.id === filterForm);
        if (fg?.tags?.length && !fg.tags.some((t) => tags.includes(t))) return false;
      }
      return true;
    });

    const activeLabels = [
      hasColorTags && filterColor !== "alle" && colorLabel(CONFIG.colorGroups.find((g) => g.id === filterColor)),
      hasFormTags && filterForm !== "alle" && formLabel(CONFIG.formGroups.find((g) => g.id === filterForm)),
    ].filter(Boolean);
    const showGift = Boolean(giftProduct()) && filterColor === "alle" && filterForm === "alle";
    const totalCount = filtered.length + (showGift ? 1 : 0);
    const maxProducts = Math.max(0, visibleLimit - (showGift ? 1 : 0));
    const ordered = sortCatalogList(filtered, showGift ? POPULARITY_TOP_COUNT - 1 : POPULARITY_TOP_COUNT);
    const visibleProducts = ordered.slice(0, maxProducts);
    const shownCount = visibleProducts.length + (showGift ? 1 : 0);
    const remainingCount = Math.max(0, totalCount - shownCount);
    const nextBatch = Math.min(GALLERY_PAGE_SIZE, remainingCount);

    const isPreviewHost = location.hostname.endsWith("rausch.co") || location.hostname === "127.0.0.1";

    renderMain(`
      ${
        isPreviewHost && isDemoCatalog
          ? `<div class="sig-banner-info"><strong>Live mit Shopify verbunden (${esc(CONFIG.shopDomain)})</strong> · Aktuell liegen im Shopify-Admin noch die alten Demo-Artikel. Sobald wir diese auf „Entwurf“ setzen und eure echten Paare einpflegen, erscheinen sie hier automatisch.</div>`
          : ""
      }

      <div class="container"><h1 class="sig-shop-h1">${esc(t("shop_h1"))}</h1></div>

      <div class="sig-toolbar-wrap">
        <div class="container sig-toolbar">
          <div class="sig-toolbar__right">
            ${
              hasFormTags
                ? `<div class="sig-form-tabs" role="group" aria-label="${esc(t("filter_form_label"))}">
                     ${CONFIG.formGroups
                       .map(
                         (f) => `<button class="sig-form-tab" type="button" data-form-tab="${esc(f.id)}" aria-pressed="${f.id === filterForm}">${esc(formLabel(f))}</button>`
                       )
                       .join("")}
                   </div>
                   <label class="sig-form-label" for="LiveFormFilter">${esc(t("filter_form_label"))}</label>
                   <select id="LiveFormFilter" class="sig-select" data-form>
                     ${CONFIG.formGroups
                       .map((f) => `<option value="${esc(f.id)}" ${f.id === filterForm ? "selected" : ""}>${esc(formLabel(f))}</option>`)
                       .join("")}
                   </select>`
                : ""
            }
          </div>

          <div class="sig-swatches" role="group" aria-label="${esc(t("filter_color_aria"))}">
            ${
              hasColorTags
                ? CONFIG.colorGroups
                    .map(
                      (cg) => `
                  <button
                    class="sig-swatch${cg.id === "alle" ? " sig-swatch--all" : ""}${filterColor === cg.id ? " is-active" : ""}"
                    type="button"
                    data-color="${esc(cg.id)}"
                    title="${esc(colorLabel(cg))}"
                    aria-label="${esc(colorLabel(cg))}"
                    aria-pressed="${filterColor === cg.id}"
                  ><span ${cg.id === "alle" ? "" : `style="background:${esc(cg.hex)};"`}></span></button>`
                    )
                    .join("")
                : ""
            }
          </div>
        </div>
        ${activeLabels.length ? `
          <div class="container sig-filters-active">
            <span>${esc(activeLabels.join(" · "))}</span>
            <button type="button" data-reset>${esc(t("filter_reset"))} <span aria-hidden="true">×</span></button>
          </div>` : ""}
      </div>

      <section class="sig-gallery">
        <div class="container">
          ${
            filtered.length || showGift
              ? `<div class="sig-grid" data-gallery-grid>${showGift ? giftCardTileHTML(giftProduct()) : ""}${visibleProducts.map(cardHTML).join("")}</div>${
                  remainingCount > 0
                    ? `<div class="sig-load-more">
                         <p class="sig-load-more__meta">${esc(t("gallery_showing", { shown: shownCount, total: totalCount }))}</p>
                         <button class="sig-load-more__btn" type="button" data-load-more>${esc(t("gallery_load_more", { next: nextBatch }))}</button>
                       </div>`
                    : ""
                }`
              : `<div class="sig-empty"><p>${esc(t("gallery_empty"))}</p></div>`
          }
        </div>
      </section>
    `);

    mainEl.querySelectorAll("[data-color]").forEach((b) =>
      b.addEventListener("click", () => {
        const next = b.dataset.color;
        filterColor = next !== "alle" && filterColor === next ? "alle" : next;
        visibleLimit = GALLERY_PAGE_SIZE;
        if (filterColor !== "alle") trackEvent("filter-genutzt", { typ: "farbe", wert: filterColor });
        renderGallery();
        mainEl.querySelector("[data-color].is-active")?.focus({ preventScroll: true });
      })
    );
    mainEl.querySelector("[data-form]")?.addEventListener("change", (e) => {
      filterForm = e.target.value;
      visibleLimit = GALLERY_PAGE_SIZE;
      if (filterForm !== "alle") trackEvent("filter-genutzt", { typ: "form", wert: filterForm });
      renderGallery();
      mainEl.querySelector("[data-form]")?.focus({ preventScroll: true });
    });
    mainEl.querySelectorAll("[data-form-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const next = btn.dataset.formTab;
        filterForm = next !== "alle" && filterForm === next ? "alle" : next;
        visibleLimit = GALLERY_PAGE_SIZE;
        if (filterForm !== "alle") trackEvent("filter-genutzt", { typ: "form", wert: filterForm });
        renderGallery();
        mainEl.querySelector(`[data-form-tab="${filterForm}"]`)?.focus({ preventScroll: true });
      })
    );
    mainEl.querySelector("[data-reset]")?.addEventListener("click", () => {
      filterColor = "alle";
      filterForm = "alle";
      visibleLimit = GALLERY_PAGE_SIZE;
      renderGallery();
      mainEl.querySelector("[data-color], [data-form]")?.focus({ preventScroll: true });
    });
    mainEl.querySelector("[data-load-more]")?.addEventListener("click", () => {
      const y = window.scrollY;
      visibleLimit += GALLERY_PAGE_SIZE;
      renderGallery();
      window.scrollTo({ top: y, behavior: "instant" });
    });
    mainEl.querySelectorAll("[data-wish-handle]").forEach((b) =>
      b.addEventListener("click", () => toggleWish(b.dataset.wishHandle))
    );
    syncQuickButtons();
    syncWishButtons();
  }

  function productSizeText(p) {
    const sizeTag = (p.tags || []).find((tag) => /^masse-/i.test(tag));
    let raw = sizeTag
      ? sizeTag.replace(/^masse-/i, "").replace(/x/gi, " × ").replace(/\s+/g, " ").trim()
      : (CONFIG.estimatedSizes?.[p.handle] || "");
    if (raw && getLang() === "en") {
      raw = raw.replace(/^ca\.\s*/i, "approx. ").replace(/(\d),(\d)/g, "$1.$2");
    }
    return raw;
  }

  function shareUrlFor(p) {
    // Echte Produkt-URL mit eigener Open-Graph-Vorschau für WhatsApp / iMessage
    return `https://shop.zweierlei.studio/stueck/${encodeURIComponent(p.handle)}/`;
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    (activeDrawer || document.body).appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    ta.remove();
    return ok;
  }

  function openShareSheet(handle, trigger) {
    if (!shareSheet || !shareBody) return;
    const p = catalog.find((x) => x.handle === handle);
    if (!p) return;

    const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
    const priceStr = formatMoney(variant?.price || p.priceRange?.minVariantPrice);
    const url = shareUrlFor(p);
    const imgs = productImages(p);
    const thumbUrl = imgs[0]?.url || "";

    const renderMainMenu = () => {
      if (shareHeading) shareHeading.textContent = t("share_piece_title");
      if (shareSub) shareSub.textContent = t("share_piece_sub");
      const hasNativeShare = typeof navigator.share === "function";
      shareBody.innerHTML = `
        <ul class="sig-share-list">
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-wa>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1.1-3.3A8.5 8.5 0 1 1 20 11.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">WhatsApp</span>
                <span class="sig-share-row__desc">${esc(t("share_wa_piece_desc"))}</span>
              </span>
            </button>
          </li>
          ${
            thumbUrl
              ? `<li class="sig-share-item">
                  <button class="sig-share-row" type="button" data-share-pin>
                    <span class="sig-share-row__icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.4"/>
                        <path d="M10.4 17.5 11.8 12m0 0c-.4-.7-.5-1.7-.2-2.5.4-1 1.4-1.5 2.4-1.2 1 .3 1.5 1.3 1.3 2.5-.2 1.2-1 2.2-2.1 2.2-.6 0-1.1-.3-1.4-1Z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </span>
                    <span class="sig-share-row__text">
                      <span class="sig-share-row__title">Pinterest</span>
                      <span class="sig-share-row__desc">${esc(t("share_pin_desc"))}</span>
                    </span>
                  </button>
                </li>`
              : ""
          }
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-copy>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M10 13a5 5 0 0 0 7.1.2l2.1-2.1a5 5 0 0 0-7.1-7.1l-1.2 1.2M14 11a5 5 0 0 0-7.1-.2L4.8 13a5 5 0 0 0 7.1 7.1l1.2-1.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">${esc(t("share_copy_title"))}</span>
                <span class="sig-share-row__desc">${esc(t("share_copy_piece_desc"))}</span>
              </span>
            </button>
          </li>
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-wish>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4" y="9" width="16" height="11" stroke="currentColor" stroke-width="1.4"/>
                  <path d="M3 9h18v3H3V9ZM12 9v11M12 9c-1.5-2.5-4.5-2.5-4.5-.8 0 1.2 1.7 1.8 4.5.8Zm0 0c1.5-2.5 4.5-2.5 4.5-.8 0 1.2-1.7 1.8-4.5.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">${esc(t("share_wish_title"))}</span>
                <span class="sig-share-row__desc">${esc(t("share_wish_desc"))}</span>
              </span>
            </button>
          </li>
          ${
            hasNativeShare
              ? `<li class="sig-share-item">
                  <button class="sig-share-row" type="button" data-share-native>
                    <span class="sig-share-row__icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </span>
                    <span class="sig-share-row__text">
                      <span class="sig-share-row__title">${esc(t("share_more_title"))}</span>
                      <span class="sig-share-row__desc">${esc(t("share_more_desc"))}</span>
                    </span>
                  </button>
                </li>`
              : ""
          }
        </ul>
        <p class="sig-share-feedback" data-share-feedback role="status" aria-live="polite"></p>
      `;

      const fb = shareBody.querySelector("[data-share-feedback]");
      shareBody.querySelector("[data-share-wa]")?.addEventListener("click", () => {
        trackEvent("geteilt", { kanal: "whatsapp", sku: skuFromHandle(p.handle) });
        const msg = t("share_wa_piece_msg", { price: priceStr, url });
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
      shareBody.querySelector("[data-share-pin]")?.addEventListener("click", () => {
        trackEvent("geteilt", { kanal: "pinterest", sku: skuFromHandle(p.handle) });
        const pinUrl = `https://shop.zweierlei.studio/stueck/${p.handle}/`;
        const pinDesc = `${p.title} – ZWEIERLEI Studio Bad Nauheim`;
        const pinHref = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(pinUrl)}&media=${encodeURIComponent(thumbUrl)}&description=${encodeURIComponent(pinDesc)}`;
        window.open(pinHref, "_blank", "noopener,noreferrer");
      });
      shareBody.querySelector("[data-share-copy]")?.addEventListener("click", async () => {
        trackEvent("geteilt", { kanal: "link", sku: skuFromHandle(p.handle) });
        const ok = await copyTextSafe(url);
        if (fb) fb.textContent = ok ? t("share_copied") : t("share_copy_fail");
      });
      shareBody.querySelector("[data-share-wish]")?.addEventListener("click", renderWishComposer);
      shareBody.querySelector("[data-share-native]")?.addEventListener("click", async () => {
        trackEvent("geteilt", { kanal: "system", sku: skuFromHandle(p.handle) });
        try {
          await navigator.share({
            title: t("share_native_piece_title", { price: priceStr }),
            text: t("share_native_piece_text", { price: priceStr }),
            url,
          });
        } catch {}
      });
    };

    const renderWishComposer = () => {
      if (shareHeading) shareHeading.textContent = t("share_wish_title");
      if (shareSub) shareSub.textContent = t("wish_composer_sub");
      const defaultWish = t("wish_piece_default", { price: priceStr, url });
      shareBody.innerHTML = `
        <div class="sig-wish-compose">
          <div class="sig-wish-preview">
            ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="Ohrringe">` : ""}
            <div class="sig-wish-preview__meta">
              <strong>${esc(t("wish_piece_meta_title"))}</strong>
              <span>${esc(priceStr)} · shop.zweierlei.studio</span>
            </div>
          </div>
          <label class="sr-only" for="WishMessageText">${esc(t("wish_msg_label"))}</label>
          <textarea id="WishMessageText" class="sig-share__textarea" data-wish-textarea>${esc(defaultWish)}</textarea>
          <button class="sig-btn sig-btn--primary sig-btn--full" type="button" data-wish-send-wa>${esc(t("wish_send_wa"))}</button>
          <div class="sig-wish-compose__foot">
            <button class="sig-share-link-btn" type="button" data-wish-back>← ${esc(t("back_label"))}</button>
            <button class="sig-share-link-btn" type="button" data-wish-copy-msg>${esc(t("wish_copy_msg"))}</button>
          </div>
          <p class="sig-share-feedback" data-share-feedback role="status" aria-live="polite"></p>
        </div>
      `;
      const ta = shareBody.querySelector("[data-wish-textarea]");
      ta.focus();
      const fb = shareBody.querySelector("[data-share-feedback]");
      shareBody.querySelector("[data-wish-send-wa]")?.addEventListener("click", () => {
        trackEvent("wunsch-gesendet", { kanal: "whatsapp", sku: skuFromHandle(p.handle) });
        const msg = ta?.value || defaultWish;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
      shareBody.querySelector("[data-wish-copy-msg]")?.addEventListener("click", async () => {
        trackEvent("wunsch-gesendet", { kanal: "kopiert", sku: skuFromHandle(p.handle) });
        const ok = await copyTextSafe(ta?.value || defaultWish);
        if (fb) fb.textContent = ok ? t("wish_msg_copied") : t("wish_msg_copy_fail");
      });
      shareBody.querySelector("[data-wish-back]")?.addEventListener("click", () => {
        renderMainMenu();
        shareBody.querySelector("[data-share-wish]")?.focus();
      });
    };

    renderMainMenu();
    showDrawer(shareSheet, trigger);
  }

  function openWishlistShareSheet(trigger) {
    if (!shareSheet || !shareBody) return;
    const items = wishlist
      .map((h) => catalog.find((p) => p.handle === h))
      .filter(Boolean);
    if (!items.length) return;

    // Bei genau 1 Stück direkt den einzelnen Produkt-Link mit eigener OG-Vorschau nutzen!
    if (items.length === 1) {
      openShareSheet(items[0].handle, trigger);
      return;
    }

    const handles = items.map((p) => p.handle);
    const countLabel = `${items.length} ${items.length === 1 ? t("count_one") : t("count_many")}`;
    const url = `https://shop.zweierlei.studio/#/auswahl/${handles.map(encodeURIComponent).join(",")}`;
    const thumbUrl = productImages(items[0])[0]?.url || "";

    const renderMainMenu = () => {
      if (shareHeading) shareHeading.textContent = t("share_list_title");
      if (shareSub) shareSub.textContent = t("share_list_sub", { count: countLabel });
      const hasNativeShare = typeof navigator.share === "function";
      shareBody.innerHTML = `
        <ul class="sig-share-list">
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-wa>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1.1-3.3A8.5 8.5 0 1 1 20 11.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">WhatsApp</span>
                <span class="sig-share-row__desc">${esc(t("share_wa_list_desc"))}</span>
              </span>
            </button>
          </li>
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-copy>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M10 13a5 5 0 0 0 7.1.2l2.1-2.1a5 5 0 0 0-7.1-7.1l-1.2 1.2M14 11a5 5 0 0 0-7.1-.2L4.8 13a5 5 0 0 0 7.1 7.1l1.2-1.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">${esc(t("share_copy_title"))}</span>
                <span class="sig-share-row__desc">${esc(t("share_copy_list_desc"))}</span>
              </span>
            </button>
          </li>
          <li class="sig-share-item">
            <button class="sig-share-row" type="button" data-share-wish>
              <span class="sig-share-row__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4" y="9" width="16" height="11" stroke="currentColor" stroke-width="1.4"/>
                  <path d="M3 9h18v3H3V9ZM12 9v11M12 9c-1.5-2.5-4.5-2.5-4.5-.8 0 1.2 1.7 1.8 4.5.8Zm0 0c1.5-2.5 4.5-2.5 4.5-.8 0 1.2-1.7 1.8-4.5.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
                </svg>
              </span>
              <span class="sig-share-row__text">
                <span class="sig-share-row__title">${esc(t("share_wish_list_title"))}</span>
                <span class="sig-share-row__desc">${esc(t("share_wish_desc"))}</span>
              </span>
            </button>
          </li>
          ${
            hasNativeShare
              ? `<li class="sig-share-item">
                  <button class="sig-share-row" type="button" data-share-native>
                    <span class="sig-share-row__icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </span>
                    <span class="sig-share-row__text">
                      <span class="sig-share-row__title">${esc(t("share_more_title"))}</span>
                      <span class="sig-share-row__desc">${esc(t("share_more_desc"))}</span>
                    </span>
                  </button>
                </li>`
              : ""
          }
        </ul>
        <p class="sig-share-feedback" data-share-feedback role="status" aria-live="polite"></p>
      `;

      const fb = shareBody.querySelector("[data-share-feedback]");
      shareBody.querySelector("[data-share-wa]")?.addEventListener("click", () => {
        trackEvent("auswahl-geteilt", { kanal: "whatsapp", anzahl: items.length });
        const msg = t("share_wa_list_msg", { count: countLabel, url });
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
      shareBody.querySelector("[data-share-copy]")?.addEventListener("click", async () => {
        trackEvent("auswahl-geteilt", { kanal: "link", anzahl: items.length });
        const ok = await copyTextSafe(url);
        if (fb) fb.textContent = ok ? t("share_copied") : t("share_copy_fail");
      });
      shareBody.querySelector("[data-share-wish]")?.addEventListener("click", renderWishComposer);
      shareBody.querySelector("[data-share-native]")?.addEventListener("click", async () => {
        trackEvent("auswahl-geteilt", { kanal: "system", anzahl: items.length });
        try {
          await navigator.share({
            title: t("share_native_list_title", { count: countLabel }),
            text: t("share_native_list_text", { count: countLabel }),
            url,
          });
        } catch {}
      });
    };

    const renderWishComposer = () => {
      if (shareHeading) shareHeading.textContent = t("share_wish_list_title");
      if (shareSub) shareSub.textContent = t("wish_composer_sub");
      const defaultWish = t("wish_list_default", { count: countLabel, url });
      shareBody.innerHTML = `
        <div class="sig-wish-compose">
          <div class="sig-wish-preview">
            ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="Ohrringe">` : ""}
            <div class="sig-wish-preview__meta">
              <strong>${esc(t("wish_list_meta_title"))}</strong>
              <span>${esc(countLabel)} · shop.zweierlei.studio</span>
            </div>
          </div>
          <label class="sr-only" for="WishListMessageText">${esc(t("wish_msg_label"))}</label>
          <textarea id="WishListMessageText" class="sig-share__textarea" data-wish-textarea>${esc(defaultWish)}</textarea>
          <button class="sig-btn sig-btn--primary sig-btn--full" type="button" data-wish-send-wa>${esc(t("wish_send_wa"))}</button>
          <div class="sig-wish-compose__foot">
            <button class="sig-share-link-btn" type="button" data-wish-back>← ${esc(t("back_label"))}</button>
            <button class="sig-share-link-btn" type="button" data-wish-copy-msg>${esc(t("wish_copy_msg"))}</button>
          </div>
          <p class="sig-share-feedback" data-share-feedback role="status" aria-live="polite"></p>
        </div>
      `;
      const ta = shareBody.querySelector("[data-wish-textarea]");
      ta.focus();
      const fb = shareBody.querySelector("[data-share-feedback]");
      shareBody.querySelector("[data-wish-send-wa]")?.addEventListener("click", () => {
        trackEvent("auswahl-geteilt", { kanal: "wunschliste-whatsapp", anzahl: items.length });
        const msg = ta?.value || defaultWish;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
      shareBody.querySelector("[data-wish-copy-msg]")?.addEventListener("click", async () => {
        trackEvent("auswahl-geteilt", { kanal: "wunschliste-kopiert", anzahl: items.length });
        const ok = await copyTextSafe(ta?.value || defaultWish);
        if (fb) fb.textContent = ok ? t("wish_msg_copied") : t("wish_msg_copy_fail");
      });
      shareBody.querySelector("[data-wish-back]")?.addEventListener("click", () => {
        renderMainMenu();
        shareBody.querySelector("[data-share-wish]")?.focus();
      });
    };

    renderMainMenu();
    showDrawer(shareSheet, trigger);
  }

  function renderSharedSelection(rawHandles) {
    headerLeft.innerHTML = `<a class="sig-back-link" href="#/" aria-label="${esc(t("all_pieces_label"))}">← <span>${esc(t("all_pieces_label"))}</span></a>`;
    const handles = rawHandles
      .split(",")
      .map((s) => decodeURIComponent(s).trim())
      .filter(Boolean);
    const items = handles
      .map((h) => catalog.find((p) => p.handle === h))
      .filter(Boolean);

    renderMain(`
      <section class="sig-gallery">
        <div class="container">
          <div class="sig-selection-head">
            <p class="sig-selection-head__eyebrow">${esc(t("sel_eyebrow"))}</p>
            <h1 class="sig-selection-head__title">${esc(t("sel_title"))}</h1>
            <p class="sig-selection-head__sub">${items.length} ${esc(items.length === 1 ? t("sel_one") : t("sel_many"))}</p>
          </div>
          ${
            items.length
              ? `<div class="sig-grid">${items.map(cardHTML).join("")}</div>`
              : `<div class="sig-empty"><p>${esc(t("sel_empty"))}</p><a class="sig-btn sig-btn--secondary" href="#/">${esc(t("sel_browse_all"))}</a></div>`
          }
        </div>
      </section>
    `);

    mainEl.querySelectorAll("[data-wish-handle]").forEach((b) =>
      b.addEventListener("click", () => toggleWish(b.dataset.wishHandle))
    );
    syncQuickButtons();
    syncWishButtons();
  }

  function renderProduct(handle, { trackView = true } = {}) {
    const p = catalog.find((x) => x.handle === handle);
    if (!p) {
      location.hash = "#/";
      return false;
    }
    headerLeft.innerHTML = `<a class="sig-back-link" href="#/" aria-label="${esc(t("back_aria"))}">← <span>${esc(t("back_label"))}</span></a>`;
    const imgs = productImages(p);
    const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
    const price = variant?.price || p.priceRange?.minVariantPrice;
    if (trackView) {
      const clickMeta = pendingPieceClick && pendingPieceClick.handle === p.handle ? pendingPieceClick : null;
      pendingPieceClick = null;
      const viewData = { sku: skuFromHandle(p.handle), preis: Number(price?.amount || 0) };
      if (clickMeta?.grid_position) viewData.grid_position = clickMeta.grid_position;
      if (clickMeta) viewData.filter_active = clickMeta.filter_active;
      trackEvent("stueck-angesehen", viewData);
    }
    const sizeText = productSizeText(p);
    const related = sortCatalogList(catalog.filter((x) => x.availableForSale && x.isGiftCard !== true && x.handle !== p.handle)).slice(0, 4);

    renderMain(`
      <section class="sig-pdp">
        <div class="container">
          <div class="sig-pdp__grid">
            <div class="sig-pdp__gallery">
              <figure class="sig-pdp__frame">
                ${imgs[0] ? `<img data-main-img data-ai-wear="${isAiWearImage(imgs[0]) ? "1" : "0"}" data-pin-url="https://shop.zweierlei.studio/stueck/${esc(p.handle)}/" data-pin-description="${esc(p.title)} – ZWEIERLEI Studio Bad Nauheim" src="${esc(imgs[0].url)}" alt="${esc(imgs[0].altText || p.title)}">` : ""}
                <button class="sig-zoom-btn" type="button" data-zoom aria-label="${esc(t("pdp_zoom_aria"))}">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="1.45"/>
                    <path d="m15 15 4.2 4.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
                  </svg>
                </button>
              </figure>
              ${
                imgs.length > 1
                  ? `<div class="sig-thumbs">
                      ${imgs
                        .map(
                          (img, idx) => `
                        <button class="sig-thumb${idx === 0 ? " is-active" : ""}" type="button" data-thumb data-src="${esc(cdnImg(img.url, 1080))}" data-alt="${esc(img.altText || p.title)}">
                          <img src="${esc(cdnImg(img.url, 220))}" alt="" width="110" height="138" loading="lazy" decoding="async">
                        </button>`
                        )
                        .join("")}
                      <p class="sig-pdp__ai-note" data-ai-note data-visible="${isAiWearImage(imgs[0]) ? "true" : "false"}" aria-hidden="${isAiWearImage(imgs[0]) ? "false" : "true"}">${esc(t("pdp_ai_wear_note"))}</p>
                    </div>`
                  : ""
              }
            </div>

            <div class="sig-pdp__info">
              <div class="sig-pdp__head">
                <h1 class="sig-pdp__title">${esc(p.title || "")}</h1>
                <p class="sig-pdp__price">${esc(formatMoney(price))}</p>
                <p class="sig-pdp__tax"><button class="sig-pdp__tax-link" type="button" data-open-shipping>${esc(t("pdp_tax_shipping_link"))}</button> · ${esc(t("pdp_tax_vat_note"))}</p>
              </div>

              <div class="sig-pdp__status">
                <span class="sig-dot${p.availableForSale ? "" : " sig-dot--sold"}"></span>
                <span>${esc(p.availableForSale ? t("pdp_status_avail") : t("pdp_status_sold"))}</span>
              </div>

              ${
                sizeText
                  ? `<div class="sig-pdp__size">
                      <span class="sig-pdp__size-label">${esc(t("pdp_size_label"))}</span>
                      <span>${esc(sizeText)} <span class="sig-pdp__size-note">${esc(t("pdp_size_note"))}</span></span>
                    </div>`
                  : ""
              }

              ${
                p.availableForSale && variant
                  ? `<div>
                      <button class="sig-btn sig-btn--primary sig-btn--full" type="button" data-pdp-variant="${esc(variant.id)}">${esc(t("btn_add_to_cart"))}</button>
                      <p class="sig-feedback" data-pdp-feedback role="status" aria-live="polite" style="margin-top:8px;"></p>
                    </div>`
                  : `<button class="sig-btn sig-btn--full" type="button" disabled>${esc(t("pdp_status_sold"))}</button>`
              }

              <div class="sig-pdp__actions">
                <button class="sig-pdp__action" type="button" data-wish-handle="${esc(p.handle)}" data-wished="${isWished(p.handle)}" aria-pressed="${isWished(p.handle)}" aria-label="${esc(t("btn_wish_aria"))}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 20.2c4.9-3.1 8-7.1 8-11.8 0-2.7-2.1-4.8-4.7-4.8-1.5 0-2.8.8-3.3 2-.5-1.2-1.8-2-3.3-2C6.1 3.6 4 5.7 4 8.4c0 4.7 3.1 8.7 8 11.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                  </svg>
                  <span data-wish-label>${esc(isWished(p.handle) ? t("btn_wished") : t("btn_wish"))}</span>
                </button>
                <button class="sig-pdp__action" type="button" data-open-share="${esc(p.handle)}" aria-label="${esc(t("btn_share_aria"))}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span>${esc(t("btn_share"))}</span>
                </button>
              </div>

              <div class="sig-accordions">
                <details class="sig-acc" data-shipping-acc>
                  <summary>${esc(t("pdp_shipping_title"))}</summary>
                  <div class="sig-acc__body">
                    <p>${esc(t("pdp_shipping_body"))}</p>
                  </div>
                </details>

                <details class="sig-acc">
                  <summary>${esc(t("pdp_care_title"))}</summary>
                  <div class="sig-acc__body">
                    <ul>
                      <li>${esc(t("pdp_care_1"))}</li>
                      <li>${esc(t("pdp_care_2"))}</li>
                      <li>${esc(t("pdp_care_3"))}</li>
                    </ul>
                  </div>
                </details>
              </div>
            </div>
          </div>

          ${
            related.length
              ? `<div class="sig-related">
                  <h2 class="sig-related__title">${esc(t("pdp_related_title"))}</h2>
                  <div class="sig-grid">${related.map(cardHTML).join("")}</div>
                </div>`
              : ""
          }
        </div>
      </section>
    `);

    const mainImg = mainEl.querySelector("[data-main-img]");
    const aiNote = mainEl.querySelector("[data-ai-note]");
    mainEl.querySelectorAll("[data-thumb]").forEach((btn) =>
      btn.addEventListener("click", () => {
        mainImg.src = btn.dataset.src;
        mainImg.alt = btn.dataset.alt;
        const isAi = isAiWearImage({ url: btn.dataset.src, altText: btn.dataset.alt });
        mainImg.dataset.aiWear = isAi ? "1" : "0";
        if (aiNote) {
          aiNote.textContent = t("pdp_ai_wear_note");
          aiNote.dataset.visible = isAi ? "true" : "false";
          aiNote.setAttribute("aria-hidden", isAi ? "false" : "true");
        }
        mainEl.querySelectorAll("[data-thumb]").forEach((x) => x.classList.toggle("is-active", x === btn));
        if (isAi) {
          trackEvent("tragebild-angesehen", { sku: skuFromHandle(p.handle) });
        }
      })
    );

    mainEl.querySelector("[data-zoom]")?.addEventListener("click", (event) => {
      if (!mainImg) return;
      photoTrigger = event.currentTarget;
      lightboxImg.src = mainImg.src;
      lightboxImg.alt = mainImg.alt;
      if (lightboxAiNote) {
        const isAi = mainImg.dataset.aiWear === "1";
        lightboxAiNote.textContent = t("pdp_ai_wear_note");
        lightboxAiNote.hidden = !isAi;
      }
      lightbox.showModal();
      setPhotoZoom(1);
    });

    const pdpBtn = mainEl.querySelector("[data-pdp-variant]");
    const fb = mainEl.querySelector("[data-pdp-feedback]");
    if (pdpBtn) {
      pdpBtn.addEventListener("click", async () => {
        pdpBtn.disabled = true;
        const res = await addVariantToCart(pdpBtn.dataset.pdpVariant, true, false, pdpBtn);
        pdpBtn.disabled = false;
        if (fb) {
          fb.textContent = res.message;
          fb.dataset.error = String(!res.ok);
        }
      });
    }

    mainEl.querySelector("[data-open-shipping]")?.addEventListener("click", () => {
      const acc = mainEl.querySelector("[data-shipping-acc]");
      if (!acc) return;
      acc.open = true;
      acc.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    mainEl.querySelectorAll("[data-wish-handle]").forEach((b) =>
      b.addEventListener("click", () => toggleWish(b.dataset.wishHandle))
    );
    mainEl.querySelectorAll("[data-open-share]").forEach((b) =>
      b.addEventListener("click", () => openShareSheet(b.dataset.openShare, b))
    );
    syncQuickButtons();
    syncWishButtons();
  }

  // Save on the overview entry before a product link changes the hash. A new
  // overview link has no history state, so retain the origin through related items.
  let returnGrid = null;
  let pendingPieceClick = null;
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!event.target.closest('a[href^="#/stueck/"]') || !mainEl.querySelector(".sig-toolbar")) return;
    returnGrid = { color: filterColor, form: filterForm, top: window.scrollY };
    history.replaceState({ ...history.state, shopGrid: returnGrid }, "");
  });

  const giftText = (de, en) => getLang() === "en" ? en : de;

  function giftProduct() {
    return CONFIG.giftCardEnabled && catalog.find(p => p.handle === "zweierlei-gutschein" && p.isGiftCard === true);
  }

  function renderGiftCard() {
    headerLeft.innerHTML = "";
    const p = giftProduct();
    const variants = (p?.variants?.nodes || []).filter(v => v.availableForSale && v.price?.currencyCode === "EUR");
    const previous = mainEl.querySelector('input[name="gift-variant"]:checked')?.value;
    const preferred = variants.find(v => v.id === previous)
      || variants.find(v => Number(v.price.amount) === 50) || variants[0];
    const radio = variants.map(v => `<label class="zgv-choice"><input type="radio" name="gift-variant" value="${esc(v.id)}" ${v.id === preferred?.id ? "checked" : ""}><span>${esc(formatMoney(v.price))}</span></label>`).join("");
    renderMain(`<div class="zgv"><a class="zgv-crumb" href="#/">${giftText("← Zurück zum Shop","← Back to shop")}</a>
      <div class="zgv-grid"><figure class="zgv-media"><img src="assets/zweierlei-gutschein-marmor-1122.webp" srcset="assets/zweierlei-gutschein-marmor-560.webp 560w, assets/zweierlei-gutschein-marmor-1122.webp 1122w" sizes="(max-width: 820px) 92vw, 520px" width="1122" height="1402" decoding="async" alt="${giftText("ZWEIERLEI Gutschein auf hellem Marmor vor mattschwarzem Hintergrund","ZWEIERLEI gift card on light marble against a matte black background")}"><figcaption>${giftText("Digitale Gutscheinkarte. Betrag und Einlösecode stehen separat in der E-Mail.","Digital gift card. The amount and redemption code are shown separately in the email.")}</figcaption></figure>
      <section><p class="zgv-eyebrow">Zweierlei Studio · Bad Nauheim</p><h1>${giftText("Gutschein","Gift card")}</h1><p class="zgv-lead">${giftText("Du möchtest ZWEIERLEI verschenken, weißt aber nicht genau welches Paar? Mit unserem digitalen Gutschein bleibt die Wahl ganz offen – einlösbar bei jedem offenen Drop.","Want to gift ZWEIERLEI, but not sure which pair? With our digital gift card, they can choose their favorite during any open drop.")}</p>
      ${preferred ? `<form data-gift-form><fieldset><legend>${giftText("Betrag wählen","Choose an amount")}</legend><div class="zgv-options">${radio}</div></fieldset><button type="submit" class="zgv-buy"><span>${giftText("In den Warenkorb","Add to cart")}</span><output data-gift-amount>${esc(formatMoney(preferred.price))}</output></button><p class="zgv-small">${giftText("Der digitale Gutschein kommt per E-Mail. Kein Versand.","Digital gift card delivered by email. No shipping.")}</p><p class="zgv-status" role="status" data-gift-feedback></p></form>` : `<p class="zgv-small">${giftText("Der Gutschein ist gerade nicht erhältlich.","The gift card is currently unavailable.")}</p>`}
      <details class="zgv-notes"><summary>${giftText("Wie wird der Gutschein eingelöst?","How do I redeem the gift card?")}</summary><p>${giftText("Code an der Kasse eingeben. Nicht verbrauchtes Guthaben bleibt auf demselben Gutschein.","Enter the code at checkout. Any remaining balance stays on the same gift card.")}</p></details></section></div></div>`);
    const form = mainEl.querySelector("[data-gift-form]");
    if (!form) return;
    const output = form.querySelector("[data-gift-amount]");
    const feedback = form.querySelector("[data-gift-feedback]");
    const buy = form.querySelector("button");
    const selected = () => variants.find(v => v.id === new FormData(form).get("gift-variant"));
    form.addEventListener("change", () => { const v = selected(); output.value = v ? formatMoney(v.price) : ""; feedback.textContent = ""; });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const v = selected();
      if (!v || buy.disabled) return;
      buy.disabled = true;
      try { const result = await addVariantToCart(v.id, true, true, buy); feedback.textContent = result.message; }
      finally { buy.disabled = false; }
    });
  }

  function renderRoute({ isRerender = false } = {}) {
    if (!catalogLoaded) return;
    const h = location.hash || "#/";
    if (lightbox.open) lightbox.close();
    let top = 0;
    const giftLink = document.querySelector("[data-gift-entry]");
    if (giftLink) { giftLink.hidden = !giftProduct(); giftLink.textContent = giftText("Gutschein","Gift card"); }
    if (h === "#/warenkorb") {
      renderGallery();
      try { history.replaceState(null, "", location.pathname + location.search + "#/"); } catch {}
      openCart(document.querySelector("[data-open-cart]"));
      return;
    } else if (h === "#/gutschein" && CONFIG.giftCardEnabled) {
      renderGiftCard();
      if (!isRerender) {
        trackPageView("/shop/gutschein", { route_id: "gift_card", page_group: "gift_card", sku: null });
      }
    } else if (h.startsWith("#/stueck/")) {
      if (mainEl.querySelector(".sig-toolbar")) {
        returnGrid = { color: filterColor, form: filterForm, top: window.scrollY };
      }
      const handle = decodeURIComponent(h.replace("#/stueck/", ""));
      const sku = skuFromHandle(handle);
      const rendered = renderProduct(handle, { trackView: !isRerender });
      if (rendered !== false && !isRerender) {
        trackPageView(`/shop/${sku}`, { route_id: "product_detail", page_group: "product", sku });
      }
    } else if (h.startsWith("#/auswahl/")) {
      returnGrid = null;
      renderSharedSelection(h.replace("#/auswahl/", ""));
      if (!isRerender) {
        trackPageView("/shop/auswahl", { route_id: "shared_selection", page_group: "selection", sku: null });
      }
    } else {
      const grid = history.state?.shopGrid || returnGrid;
      if (grid) {
        filterColor = grid.color;
        filterForm = grid.form;
        top = grid.top;
      }
      returnGrid = null;
      renderGallery();
      if (!isRerender) {
        trackPageView("/shop", { route_id: "shop_catalog", page_group: "catalog", sku: null });
      }
    }
    window.scrollTo({ top, left: 0, behavior: "instant" });
  }

  document.querySelector(".sig-brand")?.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    returnGrid = null;
    if (history.state?.shopGrid) {
      const { shopGrid, ...rest } = history.state;
      history.replaceState(rest, "");
    }
    const h = location.hash || "#/";
    if (h === "#/" || h === "#") {
      event.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  });

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a = event.target?.closest?.("a[data-piece-handle]");
    if (!a) return;
    const handle = a.dataset.pieceHandle;
    if (!handle) return;
    const gPos = Number(a.dataset.gridPos || 0);
    pendingPieceClick = gPos > 0
      ? { handle, grid_position: gPos, filter_active: filterColor !== "alle" || filterForm !== "alle" }
      : null;
    event.preventDefault();
    location.hash = `#/stueck/${handle}`;
  });

  window.addEventListener("hashchange", () => renderRoute());
  window.addEventListener("storage", (e) => {
    if (e.key === CONFIG.cartStorageKey) {
      restoreCart({ silent: false }).then(() => syncQuickButtons());
    }
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      restoreCart({ silent: true }).then(() => syncQuickButtons());
    }
  });
  window.addEventListener("zweierlei:langchange", () => {
    updateFooterPolicies();
    renderCartUI({ announce: false });
    syncWishButtons();
    if (wishlistDrawer?.classList.contains("is-open")) renderWishlistUI();
    if (catalogLoaded) {
      const y = window.scrollY;
      renderRoute({ isRerender: true });
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
    }
  });

  (async () => {
    try {
      if (window.__zweierleiGateReady) await window.__zweierleiGateReady;
      history.scrollRestoration = "manual";
      await Promise.all([loadCatalog(), loadPopularity(), restoreCart({ silent: true })]);
      renderCartUI({ announce: false });
      syncWishButtons();
      renderRoute();
    } catch (err) {
      renderMain(`<div class="sig-empty"><p>${esc(err.message || t("load_error"))}</p><button class="sig-btn sig-btn--secondary" type="button" onclick="location.reload()">${esc(t("retry_btn"))}</button></div>`);
    }
  })();
})();
