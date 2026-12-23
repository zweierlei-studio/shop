import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const require = createRequire(import.meta.url);
const mod = require('../assets/analytics-contract.js');

function makeMockWindow({
  search = '',
  hash = '#/',
  hostname = 'shop.zweierlei.studio',
  referrer = '',
  cookie = '',
  localStorageMap = {},
  drop = {id: 'drop-01-2026-12', open: true, startAt: '2026-12-14T00:00:00+01:00'},
  analyticsConsent = true,
  umamiLoaded = true,
  umamiThrows = false,
} = {}) {
  const calls = [];
  const ls = new Map(Object.entries(localStorageMap));
  const win = {
    location: {search, hash, hostname},
    document: {
      referrer,
      cookie,
      documentElement: {classList: {contains: () => false}},
    },
    localStorage: {
      getItem: k => (ls.has(k) ? ls.get(k) : null),
      setItem: (k, v) => ls.set(k, String(v)),
      removeItem: k => ls.delete(k),
      _map: ls,
    },
    __ZWEIERLEI_DROP: drop,
    Shopify: analyticsConsent === undefined ? undefined : {
      customerPrivacy: {
        analyticsProcessingAllowed: () => analyticsConsent,
      },
    },
    umami: umamiLoaded
      ? {
          track: (a, b) => {
            if (umamiThrows) throw new Error('UMAMI_NETWORK_DOWN');
            if (typeof a === 'function') {
              const payload = a({website: '8516e0a0', hostname, url: '/raw', referrer});
              calls.push({kind: 'pageview', payload});
            } else {
              calls.push({kind: 'event', name: a, data: b});
            }
          },
        }
      : undefined,
    _calls: calls,
  };
  return win;
}

test('event contract covers all 10 canonical events and preserves legacy Umami aliases without double-sending', () => {
  const required = [
    'page_view', 'view_item', 'add_to_cart', 'remove_from_cart', 'begin_checkout',
    'purchase', 'refund', 'newsletter_signup_completed', 'drop_opened', 'drop_closed',
  ];
  for (const name of required) {
    assert.ok(mod.EVENT_CONTRACT[name], `missing canonical event ${name}`);
  }
  assert.equal(mod.LEGACY_TO_CANONICAL['stueck-angesehen'], 'view_item');
  assert.equal(mod.LEGACY_TO_CANONICAL['in-warenkorb'], 'add_to_cart');
  assert.equal(mod.LEGACY_TO_CANONICAL['aus-warenkorb'], 'remove_from_cart');
  assert.equal(mod.LEGACY_TO_CANONICAL['checkout-gestartet'], 'begin_checkout');
  assert.equal(mod.LEGACY_TO_CANONICAL['drop-benachrichtigung'], 'newsletter_signup_completed');
  assert.equal(mod.CANONICAL_TO_LEGACY['add_to_cart'], 'in-warenkorb');

  const win = makeMockWindow();
  const tracker = mod.createBrowserTracker(win);
  tracker.trackEvent('in-warenkorb', {sku: 'ZWE-366'});
  assert.equal(win._calls.length, 1, 'must emit exactly one Umami event (no parallel duplicate)');
  assert.equal(win._calls[0].name, 'in-warenkorb');
  assert.equal(win._calls[0].data.canonical_event, 'add_to_cart');
  assert.equal(win._calls[0].data.schema_version, mod.SCHEMA_VERSION);
});

test('UTM parsing allowlists only campaign params and rejects PII/unknown params', () => {
  const parsed = mod.sanitizeQueryParams(
    '?utm_source=Instagram&utm_medium=Story&utm_campaign=Drop_01&drop_id=drop-01&email=kunde@example.com&checkout_token=tok_12345678&utm_term=kunde@example.com&utm_content=https://evil.test&theme=dark&notrack=0&foo=bar'
  );
  assert.deepEqual(parsed, {
    utm_source: 'instagram',
    utm_medium: 'story',
    utm_campaign: 'drop_01',
    drop_id: 'drop-01',
  });
});

