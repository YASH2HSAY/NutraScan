const normalizeProduct = require('./normalizeProduct');
const { hasUsableData } = require('./hasUsableData');

// Only the fields our normaliser needs
const FIELDS = [
  'code', 'product_name', 'brands', 'image_front_url', 'ingredients_text', 'nutriments',
  'allergens_tags', 'traces_tags', 'ingredients_analysis_tags', 'additives_tags',
  'labels_tags', 'nutriscore_grade', 'nova_group', 'nutriscore_score', 'nutriscore_data',
].join(',');

// Ask Open Food Facts for products by name. Throws on any failure.
async function searchOpenFoodFacts(q) {
  const url = 'https://world.openfoodfacts.org/cgi/search.pl?' + new URLSearchParams({
    search_terms: q, search_simple: '1', action: 'process', json: '1',
    page_size: '12', fields: FIELDS,
  });
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Scanwise/1.0 (final year project)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Open Food Facts search returned ${res.status}`);
  const data = await res.json();

  return (data.products || [])
    .filter((p) => typeof p.code === 'string' && /^\d{8,14}$/.test(p.code))
    .map((p) => normalizeProduct(p, p.code))
    .filter(hasUsableData);              // products with nothing to rate are dropped
}

module.exports = { searchOpenFoodFacts };