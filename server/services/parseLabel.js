const toNum = (s) => parseFloat(String(s).replace(',', '.'));      // "1,2" becomes 1.2
const round2 = (v) => Math.round(v * 100) / 100;

// First number on a line, plus the unit right after it (mg, g, kcal, kj) if there is one
function firstValue(line) {
  const m = line.match(/(\d+(?:[.,]\d+)?)\s*(mg|kcal|kj|g)?/i);
  if (!m) return null;
  return { value: toNum(m[1]), unit: (m[2] || '').toLowerCase() };
}

// Energy: prefer a number marked kcal, otherwise convert kJ
function energyKcal(line) {
  const kcal = line.match(/(\d+(?:[.,]\d+)?)\s*kcal/i);
  if (kcal) return Math.round(toNum(kcal[1]));
  const first = firstValue(line);
  if (!first) return null;
  if (/kcal/i.test(line)) return Math.round(first.value);          // "Energy (kcal) 250"
  const kj = line.match(/(\d+(?:[.,]\d+)?)\s*kj/i);
  if (kj) return Math.round(toNum(kj[1]) / 4.184);
  if (/kj/i.test(line)) return Math.round(first.value / 4.184);    // "Energy (kJ) 1046"
  return null;                                                     // no unit: do not guess
}

// Which lines belong to which nutrient
const RULES = [
  { key: 'sugars',       test: (l) => /sugar/.test(l) && !/added/.test(l) },
  { key: 'saturatedFat', test: (l) => /saturated|sat\.?\s*fat/.test(l) },
  { key: 'salt',         test: (l) => /\bsalt\b/.test(l) },
  { key: 'sodium',       test: (l) => /sodium/.test(l) },
  { key: 'fiber',        test: (l) => /fib(re|er)/.test(l) },
  { key: 'proteins',     test: (l) => /protein/.test(l) },
];

function parseLabel(text) {
  const lines = String(text).split(/\r?\n/);
  const found = {};

  for (const raw of lines) {
    const line = raw.toLowerCase();
    if (/energy/.test(line) && found.energyKcal === undefined) {
      const v = energyKcal(raw);
      if (v !== null) found.energyKcal = v;
    }
    for (const rule of RULES) {
      if (found[rule.key] !== undefined || !rule.test(line)) continue;
      const first = firstValue(raw);
      if (!first) continue;
      if (rule.key === 'sodium') {
        // mg if marked mg, grams if marked g, otherwise guess from the size of the number
        const isMg = first.unit === 'mg' || /mg/.test(line) || (first.unit === '' && first.value >= 10);
        found.sodium = isMg ? first.value / 400 : first.value * 2.5;   // converted to grams of salt
      } else {
        found[rule.key] = first.value;
      }
    }
  }

  // Salt printed directly wins; otherwise use the converted sodium
  const salt = found.salt !== undefined ? found.salt : found.sodium;
  const pick = (v) => (v === undefined ? null : round2(v));        // missing stays null, never 0

  const nutrition = {
    energyKcal: found.energyKcal === undefined ? null : found.energyKcal,
    sugars: pick(found.sugars),
    saturatedFat: pick(found.saturatedFat),
    salt: pick(salt),
    fiber: pick(found.fiber),
    proteins: pick(found.proteins),
  };

  // Ingredients: from "Ingredients:" up to the next section
  const ing = String(text).match(
    /ingredients?\s*[:\-]\s*([\s\S]*?)(?=\n\s*(?:contains|allergen|nutrition|nutritional|manufactured|best before|storage|mfd|fssai)|$)/i
  );
  const ingredientsText = ing ? ing[1].replace(/\s+/g, ' ').trim().slice(0, 2000) : '';

  const foundCount = Object.values(nutrition).filter((v) => v !== null).length;
  return { nutrition, ingredientsText, foundCount };
}

module.exports = { parseLabel };