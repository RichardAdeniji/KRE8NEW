const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Export configuration - use model names that exist in Prisma schema
// The service will skip any model whose table doesn't exist in the database
const EXPORT_TABLES = [
  { model: 'user', table: 'users' },
  { model: 'company', table: 'companies' },
  { model: 'gig', table: 'gigs' },
  { model: 'savedGig', table: 'saved_gigs' },
  { model: 'gigApplication', table: 'gig_applications' },
  { model: 'notification', table: 'notifications' },
  { model: 'conversation', table: 'conversations' },
  { model: 'conversationParticipant', table: 'conversation_participants' },
  { model: 'message', table: 'messages' },
  { model: 'report', table: 'reports' },
  // Note: gigClick model exists in schema but may not be in generated Prisma client
  // { model: 'gigClick', table: 'gig_clicks' },
];

const SQL_INSERT_ORDER = [
  'users',
  'companies',
  'gigs',
  'saved_gigs',
  'gig_applications',
  'notifications',
  'conversations',
  'conversation_participants',
  'messages',
  'reports',
];

function escapeSqlValue(value) {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return value.toString();
    }
    return value.toString();
  }
  if (typeof value === 'string') {
    return "'" + value.replace(/'/g, "''").replace(/\0/g, '') + "'";
  }
  if (value instanceof Date) {
    return "'" + value.toISOString().replace('T', ' ').replace('Z', '') + "'";
  }
  if (typeof value === 'object') {
    return "'" + JSON.stringify(value).replace(/'/g, "''") + "'";
  }
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function escapeSqlIdentifier(identifier) {
  return '"' + identifier.replace(/"/g, '""') + '"';
}

function sanitizeForExport(row, fieldType) {
  const sanitized = {};
  for (const [key, value] of Object.entries(row)) {
    if (fieldType === 'json' && key === 'password') {
      sanitized[key] = '[REDACTED]';
      continue;
    }
    if (value instanceof Date) {
      sanitized[key] = value.toISOString();
    } else if (typeof value === 'bigint') {
      sanitized[key] = value.toString();
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

async function fetchAllTableData() {
  const results = {};
  const exportLog = {
    successful: [],
    failed: [],
    skipped: []
  };

  for (const tableDef of EXPORT_TABLES) {
    try {
      // Check if the model exists in Prisma client
      if (!prisma[tableDef.model]) {
        console.warn(`⚠️  Model '${tableDef.model}' not found in Prisma client, skipping ${tableDef.table}`);
        exportLog.skipped.push({ model: tableDef.model, table: tableDef.table, reason: 'Model not found' });
        continue;
      }

      const findManyFn = prisma[tableDef.model].findMany;
      const rows = await findManyFn();

      results[tableDef.table] = rows.map((row) => sanitizeForExport(row, 'json'));
      exportLog.successful.push({ model: tableDef.model, table: tableDef.table, count: rows.length });
      console.log(`✅ Exported ${rows.length} records from ${tableDef.table}`);
    } catch (error) {
      // Check if error is due to table not existing
      if (error.message && error.message.includes('table') && error.message.includes('does not exist')) {
        console.warn(`⚠️  Table '${tableDef.table}' does not exist in database, skipping`);
        exportLog.skipped.push({ model: tableDef.model, table: tableDef.table, reason: 'Table does not exist' });
        results[tableDef.table] = [];
      } else {
        console.error(`❌ Failed to export ${tableDef.table}:`, error.message);
        exportLog.failed.push({ model: tableDef.model, table: tableDef.table, error: error.message });
        // Continue with other tables instead of crashing
        results[tableDef.table] = [];
      }
    }
  }

  console.log('📊 Export summary:', exportLog);
  return { results, exportLog };
}

async function generateJsonExport() {
  const { results, exportLog } = await fetchAllTableData();
  const exportObj = {
    metadata: {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      platform: 'KRE8',
      recordCounts: {},
      exportLog: exportLog
    },
    tables: {},
  };

  for (const [tableName, rows] of Object.entries(results)) {
    exportObj.metadata.recordCounts[tableName] = rows.length;
    exportObj.tables[tableName] = rows;
  }

  return JSON.stringify(exportObj, null, 2);
}

async function fetchRawRowsForSql() {
  const results = {};

  for (const tableDef of EXPORT_TABLES) {
    try {
      // Check if the model exists in Prisma client
      if (!prisma[tableDef.model]) {
        console.warn(`⚠️  Model '${tableDef.model}' not found in Prisma client, skipping ${tableDef.table} for SQL export`);
        results[tableDef.table] = [];
        continue;
      }

      const rows = await prisma[tableDef.model].findMany();
      results[tableDef.table] = rows;
    } catch (error) {
      // Check if error is due to table not existing
      if (error.message && error.message.includes('table') && error.message.includes('does not exist')) {
        console.warn(`⚠️  Table '${tableDef.table}' does not exist in database, skipping for SQL export`);
        results[tableDef.table] = [];
      } else {
        console.error(`❌ Failed to fetch ${tableDef.table} for SQL export:`, error.message);
        // Continue with other tables instead of crashing
        results[tableDef.table] = [];
      }
    }
  }

  return results;
}

function buildInsertStatements(tableName, rows) {
  if (!rows || rows.length === 0) {
    return `-- No records in ${tableName}\n`;
  }

  const statements = [];
  statements.push(`-- Table: ${tableName} (${rows.length} records)`);

  const columnNames = Object.keys(rows[0]);
  const columnsSql = columnNames.map(escapeSqlIdentifier).join(', ');

  for (const row of rows) {
    const valuesSql = columnNames
      .map((col) => escapeSqlValue(row[col]))
      .join(', ');
    statements.push(
      `INSERT INTO ${escapeSqlIdentifier(tableName)} (${columnsSql}) VALUES (${valuesSql});`
    );
  }

  statements.push('');
  return statements.join('\n');
}

async function generateSqlExport() {
  const allData = await fetchRawRowsForSql();
  const now = new Date().toISOString();

  const header = [
    '-- ========================================',
    '-- KRE8 Platform Database Export',
    `-- Generated: ${now}`,
    '-- Format: PostgreSQL INSERT statements',
    '-- ========================================',
    '',
    'BEGIN;',
    '',
  ].join('\n');

  const footer = ['', 'COMMIT;', ''].join('\n');

  const body = SQL_INSERT_ORDER.map((tableName) => {
    const rows = allData[tableName] || [];
    if (rows.length === 0) {
      return `-- No data for ${tableName} (table may not exist or be empty)\n`;
    }
    return buildInsertStatements(tableName, rows);
  }).join('\n');

  return header + body + footer;
}

async function exportJsonOnly() {
  return {
    type: 'json',
    filename: `kre8-db-export-${Date.now()}.json`,
    contentType: 'application/json',
    content: await generateJsonExport(),
  };
}

async function exportSqlOnly() {
  return {
    type: 'sql',
    filename: `kre8-db-export-${Date.now()}.sql`,
    contentType: 'text/plain',
    content: await generateSqlExport(),
  };
}

async function exportBothAsZip() {
  const [jsonContent, sqlContent] = await Promise.all([
    generateJsonExport(),
    generateSqlExport(),
  ]);

  const timestamp = Date.now();
  const zipFilename = `kre8-db-export-${timestamp}.zip`;
  const jsonName = `kre8-db-export-${timestamp}.json`;
  const sqlName = `kre8-db-export-${timestamp}.sql`;

  return {
    type: 'zip',
    filename: zipFilename,
    contentType: 'application/zip',
    jsonContent,
    sqlContent,
    jsonName,
    sqlName,
  };
}

/**
 * Export the database in the requested format.
 * @param {'json'|'sql'|'both'} format
 * @returns {Promise<Object>} export result
 */
async function exportDatabase(format = 'both') {
  switch (format) {
    case 'json':
      return exportJsonOnly();
    case 'sql':
      return exportSqlOnly();
    case 'both':
    default:
      return exportBothAsZip();
  }
}

module.exports = {
  exportDatabase,
  generateJsonExport,
  generateSqlExport,
  EXPORT_TABLES,
};
