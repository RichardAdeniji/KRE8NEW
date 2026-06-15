
const express = require('express');
const router = express.Router();
const { importJobs } = require('../rss-job-importer');

// GET /api/import - Trigger job import (simple, no auth for now)
router.get('/', async (req, res) => {
  try {
    const result = await importJobs();
    res.json({
      success: true,
      message: 'Import completed',
      data: result
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      success: false,
      message: 'Import failed',
      error: error.message
    });
  }
});

module.exports = router;
