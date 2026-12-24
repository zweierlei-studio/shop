import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const WITH_FAQ = [
  {slug: 'polymer-clay-ohrringe', expectedCount: 5},
  {slug: 'ohrstecker', expectedCount: 3},
  {slug: 'leichte-ohrringe', expectedCount: 3},
];
const WITHOUT_FAQ = ['creolen', 'haenger', 'bunte-ohrringe'];

test('targeted category pages expose grounded DE/EN collapsible FAQ matching FAQPage JSON-LD without cross-page duplicates', () => {
  const seenQuestions = new Set();

  for (const {slug, expectedCount} of WITH_FAQ) {
    const html = readFileSync(new URL(`../${slug}/index.html`, import.meta.url), 'utf8');
    const canonical = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
    assert.equal(canonical, `https://shop.zweierlei.studio/${slug}/`, `canonical intact for ${slug}`);
    assert.equal(/data-notrack|zweierlei_notrack/.test(html), true, `notrack intact for ${slug}`);

    const ldM = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldM, `missing JSON-LD on ${slug}`);
    const graph = JSON.parse(ldM[1])['@graph'] || [];
    const faq = graph.find(n => n['@type'] === 'FAQPage');
    assert.ok(faq, `missing FAQPage on ${slug}`);
    assert.equal(faq.mainEntity.length, expectedCount);

    const detailsCount = (html.match(/<details class="cat-faq__item">/g) || []).length;
    assert.equal(detailsCount, expectedCount);

    // Ensure FAQ sits below product grid & cat-copy
    const gridIdx = html.indexOf('<div class="grid">');
    const copyIdx = html.indexOf('<section class="cat-copy">');
    const faqIdx = html.indexOf('<section class="cat-faq"');
    assert.ok(gridIdx > 0 && copyIdx > gridIdx && faqIdx > copyIdx, `FAQ order wrong on ${slug}`);

    // Ensure both DE and EN spans exist inside FAQ and JSON-LD matches visible DE Q&A
    const faqSlice = html.slice(faqIdx, html.indexOf('</section>', faqIdx));
    assert.equal((faqSlice.match(/<span lang="de">/g) || []).length >= expectedCount * 2 + 1, true);
    assert.equal((faqSlice.match(/<span lang="en">/g) || []).length >= expectedCount * 2 + 1, true);

    for (const q of faq.mainEntity) {
      assert.equal(seenQuestions.has(q.name), false, `duplicate FAQ question across categories: ${q.name}`);
      seenQuestions.add(q.name);
      assert.equal(faqSlice.includes(q.name.replaceAll('&', '&amp;')), true, `question visible on ${slug}`);
      assert.equal(faqSlice.includes(q.acceptedAnswer.text.replaceAll('&', '&amp;')), true, `answer visible on ${slug}`);
      assert.equal(/\b\d+\s*(g|gramm)\b/i.test(q.acceptedAnswer.text), false, 'no invented gram claims');
      assert.equal(/allergiefrei|hypoallergen/i.test(q.acceptedAnswer.text), false, 'no unproven allergy claims');
    }
  }

  for (const slug of WITHOUT_FAQ) {
    const html = readFileSync(new URL(`../${slug}/index.html`, import.meta.url), 'utf8');
    const ldM = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const graph = JSON.parse(ldM[1])['@graph'] || [];
    assert.equal(graph.some(n => n['@type'] === 'FAQPage'), false, `unexpected FAQPage on ${slug}`);
  }
});
