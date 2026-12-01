const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// Per 100 g or ml. Anything outside these limits cannot be a real label value
const NUTRIENTS = [
  { key: 'energyKcal', max: 900 },
  { key: 'sugars', max: 100 },
  { key: 'saturatedFat', max: 100 },
  { key: 'salt', max: 100 },
  { key: 'fiber', max: 100 },
  { key: 'proteins', max: 100 },
];

// Returns { error } if the input is bad, or { product } in our standard format
function validateCustomProduct(body) {
  const b = body || {};

  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name || name.length > 100) {
    return { error: 'Enter a product name (up to 100 characters).' };
  }

  const ingredientsText = typeof b.ingredientsText === 'string' ? b.ingredientsText.trim() : '';
  if (ingredientsText.length > 2000) {
    return { error: 'The ingredients text is too long (2000 characters at most).' };
  }

  const input = b.nutrition || {};
  const nutrition = {};
  for (const n of NUTRIENTS) {
    const v = input[n.key];
    if (v === null || v === undefined) {          // left empty: stays null, never 0
      nutrition[n.key] = null;
      continue;
    }
    if (!isNum(v) || v < 0 || v > n.max) {
      return { error: `${n.key} must be a number from 0 to ${n.max}.` };
    }
    nutrition[n.key] = v;
  }

  return {
    product: {
      barcode: typeof b.barcode === 'string' && /^\d{8,14}$/.test(b.barcode) ? b.barcode : '',
      name,
      brand: '',
      imageUrl: '',
      ingredientsText,
      nutrition,
      allergens: [],
      traces: [],
      dietTags: [],
      additives: [],
      labels: [],
      nutriScore: null,
      nova: null,
      nutriScorePoints: null,
      isBeverage: b.isBeverage === true,
      source: 'user',
      allergenDataUnknown: true,     // we have not parsed allergens, so safetyCheck must warn
    },
  };
}

module.exports = { validateCustomProduct };