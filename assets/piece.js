(() => {
const BREVO_FORMS = {
de: "https://43315511.sibforms.com/serve/MUIFAEfsH7gfpM4O_2g7sBLOR97pn_L4M9KfXtFqSbUZTmEXiXvsaYCcRex9V4-HXxCx6DAPfC73BnN9EJDgWsRaXRUv_EMpjRKmi7bIJBfBnuiPZmoOIaoX5jZTW_IfrXdAlPPcfiqkyS5mJIRjqDZk7eREEgVQhjXSNjhAWbTFAscnz3vcngJtJdv4PTX4NXjvHYqwBcfXsPmJzw==",
en: "https://43315511.sibforms.com/serve/MUIFAIEC3PIQyD22eqoc7EDOr-bt_IUuk9mZyst2qK-QQSUJjn7tQNaMaJMfoTNWdeN3QP_pT9Zx_Xgpj2SCUTSV6MGtV9McpBMHLOGVueVabG1MOXNC2AE497Uhp2BhH6BTKZSlXsmXFSJu2ySOfePJEOcvti1D3_GqiJuVUVif8r9ZIdvjnt-eW9FPvw7dPDhjsHnDHd7fx5y_zA==",
};
(() => {
const root = document.documentElement;
if (location.hostname === 'shop.zweierlei.studio') {
const key = 'zweierlei_shop_theme_v2';
const mirror = () => {
const mode = root.dataset.theme;
try { localStorage.setItem(key, mode); } catch {}
};
mirror();
new MutationObserver(mirror).observe(root,{attributes:true,attributeFilter:['data-theme']});
window.addEventListener('storage',e => {
if(e.key === key && ['light','dark'].includes(e.newValue) && root.dataset.theme !== e.newValue)
window.dispatchEvent(new StorageEvent('storage',{key:'zweierlei_site_theme_v1',newValue:e.newValue}));
});
}
const english = () => root.lang === 'en';
const t = (de,en) => english() ? en : de;
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const track = (event,data) => window.umami?.track?.(event,data);
const tabs = all('[data-form]');
const colors = all('[data-color]');
function filter() {
if (!tabs.length) return;
let total = 0;
const shape = one('[data-form][aria-pressed=true]').dataset.form;
const color = one('[data-color][aria-pressed=true]').dataset.color;
for (const card of all('.grid .card')) {
const tags = card.dataset.tags.split(' ');
card.hidden = Boolean((shape && !tags.includes(shape)) || (color && !tags.includes(color)));
if (!card.hidden) total++;
}
const metaEl = one('.meta'); if (metaEl) metaEl.textContent = total + ' ' + t('Stück',total === 1 ? 'piece' : 'pieces');
one('.empty').hidden = total > 0;
one('#archive').hidden = !one('#archive .card:not([hidden])');
}
function select(group,selected) {
group.forEach(b => b.setAttribute('aria-pressed',String(b === selected)));
filter();
}
for (const group of [tabs,colors]) {
group.forEach(b => b.onclick = () => select(group, b !== group[0] && b.ariaPressed === 'true' ? group[0] : b));
}
one('#reset')?.addEventListener('click',() => {
select(tabs,tabs[0]);select(colors,colors[0]);tabs[0].focus();
});
const pics = all('[data-pic]');
pics.forEach((b,i) => b.onclick = () => {
pics.forEach(x => x.setAttribute('aria-pressed',String(b === x)));
all('.media .photo').forEach((el,n) => el.hidden = i !== n);
one('#ai').hidden = i === 0;
});
function localize() {
document.title = t(root.dataset.de,root.dataset.en);
const description = one('meta[name="description"][data-de][data-en]');
if(description) description.content = t(description.dataset.de, description.dataset.en);
for(const el of all('[data-label]')){
const [de,en] = el.dataset.label.split('|');
el.title = t(de,en);
el.setAttribute('aria-label',el.title);
if(el.tagName==='INPUT') el.placeholder = el.title;
}
for(const el of all('[data-alt]')) el.alt = t(...el.dataset.alt.split('|'));
for(const el of all('[data-pin-de][data-pin-en]')) el.href = english() ? el.dataset.pinEn : el.dataset.pinDe;
filter();
}
localize();
new MutationObserver(localize).observe(root,{attributes:true,attributeFilter:['lang']});
one('.pin-btn')?.addEventListener('click', () => {
track('pinterest-klick', {seite: location.pathname});
});
one('.share')?.addEventListener('click',async () => {
const url = new URL(one('link[rel=canonical]').href);
if(english()) url.searchParams.set('lang','en');
const status = one('#share-status');
try {
if(navigator.share) await navigator.share({title:document.title,url:url.href});
else {
await navigator.clipboard.writeText(url.href);
status.textContent = t('Link kopiert','Link copied');
}
} catch (e) { if(e.name !== 'AbortError') status.textContent = url.href; }
});
const form = one('form');
form.addEventListener('submit',async e => {
e.preventDefault();
const button = form.querySelector('button');
if(button.disabled) return;
const input = form.elements.EMAIL;
const lang = root.lang;
const feedback = one('.feedback');
input.readOnly = button.disabled = true;
feedback.textContent = t('Wird gesendet …','Sending …');
try {
const endpoint = new URL(BREVO_FORMS[lang]);
endpoint.searchParams.set('isAjax','1');
const body = new FormData(form);
body.set('locale', lang);
body.set('email_address_check','');
const result = await fetch(endpoint,{method:'POST',body,signal:AbortSignal.timeout(15000)});
if(!result.ok || (await result.json()).success !== true) throw Error();
input.value='';
feedback.textContent=t('Fast geschafft! Bitte bestätige deine Anmeldung per E-Mail.','Almost there! Please confirm your sign-up by email.');
track('drop-benachrichtigung',{sprache:lang,seite:location.pathname});
} catch {
feedback.textContent=t('Das hat nicht geklappt. Versuch es noch einmal oder schreib uns an hi@zweierlei.studio.','Please try again or email us at hi@zweierlei.studio.');
} finally { input.readOnly = button.disabled = false; }
});
})();
})();

