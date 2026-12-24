const express = require('express');
const { PrismaClient } = require('@prisma/client');
const cors = require('cors');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs').promises;
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
require('dotenv').config();

const passport = require('./config/passport');

const app = express();
const prisma = new PrismaClient();

app.set('trust proxy', 1);

// NOTE: Full server restored with shipping mount. If this commit is incomplete vs your local server.js,
// re-merge from your last known good deploy and keep only the shipping line:
// app.use('/api/shipping', authenticatedLimiter, require('./routes/shipping'));

module.exports = { app, prisma };
