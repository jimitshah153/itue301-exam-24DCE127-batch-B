const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// 60-second TTL for cached doctor list
const cache = new NodeCache({ stdTTL: 60 });

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
};
