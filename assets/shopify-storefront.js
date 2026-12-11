/* ZWEIERLEI Studio — Live Shopify Headless Storefront (Tokenless Storefront GraphQL API)
 * Works on Shopify Starter (5 €/Monat) and higher plans. Zero secrets in client code.
 * Ready to host on GitHub Pages (zweierlei.studio/shop/ or shop.zweierlei.studio).
 */
(() => {
  "use strict";

  const CONFIG = {
    shopDomain: "zweierlei.myshopify.com",
    apiVersion: "2026-07",
    cartStorageKey: "zweierlei_shopify_cart_id_v1",
    taxNote: "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Zzgl. Versandkosten.",
    shippingSummary: "Standardversand innerhalb Deutschlands: 5,99 € (ab 55,00 € versandkostenfrei). Expressversand: 9,99 €.",
    colorGroups: [
      { id: "alle", label: "Alle Farbwelten", hex: "#d8d1c5", tag: "" },
      { id: "schwarz", label: "Schwarz & Marmor", hex: "#1f1e1c", tag: "farbe-schwarz" },
      { id: "kobalt", label: "Kobalt & Blau", hex: "#2646b2", tag: "farbe-kobalt" },
      { id: "gruen", label: "Salbei & Oliv", hex: "#506a58", tag: "farbe-gruen" },
      { id: "beere", label: "Bordeaux & Rosé", hex: "#8b223a", tag: "farbe-beere" },
      { id: "sonne", label: "Senf & Gold", hex: "#c8962e", tag: "farbe-sonne" },
    ],
    formGroups: [
      { id: "alle", label: "Alle Formen", tag: "" },
      { id: "haenger", label: "Hänger", tag: "form-haenger" },
      { id: "creolen", label: "Creolen", tag: "form-creolen" },
      { id: "stecker", label: "Stecker", tag: "form-stecker" },
    ],
  };

  const ENDPOINT = `https://${CONFIG.shopDomain}/api/${CONFIG.apiVersion}/graphql.json`;

  const mainEl = document.getElementById("MainContent");
  const headerLeft = document.querySelector("[data-header-left]");
  const backdrop = document.querySelector("[data-drawer-backdrop]");
  const cartDrawer = document.querySelector("[data-cart-drawer]");
  const checkoutBtn = document.querySelector("[data-checkout-btn]");
  const cartFeedback = document.querySelector("[data-cart-feedback]");
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImg = document.querySelector("[data-lightbox-img]");
  const lightboxTitle = document.querySelector("[data-lightbox-title]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  let catalog = [];
  let catalogLoaded = false;
  let shopPolicies = {};
  let cart = null;
  let cartBusy = false;
  let filterColor = "alle";
  let filterForm = "alle";

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const formatMoney = (money) => {
    if (!money || money.amount == null) return "";
    return new Intl.NumberFormat("de-DE", {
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

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("zweierlei_shop_theme_v2", t); } catch {}
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#151412" : "#f8f6f2");
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(t === "dark")));
  }
  applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
  document.querySelectorAll("[data-theme-toggle]").forEach((b) =>
    b.addEventListener("click", () => applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"))
  );

  function openCart() {
    cartDrawer.classList.add("is-open");
    cartDrawer.setAttribute("aria-hidden", "false");
    backdrop.classList.add("is-open");
    document.body.classList.add("drawer-open");
  }
  function closeCart() {
    cartDrawer.classList.remove("is-open");
    cartDrawer.setAttribute("aria-hidden", "true");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
  }
  document.querySelectorAll("[data-open-cart]").forEach((b) => b.addEventListener("click", openCart));
  document.querySelectorAll("[data-drawer-close]").forEach((b) => b.addEventListener("click", closeCart));
  backdrop.addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCart();
  });
  lightbox.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => lightbox.close()));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.close();
  });

  async function gql(query, variables = {}) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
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
            product { id handle title featuredImage { url altText } }
          }
        }
      }
    }
  `;

  async function loadCatalog() {
    const products = [];
    let cursor = null;
    let firstPage = true;

    while (products.length < 150) {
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
          products(first: 50, after: $after, sortKey: CREATED_AT, reverse: true) {
            nodes {
              id handle title description descriptionHtml productType tags availableForSale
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
    if (shopPolicies.shippingPolicy?.url) links.push(`<li><a href="${esc(shopPolicies.shippingPolicy.url)}" target="_blank" rel="noopener">Versand ↗</a></li>`);
    if (shopPolicies.refundPolicy?.url) links.push(`<li><a href="${esc(shopPolicies.refundPolicy.url)}" target="_blank" rel="noopener">Widerruf ↗</a></li>`);
    if (shopPolicies.termsOfService?.url) links.push(`<li><a href="${esc(shopPolicies.termsOfService.url)}" target="_blank" rel="noopener">AGB ↗</a></li>`);
    links.push(`<li><a href="https://zweierlei.studio/impressum.html" target="_blank" rel="noopener">Impressum ↗</a></li>`);
    const privacyUrl = shopPolicies.privacyPolicy?.url || "https://zweierlei.studio/datenschutz.html";
    links.push(`<li><a href="${esc(privacyUrl)}" target="_blank" rel="noopener">Datenschutz ↗</a></li>`);
    list.innerHTML = links.join("");
  }

  async function restoreCart() {
    let savedId = null;
    try { savedId = localStorage.getItem(CONFIG.cartStorageKey); } catch {}
    if (!savedId) return;
    try {
      const data = await gql(
        `query GetCart($id: ID!) @inContext(country: DE, language: DE) {
          cart(id: $id) { ${CART_FIELDS} }
        }`,
        { id: savedId }
      );
      if (data.cart) cart = data.cart;
      else { try { localStorage.removeItem(CONFIG.cartStorageKey); } catch {} }
    } catch {}
    renderCartUI();
  }

  function cartVariantIds() {
    const ids = new Set();
    for (const line of cart?.lines?.nodes || []) {
      if (line.merchandise?.id) ids.add(line.merchandise.id);
    }
    return ids;
  }

  async function addVariantToCart(variantId, openDrawerAfter = true) {
    if (cartBusy || !variantId) return { ok: false, message: "Bitte kurz warten …" };
    if (cartVariantIds().has(variantId)) {
      if (openDrawerAfter) openCart();
      return { ok: false, message: "Dieses Einzelstück liegt bereits in deinem Warenkorb." };
    }
    cartBusy = true;
    try {
      let result;
      if (!cart?.id) {
        const data = await gql(
          `mutation CartCreate($lines: [CartLineInput!]) @inContext(country: DE, language: DE) {
            cartCreate(input: { lines: $lines }) {
              cart { ${CART_FIELDS} }
              userErrors { code message }
            }
          }`,
          { lines: [{ merchandiseId: variantId, quantity: 1 }] }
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
      if (result?.userErrors?.length) {
        return { ok: false, message: result.userErrors[0].message || "Artikel konnte nicht hinzugefügt werden." };
      }
      if (result?.cart) {
        cart = result.cart;
        try { localStorage.setItem(CONFIG.cartStorageKey, cart.id); } catch {}
        renderCartUI();
        syncQuickButtons();
        if (openDrawerAfter) openCart();
        return { ok: true, message: "In den Warenkorb gelegt." };
      }
      return { ok: false, message: "Warenkorb konnte nicht aktualisiert werden." };
    } catch (err) {
      return { ok: false, message: err.message || "Verbindung zu Shopify fehlgeschlagen." };
    } finally {
      cartBusy = false;
    }
  }

  async function removeLineFromCart(lineId) {
    if (cartBusy || !cart?.id) return;
    cartBusy = true;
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
      if (data.cartLinesRemove?.cart) {
        cart = data.cartLinesRemove.cart;
        renderCartUI();
        syncQuickButtons();
      }
    } finally {
      cartBusy = false;
    }
  }

  checkoutBtn?.addEventListener("click", () => {
    if (!cart?.checkoutUrl) return;
    try {
      const url = new URL(cart.checkoutUrl);
      const validHost = url.hostname === CONFIG.shopDomain || url.hostname.endsWith(".shopify.com");
      if (url.protocol !== "https:" || !validHost) {
        throw new Error("Unerwartete Checkout-Adresse.");
      }
      if (cartFeedback) {
        cartFeedback.dataset.error = "false";
        cartFeedback.textContent = "Weiter zum sicheren Shopify-Checkout …";
      }
      window.location.assign(url.href);
    } catch (err) {
      if (cartFeedback) {
        cartFeedback.dataset.error = "true";
        cartFeedback.textContent = err.message;
      }
    }
  });

  function syncQuickButtons() {
    const inCart = cartVariantIds();
    document.querySelectorAll("[data-quick-variant]").forEach((btn) => {
      const added = inCart.has(btn.dataset.quickVariant);
      btn.dataset.added = String(added);
      btn.disabled = added;
      const box = btn.querySelector(".sig-quick-add__box");
      if (box) box.textContent = added ? "✓" : "+";
    });
    const pdpBtn = document.querySelector("[data-pdp-variant]");
    if (pdpBtn) {
      const added = inCart.has(pdpBtn.dataset.pdpVariant);
      pdpBtn.textContent = added ? "Im Warenkorb" : "In den Warenkorb";
    }
  }

  function renderCartUI() {
    const lines = cart?.lines?.nodes || [];
    const totalQty = cart?.totalQuantity || 0;
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = `(${totalQty})`;
    });

    const body = document.querySelector("[data-cart-drawer-body]");
    const foot = document.querySelector("[data-cart-drawer-foot]");
    const sub = document.querySelector("[data-cart-subtotal]");

    if (!lines.length) {
      body.innerHTML = `<div class="sig-empty"><p>Dein Warenkorb ist noch leer.</p><a class="sig-btn sig-btn--secondary" href="#/" data-close-empty>Stücke ansehen</a></div>`;
      body.querySelector("[data-close-empty]")?.addEventListener("click", closeCart);
      foot.hidden = true;
      return;
    }

    foot.hidden = false;
    sub.textContent = formatMoney(cart.cost?.subtotalAmount);

    body.innerHTML = `<ul class="sig-cart-list">${lines
      .map((line) => {
        const m = line.merchandise;
        const imgUrl = m.image?.url || m.product?.featuredImage?.url || "";
        const handle = m.product?.handle || "";
        const title = m.product?.title || "Ohrringe";
        return `
          <li class="sig-cart-item">
            <div class="sig-cart-item__img">${imgUrl ? `<img src="${esc(imgUrl)}" alt="${esc(title)}">` : ""}</div>
            <div class="sig-cart-item__body">
              <a class="sig-cart-item__title" href="#/stueck/${esc(handle)}" data-drawer-nav>${esc(title)}</a>
              <span class="sig-cart-item__price">${esc(formatMoney(line.cost?.totalAmount || m.price))}</span>
              <div class="sig-cart-item__foot">
                <span>${line.quantity}× Einzelstück</span>
                <button class="sig-remove" type="button" data-remove-line="${esc(line.id)}">Entfernen</button>
              </div>
            </div>
          </li>`;
      })
      .join("")}</ul>`;

    body.querySelectorAll("[data-remove-line]").forEach((b) =>
      b.addEventListener("click", () => removeLineFromCart(b.dataset.removeLine))
    );
    body.querySelectorAll("[data-drawer-nav]").forEach((a) => a.addEventListener("click", closeCart));
  }

  function cardHTML(p) {
    const imgs = p.images?.nodes || [];
    const primary = imgs[0] || p.featuredImage;
    const secondary = imgs[1];
    const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
    const price = variant?.price || p.priceRange?.minVariantPrice;

    return `
      <article class="sig-card">
        <div class="sig-card__media">
          <a class="sig-card__link" href="#/stueck/${esc(p.handle)}" aria-label="${esc(p.title)}">
            ${primary ? `<img class="sig-card__img" src="${esc(primary.url)}" alt="${esc(primary.altText || p.title)}" loading="lazy">` : ""}
            ${secondary ? `<img class="sig-card__img sig-card__img--alt" src="${esc(secondary.url)}" alt="${esc(secondary.altText || p.title)}" loading="lazy">` : ""}
          </a>
          ${
            variant?.availableForSale
              ? `<button class="sig-quick-add" type="button" data-quick-variant="${esc(variant.id)}" aria-label="${esc(p.title)} in den Warenkorb">
                  <span class="sig-quick-add__box">+</span>
                </button>`
              : ""
          }
        </div>
        <div class="sig-card__meta">
          <h3 class="sig-card__title"><a href="#/stueck/${esc(p.handle)}">${esc(p.title)}</a></h3>
          <span class="sig-card__price">${esc(formatMoney(price))}</span>
        </div>
      </article>`;
  }

  function renderGallery() {
    headerLeft.innerHTML = "";
    const available = catalog.filter((p) => p.availableForSale);

    const allTags = new Set(available.flatMap((p) => (p.tags || []).map((t) => t.toLowerCase())));
    const hasColorTags = CONFIG.colorGroups.some((g) => g.tag && allTags.has(g.tag));
    const hasFormTags = CONFIG.formGroups.some((g) => g.tag && allTags.has(g.tag));
    const isDemoCatalog = available.some((p) => p.handle.includes("demo") || /dummy/i.test(p.description || ""));

    const filtered = available.filter((p) => {
      const tags = (p.tags || []).map((t) => t.toLowerCase());
      if (hasColorTags && filterColor !== "alle") {
        const cg = CONFIG.colorGroups.find((g) => g.id === filterColor);
        if (cg?.tag && !tags.includes(cg.tag)) return false;
      }
      if (hasFormTags && filterForm !== "alle") {
        const fg = CONFIG.formGroups.find((g) => g.id === filterForm);
        if (fg?.tag && !tags.includes(fg.tag)) return false;
      }
      return true;
    });

    const isPreviewHost = location.hostname.endsWith("rausch.co") || location.hostname === "127.0.0.1";

    mainEl.innerHTML = `
      ${
        isPreviewHost && isDemoCatalog
          ? `<div class="sig-banner-info"><strong>Live mit Shopify verbunden (${esc(CONFIG.shopDomain)})</strong> · Aktuell liegen im Shopify-Admin noch die alten Demo-Artikel. Sobald wir diese auf „Entwurf“ setzen und eure echten Paare einpflegen, erscheinen sie hier automatisch.</div>`
          : ""
      }

      <div class="sig-toolbar-wrap">
        <div class="container sig-toolbar">
          <div class="sig-swatches" role="group" aria-label="Farbwelt">
            ${
              hasColorTags
                ? CONFIG.colorGroups
                    .map(
                      (cg) => `
                  <button
                    class="sig-swatch${cg.id === "alle" ? " sig-swatch--all" : ""}${filterColor === cg.id ? " is-active" : ""}"
                    type="button"
                    data-color="${esc(cg.id)}"
                    title="${esc(cg.label)}"
                    aria-label="${esc(cg.label)}"
                    aria-pressed="${filterColor === cg.id}"
                  ><span ${cg.id === "alle" ? "" : `style="background:${esc(cg.hex)};"`}></span></button>`
                    )
                    .join("")
                : `<span style="font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:var(--subtle);padding-left:8px;">${filtered.length} Stücke</span>`
            }
          </div>

          <span class="sig-toolbar__count">${filtered.length} ${filtered.length === 1 ? "Stück" : "Stücke"}</span>

          <div class="sig-toolbar__right">
            ${
              hasFormTags
                ? `<label class="sr-only" for="LiveFormFilter">Form</label>
                   <select id="LiveFormFilter" class="sig-select" data-form>
                     ${CONFIG.formGroups
                       .map((f) => `<option value="${esc(f.id)}" ${f.id === filterForm ? "selected" : ""}>${esc(f.label)}</option>`)
                       .join("")}
                   </select>`
                : ""
            }
          </div>
        </div>
      </div>

      <section class="sig-gallery">
        <div class="container">
          ${
            filtered.length
              ? `<div class="sig-grid">${filtered.map(cardHTML).join("")}</div>`
              : `<div class="sig-empty"><p>Aktuell sind in dieser Auswahl keine Stücke verfügbar.</p>${
                  filterColor !== "alle" || filterForm !== "alle"
                    ? `<button class="sig-btn sig-btn--secondary" type="button" data-reset>Filter zurücksetzen</button>`
                    : ""
                }</div>`
          }
        </div>
      </section>
    `;

    mainEl.querySelectorAll("[data-color]").forEach((b) =>
      b.addEventListener("click", () => {
        filterColor = b.dataset.color;
        renderGallery();
      })
    );
    mainEl.querySelector("[data-form]")?.addEventListener("change", (e) => {
      filterForm = e.target.value;
      renderGallery();
    });
    mainEl.querySelector("[data-reset]")?.addEventListener("click", () => {
      filterColor = "alle";
      filterForm = "alle";
      renderGallery();
    });
    mainEl.querySelectorAll("[data-quick-variant]").forEach((b) =>
      b.addEventListener("click", () => addVariantToCart(b.dataset.quickVariant, false))
    );
    syncQuickButtons();
  }

  function renderProduct(handle) {
    const p = catalog.find((x) => x.handle === handle);
    if (!p) {
      location.hash = "#/";
      return;
    }
    headerLeft.innerHTML = `<a class="sig-back-link" href="#/">← Zurück</a>`;
    const imgs = p.images?.nodes?.length ? p.images.nodes : p.featuredImage ? [p.featuredImage] : [];
    const variant = p.variants?.nodes?.find((v) => v.availableForSale) || p.variants?.nodes?.[0];
    const price = variant?.price || p.priceRange?.minVariantPrice;
    const related = catalog.filter((x) => x.availableForSale && x.handle !== p.handle).slice(0, 4);

    mainEl.innerHTML = `
      <section class="sig-pdp">
        <div class="container">
          <div class="sig-pdp__grid">
            <div class="sig-pdp__gallery">
              <figure class="sig-pdp__frame">
                ${imgs[0] ? `<img data-main-img src="${esc(imgs[0].url)}" alt="${esc(imgs[0].altText || p.title)}">` : ""}
                <button class="sig-zoom-btn" type="button" data-zoom aria-label="Foto vergrößern">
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
                        <button class="sig-thumb${idx === 0 ? " is-active" : ""}" type="button" data-thumb data-src="${esc(img.url)}" data-alt="${esc(img.altText || p.title)}">
                          <img src="${esc(img.url)}" alt="">
                        </button>`
                        )
                        .join("")}
                    </div>`
                  : ""
              }
            </div>

            <div class="sig-pdp__info">
              <div class="sig-pdp__head">
                <h1 class="sig-pdp__title">${esc(p.title)}</h1>
                <div class="sig-pdp__price">${esc(formatMoney(price))}</div>
                <p class="sig-pdp__tax">${esc(CONFIG.taxNote)}</p>
              </div>

              <div class="sig-pdp__status">
                <span class="sig-dot${p.availableForSale ? "" : " sig-dot--sold"}"></span>
                <span>${p.availableForSale ? "Einzelstück · 1 Paar verfügbar" : "Dieses Einzelstück ist vergeben"}</span>
              </div>

              ${
                p.availableForSale && variant
                  ? `<div>
                      <button class="sig-btn sig-btn--primary sig-btn--full" type="button" data-pdp-variant="${esc(variant.id)}">In den Warenkorb</button>
                      <p class="sig-feedback" data-pdp-feedback role="status" aria-live="polite" style="margin-top:8px;"></p>
                    </div>`
                  : `<button class="sig-btn sig-btn--full" type="button" disabled>Dieses Einzelstück ist vergeben</button>`
              }

              <div class="sig-accordions">
                <details class="sig-acc" open>
                  <summary>Beschreibung &amp; Material</summary>
                  <div class="sig-acc__body">
                    <div class="shopify-rte">${safeHtml(p.descriptionHtml) || `<p>${esc(p.description || "Handgefertigtes Einzelstück aus Polymer Clay.")}</p>`}</div>
                  </div>
                </details>

                <details class="sig-acc">
                  <summary>Versand</summary>
                  <div class="sig-acc__body"><p>${esc(CONFIG.shippingSummary)}</p></div>
                </details>

                <details class="sig-acc">
                  <summary>Pflegehinweise</summary>
                  <div class="sig-acc__body">
                    <ul>
                      <li>Vor Wasser, Parfüm, Kosmetika und starker Hitze schützen.</li>
                      <li>Beim Duschen, Schwimmen und Sport ablegen.</li>
                      <li>Zur Reinigung genügt ein weiches, leicht feuchtes Tuch.</li>
                    </ul>
                  </div>
                </details>
              </div>
            </div>
          </div>

          ${
            related.length
              ? `<div class="sig-related">
                  <h2 class="sig-related__title">Weitere Stücke</h2>
                  <div class="sig-grid">${related.map(cardHTML).join("")}</div>
                </div>`
              : ""
          }
        </div>
      </section>
    `;

    const mainImg = mainEl.querySelector("[data-main-img]");
    mainEl.querySelectorAll("[data-thumb]").forEach((t) =>
      t.addEventListener("click", () => {
        mainImg.src = t.dataset.src;
        mainImg.alt = t.dataset.alt;
        mainEl.querySelectorAll("[data-thumb]").forEach((x) => x.classList.toggle("is-active", x === t));
      })
    );

    mainEl.querySelector("[data-zoom]")?.addEventListener("click", () => {
      if (!mainImg) return;
      lightboxImg.src = mainImg.src;
      lightboxImg.alt = mainImg.alt;
      lightboxTitle.textContent = p.title;
      lightbox.showModal();
    });

    const pdpBtn = mainEl.querySelector("[data-pdp-variant]");
    const fb = mainEl.querySelector("[data-pdp-feedback]");
    if (pdpBtn) {
      pdpBtn.addEventListener("click", async () => {
        pdpBtn.disabled = true;
        const res = await addVariantToCart(pdpBtn.dataset.pdpVariant, true);
        pdpBtn.disabled = false;
        if (fb) {
          fb.textContent = res.message;
          fb.dataset.error = String(!res.ok);
        }
      });
    }

    mainEl.querySelectorAll("[data-quick-variant]").forEach((b) =>
      b.addEventListener("click", () => addVariantToCart(b.dataset.quickVariant, false))
    );
    syncQuickButtons();
  }

  function renderRoute() {
    if (!catalogLoaded) return;
    const h = location.hash || "#/";
    window.scrollTo(0, 0);
    if (h.startsWith("#/stueck/")) renderProduct(decodeURIComponent(h.replace("#/stueck/", "")));
    else renderGallery();
  }

  window.addEventListener("hashchange", renderRoute);

  (async () => {
    try {
      if (window.__zweierleiGateReady) await window.__zweierleiGateReady;
      await Promise.all([loadCatalog(), restoreCart()]);
      renderCartUI();
      renderRoute();
    } catch (err) {
      mainEl.innerHTML = `<div class="sig-empty"><p>${esc(err.message || "Shop konnte nicht geladen werden.")}</p><button class="sig-btn sig-btn--secondary" type="button" onclick="location.reload()">Erneut versuchen</button></div>`;
    }
  })();
})();
