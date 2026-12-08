const User = require('../models/User');

// The logged-in user's health profile, or null for anonymous visitors
async function getProfile(userId) {
  if (!userId) return null;
  const user = await User.findById(userId);
  return user ? user.toObject().healthProfile : null;
}

module.exports = { getProfile };