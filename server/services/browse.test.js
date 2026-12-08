const { escapeRegex } = require('./escapeRegex');
const { hasUsableData } = require('./hasUsableData');
const { summarize } = require('./summarize');

test('regex characters in a search are treated as plain text', () => {
  const re = new RegExp(escapeRegex('.*'), 'i');
  expect(re.test('chocolate')).toBe(false);
  expect(re.test('what.*ever')).toBe(true);
});

test('an empty record has no usable data, a graded one does', () => {
  expect(hasUsableData({ nutrition: {} })).toBe(false);
  expect(hasUsableData({ nutriScore: 'b', nutrition: {} })).toBe(true);
  expect(hasUsableData({ nutrition: { sugars: 0 } })).toBe(true);     // a real zero counts
});

const product = {
  barcode: '1', name: 'Test', brand: 'B', imageUrl: '', nutriScore: 'a', nova: 1,
  nutrition: { sugars: 1 }, additives: [], labels: [], allergens: ['en:milk'], traces: [], dietTags: [],
};

test('summary has only the card fields', () => {
  const s = summarize(product, null);
  expect(Object.keys(s).sort()).toEqual(['band', 'barcode', 'brand', 'imageUrl', 'name', 'safetyLevel', 'score']);
});

test('summary applies the allergy override', () => {
  const s = summarize(product, { conditions: [], allergens: ['en:milk'], vegetarian: false });
  expect(s.score).toBe(0);
  expect(s.band).toBe('Avoid');
  expect(s.safetyLevel).toBe('avoid');
});