// Does this product have anything we can rate?
function hasUsableData(p) {
  const n = p.nutrition || {};
  return Boolean(p.nutriScore) || Boolean(p.nova) ||
    Object.values(n).some((v) => typeof v === 'number');
}

module.exports = { hasUsableData };