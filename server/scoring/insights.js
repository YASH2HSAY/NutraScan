// Same limits per 100 g/ml as the score uses (UK traffic-light system)
const LEVELS = [
  { key: 'sugars',       name: 'sugar',         low: 5,   high: 22.5 },
  { key: 'saturatedFat', name: 'saturated fat', low: 1.5, high: 5 },
  { key: 'salt',         name: 'salt',          low: 0.3, high: 1.5 },
];

const isNum = (v) => typeof v === 'number';
const round1 = (v) => Math.round(v * 10) / 10;

// Turn a product's data into short sentences a customer understands
function productInsights(product) {
  const n = product.nutrition || {};
  const unit = product.isBeverage ? 'ml' : 'g';
  const watchOut = [];
  const goodPoints = [];

  for (const l of LEVELS) {
    const v = n[l.key];
    if (!isNum(v)) continue;                        // missing data: say nothing
    const amount = `${round1(v)} g per 100 ${unit}`;
    // 1 teaspoon of sugar is about 4 g
    const tsp = l.key === 'sugars' && v >= 2 ? ` (about ${round1(v / 4)} teaspoons)` : '';
    if (v > l.high)     watchOut.push(`High in ${l.name}: ${amount}${tsp}`);
    else if (v > l.low) watchOut.push(`Moderate ${l.name}: ${amount}${tsp}`);
    else                goodPoints.push(`Low in ${l.name}: ${amount}`);
  }

  if (product.nova === 4) watchOut.push('Ultra-processed food');
  if (product.nova === 1) goodPoints.push('Minimally processed');

  const extras = (product.additives || []).length;
  if (extras > 0) watchOut.push(`Contains ${extras} additive${extras > 1 ? 's' : ''}`);

  if (isNum(n.fiber) && n.fiber >= 3)    goodPoints.push('Source of fibre');
  if (isNum(n.proteins) && n.proteins >= 8) goodPoints.push('Good source of protein');
  if ((product.labels || []).includes('en:organic')) goodPoints.push('Organic');

  return { watchOut, goodPoints };
}

module.exports = { productInsights };