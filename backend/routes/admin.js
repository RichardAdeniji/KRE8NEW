const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { exportDatabase } = require('../services/databaseExportService');
const prisma = new PrismaClient();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const { Buffer } = require('buffer');

// NOTE: Full file restore in progress - if you see this briefly, wait for next commit
module.exports = router;
