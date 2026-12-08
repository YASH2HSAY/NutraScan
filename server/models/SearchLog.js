const mongoose = require('mongoose');

// Remembers which searches we already sent to Open Food Facts.
// MongoDB deletes each entry automatically after 24 hours (expires is in seconds).
const searchLogSchema = new mongoose.Schema({
  q: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 },
});

module.exports = mongoose.model('SearchLog', searchLogSchema);