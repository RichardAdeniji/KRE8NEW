
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const Parser = require('rss-parser');
const striptags = require('striptags');
const axios = require('axios');
const cheerio = require('cheerio');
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

// Placeholder / fallback mode-of-application text. When this is still set on a
// brand-new job, we try to scrape the real method from the job page.
function genericFallbackMessage(sourceName) {
  return `This job was imported from ${sourceName || CONFIG.sourceName}. Please search for the role on the source site to apply.`;
}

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

// ============================================================================
// CATEGORY MAPPING: infer KRE8 category from job title (+ description backup).
// Pure function — never uses MyJobMag's "industry" field.
// ============================================================================
const OFFICIAL_CATEGORIES = [
  'Web Development',
  'Mobile Development',
  'Graphic Design',
  'Writing & Translation',
  'Digital Marketing',
  'Video & Animation',
  'Music & Audio',
  'Business',
  'Data Science',
  'Photography',
  'Engineering / Technical',
  'Consulting',
  'Healthcare / Medical',
  'Real Estate',
  'Education / Teaching',
  'Other'
];

/**
 * Ordered list of KRE8 categories with keyword patterns that indicate them.
 * Earlier categories win on ties (put more specific / tech-heavy ones first).
 */
const CATEGORY_RULES = [
  {
    category: 'Web Development',
    keywords: [
      'backend', 'front end', 'frontend', 'full stack', 'fullstack',
      'web developer', 'web design', 'node', 'nodejs', 'node.js', 'react',
      'vue', 'angular', 'javascript', 'typescript', 'php', 'laravel',
      'django', 'ruby on rails', '.net', 'asp.net', 'next.js', 'nextjs',
      'html', 'css', 'wordpress', 'shopify', 'api', 'devops',
      'software engineer', 'software developer', 'programmer',
      'aws', 'cloud engineer', 'sysadmin', 'system admin', 'it support',
      'cyber security', 'cybersecurity', 'qa', 'quality assurance', 'tester'
    ]
  },
  {
    category: 'Mobile Development',
    keywords: [
      'mobile developer', 'mobile app', 'android', 'ios', 'flutter',
      'react native', 'reactnative', 'swift', 'kotlin', 'xamarin',
      'ios developer', 'android developer'
    ]
  },
  {
    category: 'Graphic Design',
    keywords: [
      'graphic designer', 'graphic design', 'ui/ux', 'ui ux', 'ui designer',
      'ux designer', 'product designer', 'brand designer', 'branding',
      'illustrator', 'illustration', 'logo designer', 'figma', 'adobe xd',
      'photoshop', 'coreldraw', 'indesign', 'visual designer'
    ]
  },
  {
    category: 'Writing & Translation',
    keywords: [
      'content writer', 'copywriter', 'copy write', 'technical writer',
      'ghostwriter', 'blogger', 'article writer', 'editor', 'proofreader',
      'translator', 'translation', 'language', 'content creator',
      'creative writer', 'journalist', 'script writer'
    ]
  },
  {
    category: 'Digital Marketing',
    keywords: [
      'digital marketing', 'seo', 'search engine optimization',
      'social media manager', 'social media marketing', 'smm',
      'content marketing', 'google ads', 'facebook ads',
      'ppc', 'pay per click', 'growth hacker', 'growth marketing',
      'influencer marketing', 'email marketing', 'brand manager',
      'marketing officer', 'marketing executive', 'marketing manager',
      'community manager'
    ]
  },
  {
    category: 'Video & Animation',
    keywords: [
      'video editor', 'video editing', 'motion graphics', 'motion designer',
      'animator', 'animation', '3d artist', '3d modeling', 'after effects',
      'premiere pro', 'final cut', 'vfx', 'visual effects', 'filmmaker',
      'videographer', 'video producer'
    ]
  },
  {
    category: 'Music & Audio',
    keywords: [
      'music producer', 'sound designer', 'sound engineer', 'audio engineer',
      'mixing engineer', 'mastering', 'voice over', 'voiceover',
      'podcast producer', 'dj', 'singer', 'songwriter', 'composer',
      'music director', 'beat maker'
    ]
  },
  {
    category: 'Data Science',
    keywords: [
      'data scientist', 'data science', 'data analyst', 'data analysis',
      'machine learning', 'ml engineer', 'ai engineer', 'artificial intelligence',
      'deep learning', 'python', 'r programmer', 'statistician',
      'business intelligence', 'bi analyst', 'sql analyst',
      'data engineer', 'etl', 'big data'
    ]
  },
  {
    category: 'Photography',
    keywords: [
      'photographer', 'photography', 'photo editor', 'retoucher',
      'wedding photographer', 'product photographer', 'portrait',
      'fashion photographer'
    ]
  },
  {
    category: 'Engineering / Technical',
    keywords: [
      'mechanical engineer', 'mechanical engineering',
      'civil engineer', 'civil engineering',
      'electrical engineer', 'electrical engineering',
      'chemical engineer', 'chemical engineering',
      'petroleum engineer', 'structural engineer',
      'qa/qc', 'quality control', 'quality manager',
      'automation engineer', 'project engineer', 'site engineer',
      'facility', 'facilities', 'maintenance engineer',
      'architect', 'architecture', 'autocad', 'revit', 'solidworks',
      'piping', 'instrumentation', 'electronics', 'telecom',
      'network engineer', 'networking', 'field engineer',
      'engineer', 'engineering', 'technician', 'technologist'
    ]
  },
  {
    category: 'Healthcare / Medical',
    keywords: [
      'nurse', 'nursing', 'registered nurse', 'doctor', 'physician',
      'medical doctor', 'md', 'mbbs', 'pharmacist', 'pharmacy',
      'clinical officer', 'community health', 'health officer',
      'dentist', 'dental', 'optometrist', 'optometry',
      'physiotherapist', 'physical therapist',
      'laboratory', 'lab scientist', 'lab technician',
      'public health', 'epidemiologist', 'biomedical',
      'medical', 'healthcare', 'hospital', 'clinic'
    ]
  },
  {
    category: 'Real Estate',
    keywords: [
      'real estate', 'realtor', 'property', 'land surveyor',
      'estate surveyor', 'estate manager', 'property manager',
      'valuation', 'land economist', 'quantity surveyor'
    ]
  },
  {
    category: 'Education / Teaching',
    keywords: [
      'teacher', 'teaching', 'tutor', 'tutoring', 'lecturer',
      'professor', 'educator', 'instructor', 'academic',
      'school', 'education officer', 'curriculum',
      'head teacher', 'principal', 'subject teacher'
    ]
  },
  {
    category: 'Business',
    keywords: [
      'sales executive', 'sales representative', 'sales officer',
      'sales manager', 'business development', 'bdm',
      'account manager', 'account officer',
      'customer service', 'customer support', 'csr',
      'operations manager', 'operations officer', 'coo',
      'project manager', 'pmo', 'scrum master',
      'product manager', 'product owner',
      'human resources', 'recruiter', 'recruitment',
      'admin officer', 'administrative assistant', 'secretary',
      'personal assistant', 'office manager', 'admin manager',
      'finance officer', 'accountant', 'accounting',
      'financial analyst', 'audit', 'auditor', 'cfa', 'acca',
      'supply chain', 'logistics', 'procurement', 'warehouse',
      'business analyst', 'banking officer',
      'founder', 'entrepreneur', 'investment analyst',
      'banker', 'loan officer', 'credit analyst', 'insurance agent'
    ]
  },
  {
    category: 'Consulting',
    keywords: [
      'consultant', 'consulting', 'strategy', 'analyst',
      'advisory', 'mc kinsey', 'mckinsey', 'bcg',
      'big 4', 'big four', 'pwc', 'deloitte', 'ey', 'kpmg',
      'management consultant', 'risk consultant',
      'financial consultant', 'it consultant'
    ]
  }
];

