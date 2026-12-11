const fs = require('fs');
const path = require('path');
const normalizeProduct = require('../services/normalizeProduct');

const FIELDS = [
  'code', 'product_name', 'brands', 'image_front_url', 'ingredients_text', 'nutriments',
  'allergens_tags', 'traces_tags', 'ingredients_analysis_tags', 'additives_tags',
  'labels_tags', 'nutriscore_grade', 'nova_group', 'nutriscore_score', 'nutriscore_data',
].join(',');

const QUERIES = ['biscuits', 'milk', 'chocolate', 'instant noodles', 'chips', 'cola',
  'yogurt', 'breakfast cereal', 'juice', 'bread', 'namkeen', 'ice cream'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(q, india) {
  const params = {
    search_terms: q, search_simple: '1', action: 'process', json: '1',
    page_size: '50', fields: FIELDS,
  };
  // The India set: only products Open Food Facts lists as sold in India
  if (india) Object.assign(params, { tagtype_0: 'countries', tag_contains_0: 'contains', tag_0: 'india' });

  const res = await fetch('https://world.openfoodfacts.org/cgi/search.pl?' + new URLSearchParams(params), {
    headers: { 'User-Agent': 'Scanwise/1.0 (final year project evaluation)' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).products || [];
}

const hasNutrient = (n) => ['sugars', 'saturatedFat', 'salt'].some((k) => typeof n[k] === 'number');

async function main() {
  const byCode = new Map();
  for (const q of QUERIES) {
    for (const india of [false, true]) {
      try {
        const products = await search(q, india);
        let kept = 0;
        for (const raw of products) {
          if (typeof raw.code !== 'string' || !/^\d{8,14}$/.test(raw.code)) continue;
          const p = normalizeProduct(raw, raw.code);
          // Needs an official letter to compare with, and nutrients to estimate from
          if (!/^[a-e]$/.test(p.nutriScore) || !hasNutrient(p.nutrition)) continue;
          p.set = india ? 'india' : 'global';
          if (!byCode.has(p.barcode) || india) byCode.set(p.barcode, p);   // India wins if seen in both
          kept++;
        }
        console.log(`${india ? 'india ' : 'global'} "${q}": ${products.length} returned, ${kept} usable`);
      } catch (err) {
        console.log(`${india ? 'india ' : 'global'} "${q}": failed (${err.message})`);
      }
      await sleep(7000);        // Open Food Facts allows 10 searches a minute
    }
  }

  const sample = [...byCode.values()];
  fs.writeFileSync(path.join(__dirname, 'sample.json'), JSON.stringify(sample, null, 1));
  const count = (f) => sample.filter(f).length;
  console.log(`\nSaved ${sample.length} products: ${count((p) => p.set === 'global')} global, ` +
    `${count((p) => p.set === 'india')} India, ${count((p) => p.isBeverage)} drinks.`);
}

main();