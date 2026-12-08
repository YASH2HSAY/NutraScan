// Make user text safe to put inside a regular expression
// (so a search for ".*" is treated as plain text, not as a pattern)
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { escapeRegex };