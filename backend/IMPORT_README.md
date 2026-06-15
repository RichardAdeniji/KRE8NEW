
# RSS Job Importer

## Important Note
MyJobMag's public RSS feed appears to be discontinued (returning 404 as of June 2026). However, this importer is flexible and works with any valid RSS job feed!

## Features
- Import jobs from any RSS feed
- Deduplicate jobs using source URL
- Filter jobs by location (configurable)
- Customizable import status (pending, published, etc.)
- Extracts:
  - Job title
  - Description
  - Company name
  - Location
  - Salary
  - "How to apply" instructions
  - Work arrangement

## Installation
1. Make sure dependencies are installed:
```bash
cd backend
npm install
```

## Configuration
Set the following environment variables in your `.env` file or in your hosting platform's environment settings:

- `RSS_FEED_URL`: The URL of the RSS feed to import (required if not using legacy MYJOBMAG_RSS_URL)
- `MYJOBMAG_RSS_URL`: (Legacy) Original MyJobMag feed URL)
- `RSS_SOURCE_NAME`: Name of the feed source (default: "MyJobMag")
- `IMPORT_STATUS`: Status of imported jobs (default: "pending")
- `MYJOBMAG_IMPORT_STATUS`: (Legacy) Status for MyJobMag imports)
- `LOCATION_FILTERS`: Comma-separated list of locations to filter jobs (default: "Abuja, Nigeria, Remote")
- `MYJOBMAG_LOCATION_FILTERS`: (Legacy) Location filters for MyJobMag imports)

## Usage

### Run Manually
```bash
cd backend
node rss-job-importer.js
```

### Programmatic Usage
```javascript
const { importJobs } = require('./rss-job-importer');

// Import from a specific feed
importJobs({
  rssUrl: 'https://example.com/jobs.rss',
  sourceName: 'ExampleJobSite',
  importStatus: 'published',
  locationFilters: ['Lagos', 'Remote']
});
```

## Alternative Job Feeds
Since MyJobMag's RSS feed is unavailable, here are some alternative job sites that might have public RSS feeds (please check each site for availability):

- Jobberman
- HotNaija
- Ngcareers
- Other Nigerian job portals

## Migration
Run the Prisma migration to add import fields to your database:
```bash
cd backend
npx prisma migrate deploy
```