function mapCategoryFromTitle(title, description = '') {
  const titleStr = (title || '').toString();
  const descStr = (description || '').toString();

  // 1) Score each category — a keyword match inside the title counts for more.
  //    Use word-boundary-aware regexes so "officer" / "management" substrings
  //    inside unrelated words don't leak points to wrong categories.
  const scores = new Map();
  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      const rx = skillWordBoundaryRegex(kw.toLowerCase());
      if (rx.test(titleStr)) score += 3;
      else if (rx.test(descStr)) score += 1;
    }
    if (score > 0) scores.set(rule.category, score);
  }

  // 2) Pick the highest-scoring category
  if (scores.size > 0) {
    let best = null;
    let bestScore = -1;
    for (const [cat, s] of scores.entries()) {
      if (s > bestScore) {
        best = cat;
        bestScore = s;
      }
    }
    if (best && OFFICIAL_CATEGORIES.includes(best)) {
      return best;
    }
  }

  // 3) Default — keep in the enum-safe list.
  return 'Other';
}

// ============================================================================
// SKILL EXTRACTION: pull concrete skills from title + description.
// Pure function — returns a comma-separated string, max 6 skills.
// ============================================================================

// Concrete technical / professional skills we prefer to capture.
const SKILL_DICTIONARY = [
  // Web/Software
  'React', 'Node.js', 'TypeScript', 'JavaScript', 'Vue.js', 'Angular',
  'Next.js', 'Python', 'Django', 'Flask', 'PHP', 'Laravel',
  'Ruby on Rails', '.NET', 'C#', 'Java', 'Spring Boot', 'Go', 'Rust',
  'GraphQL', 'REST API', 'HTML', 'CSS', 'Tailwind', 'Bootstrap',
  'WordPress', 'Shopify', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git', 'CI/CD',
  'Jest', 'Cypress', 'Selenium',

  // Mobile
  'Flutter', 'React Native', 'Swift', 'Kotlin', 'Android', 'iOS',
  'Xcode', 'Android Studio',

  // Data
  'SQL', 'Excel', 'Power BI', 'Tableau', 'Python', 'R',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch',
  'Pandas', 'NumPy', 'ETL', 'BigQuery', 'Data Analysis',
  'Statistical Analysis', 'Business Intelligence',

  // Design
  'Figma', 'Adobe XD', 'Photoshop', 'Illustrator', 'InDesign',
  'Sketch', 'CorelDRAW', 'AutoCAD', 'Revit', 'SolidWorks',
  'UI/UX Design', 'Prototyping', 'Branding', 'Illustration',

  // Video / Audio
  'After Effects', 'Premiere Pro', 'Final Cut Pro', 'DaVinci Resolve',
  'Blender', 'Cinema 4D', 'Motion Graphics', 'Video Editing',
  'Audacity', 'Ableton', 'FL Studio', 'Pro Tools', 'Logic Pro',
  'Sound Design', 'Mixing & Mastering', 'Voice-Over',

  // Writing / Marketing
  'Copywriting', 'Content Writing', 'SEO', 'SEM', 'Google Ads',
  'Meta Ads', 'Social Media Management', 'Email Marketing',
  'Analytics', 'Google Analytics', 'Influencer Marketing',
  'Translation', 'Editing', 'Proofreading', 'Ghostwriting',

  // Finance / Ops
  'Accounting', 'Bookkeeping', 'QuickBooks', 'Xero', 'Sage',
  'Financial Analysis', 'Financial Modeling', 'Audit', 'Taxation',
  'Supply Chain', 'Logistics', 'Procurement', 'Risk Management',
  'Project Management', 'Agile', 'Scrum', 'Jira', 'Asana', 'Trello',
  'MS Office', 'PowerPoint', 'Outlook', 'SharePoint', 'Salesforce',
  'SAP', 'Oracle',

  // Engineering
  'AutoCAD', 'Revit', 'SolidWorks', 'Civil 3D', 'MATLAB',
  'Quality Control', 'QA/QC', 'PLC', 'SCADA', 'HVAC',
  'Piping Design', 'Instrumentation',

  // Business soft-skills-but-concrete
  'Sales', 'Negotiation', 'Customer Service', 'Lead Generation',
  'CRM', 'B2B Marketing', 'Market Research', 'Recruitment',
  'HR Management', 'Performance Management', 'Strategic Planning',

  // Medical / Pharma
  'Pharmacy', 'Clinical Trials', 'Patient Care', 'Nursing',
  'Pharmacovigilance', 'Laboratory Techniques',

  // Education
  'Curriculum Development', 'Lesson Planning', 'Classroom Management',
  'Educational Assessment'
];

