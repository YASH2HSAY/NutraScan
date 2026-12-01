const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const User = require('../models/User');
const { rateProduct } = require('../scoring/rate');
const { validateCustomProduct } = require('../services/validateCustomProduct');

const router = express.Router();

// POST /api/custom-rate: rate a product from label values the user typed in
router.post('/', optionalAuth, async (req, res) => {
  const { error, product } = validateCustomProduct(req.body);
  if (error) return res.status(400).json({ error });

  try {
    // Personalise if logged in, same as the product route
    let profile = null;
    if (req.userId) {
      const user = await User.findById(req.userId);
      if (user) profile = user.toObject().healthProfile;
    }
    res.json({ source: 'user', product, rating: rateProduct(product, profile) });
  } catch (err) {
    console.error('Custom rating error:', err.message);
    res.status(500).json({ error: 'Could not rate this product.' });
  }
});

module.exports = router;