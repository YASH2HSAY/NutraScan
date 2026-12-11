require('dotenv').config();
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env');
  process.exit(1);
}

const express = require('express');
app.set('trust proxy', 1);       // we run behind the host's proxy (needed for correct rate limiting)
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const User = require('./models/User');
const ScanHistory = require('./models/ScanHistory');
const normalizeProduct = require('./services/normalizeProduct');
const { hasUsableData } = require('./services/hasUsableData');
const { rateProduct } = require('./scoring/rate');
const { optionalAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());                                       // safe security headers

// Allow only our own frontend to call this API from a browser
const allowedOrigins = [
  process.env.CLIENT_ORIGIN,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);
app.use(cors({ origin: allowedOrigins }));

app.use(express.json({ limit: '10kb' }));                // read JSON bodies, reject huge ones

// General limit: 300 requests per 15 minutes per client
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

// Strict limit for signup and login: 20 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

// Never let browsers reuse API answers: ratings depend on the logged-in user
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// ---------- Routes ----------
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/history', require('./routes/history'));
app.use('/api/custom-rate', require('./routes/customRate'));
app.use('/api/parse-label', require('./routes/parseLabel'));
app.use('/api/browse', require('./routes/browse'));

app.get('/', (req, res) => {
  res.json({ message: 'Scanwise API is running' });
});

app.get('/api/product/:barcode', optionalAuth, async (req, res) => {
  const { barcode } = req.params;

  if (!/^\d{8,14}$/.test(barcode)) {
    return res.status(400).json({ error: 'Invalid barcode. Use 8 to 14 digits.' });
  }

  try {
    let source = 'cache';
    let product = await Product.findOne({ barcode });       // 1. try our database

    // An empty record cached earlier is useless: forget it and treat it as not found
    if (product && !hasUsableData(product.toObject())) {
      await Product.deleteOne({ barcode });
      product = null;
    }

    if (!product) {                                         // 2. not cached: ask Open Food Facts
      source = 'openfoodfacts';
      const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`;
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Scanwise/1.0 (final year project)' },
        signal: AbortSignal.timeout(8000),
      });
      const data = await response.json();

      if (data.status !== 1) {
        return res.status(404).json({ error: 'Product not found' });
      }
      const clean = normalizeProduct(data.product, barcode);
      if (!hasUsableData(clean)) {                          // found, but empty: nothing to rate
        return res.status(404).json({ error: 'Product not found' });
      }
      product = await Product.create(clean);
    }

    // 3. Rate it (personalised if the user is logged in)
    let profile = null;
    if (req.userId) {
      const user = await User.findById(req.userId);
      if (user) profile = user.toObject().healthProfile;
    }

    const rating = rateProduct(product.toObject(), profile);

    // Save to history for logged-in users; a failure here must not break the lookup
    if (profile) {
      try {
        await ScanHistory.create({
          userId: req.userId,
          barcode: product.barcode,
          name: product.name,
          brand: product.brand,
          imageUrl: product.imageUrl,
          score: rating.final.score,
          band: rating.final.band,
          safetyLevel: rating.safety ? rating.safety.level : null,
        });
      } catch (error) {
        console.error('Could not save history:', error.message);
      }
    }

    res.json({ source, product, rating });
  } catch (error) {
    console.error('Product lookup error:', error.message, '| cause:', error.cause);
    res.status(502).json({ error: 'Could not reach Open Food Facts' });
  }
});

connectDB();
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});