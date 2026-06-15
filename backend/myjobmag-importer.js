
// Deprecated: Use rss-job-importer.js instead!
console.warn('⚠️ myjobmag-importer.js is deprecated. Please use rss-job-importer.js instead.');
const { importJobs } = require('./rss-job-importer');

if (require.main === module) {
  importJobs();
}

module.exports = { importJobs };