test('initial landing UTMs stay frozen across SPA route changes, wishlist, and cart while page_group updates', () => {
  const win = makeMockWindow({
    search: '?utm_source=instagram&utm_medium=story&utm_campaign=drop01&token=secret123',
    hash: '#/',
    referrer: 'https://l.instagram.com/',
  });
  const tracker = mod.createBrowserTracker(win);

  tracker.trackPageView('/shop', {route_id: 'shop_catalog', page_group: 'catalog', sku: null});
  assert.equal(win._calls.length, 1);
  assert.equal(
    win._calls[0].payload.url,
    '/shop?utm_source=instagram&utm_medium=story&utm_campaign=drop01'
  );
  assert.equal(win._calls[0].payload.url.includes('secret123'), false);
  assert.equal(win._calls[0].payload.referrer, 'https://l.instagram.com/');

  // Route to product
  tracker.trackPageView('/shop/ZWE-366', {route_id: 'product_detail', page_group: 'product', sku: 'ZWE-366'});
  assert.equal(win._calls.length, 2);
  assert.equal(win._calls[1].payload.url, '/shop/ZWE-366', 'subsequent routes must not re-attach UTMs');
  assert.equal(win._calls[1].payload.referrer, '', 'subsequent routes must not re-send external referrer');

  // Open wishlist and cart drawers
  tracker.setOverlayContext('wishlist');
  assert.equal(tracker.getState().page_group, 'wishlist');
  assert.deepEqual(tracker.getState().landing_attribution, {
    utm_source: 'instagram',
    utm_medium: 'story',
    utm_campaign: 'drop01',
  });

  tracker.setOverlayContext('cart');
  tracker.trackEvent('checkout-gestartet', {anzahl: 2, summe: 54});
  const ev = win._calls[2];
  assert.equal(ev.kind, 'event');
  assert.equal(ev.name, 'checkout-gestartet');
  assert.equal(ev.data.page_group, 'cart');
  assert.equal(ev.data.route_id, 'cart_drawer');
  assert.equal(ev.data.initial_route, '/shop');
  assert.equal(ev.data.landing_utm_source, 'instagram');
  assert.equal(ev.data.landing_utm_campaign, 'drop01');
  assert.equal(ev.data.drop_id, 'drop-01-2026-12');
});

test('without UTMs no campaign source is invented; internal studio->gallery->shop is never an external campaign', () => {
  const win = makeMockWindow({
    search: '?theme=dark',
    hash: '#/',
    referrer: 'https://zweierlei.studio/galerie/',
  });
  const tracker = mod.createBrowserTracker(win);
  tracker.trackPageView('/shop', {route_id: 'shop_catalog', page_group: 'catalog', sku: null});

  const st = tracker.getState();
  assert.deepEqual(st.landing_attribution, {});
  assert.equal(st.landing_referrer_type, 'internal');
  assert.equal(st.landing_referrer_host, null);
  assert.equal(win._calls[0].payload.url, '/shop');
  assert.equal(win._calls[0].payload.referrer, '', 'internal referrer cleared to avoid self-referral campaign');
});

test('duplicate route renders (e.g. langchange) produce zero duplicate pageviews', () => {
  const win = makeMockWindow({hash: '#/stueck/zwe-366-creole'});
  const tracker = mod.createBrowserTracker(win);
  assert.equal(tracker.trackPageView('/shop/ZWE-366', {route_id: 'product_detail', page_group: 'product', sku: 'ZWE-366'}), true);
  assert.equal(tracker.trackPageView('/shop/ZWE-366', {route_id: 'product_detail', page_group: 'product', sku: 'ZWE-366'}), false);
  assert.equal(win._calls.length, 1);
});

