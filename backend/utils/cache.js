const NodeCache = require('node-cache');

// 60-second TTL for doctor list caching (Task 5)
const cache = new NodeCache({ stdTTL: 60 });

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
};
