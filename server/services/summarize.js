const { rateProduct } = require('../scoring/rate');

// The small card shown in lists: name, picture, final score and safety level
function summarize(product, profile) {
  const rating = rateProduct(product, profile);
  return {
    barcode: product.barcode,
    name: product.name,
    brand: product.brand,
    imageUrl: product.imageUrl,
    score: rating.final.score,
    band: rating.final.band,
    safetyLevel: rating.safety ? rating.safety.level : null,
  };
}

module.exports = { summarize };