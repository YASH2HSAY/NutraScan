const fs = require('fs');
const path = require('path');
const { generalScore } = require('../scoring/generalScore');
const { spearman } = require('./lib/stats');

const LETTERS = ['e', 'd', 'c', 'b', 'a'];                 // worst to best
const ord = (l) => LETTERS.indexOf(l);
const letterFor = (s) => (s >= 80 ? 'a' : s >= 60 ? 'b' : s >= 40 ? 'c' : s >= 20 ? 'd' : 'e');
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : 'n/a');

// How well do our own rules reproduce the official letter, WITHOUT being given the letter?
function estimateAccuracy(products, keepNova) {
  const confusion = LETTERS.map(() => LETTERS.map(() => 0));   // [official][ours]
  const scores = [], official = [];
  let exact = 0, within1 = 0, absErr = 0, noEstimate = 0;

  for (const p of products) {
    const hidden = { ...p, nutriScore: null, nutriScorePoints: null, nova: keepNova ? p.nova : null };
    const r = generalScore(hidden);
    if (r.score === null) { noEstimate++; continue; }
    const t = ord(p.nutriScore), g = ord(letterFor(r.score));
    confusion[t][g]++;
    scores.push(r.score);
    official.push(t);
    if (t === g) exact++;
    if (Math.abs(t - g) <= 1) within1++;
    absErr += Math.abs(t - g);
  }

  const n = scores.length;
  const counts = LETTERS.map((_, i) => official.filter((t) => t === i).length);
  return {
    n, noEstimate,
    exact: pct(exact, n), withinOne: pct(within1, n),
    meanLetterError: n ? (absErr / n).toFixed(2) : 'n/a',
    spearman: n ? (spearman(scores, official) ?? 0).toFixed(2) : 'n/a',
    // What you would get by always guessing the most common letter
    majorityBaseline: pct(Math.max(...counts), n),
    confusion,
  };
}

// With the real letter included: how often do NOVA, additives and organic move a product to another band?
function bandShift(products) {
  const shifts = {};
  for (const p of products) {
    const r = generalScore(p);
    if (r.score === null) continue;
    const d = ord(letterFor(r.score)) - ord(p.nutriScore);
    shifts[d] = (shifts[d] || 0) + 1;
  }
  return shifts;
}

function printTable(title, products) {
  console.log(`\n## ${title} (n = ${products.length})`);
  if (products.length < 10) { console.log('Too few products for a meaningful result.'); return null; }
  const out = {};
  for (const [name, keepNova] of [['Nutrients only', false], ['Nutrients plus NOVA', true]]) {
    const m = estimateAccuracy(products, keepNova);
    out[name] = m;
    console.log(`\n### ${name}`);
    console.log('| Measure | Value |\n|---|---|');
    console.log(`| Products scored | ${m.n} |`);
    console.log(`| Exact letter agreement | ${m.exact} |`);
    console.log(`| Within one letter | ${m.withinOne} |`);
    console.log(`| Mean letter error | ${m.meanLetterError} |`);
    console.log(`| Spearman correlation | ${m.spearman} |`);
    console.log(`| Always-guess-the-commonest baseline | ${m.majorityBaseline} |`);
    console.log('\nRows = official letter, columns = our estimate (A to E):');
    console.log('| Official | A | B | C | D | E |\n|---|---|---|---|---|---|');
    for (let t = LETTERS.length - 1; t >= 0; t--) {
      console.log(`| ${LETTERS[t].toUpperCase()} | ` +
        [4, 3, 2, 1, 0].map((g) => m.confusion[t][g]).join(' | ') + ' |');
    }
  }
  out.bandShift = bandShift(products);
  console.log('\nBand shift with the real letter (0 = same band as the letter, negative = lower):',
    JSON.stringify(out.bandShift));
  return out;
}

const sample = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample.json'), 'utf8'));
const sets = {
  'All products': sample,
  'Global': sample.filter((p) => p.set === 'global'),
  'India': sample.filter((p) => p.set === 'india'),
  'Foods only': sample.filter((p) => !p.isBeverage),
  'Drinks only': sample.filter((p) => p.isBeverage),
};

const results = {};
for (const [title, products] of Object.entries(sets)) results[title] = printTable(title, products);
fs.writeFileSync(path.join(__dirname, 'results-scoring.json'), JSON.stringify(results, null, 1));
console.log('\nSaved results-scoring.json');