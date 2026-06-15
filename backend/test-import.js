
require('dotenv').config();
const { importJobs } = require('./rss-job-importer');

console.log('Testing RSS job import...');

importJobs()
  .then(result => {
    console.log('✅ Import successful!');
    console.log('Result:', JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Import failed:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  });
