const { generalScore } = require('./generalScore');
const { personalScore } = require('./personalScore');
const { safetyCheck } = require('./safetyCheck');
const { productInsights } = require('./insights');

function rateProduct(product, profile) {
  const general = generalScore(product);
  const insights = productInsights(product);       // plain-language lists

  if (!profile) {
    return { general, personal: null, safety: null, insights,
             final: { score: general.score, band: general.band } };
  }

  const personal = personalScore(product, profile, general);
  const safety = safetyCheck(product, profile);

  if (safety.level === 'avoid') {
    return { general, personal, safety, insights, final: { score: 0, band: 'Avoid' } };
  }
  return { general, personal, safety, insights, final: { score: personal.score, band: personal.band } };
}

module.exports = { rateProduct };