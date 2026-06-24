
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const Parser = require('rss-parser');
const striptags = require('striptags');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Configuration
const CONFIG = {
  // Default to MyJobMag "jobsxml_by_categories" feed (June 2026).
  // Can be overridden with RSS_FEED_URL.
  rssUrl: process.env.RSS_FEED_URL || process.env.MYJOBMAG_RSS_URL || 'https://www.myjobmag.com/jobsxml_by_categories.xml',
  importStatus: process.env.IMPORT_STATUS || process.env.MYJOBMAG_IMPORT_STATUS || 'pending',
  locationFilters: (process.env.LOCATION_FILTERS || process.env.MYJOBMAG_LOCATION_FILTERS || 'Abuja, Nigeria, Remote').split(',').map(s => s.trim().toLowerCase()),
  defaultCategory: 'Other',
  defaultDeliveryTime: 7,
  sourceName: process.env.RSS_SOURCE_NAME || 'MyJobMag'
};

// MyJobMag feed includes extra item fields (position, company, industry, location, expiryDate).
// rss-parser will ignore unknown tags unless we ask for them.
const parser = new Parser({
  customFields: {
    item: ['industry', 'position', 'company', 'location', 'expiryDate']
  }
});

function normalizeCompanyKey(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/['']/g, "'")
    .replace(/\bltd\b\.?/g, 'limited')
    .replace(/[^a-z0-9&]+/g, ' ')
    .trim();
}

function companiesMatch(a, b) {
  const keyA = normalizeCompanyKey(a);
  const keyB = normalizeCompanyKey(b);
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;
  return keyA.includes(keyB) || keyB.includes(keyA);
}

