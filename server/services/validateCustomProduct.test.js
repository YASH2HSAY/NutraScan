const { validateCustomProduct } = require('./validateCustomProduct');

test('a valid submission becomes a product marked as user-entered', () => {
  const r = validateCustomProduct({ name: 'Namkeen', nutrition: { sugars: 3, salt: 1.2 } });
  expect(r.error).toBeUndefined();
  expect(r.product.source).toBe('user');
  expect(r.product.nutrition.sugars).toBe(3);
});

test('empty nutrient stays null, a real zero stays 0', () => {
  const r = validateCustomProduct({ name: 'X', nutrition: { sugars: 0, salt: null } });
  expect(r.product.nutrition.sugars).toBe(0);
  expect(r.product.nutrition.salt).toBeNull();
  expect(r.product.nutrition.fiber).toBeNull();
});

test('missing name is rejected', () => {
  expect(validateCustomProduct({ name: '  ' }).error).toBeDefined();
});

test('negative, huge and non-numeric values are rejected', () => {
  expect(validateCustomProduct({ name: 'X', nutrition: { sugars: -1 } }).error).toBeDefined();
  expect(validateCustomProduct({ name: 'X', nutrition: { energyKcal: 5000 } }).error).toBeDefined();
  expect(validateCustomProduct({ name: 'X', nutrition: { salt: 'lots' } }).error).toBeDefined();
});

test('user-entered products are flagged as allergen-unknown', () => {
  expect(validateCustomProduct({ name: 'X' }).product.allergenDataUnknown).toBe(true);
});