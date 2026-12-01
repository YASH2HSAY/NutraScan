const { parseLabel } = require('./parseLabel');

test('reads a typical nutrition table, sodium converted to salt', () => {
  const r = parseLabel(`Nutrition Information (per 100 g)
Energy 450 kcal
Total Sugars 12.5 g
Saturated Fat 8 g
Sodium 400 mg
Protein 6 g
Dietary Fibre 3 g`);
  expect(r.nutrition).toEqual({
    energyKcal: 450, sugars: 12.5, saturatedFat: 8, salt: 1, fiber: 3, proteins: 6,
  });
});

test('energy in kJ only is converted to kcal', () => {
  expect(parseLabel('Energy 1046 kJ').nutrition.energyKcal).toBe(250);
});

test('energy with both units uses the kcal number', () => {
  expect(parseLabel('Energy 1046 kJ / 250 kcal').nutrition.energyKcal).toBe(250);
});

test('added sugars are ignored in favour of total sugars', () => {
  expect(parseLabel('Added Sugars 5 g\nTotal Sugars 12 g').nutrition.sugars).toBe(12);
});

test('comma decimals work', () => {
  expect(parseLabel('Salt 1,2 g').nutrition.salt).toBe(1.2);
});

test('ingredients are cut at the next section', () => {
  const r = parseLabel('Ingredients: Wheat flour, sugar,\npalm oil.\nContains wheat.\nNutrition Information');
  expect(r.ingredientsText).toBe('Wheat flour, sugar, palm oil.');
});

test('nothing recognised gives nulls, never zeros', () => {
  const r = parseLabel('some blurry rubbish');
  expect(r.foundCount).toBe(0);
  expect(r.nutrition.sugars).toBeNull();
  expect(r.ingredientsText).toBe('');
});