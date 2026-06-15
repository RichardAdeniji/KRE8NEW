
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const Parser = require('rss-parser');
const striptags = require('striptags');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Configuration
const CONFIG = {
  rssUrl: process.env.RSS_FEED_URL || process.env.MYJOBMAG_RSS_URL || 'https://www.myjobmag.com/rss/alljobs.xml',
  importStatus: process.env.IMPORT_STATUS || process.env.MYJOBMAG_IMPORT_STATUS || 'pending',
  locationFilters: (process.env.LOCATION_FILTERS || process.env.MYJOBMAG_LOCATION_FILTERS || 'Abuja, Nigeria, Remote').split(',').map(s => s.trim().toLowerCase()),
  defaultCategory: 'Other',
  defaultDeliveryTime: 7,
  sourceName: process.env.RSS_SOURCE_NAME || 'MyJobMag'
};

const parser = new Parser();

// Helper function to extract data from feed item
function extractJobData(item) {
  // Clean description
  let description = item.contentSnippet || item.content || '';
  const fullDescription = item.content || description;
  
  description = striptags(description).trim();
  
  // Extract source URL
  const sourceUrl = item.link || item.guid || '';
  
  // Extract company name
  let company = null;
  const companyMatch = item.title.match(/^([^|]+)/);
  if (companyMatch) {
    company = companyMatch[1].trim();
  }
  
  // Extract location
  let location = null;
  const locationPatterns = [
    /(?:location|city|state):?\s*([^\n,]+)/i,
    /(?:in|at)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g
  ];
  for (const pattern of locationPatterns) {
    const matches = fullDescription.match(pattern);
    if (matches) {
      location = matches[1]?.trim() || matches[0]?.trim();
      break;
    }
  }
  // Check if title contains location
  if (!location) {
    for (const filter of CONFIG.locationFilters) {
      if (item.title.toLowerCase().includes(filter)) {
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
      modeOfApplication = striptags(match[0]).trim();
      break;
    }
  }
  
  // Default mode of application if nothing found
  if (!modeOfApplication && sourceUrl) {
    modeOfApplication = `This job is imported from ${CONFIG.sourceName}. To apply, visit the original posting here: ${sourceUrl}`;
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
    title: striptags(item.title).trim(),
    description,
    companyName: company,
    location,
    salary,
    modeOfApplication,
    workArrangement,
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
            category: config.defaultCategory,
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

module.exports = { importJobs };