// These look like skills but are fluff — skip them.
const SKIP_WORDS = new Set([
  'team', 'team player', 'teamwork', 'communication', 'hard working',
  'hardworking', 'self motivated', 'self-motivated', 'detail oriented',
  'detail-oriented', 'problem solving', 'problem-solving', 'leadership',
  'time management', 'interpersonal', 'critical thinking',
  'multi tasking', 'multitasking', 'organised', 'organized',
  'punctual', 'honest', 'reliable', 'proactive', 'dynamic',
  'flexible', 'hard working', 'dedicated', 'committed', 'excellent',
  'strong', 'good', 'great', 'outstanding', 'analytical',
  'working', 'willing', 'able', 'experience', 'experienced'
]);

function cleanSkill(str) {
  let s = (str || '').toString();
  s = striptags(s).trim();
  // Remove stray punctuation at start/end
  s = s.replace(/^[\s,.()[\]"':;/-]+|[\s,.()[\]"':;/-]+$/g, '');
  // Collapse whitespace
  s = s.replace(/\s+/g, ' ');
  if (s.length > 40) s = s.slice(0, 40);
  return s;
}

// Build a regex for a skill that respects word boundaries.
// Handles alphanumerics and punctuation like ".", "+", "#", "/" inside skill names.
function skillWordBoundaryRegex(lower) {
  const escaped = lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Use negative lookaround so that "C#" doesn't match inside "AC#d",
  // "Go" doesn't match inside "Google", etc.
  return new RegExp(
    `(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`,
    'i'
  );
}

function extractSkillsFromJob(title, description = '') {
  const titleStr = (title || '').toString();
  const descStr = (description || '').toString();
  const titleLower = titleStr.toLowerCase();
  const descLower = descStr.toLowerCase();
  const combinedLower = `${titleLower} ${descLower}`;

  const found = new Map(); // skillName -> score

  // 1) Dictionary matches (use word-boundary aware regex)
  for (const skill of SKILL_DICTIONARY) {
    const lower = skill.toLowerCase();
    const rx = skillWordBoundaryRegex(lower);
    let score = 0;
    if (rx.test(titleStr)) score += 3;
    if (rx.test(descStr)) score += 1;
    if (score > 0) {
      found.set(skill, (found.get(skill) || 0) + score);
    }
  }

  // 2) Catch common tech acronyms / versioned items not in dict
  const techPatterns = [
    /\bC\+\+\b/gi,
    /\bNode\.?js\b/gi,
    /\bReact\.?js\b/gi,
    /\bNext\.?js\b/gi,
    /\bVue\.?js\b/gi,
    /\bExpress\.?js\b/gi,
    /\bTailwind\s*CSS\b/gi,
    /\bMS\s*Excel\b/gi,
    /\bMS\s*Word\b/gi,
    /\bMS\s*PowerPoint\b/gi,
    /\bASP\.?NET\b/gi,
    /\bVB\.?NET\b/gi
  ];
  for (const rx of techPatterns) {
    let m;
    while ((m = rx.exec(combinedLower)) !== null) {
      const cleaned = cleanSkill(m[0]);
      if (!cleaned) continue;
      const titleBoost = titleLower.includes(cleaned.toLowerCase()) ? 3 : 1;
      const key = cleaned;
      found.set(key, (found.get(key) || 0) + titleBoost);
    }
  }

  // 3) Pull out capitalised 2-3 word phrases from title that look like
  //    concrete skill names (catch things like "Brand Management")
  const titlePhraseRx = /\b([A-Z][a-z]{2,}(?:\s+(?:&|[A-Z][a-z]{2,})){0,2})\b/g;
  let tm;
  while ((tm = titlePhraseRx.exec(titleStr)) !== null) {
    const phrase = cleanSkill(tm[1]);
    if (!phrase) continue;
    const lower = phrase.toLowerCase();
    if (phrase.split(' ').length < 1) continue;
    if (lower.length < 4) continue;
    if (SKIP_WORDS.has(lower)) continue;
    if ([...SKIP_WORDS].some(sw => lower === sw || lower.endsWith(' ' + sw))) continue;
    // only keep if it looks like a skill: not a sentence start
    if (!descLower.includes(lower)) continue;
    found.set(phrase, (found.get(phrase) || 0) + 2);
  }

  // 4) Remove anything that is fluff or not actually a skill
  const entries = [...found.entries()]
    .map(([skill, score]) => [cleanSkill(skill), score])
    .filter(([skill]) => {
      if (!skill) return false;
      if (skill.length < 2) return false;
      const lower = skill.toLowerCase();
      if (SKIP_WORDS.has(lower)) return false;
      // Filter sentence fragments
      if (/^(the|and|with|for|our|you|your|must|should|will|have|has|had|using|used|work|working|apply|to|of|in|on|at|from|by)\b/i.test(skill)) return false;
      return true;
    });

  // 5) Sort by score (highest first), de-duplicate case-insensitively, keep ≤6
  const keep = [];
  const seen = new Set();
  entries
    .sort((a, b) => b[1] - a[1])
    .forEach(([skill]) => {
      if (keep.length >= 6) return;
      const key = skill.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      keep.push(skill);
    });

  return keep.join(', ');
}

// Helper: random delay between 800-1200ms
function sleep(min = 800, max = 1200) {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// Known ATS / job application domains
const KNOWN_APPLY_DOMAINS = [
  'bamboohr.com',
  'greenhouse.io',
  'lever.co',
  'workable.com',
  'ashbyhq.com',
  'recruitee.com',
  'smartrecruiters.com',
  'jobvite.com',
  'icims.com',
  'taleo.net',
  'workday.com',
  'successfactors.com',
  'oracle.com',
  'hired.com',
  'angel.co',
  'linkedin.com',
  'indeed.com',
  'glassdoor.com'
];

/**
 * Look for the "Method of Application" section on a *previously fetched*
 * MyJobMag job page. Inputs are the cheerio instance $ + the already
 * extracted clean method text.
 *
 * Pure helper — no HTTP calls.
 */
function extractRealApplicationMethodFromHtml($, cleanMethodText, sourceUrl) {
  const safeRaw = (cleanMethodText || '').slice(0, 300) || null;

  if (!cleanMethodText || cleanMethodText.length < 2) {
    return { type: null, target: null, raw: safeRaw };
  }

  // 1) Check for MyJobMag internal apply form link
  const applyLink = $('a[href*="/job-application/"]').first();
  if (applyLink.length > 0) {
    let href = applyLink.attr('href') || '';
    if (href && !href.startsWith('http')) {
      try { href = new URL(href, 'https://www.myjobmag.com').href; } catch {}
    }
    if (href) {
      return { type: 'myjobmag_form', target: href, raw: safeRaw };
    }
  }

  // Also search method text for /job-application/{id}
  const formMatch = cleanMethodText.match(/\/job-application\/(\d+)/i);
  if (formMatch && formMatch[1]) {
    const href = `https://www.myjobmag.com/job-application/${formMatch[1]}`;
    return { type: 'myjobmag_form', target: href, raw: safeRaw };
  }

  // 2) Extract external URLs
  const urlRegex = /https?:\/\/[^\s<>"')]+/g;
  const urls = (cleanMethodText.match(urlRegex) || []).filter(u => {
    try {
      const host = new URL(u).hostname;
      return !host.includes('myjobmag.com');
    } catch {
      return false;
    }
  });

  // "Go to Company on domain.com to apply" style patterns
  const goToCompanyPattern = cleanMethodText.match(/go\s+to\s+([A-Za-z0-9.-]+)(?:\s+on\s+([A-Za-z0-9.-]+))?\s+to\s+apply/i);
  if (goToCompanyPattern && urls.length > 0) {
    return { type: 'external_url', target: urls[0], raw: safeRaw };
  }

  // Known ATS domains first
  for (const u of urls) {
    try {
      const host = new URL(u).hostname.toLowerCase();
      const isAts = KNOWN_APPLY_DOMAINS.some(d => host === d || host.endsWith('.' + d));
      if (isAts) return { type: 'external_url', target: u, raw: safeRaw };
    } catch {}
  }

  // Fallback: any first non-myjobmag url is likely apply url
  if (urls.length > 0) {
    return { type: 'external_url', target: urls[0], raw: safeRaw };
  }

  // 3) Extract email (exclude @myjobmag.com)
  const emailRegex = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
  const emails = (cleanMethodText.match(emailRegex) || []).filter(e => !e.toLowerCase().endsWith('@myjobmag.com'));
  if (emails.length > 0) {
    return { type: 'email', target: emails[0], raw: safeRaw };
  }

  // 4) Generic Apply Now link check
  let genericApplyLink = null;
  $('a').each((i, el) => {
    if (genericApplyLink) return;
    const text = $(el).text() || '';
    const href = $(el).attr('href') || '';
    if (!href || !href.startsWith('http')) return;
    try {
      const host = new URL(href).hostname;
      if (host.includes('myjobmag.com')) return;
    } catch {
      return;
    }
    if (/apply/i.test(text) || /click here/i.test(text)) {
      genericApplyLink = href;
    }
  });
  if (genericApplyLink) {
    return { type: 'external_url', target: genericApplyLink, raw: safeRaw };
  }

  return { type: null, target: null, raw: safeRaw };
}

// Vague / qualitative salary words that should be preserved as text only.
const VAGUE_SALARY_WORDS = [
  'negotiable', 'competitive', 'attractive', 'attractive package',
  'very attractive', 'market rate', 'market related', 'excellent',
  'good pay', 'fair pay', 'best in industry', 'performance based',
  'commission based', 'commission', 'salary + commission',
  'open', 'confidential', 'not specified', 'unspecified', 'lucrative'
];

/**
 * Pure salary extraction helper — runs on the *already fetched* HTML
 * (cheerio $ object + the full body text). No HTTP calls.
 *
 * Returns: { salaryText, amount, isRange, raw }
 */
function extractSalaryFromHtml($, bodyText) {
  const fullText = (bodyText || $('body').text() || '').toString();
  if (!fullText) return { salaryText: null, amount: null, isRange: false, raw: null };

  // Narrow the search window: look for "Salary", "Remuneration", "Pay", "Compensation",
  // "Package", "Range" sections first.
  const anchorWords = [
    'salary', 'remuneration', 'pay', 'compensation', 'pay range',
    'salary range', 'package', 'monthly pay', 'annual pay',
    'annual salary', 'monthly salary'
  ];

  let searchText = fullText;
  let sliceSource = null;
  for (const w of anchorWords) {
    const idx = fullText.search(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'));
    if (idx !== -1) {
      // Grab a 1200-char window around the anchor
      const start = Math.max(0, idx - 100);
      sliceSource = fullText.slice(start, start + 1200);
      break;
    }
  }
  if (sliceSource) searchText = sliceSource;

  const clean = striptags(searchText).replace(/\s+/g, ' ').trim();

  // -----------------------------------------------------------------------
  // 1) Look for numeric patterns
  //    Patterns (all optional spaces / separators):
  //      ₦ 350,000    NGN 150,000    150,000 naira    N150,000
  //      150k / 250k   150k - 250k    150 – 250k
  //      "per month" / "monthly" / "per annum" / "annually"
  // -----------------------------------------------------------------------
  const numericPatterns = [
    // ₦ / NGN / Naira with optional range — highest priority
    /(?:₦|NGN|N(?:aira)?)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:[-–—]\s*(?:₦|NGN|N)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?))?/i,
    // Explicit "Salary: 150,000 – 250,000" — range with keyword prefix to reduce false positives
    /\b(?:salary|remuneration|pay|package|range)\b[^\d]{0,40}(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*[-–—]\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i,
    // "150k – 250k" k-shorthand range with optional separator or start of text
    /(?:^|[:\s(])\s*(\d{1,3})\s*[Kk]\s*(?:per\s*\w+)?\s*[-–—]\s*(\d{1,3})\s*[Kk]/,
    // Single "k" amount: "150k monthly" / "Salary: 250K"
    /(?:^|[:\s(])\s*(\d{1,3})\s*[Kk]\b/,
    // Plain number right after a salary-related phrase (no currency symbol)
    /\b(?:salary|remuneration|pay|package)\s*[:\s-]*\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i
  ];

  function parseAmount(raw) {
    if (!raw) return null;
    const digits = raw.toString().replace(/[^\d.]/g, '');
    if (!digits) return null;
    const n = parseFloat(digits);
    return Number.isFinite(n) ? n : null;
  }

  for (const rx of numericPatterns) {
    const m = clean.match(rx);
    if (!m) continue;

    const lowRaw = m[1];
    const highRaw = m[2] || null;
    const low = parseAmount(lowRaw);
    const high = highRaw ? parseAmount(highRaw) : null;
    const isRange = !!highRaw && !!high;

    if (low === null) continue;

    let lowValue = low;
    let highValue = high;

    // Handle k-shorthand (low < 1000 AND pattern had K)
    if (rx.toString().includes('[Kk]') && low < 1000) {
      lowValue = low * 1000;
      if (highValue !== null && highValue < 1000) highValue = highValue * 1000;
    }

    // Build salaryText
    let salaryText;
    if (isRange) {
      salaryText = `₦${lowValue.toLocaleString('en-NG')} – ₦${highValue.toLocaleString('en-NG')}`;
    } else {
      salaryText = `₦${lowValue.toLocaleString('en-NG')}`;
    }

    // Append frequency if present
    const freqMatch = clean.slice(m.index || 0, (m.index || 0) + 200).match(/\b(per\s*month|monthly|per\s*annum|annually|per\s*year|yearly|per\s*hour|hourly|daily)\b/i);
    if (freqMatch) {
      salaryText += ` ${freqMatch[1].replace(/\s+/g, ' ')}`;
    }

    return {
      salaryText,
      amount: lowValue,
      isRange,
      raw: m[0].trim().slice(0, 120)
    };
  }

  // -----------------------------------------------------------------------
  // 2) Vague / qualitative salary words (Negotiable, Competitive, etc.)
  // -----------------------------------------------------------------------
  const lower = clean.toLowerCase();
  for (const w of VAGUE_SALARY_WORDS) {
    if (lower.includes(w)) {
      const capitalised = w.charAt(0).toUpperCase() + w.slice(1);
      return {
        salaryText: capitalised,
        amount: null,
        isRange: false,
        raw: capitalised
      };
    }
  }

  return { salaryText: null, amount: null, isRange: false, raw: null };
}

/**
 * Single source of truth for scraping a MyJobMag job page:
 * ONE HTTP request → BOTH application method AND salary.
 *
 * Returns:
 * {
 *   applicationMethod: { type, target, raw },
 *   salary:            { salaryText, amount, isRange, raw }
 * }
 */
async function scrapeJobPage(sourceUrl) {
  const nullApp = { type: null, target: null, raw: null };
  const nullSal = { salaryText: null, amount: null, isRange: false, raw: null };

  if (!sourceUrl || typeof sourceUrl !== 'string' || !sourceUrl.includes('myjobmag.com')) {
    return { applicationMethod: nullApp, salary: nullSal };
  }

  try {
    console.log(`🔍 Scraping job page: ${sourceUrl}`);

    const response = await axios.get(sourceUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
      },
      timeout: 15000
    });

    if (!response || !response.data) {
      console.warn(`⚠️ Could not fetch page for ${sourceUrl}: no response data`);
      return { applicationMethod: nullApp, salary: nullSal };
    }

    const html = typeof response.data === 'string' ? response.data : '';
    const $ = cheerio.load(html);
    const bodyText = $('body').text() || '';

    // --- Extract application method (on same $ object) ---
    let methodText = '';
    const appSelectors = [
      'h2:contains("Method of Application")',
      'h3:contains("Method of Application")',
      'h4:contains("Method of Application")',
      'strong:contains("Method of Application")',
      'b:contains("Method of Application")',
      '.method-of-application',
      '#method-of-application'
    ];
    for (const sel of appSelectors) {
      const el = $(sel).first();
      if (el.length > 0) {
        let container = el.parent();
        if (!container.length) container = el;
        methodText = container.text() || '';
        if (methodText && methodText.length > 20) break;
      }
    }
    if (!methodText || methodText.length < 20) {
      const idx = bodyText.search(/Method of Application/i);
      if (idx !== -1) methodText = bodyText.slice(idx, idx + 2000);
    }
    const cleanMethodText = striptags(methodText).trim();
    const applicationMethod = extractRealApplicationMethodFromHtml($, cleanMethodText, sourceUrl);

    // --- Extract salary (on same $ object / bodyText) ---
    const salary = extractSalaryFromHtml($, bodyText);

    return { applicationMethod, salary };

  } catch (error) {
    console.warn(`⚠️ Failed to scrape job page ${sourceUrl}:`, error.message);
    return { applicationMethod: nullApp, salary: nullSal };
  }
}

/**
 * Backwards-compatible wrapper for any callers that only want
 * application method and not salary details.
 */
async function extractRealApplicationMethod(sourceUrl) {
  const { applicationMethod } = await scrapeJobPage(sourceUrl);
  return applicationMethod;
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
    modeOfApplication = genericFallbackMessage(CONFIG.sourceName);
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
  
  // Category: prefer title-derived KRE8 category (ignores MyJobMag industry field)
  const resolvedCategory = mapCategoryFromTitle(title, description);

  // Skills: up to 6 concrete, comma-separated
  const skills = extractSkillsFromJob(title, description);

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
    category: resolvedCategory,
    industryRaw: industry,
    skills,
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

        // ------------------------------------------------------------------
        // Single MyJobMag page scrape — reuses the same HTTP response for
        // BOTH application method and salary extraction.
        //
        // We fetch the page when EITHER:
        //   a) the application method is still the generic RSS fallback, OR
        //   b) we still don't have a salary value from the RSS feed.
        // ------------------------------------------------------------------
        let finalModeOfApplication = jobData.modeOfApplication;
        let finalSalary = jobData.salary;
        let price = 0;

        const isGenericFallback =
          jobData.modeOfApplication === genericFallbackMessage(config.sourceName);
        const salaryMissing = !jobData.salary || jobData.salary.trim().length === 0;
        const needPageScrape = (isGenericFallback || salaryMissing) && !!jobData.sourceUrl;

        if (needPageScrape) {
          const { applicationMethod, salary: scrapedSalary } = await scrapeJobPage(jobData.sourceUrl);

          // (A) Application method (only upgrade if it's still the fallback)
          if (isGenericFallback && applicationMethod && applicationMethod.type && applicationMethod.target) {
            switch (applicationMethod.type) {
              case 'email':
                finalModeOfApplication = `Send your CV/application to: ${applicationMethod.target}`;
                break;
              case 'external_url':
                finalModeOfApplication = `Apply here: ${applicationMethod.target}`;
                break;
              case 'myjobmag_form':
                finalModeOfApplication = `Apply via MyJobMag: ${applicationMethod.target}`;
                break;
              default:
                finalModeOfApplication = jobData.modeOfApplication;
            }
            if (finalModeOfApplication !== jobData.modeOfApplication) {
              console.log(`✅ Found real application method for "${jobData.title}": ${applicationMethod.type}`);
            }
          }

          // (B) Salary + price (only upgrade if nothing was in the RSS feed)
          if (salaryMissing && scrapedSalary) {
            if (scrapedSalary.salaryText) {
              finalSalary = scrapedSalary.salaryText;
              console.log(`💰 Found salary for "${jobData.title}": ${scrapedSalary.salaryText}`);
            }
            // Numeric price: only set when a concrete number was found.
            // Vague text ("Negotiable", "Competitive") keeps price = 0.
            if (typeof scrapedSalary.amount === 'number' && scrapedSalary.amount > 0) {
              price = scrapedSalary.amount;
            }
          }

          // Polite random delay between page fetches (800-1200ms)
          await sleep(800, 1200);
        }

        // If we didn't scrape (RSS already had salary), still derive price from RSS salary text.
        if (!needPageScrape && finalSalary) {
          const priceMatch = finalSalary.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);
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
            skills: jobData.skills || null,
            price,
            deliveryTime: config.defaultDeliveryTime,
            location: jobData.location,
            workArrangement: jobData.workArrangement,
            companyName: jobData.companyName,
            modeOfApplication: finalModeOfApplication,
            salary: finalSalary,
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

module.exports = { importJobs, extractJobData, resolveCompanyName, extractRealApplicationMethod, extractRealApplicationMethodFromHtml, extractSalaryFromHtml, scrapeJobPage, genericFallbackMessage, sleep, mapCategoryFromTitle, extractSkillsFromJob, OFFICIAL_CATEGORIES };
