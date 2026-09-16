function safeParseJSON(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function sanitizeUser(user) {
  if (!user) return user;
  const sanitized = { ...user };
  if (sanitized.portfolioLinks !== undefined) {
    sanitized.portfolioLinks = safeParseJSON(sanitized.portfolioLinks, []);
  }
  if (sanitized.additionalSkills && typeof sanitized.additionalSkills === 'string') {
  }
  return sanitized;
}

module.exports = {
  safeParseJSON,
  sanitizeUser
};