test('?notrack=1 and umami.disabled suppress all tracking without writing identifying storage', () => {
  const win = makeMockWindow({search: '?notrack=1&utm_source=ig'});
  const tracker = mod.createBrowserTracker(win);
  assert.equal(tracker.isAllowed(), false);
  assert.equal(tracker.trackPageView('/shop'), false);
  assert.equal(tracker.trackEvent('in-warenkorb', {sku: 'ZWE-366'}), false);
  assert.equal(win._calls.length, 0);
  assert.equal(win.localStorage._map.size, 0);

  const winCookie = makeMockWindow({cookie: 'foo=1; zweierlei_notrack=1'});
  const tracker2 = mod.createBrowserTracker(winCookie);
  assert.equal(tracker2.trackPageView('/shop'), false);
  assert.equal(winCookie._calls.length, 0);
});

test('Shopify Customer Privacy consent denied blocks all analytics calls', () => {
  const win = makeMockWindow({analyticsConsent: false});
  const tracker = mod.createBrowserTracker(win);
  assert.equal(tracker.isAllowed(), false);
  assert.equal(tracker.trackPageView('/shop'), false);
  assert.equal(tracker.trackEvent('stueck-angesehen', {sku: 'ZWE-100'}), false);
  assert.equal(win._calls.length, 0);
});

test('PII fields and values are stripped from custom events; analytics outage never throws', () => {
  const win = makeMockWindow();
  const tracker = mod.createBrowserTracker(win);
  tracker.trackEvent('in-warenkorb', {
    sku: 'ZWE-101',
    email: 'secret@example.com',
    customer_id: 'gid://shopify/Customer/999',
    checkout_token: 'abc123456',
    note: 'contact test@example.com',
    phone_hint: '017612345678',
    preis: 25,
  });
  const d = win._calls[0].data;
  assert.equal(d.sku, 'ZWE-101');
  assert.equal(d.preis, 25);
  assert.equal('email' in d, false);
  assert.equal('customer_id' in d, false);
  assert.equal('checkout_token' in d, false);
  assert.equal('note' in d, false);
  assert.equal('phone_hint' in d, false);

  const outageWin = makeMockWindow({umamiThrows: true});
  const outageTracker = mod.createBrowserTracker(outageWin);
  assert.doesNotThrow(() => outageTracker.trackPageView('/shop'));
  assert.doesNotThrow(() => outageTracker.trackEvent('in-warenkorb', {sku: 'ZWE-101'}));
});

test('rollback feature flag __ZWEIERLEI_ANALYTICS_V2=false restores legacy minimal behavior', () => {
  const win = makeMockWindow({search: '?utm_source=instagram'});
  win.__ZWEIERLEI_ANALYTICS_V2 = false;
  const tracker = mod.createBrowserTracker(win);
  tracker.trackPageView('/shop');
  tracker.trackEvent('in-warenkorb', {sku: 'ZWE-200'});
  assert.equal(win._calls[0].payload.url, '/shop');
  assert.equal(win._calls[1].data.schema_version, undefined);
});

test('Shopify webhook replay idempotency prevents duplicate order/revenue counting', () => {
  const store = mod.createIdempotencyStore();
  let ordersCount = 0;
  let revenueEur = 0;
  const webhook = {
    topic: 'orders/paid',
    order_id: 'gid://shopify/Order/1001',
    transaction_id: 'tx_9001',
    gross_eur: 84.99,
  };
  const apply = evt => { ordersCount += 1; revenueEur += evt.gross_eur; };

  const first = store.recordOnce(webhook, apply);
  const replay = store.recordOnce(webhook, apply);
  assert.equal(first.applied, true);
  assert.equal(replay.applied, false);
  assert.equal(replay.duplicate, true);
  assert.equal(ordersCount, 1);
  assert.equal(revenueEur, 84.99);
});

