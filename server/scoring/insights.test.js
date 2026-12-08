const { productInsights } = require('./insights');

const make = (o) => ({ nutrition: {}, additives: [], labels: [], nova: null, isBeverage: false, ...o });

test('high sugar is flagged', () => {
  expect(productInsights(make({ nutrition: { sugars: 30 } })).watchOut).toContain('High in sugar (30 g per 100 g)');
});

test('ultra-processed and additives are flagged', () => {
  const r = productInsights(make({ nova: 4, additives: ['en:e150d', 'en:e338'] }));
  expect(r.watchOut).toContain('Ultra-processed');
  expect(r.watchOut).toContain('Contains 2 additives');
});

test('a real zero is a good point, a missing value says nothing', () => {
  const r = productInsights(make({ nutrition: { sugars: 0, salt: null } }));
  expect(r.goodPoints).toContain('Low in sugar (0 g per 100 g)');
  expect(r.watchOut).toEqual([]);
});

test('drinks are described per 100 ml', () => {
  expect(productInsights(make({ isBeverage: true, nutrition: { sugars: 10.6 } })).watchOut[0]).toContain('per 100 ml');
});