function parseCompanyFromTitle(title) {
  if (!title || typeof title !== 'string') return null;
  const clean = striptags(title).trim();
  const match = clean.match(/\s+at\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function parseCompanyFromDescription(description) {
  if (!description || typeof description !== 'string') return null;
  const intro = striptags(description).trim().slice(0, 400);

  const patterns = [
    /^([A-Z][A-Za-z0-9&''.\- ]+?)\s+is\s+(?:a|an|Nigeria's|Africa's|widely|committed|looking|Africa's first)/i,
    /^Welcome to\s+([^,.\n]+)/i,
    /^([A-Z][A-Za-z0-9&''.\- ]+?)\s+is\s+/i
  ];

  for (const pattern of patterns) {
    const match = intro.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return null;
}

/**
 * MyJobMag often swaps <company> with recruiter/client names.
 * Prefer sources that agree (title "at X" + description intro) over the raw <company> tag.
 */
function resolveCompanyName({ title, companyTag, description }) {
  const fromTitle = parseCompanyFromTitle(title);
  const fromDescription = parseCompanyFromDescription(description);
  const fromTag = companyTag?.trim() || null;

  if (fromTitle && fromDescription && companiesMatch(fromTitle, fromDescription)) {
    return fromTitle;
  }

  if (fromTitle && fromTag && companiesMatch(fromTitle, fromTag)) {
    return fromTitle;
  }

  if (fromDescription && fromTag && companiesMatch(fromDescription, fromTag)) {
    return fromDescription;
  }

  // Title + description agree with each other but tag differs — trust title/description.
  if (fromTitle && fromDescription) {
    return fromTitle;
  }

  if (fromTitle) return fromTitle;
  if (fromDescription) return fromDescription;
  if (fromTag) return fromTag;

  return null;
}

// Helper function to extract data from feed item
function extractJobData(item) {
  const rawDescription = item.content || item.contentSnippet || item.description || '';
  let description = striptags(rawDescription).trim();
  const fullDescription = rawDescription;
  
  // Source URL used only for de-duplication/storage (NOT displayed in user-facing fields).
  const sourceUrl = item.link || item.guid || '';
  
  // Prefer structured fields for this feed (MyJobMag).
  const position = typeof item.position === 'string' ? striptags(item.position).trim() : null;
  const companyTag = typeof item.company === 'string' ? striptags(item.company).trim() : null;
  const industry = typeof item.industry === 'string' ? striptags(item.industry).trim() : null;
  const directLocation = typeof item.location === 'string' ? striptags(item.location).trim() : null;
  
  // Title: prefer <position>; otherwise fallback to RSS <title>.
  const fallbackTitle = typeof item.title === 'string' ? striptags(item.title).trim() : 'Untitled job';
  const title = position && position.length > 0 ? position : fallbackTitle;

  const company = resolveCompanyName({
    title: fallbackTitle,
    companyTag: companyTag || null,
    description
  });

  const companyMismatch =
    companyTag &&
    company &&
    !companiesMatch(companyTag, company);

  // Location: prefer <location>; fallback to heuristics in description/title.
  let location = directLocation && directLocation.length > 0 ? directLocation : null;
  if (!location) {
    const locationPatterns = [
      /(?:location|city|state):?\s*([^\n,]+)/i,
      /(?:in|at)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i
    ];
    for (const pattern of locationPatterns) {
      const match = fullDescription.match(pattern);
      if (match) {
        location = (match[1] || match[0] || '').trim() || null;
        if (location) break;
      }
    }
  }
  if (!location && typeof item.title === 'string') {
    const lowerTitle = item.title.toLowerCase();
    for (const filter of CONFIG.locationFilters) {
      if (lowerTitle.includes(filter)) {
        location = filter.charAt(0).toUpperCase() + filter.slice(1);
        break;
      }
    }
  }
  
  // Extract salary
  let salary = null;
  const salaryPatterns = [
    /(?:salary|pay|rate|budget):?\s*([^\n]+)/i,
    /(?:₦|\$|NGN)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:-|–|to)?\s*(?:₦|\$|NGN)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)?/i,
    /(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:-|–|to)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)?\s*(?:k|thousand)?\s*(?:per|\/)?\s*(?:month|year|hr|hour)/i
  ];
  for (const pattern of salaryPatterns) {
    const match = fullDescription.match(pattern);
    if (match) {
      salary = match[0]?.trim();
      break;
    }
  }
  
  // Extract how to apply
  let modeOfApplication = null;
  const applyPatterns = [
    /(?:how to apply|apply now|apply here):?\s*([\s\S]*?)(?=\n\n|\n$|\s{2,}|\s*[A-Z][a-z]+:|$)/i,
    /(?:send|email|forward) your (?:cv|resume|application) to\s*([^\s@]+@[^\s]+\.[^\s]+)/i,
    /(?:visit|go to)\s*(https?:\/\/[^\s]+)/i
  ];
  
  for (const pattern of applyPatterns) {
    const match = fullDescription.match(pattern);
    if (match) {
      modeOfApplication = striptags((match[1] || match[0] || '')).trim();
      break;
    }
  }
  
  // Default mode of application if nothing found (intentionally does NOT include source URL).
  if (!modeOfApplication) {
    modeOfApplication = `This job was imported from ${CONFIG.sourceName}. Please search for the role on the source site to apply.`;
  }
  
  // Extract work arrangement
  let workArrangement = null;
  const workPatterns = [
    /(?:work\s*(?:arrangement|type|model)|(?:remote|hybrid|on-?site)):?\s*([^\n,]+)/i,
    /(full[- ]?time|part[- ]?time|remote|hybrid|on-?site|contract)/i
  ];
  for (const pattern of workPatterns) {
    const match = fullDescription.match(pattern);
    if (match) {
      workArrangement = match[1]?.trim() || match[0]?.trim();
      break;
    }
  }
  
  return {
    title,
    description,
    companyName: company,
    companyTag,
    companyMismatch,
    location,
    salary,
    modeOfApplication,
    workArrangement,
    category: industry,
    sourceUrl
  };
}

// Check if job matches location filters
function matchesLocationFilters(jobData) {
  const textToCheck = `${jobData.title} ${jobData.description} ${jobData.location || ''}`.toLowerCase();
  return CONFIG.locationFilters.some(filter => textToCheck.includes(filter));
}

// Main import function
async function importJobs(options = {}) {
  const config = { ...CONFIG, ...options };
  console.log(`🚀 Starting ${config.sourceName} import...`);
  console.log('📡 Fetching RSS feed from:', config.rssUrl);
  console.log('📍 Filtering for locations:', config.locationFilters);
  console.log('📝 Import status:', config.importStatus);
  console.log('----------------------------------------');
  
  let importedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  const results = {
    imported: [],
    skipped: [],
    errors: []
  };
  
  try {
    const feed = await parser.parseURL(config.rssUrl);
    console.log(`✅ Fetched ${feed.items.length} items from RSS feed`);
    
    for (const item of feed.items) {
      try {
        const jobData = extractJobData(item);
        
        // Skip if no source URL
        if (!jobData.sourceUrl) {
          console.warn(`⚠️ Skipping job: No source URL found - "${jobData.title}"`);
          skippedCount++;
          results.skipped.push({ title: jobData.title, reason: 'No source URL' });
          continue;
        }
        
        if (jobData.companyMismatch) {
          console.warn(
            `⚠️ Company field mismatch for "${jobData.title}": tag="${jobData.companyTag}" → using "${jobData.companyName}"`
          );
        }
        
        // Check if job already exists
        const existingJob = await prisma.gig.findUnique({
          where: { sourceUrl: jobData.sourceUrl }
        });
        
        if (existingJob) {
          console.log(`⏭️ Skipping existing job: "${jobData.title}"`);
          skippedCount++;
          results.skipped.push({ title: jobData.title, reason: 'Already exists' });
          continue;
        }
        
        // Check location filter
        if (!matchesLocationFilters(jobData)) {
          console.log(`📍 Skipping job (no matching location): "${jobData.title}"`);
          skippedCount++;
          results.skipped.push({ title: jobData.title, reason: 'No matching location' });
          continue;
        }
        
        // Parse price from salary
        let price = 0;
        if (jobData.salary) {
          const priceMatch = jobData.salary.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);
          if (priceMatch) {
            price = parseFloat(priceMatch[1].replace(/,/g, ''));
          }
        }
        
        // Create gig in database
        const createdGig = await prisma.gig.create({
          data: {
            title: jobData.title,
            description: jobData.description,
            category: jobData.category || config.defaultCategory,
            price,
            deliveryTime: config.defaultDeliveryTime,
            location: jobData.location,
            workArrangement: jobData.workArrangement,
            companyName: jobData.companyName,
            modeOfApplication: jobData.modeOfApplication,
            salary: jobData.salary,
            sourceUrl: jobData.sourceUrl,
            source: config.sourceName,
            isImported: true,
            status: config.importStatus,
            isGuest: true,
            guestName: `${config.sourceName} Import`
          }
        });
        
        console.log(`✅ Imported job: "${jobData.title}"`);
        importedCount++;
        results.imported.push({ id: createdGig.id, title: jobData.title });
        
      } catch (itemError) {
        console.error(`❌ Error processing item:`, itemError.message);
        errorCount++;
        results.errors.push({ title: item.title || 'Unknown', error: itemError.message });
      }
    }
    
    console.log('----------------------------------------');
    console.log('✅ Import completed!');
    console.log(`📊 Imported: ${importedCount}`);
    console.log(`⏭️ Skipped: ${skippedCount}`);
    console.log(`❌ Errors: ${errorCount}`);
    
    return {
      success: true,
      importedCount,
      skippedCount,
      errorCount,
      results
    };
    
  } catch (error) {
    console.error('❌ Fatal error during import:', error.message);
    if (error.message.includes('404')) {
      console.error('💡 RSS feed not found. Please check your RSS_FEED_URL environment variable.');
    }
    return {
      success: false,
      error: error.message,
      importedCount: 0,
      skippedCount: 0,
      errorCount: 0
    };
  }
  // Note: Don't disconnect prisma here - the server might still need it
}

// Run if called directly
if (require.main === module) {
  importJobs()
    .then(result => {
      console.log('Final result:', JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch(error => {
      console.error('Failed:', error);
      process.exit(1);
    });
}

module.exports = { importJobs, extractJobData, resolveCompanyName };