test('reconcileShopifyOrders excludes test/cancelled, applies refunds to net KPIs, and supports sample suppression', () => {
  const fixtures = [
    {order_id: 'O-1', financial_status: 'PAID', gross_eur: 115, refunded_eur: 0, items_count: 5},
    {order_id: 'O-1', financial_status: 'PAID', gross_eur: 115, refunded_eur: 0, items_count: 5}, // duplicate row
    {order_id: 'O-2', financial_status: 'PARTIALLY_REFUNDED', gross_eur: 84.99, refunded_eur: 25, items_count: 3, refunded_items_count: 1},
    {order_id: 'O-3', financial_status: 'REFUNDED', gross_eur: 34.99, refunded_eur: 34.99, items_count: 1, refunded_items_count: 1},
    {order_id: 'O-4', financial_status: 'PAID', gross_eur: 50, cancelled: true, items_count: 2},
    {order_id: 'O-5', financial_status: 'PAID', gross_eur: 99, test: true, items_count: 4},
  ];
  const res = mod.reconcileShopifyOrders(fixtures, {asOf: '2026-12-21T15:00:00Z'});
  assert.equal(res.source, 'shopify_authoritative_reconciled');
  assert.equal(res.as_of, '2026-12-21T15:00:00Z');
  assert.equal(res.confidence, 'low');
  assert.equal(res.sample_size_suppressed, false);
  assert.equal(res.metrics.net_paid_orders, 2);
  assert.equal(res.metrics.cancelled_orders, 1);
  assert.equal(res.metrics.test_orders_excluded, 1);
  assert.equal(res.metrics.refunded_orders, 2);
  assert.equal(res.metrics.gross_paid_eur, 234.98);
  assert.equal(res.metrics.refunded_eur, 59.99);
  assert.equal(res.metrics.net_revenue_eur, 174.99);
  assert.equal(res.metrics.net_aov_eur, 87.5);
  assert.equal(res.metrics.net_items_sold, 7);

  const suppressed = mod.reconcileShopifyOrders(fixtures, {minSampleSize: 5});
  assert.equal(suppressed.sample_size_suppressed, true);
  assert.equal(suppressed.metrics, null);
});

test('getCartAttributionAttributes emits only non-PII allowlisted attributes and respects opt-out/consent', () => {
  const win = makeMockWindow({
    search: '?utm_source=instagram&utm_medium=story&utm_campaign=drop01&email=kunde@example.com',
  });
  const tr = mod.createBrowserTracker(win);
  assert.deepEqual(tr.getCartAttributionAttributes(), [
    {key: 'drop_id', value: 'drop-01-2026-12'},
    {key: 'utm_source', value: 'instagram'},
    {key: 'utm_medium', value: 'story'},
    {key: 'utm_campaign', value: 'drop01'},
  ]);

  const optedOut = mod.createBrowserTracker(makeMockWindow({search: '?notrack=1&utm_source=instagram'}));
  assert.deepEqual(optedOut.getCartAttributionAttributes(), []);

  const noConsent = mod.createBrowserTracker(makeMockWindow({search: '?utm_source=instagram', analyticsConsent: false}));
  assert.deepEqual(noConsent.getCartAttributionAttributes(), []);
});

test('cross-domain links never rewrite ?theme= while shared theme cookie and legacy inbound ?theme= remain intact', () => {
  const sfSrc = readFileSync(new URL('../assets/shopify-storefront.js', import.meta.url), 'utf8');
  const pieceSrc = readFileSync(new URL('../assets/piece.js', import.meta.url), 'utf8');
  const idxSrc = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(/syncStudioThemeLinks/.test(sfSrc), false);
  assert.equal(/searchParams\.set\(['"]theme['"]/.test(sfSrc), false);
  assert.equal(/searchParams\.set\(['"]theme['"]/.test(pieceSrc), false);
  assert.equal(/zweierlei_theme=/.test(sfSrc), true, 'shared theme cookie must stay intact');
  assert.equal(/searchParams\.get\("theme"\)/.test(idxSrc), true, 'legacy inbound ?theme= handling must stay intact');
  assert.equal(/searchParams\.delete\("theme"\)/.test(idxSrc), true, 'legacy inbound ?theme= must be stripped');
  assert.equal(/<link rel="canonical" href="https:\/\/shop\.zweierlei\.studio\/">/.test(idxSrc), true);
});
