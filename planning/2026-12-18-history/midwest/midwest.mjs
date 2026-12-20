// Offline verification of reviewed history reading lists. Run with no arguments
// to check the tables, or supply a directory of saved sources named by item.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rawTable = name => readFileSync(new URL(name + '.tsv', import.meta.url), 'utf8');
const lines = text => text.replace(/\n$/, '').split('\n');
function readTable(name) {
  const [header, ...data] = lines(rawTable(name));
  const keys = header.split('\t');
  return data.map(line => {
    const fields = line.split('\t');
    assert.equal(fields.length, keys.length, name);
    return Object.fromEntries(keys.map((key, index) => [key, fields[index]]));
  });
}

const fold = s => s.normalize('NFKD').toLowerCase().replace(/[^\da-z]/g, '');
const named = {nbsp:' ', amp:'&', quot:'"', apos:"'", aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', ntilde:'ñ'};

// Keep headings separate from the schedule. An appearance only in the purchase
// list is insufficient evidence that the student had to read the book.
export function calendar(html) {
  const text = html.replace(/\s+/g, ' ').replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<(?:br|\/(?:div|p|li|tr|h[1-6]))\b[^>]*>/gi,'\n')
    .replace(/<[^>]+>/g,'').replace(/&(#\d+|[a-z]+);/gi, (raw, key) =>
      key[0] === '#' ? String.fromCodePoint(+key.slice(1)) : named[key] ?? raw);
  const blocks = text.slice(text.search(/books\s+recommended\s+for\s+purchase/i)).split('\n')
    .map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  assert.match(blocks[0] || '', /books\s+recommended\s+for\s+purchase/i);
  const start = blocks.findIndex(t => /^(SYLLABUS$|PART I:)/i.test(t));
  assert.ok(start > 0, 'Missing schedule after purchase list');
  const meetings = [];
  let date, skip = false;
  for (const item of blocks.slice(start)) {
    if (/^(?:Sept\.?|Oct(?:ober)?\.?|Nov\.?|Dec\.?|February|March|April|May)\s*\d/.test(item)) {
      date = item.split(':')[0];
      skip = false;
    } else if (/^(Recommended:|Other resources|Optional:)/i.test(item)) {
      skip = true;
    } else if (date && !skip) meetings.push({date, item});
  }
  return meetings;
}

export function supplementalLinks(html, base) {
  const region = html.split('id="supplemental-readings"')[1]?.split('</table>')[0];
  assert.ok(region, 'Missing supplemental list');
  return region.split(/<tr\b/).flatMap(row => {
    const title = row.match(/<p>(.*?)<\/p>/)?.[1];
    const file = row.match(/href="([^"]+\.pdf)"/)?.[1];
    if (!title || !file) return [];
    const authors = Array.from(row.matchAll(/field-name-field-document-creator[^>]*>\s*(.*?)\s*<\/div>/g), m => m[1]);
    return [{title, author: authors.join(' and '), pdf:new URL(file, base).href}];
  });
}

export function check(dir) {
  const courses = readTable('courses');
  const readings = readTable('readings');
  const sources = readTable('sources');
  const supplements = readTable('supplements');
  const items = new Map(sources.map(r => [r.item, r]));
  const keys = new Set(courses.map(c => c.course));
  assert.equal(keys.size, courses.length);
  for (const row of readings) {
    assert.ok(keys.has(row.course) && row.title && row.locator && row.portion);
    assert.match(row.status, /^(Required book|Scheduled reading)$/);
    assert.equal(row.source, courses.find(c => c.course === row.course).source);
  }
  for (const course of courses) {
    assert.match(course.sha256, /^[\da-f]{64}$/);
    if (course.course === 'umich-261-w08') {
      const extract = lines(rawTable('readings')).filter(l => l.startsWith(course.course + '\t'));
      assert.equal(extract.length, 11);
      assert.equal(sha256(extract.join('\n') + '\n'), course.sha256);
      assert.match(course.placement, /digest covers the reading extract/);
    } else {
      assert.equal(items.get(course.course)?.sha256, course.sha256);
      assert.equal(items.get(course.course)?.source, course.source);
    }
  }
  for (const row of supplements) {
    assert.equal(row.status, 'Supplemental only');
    assert.equal(row.source, items.get(row.course).source);
    assert.ok(!keys.has(row.course));
  }
  if (!dir) return;
  for (const r of sources) {
    const bytes = readFileSync(join(dir,r.item));
    assert.equal(sha256(bytes),r.sha256,'Source changed. Review ' + r.item);
    const course = courses.find(c => c.course === r.item);
    if (course) {
      const html = new TextDecoder('windows-1252').decode(bytes);
      const meetings = calendar(html);
      assert.ok(html.includes(course.term));
      for (const row of readings.filter(b => b.course === r.item)) {
        const title = fold(row.title.split(':')[0]);
        const match = meetings.find(m => fold(m.item).includes(title));
        assert.ok(match, course.course + ' missing in calendar: ' + row.title);
        console.log([r.item,match.date,row.title].join('\t'));
      }
    } else if (r.item === 'umich-373-f11') {
      const expected = supplements.map(({title,author,pdf}) => ({title,author,pdf}));
      assert.deepEqual(supplementalLinks(bytes.toString(),r.source),expected);
    } else if (r.item === 'umich-pairs') {
      assert.match(bytes.toString(), /The United States\s+260,\s*261/);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) check(process.argv[2]);