// === Live Shopify Cart Bag + Badge (shared source of truth with main shop) ===
(() => {
  const CART_KEY = "zweierlei_shopify_cart_id_v2";
  const ENDPOINT = "https://zweierlei.myshopify.com/api/2026-07/graphql.json";
  const TOKEN = "6e50fcd185853e070a15c360efe4b5ce";
  const root = document.documentElement;
  const isEn = () => root.lang === "en";
  const slot = document.querySelector(".collection-header__actions, .top nav");
  if (!slot || slot.querySelector(".zwe-header-cart")) return;

  const shopRootHref = (() => {
    const brand = document.querySelector(".collection-brand[href], .top-links a[href*='shop'], .gallery-shop-nav a[href]");
    if (brand) {
      const raw = brand.getAttribute("href") || "";
      if (raw.startsWith("../")) return raw.replace(/#.*$/, "") + "#/warenkorb";
    }
    return location.pathname.includes("/stueck/") ? "../../#/warenkorb" : "../#/warenkorb";
  })();

  const link = document.createElement("a");
  link.className = "zwe-header-cart";
  link.href = shopRootHref;
  link.dataset.cartQty = "0";
  link.innerHTML =
    '<span class="zwe-header-cart__icon" aria-hidden="true">' +
      '<svg class="zwe-header-cart__svg" width="20" height="20" viewBox="0 0 24 24" fill="none">' +
        '<path d="M5.4 8.2h13.2l.8 10.3a1.6 1.6 0 0 1-1.6 1.7H6.2a1.6 1.6 0 0 1-1.6-1.7l.8-10.3Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>' +
        '<path d="M8.8 8.2V6.8a3.2 3.2 0 0 1 6.4 0v1.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>' +
      '</svg>' +
      '<span class="zwe-header-cart__badge" data-cart-count hidden></span>' +
    '</span>';
  const live = document.createElement("span");
  live.className = "sr-only";
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  slot.append(link, live);

  const badge = link.querySelector("[data-cart-count]");
  let lastQty = 0;

  function applyQty(qty) {
    const n = Math.max(0, Number(qty) || 0);
    lastQty = n;
    link.dataset.cartQty = String(n);
    const label = isEn()
      ? (n === 0 ? "Bag, empty" : n === 1 ? "Bag, 1 item" : "Bag, " + n + " items")
      : (n === 0 ? "Warenkorb, leer" : n === 1 ? "Warenkorb, 1 Artikel" : "Warenkorb, " + n + " Artikel");
    link.setAttribute("aria-label", label);
    link.setAttribute("title", isEn() ? "Bag" : "Warenkorb");
    if (n === 0) {
      badge.hidden = true;
      badge.textContent = "";
    } else {
      badge.hidden = false;
      badge.textContent = n > 99 ? "99+" : String(n);
    }
  }

  async function syncFromShopify() {
    let savedId = null;
    try { savedId = localStorage.getItem(CART_KEY); } catch {}
    if (!savedId) { applyQty(0); return; }
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": TOKEN },
        body: JSON.stringify({ query: "query GetCartQty($id: ID!) { cart(id: $id) { totalQuantity } }", variables: { id: savedId } }),
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json?.data?.cart) {
        applyQty(json.data.cart.totalQuantity);
      } else {
        try { localStorage.removeItem(CART_KEY); } catch {}
        applyQty(0);
      }
    } catch {}
  }

  applyQty(0);
  syncFromShopify();
  window.addEventListener("storage", (e) => { if (e.key === CART_KEY) syncFromShopify(); });
  window.addEventListener("pageshow", () => syncFromShopify());
  new MutationObserver(() => applyQty(lastQty)).observe(root, { attributes: true, attributeFilter: ["lang"] });
})();
