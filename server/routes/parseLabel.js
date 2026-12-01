const express = require('express');
const { parseLabel } = require('../services/parseLabel');

const router = express.Router();

// POST /api/parse-label: turn OCR text into label values
router.post('/', (req, res) => {
  const text = req.body && req.body.text;
  if (typeof text !== 'string' || !text.trim() || text.length > 5000) {
    return res.status(400).json({ error: 'Send the label text (up to 5000 characters).' });
  }
  res.json(parseLabel(text));
});

module.exports = router;