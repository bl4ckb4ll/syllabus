// Import located decisions, without adding fictitious degree paths to the history data.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {readingISBNs} from '../history/discover-archive.mjs';

const source = process.argv[2];
assert(source, 'Pass Blackball education/philosophy/readings');
const out = new URL('../../web/data/', import.meta.url);
function read(name) {
  const [header,...lines] = readFileSync(resolve(source, name+'.tsv'),'utf8').replace(/\n+$/,'').split('\n');
  const keys = header.split('\t');
  return lines.map(line => {
    const cells = line.split('\t');
    assert.equal(cells.length, keys.length);
    return Object.fromEntries(keys.map((k,i) => [k,cells[i]]));
  });
}
function write(name, fields, rows) {
  const keys = fields.split(' ');
  const table = [keys,...rows.map(row => keys.map(k => {
    assert.ok(row[k] !== undefined && !/[\n\t\r]/.test(row[k]), k);
    return row[k];
  }))].map(cells => cells.join('\t')).join('\n') + '\n';
  writeFileSync(new URL('philosophy-' + name + '.tsv',out),table);
}

const inventory = new Map(read('inventory').map(row => [row.id,row]));
const courses = read('documents').map(row => {
  const src = inventory.get(row.document);
  assert.equal(src.relation,'primary');
  return {...row, id:row.document, school:src.school, version:src.state, sha256:src.observed, url:src.url};
});
assert.equal(courses.length,349);
const linked = read('linked');
const programs = read('programs');
const readings = read('readings').map(row => {
  const src = inventory.get(row.source);
  assert.equal(src.document,row.document);
  // Only an ISBN printed with this edition can drive a search for it.
  const isbn = readingISBNs({edition:row.edition}).join('|');
  return {...row, course:row.document, status:row.role, isbn};
});
write('courses','id school kind code title term instructor gen_ed notes version sha256 url locator',courses);
write('readings','id course author title edition isbn status portion date locator source',readings);
write('linked','document id url sha256',linked);
write('programs','school program catalog_year rule codes source_url locator note',programs);
write('matches','document rule code source_url',read('matches'));
write('coverage','school domain selected assigned_documents unresolved assignments changed major_rules program_evidence',read('coverage'));
console.log(courses.length,'documents,',readings.length,'reading records,',new Set(readings.flatMap(readingISBNs)).size,'valid ISBNs');
