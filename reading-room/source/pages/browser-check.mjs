import counts from '../history/snapshot.json' with {type:'json'};
// Optional browser acceptance for the actual Pages artifact. Never follow a third-party link.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const {chromium} = createRequire(import.meta.url)('playwright');
const file = pathToFileURL(process.argv[2]);
const html = readFileSync(file);
const server = createServer((request, response) => {
  if (request.method !== 'GET' || request.url !== '/syllabus/') return response.writeHead(404).end();
  response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(html);
});
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
try {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const root = 'http://127.0.0.1:' + server.address().port + '/syllabus/';
  for (const width of [320, 360, 1280]) {
    const page = await browser.newPage({viewport:{width, height:800}, serviceWorkers:'block'});
    page.setDefaultTimeout(15000);
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') failures.push(msg.text()); });
    await page.route('**/*', route => {
      const request = route.request();
      if (request.isNavigationRequest() && request.frame() === page.mainFrame() &&
          [root, file.href].includes(request.url().split('#')[0])) return route.continue();
      failures.push(request.url());
      return route.abort();
    });
    const find = selector => page.locator(selector);
    const follow = hash => find('a[href="#degree-path/' + hash + '"]').first().click();
    async function fits(selector) {
      await find(selector).first().waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 1, width + 'px ' + page.url() + ' overflow ' + overflow);
      assert.deepEqual(failures, []);
    }

    await page.goto(root);
    await fits('#find-reading');
    assert.equal(await find('#history-schools .compare-card').count(), counts.directory.schools);
    await find('.feature').click();
    await fits('#section-left');
    assert.equal(await find('.match:not(:empty)').count(),4);
    assert.equal(await find('#section-right').inputValue(),'bu-200-f19');
    await page.goBack();
    await fits('#find-reading');
    await find('#phone-only').check();
    await find('#result-count').filter({hasText:new RegExp('\\b'+counts.phone+'\\b')}).waitFor();
    while (await find('#found-readings button').count()) await find('#found-readings button').click();
    assert.equal(await find('#found-readings [href^="sms:"]').count(),counts.phone);
    await find('#find-reading').fill('Common Sense');
    const paine = find('#found-readings [data-reading-id="fsu-amh-2010-0005-fa26-fsu-l008"]');
    await paine.locator('summary').click();
    await fits('#found-readings .degree-reading[open] .book-access');
    const href = selector => paine.locator(selector).getAttribute('href');
    assert.equal(await href('a[href^="sms:"]'), 'sms:?body=READ%20paine');
    assert.equal(await href('a[href^="https://fsu."]'), 'https://fsu.simplesyllabus.com/api2/doc-html/kud2omt46');
    assert.match(await href('a[href*="/syllabus/blob/"]'), /^https:\/\/github\.com\/bl4ckb4ll\/syllabus\/blob\/[0-9a-f]{40}\/planning\/2026-11-28-history-majors\/fsu\/books\.tsv#L8$/);
    const archive = new URL(await href('a[href^="https://archive.org/search"]'));
    assert.equal(archive.searchParams.get('query'), 'title:(Common Sense) AND mediatype:texts');
    const sponsor = new URL(await href('a[rel~="sponsored"]'));
    assert.equal(sponsor.origin + sponsor.pathname, 'https://affiliates.abebooks.com/c/349003/77798/2029');
    const destination = new URL(sponsor.searchParams.get('u'));
    assert.equal(destination.origin + destination.pathname, 'https://www.abebooks.com/servlet/SearchResults');
    assert.equal(destination.searchParams.get('tn'), 'Common Sense');
    assert.equal(destination.searchParams.get('an'), 'Thomas Paine');

    await follow('coverage');
    await fits('#coverage-more');
    await find('#coverage-more').click();
    assert.equal(await find('#coverage-rows li.campus').count(), 60);
    await find('#coverage-frame').selectOption('positive_us');
    await find('#coverage-rule').selectOption('known');
    await find('#coverage-filter').selectOption('both');
    await find('#coverage-name').fill('164988');
    await find('.history-rule summary').first().click();
    await fits('.history-rule[open] a');
    assert.match(await find('.history-rule').first().innerText(), /CAS HI 200/);
    await find('#coverage-filter').selectOption('');
    await find('#coverage-name').fill('Yale University');
    await fits('#coverage-rows a[href="#degree-path/yale-history-global-2024-2026"]');
    await follow('yale-history-other');
    await fits('.degree-courses');
    await find('[data-degree-course="yale-oyc-hist-116"] > summary').click();
    await fits('[data-reading-id="yale-oyc-hist-116-l006"]');
    await follow('yale-history-other/readings');
    await fits('section[aria-label="Reading index"]');
    assert.equal(await find('[data-assignment-id="yale-oyc-hist-116-l006"]').count(), 1);

    await page.goto(root + '#degree-path/compare/utc-2100~utc-4020');
    await fits('#section-left');
    assert.match(await find('#books-left').innerText(), /Preface and chapters 1–7/);
    assert.match(await find('#books-right').innerText(), /Selected sections of chapters 1–6/);
    await follow('compare/tamucc-mbgnd2oro~tamucc-wiqg74cn2');
    for (const [side,key,pages] of [['left','tamucc-mbgnd2oro-r2273','407–417'],['right','tamucc-wiqg74cn2-r2299','75–85']]) {
      const book=find('#books-'+side+' [data-reading-id="'+key+'"]');
      await book.locator('summary').click();
      assert.ok((await book.innerText()).includes(pages));
      assert.ok((await book.locator('a[href*="/syllabus/blob/"]').first().getAttribute('href')).endsWith('/batch/readings.tsv#L'+key.split('-r').pop()));
    }
    await follow('compare/bu-200-s19~bu-200-f19');
    await find('[data-reading-id="bu-200-s19-r53"] summary').click();
    await fits('a[href="https://archive.org/details/returnofmartingu00davi_0"]');
    assert.match(await find('#books-right').innerText(), /Pages 1–125/);
    const columns = await find('.history-pair').evaluate(el => getComputedStyle(el).gridTemplateColumns);
    assert.equal(columns.split(' ').length, width < 690 ? 1 : 2);
    await find('#school-right').selectOption({label:'University of Tennessee at Chattanooga'});
    await find('#section-right').selectOption('utc-4020');
    assert.equal(page.url(), root + '#degree-path/compare/bu-200-s19~utc-4020');
    await page.context().grantPermissions(['clipboard-write','clipboard-read'], {origin:new URL(root).origin});
    await find('.copy-link').click();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),page.url());
    await page.reload();
    await fits('#section-right');
    assert.equal(await find('#section-left').inputValue(), 'bu-200-s19');
    assert.equal(await find('#section-right').inputValue(), 'utc-4020');
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
    await page.goto(file.href + '#degree-path/compare/bu-200-s19~bu-200-f19');
    await fits('#section-right');
    assert.equal(await find('#section-right').inputValue(), 'bu-200-f19');
    assert.deepEqual(failures, []);
    await page.close();
    console.log('PASS Chromium ' + browser.version() + ' at ' + width + 'px, /syllabus/ and file://');
  }
} finally {
  server.close();
  await browser.close();
}
