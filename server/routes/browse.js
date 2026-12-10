const express = require('express');
const rateLimit = require('express-rate-limit');
const { optionalAuth } = require('../middleware/auth');
const Product = require('../models/Product');
const ScanHistory = require('../models/ScanHistory');
const SearchLog = require('../models/SearchLog');
const { hasUsableData } = require('../services/hasUsableData');
const { escapeRegex } = require('../services/escapeRegex');
const { summarize } = require('../services/summarize');
const { getProfile } = require('../services/getProfile');
const { searchOpenFoodFacts } = require('../services/offSearch');

const router = express.Router();

// Our own limit for searches, so one user cannot use up the shared Open Food Facts quota
const searchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many searches. Please try again in a few minutes.' },
});

// A product list is only shown to users when at least this many different people scanned it
const MIN_PEOPLE = Number(process.env.TOP_MIN_PEOPLE) || 2;

// GET /api/browse/search?q=chocolate
router.get('/search', searchLimiter, optionalAuth, async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  if (q.length < 2 || q.length > 60) {
    return res.status(400).json({ error: 'Type 2 to 60 characters.' });
  }

  try {
    const profile = await getProfile(req.userId);
    const pattern = new RegExp(escapeRegex(q), 'i');
    const findLocal = async () =>
      (await Product.find({ $or: [{ name: pattern }, { brand: pattern }] }).limit(20).lean())
        .filter(hasUsableData);

    let local = await findLocal();
    let partial = false;

    // Too few cached matches, and we have not asked Open Food Facts about this recently
    if (local.length < 8 && !(await SearchLog.findOne({ q }))) {
      try {
        const found = await searchOpenFoodFacts(q);
        await SearchLog.create({ q }).catch(() => {});      // ignore a duplicate from a parallel request
        if (found.length > 0) {
          await Product.bulkWrite(found.map((p) => ({
            updateOne: { filter: { barcode: p.barcode }, update: { $setOnInsert: p }, upsert: true },
          })));
        }
        local = await findLocal();
      } catch (err) {
        console.error('Search fallback failed:', err.message);
        partial = true;                                      // we still return what we have cached
      }
    }

    res.json({ results: local.slice(0, 12).map((p) => summarize(p, profile)), partial });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Search failed.' });
  }
});

// GET /api/browse/top: products scanned by the most different people in the last 30 days
router.get('/top', optionalAuth, async (req, res) => {
  try {
    const profile = await getProfile(req.userId);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await ScanHistory.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$barcode', scans: { $sum: 1 }, users: { $addToSet: '$userId' } } },
      { $project: { scans: 1, people: { $size: '$users' } } },     // only counts leave this query
      { $match: { people: { $gte: MIN_PEOPLE } } },
      { $sort: { people: -1, scans: -1 } },
      { $limit: 8 },
    ]);

    const products = await Product.find({ barcode: { $in: rows.map((r) => r._id) } }).lean();
    const byCode = new Map(products.map((p) => [p.barcode, p]));
    const results = rows
      .map((r) => byCode.get(r._id))
      .filter((p) => p && hasUsableData(p))
      .map((p) => summarize(p, profile))
      .filter((s) => s.score !== null);          // CHANGED: lists only show products we could rate
    res.json({ results });
  } catch (err) {
    console.error('Top scanned error:', err.message);
    res.status(500).json({ error: 'Could not load top scanned products.' });
  }
});

// GET /api/browse/picks: well-graded products from our database, checked against your profile
router.get('/picks', optionalAuth, async (req, res) => {
  try {
    const profile = await getProfile(req.userId);
    const candidates = await Product.find({ source: 'openfoodfacts', nutriScore: { $in: ['a', 'b'] } })
      .sort({ updatedAt: -1 }).limit(100).lean();

    const results = candidates
      .filter(hasUsableData)
      .map((p) => summarize(p, profile))
      // Never recommend a product we could not verify for this user: only "ok" counts
      .filter((s) => s.score !== null && (s.safetyLevel === null || s.safetyLevel === 'ok'))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
    res.json({ results });
  } catch (err) {
    console.error('Picks error:', err.message);
    res.status(500).json({ error: 'Could not load healthy picks.' });
  }
});

module.exports = router;