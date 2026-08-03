const cheerio = require('cheerio');
const {
  extractSalaryFromHtml,
  extractRealApplicationMethodFromHtml,
  scrapeJobPage
} = require('./rss-job-importer.js');

console.log('Syntax OK, module loaded OK');
console.log('');

function testSalary(label, htmlFragment, expectedAmountMin, expectedAmountMax, expectedIsRange, expectText) {
  const html = '<html><body>' + htmlFragment + '</body></html>';
  const $ = cheerio.load(html);
  const bodyText = $('body').text();
  const r = extractSalaryFromHtml($, bodyText);
  const amountOk = (r.amount === null && expectedAmountMin === null) ||
    (r.amount !== null && r.amount >= expectedAmountMin && r.amount <= expectedAmountMax);
  const rangeOk = (r.isRange === expectedIsRange);
  const textOk = !expectText || (r.salaryText && r.salaryText.toLowerCase().includes(expectText.toLowerCase()));
  const ok = amountOk && rangeOk && textOk;
  const line = (ok ? 'PASS' : 'FAIL') + ' | ' + label.padEnd(45) +
    ' amt=' + String(r.amount).padEnd(10) +
    ' range=' + String(r.isRange).padEnd(6) +
    ' text=' + (r.salaryText || 'null');
  console.log(line);
  if (!ok) {
    console.log('   raw=', r.raw);
  }
  return ok;
}

let allPass = true;
allPass &= testSalary(
  '₦350,000 per month',
  '<p><strong>Salary:</strong> ₦350,000 per month</p>',
  350000, 350000, false, '350,000'
);
allPass &= testSalary(
  'NGN 150,000 - 250,000 range',
  '<h3>Remuneration</h3><p>NGN 150,000 - 250,000</p>',
  150000, 150000, true, '150,000'
);
allPass &= testSalary(
  '150k – 250k monthly',
  '<div>Salary: 150k – 250k monthly</div>',
  150000, 150000, true, '150,000'
);
allPass &= testSalary(
  'Salary: ₦200,000 (single)',
  '<p>Salary: ₦200,000</p>',
  200000, 200000, false, '200,000'
);
allPass &= testSalary(
  'Salary: 250K per annum',
  '<div>Package: 250K per annum</div>',
  250000, 250000, false, '250,000'
);
allPass &= testSalary(
  'Naira 4,500,000 yearly',
  '<p>Salary range: Naira 4,500,000 per year</p>',
  4500000, 4500000, false, '4,500,000'
);
allPass &= testSalary(
  'Vague: Negotiable',
  '<p>Salary: Negotiable</p>',
  null, null, false, 'Negotiable'
);
allPass &= testSalary(
  'Vague: Very attractive package',
  '<div><strong>Compensation</strong>: Very attractive package with bonuses</div>',
  null, null, false, 'attractive'
);
allPass &= testSalary(
  'No salary info at all',
  '<p>Just a description with no pay. Apply now.</p>',
  null, null, false, null
);
allPass &= testSalary(
  'Numeric range no currency (with anchor)',
  '<h4>Salary</h4><span>700,000 – 900,000</span>',
  700000, 700000, true, '700,000'
);

console.log('');
console.log(allPass ? 'ALL SALARY TESTS PASSED' : 'SOME SALARY TESTS FAILED');
console.log('extractRealApplicationMethod typeof:', typeof require('./rss-job-importer.js').extractRealApplicationMethod);
console.log('scrapeJobPage typeof:', typeof require('./rss-job-importer.js').scrapeJobPage);
console.log('extractSalaryFromHtml typeof:', typeof require('./rss-job-importer.js').extractSalaryFromHtml);

process.exit(allPass ? 0 : 1);
