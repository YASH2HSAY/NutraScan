const { productInsights } = require('./insights');

const make = (o) => ({ nutrition: {}, additives: [], labels: [], nova: null, isBeverage: false, ...o });

test('high sugar is flagged with teaspoons', () => {
  const r = productInsights(make({ nutrition: { sugars: 24 } }));
  expect(r.watchOut).toContain('High in sugar: 24 g per 100 g (about 6 teaspoons)');
});

test('ultra-processed and additives are flagged', () => {
  const r = productInsights(make({ nova: 4, additives: ['en:e150d', 'en:e338'] }));
  expect(r.watchOut).toContain('Ultra-processed food');
  expect(r.watchOut).toContain('Contains 2 additives');
});

test('missing values are skipped, a real zero counts as low', () => {
  const r = productInsights(make({ nutrition: { sugars: 0, salt: null } }));
  expect(r.goodPoints).toContain('Low in sugar: 0 g per 100 g');
  expect(r.watchOut).toEqual([]);
});

test('drinks are described per 100 ml', () => {
  const r = productInsights(make({ isBeverage: true, nutrition: { sugars: 10.6 } }));
  expect(r.watchOut[0]).toContain('per 100 ml');
});