// Compare a syllabus intake with reviewable editions from the current keypad catalog.
// Usage: node review-phone.mjs input.tsv sms/cmd/remote-reader/books.json reading-room/web/data
// Output is review material, never automatic additions to phone-links.tsv.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [input, catalogPath, data] = process.argv.slice(2);
assert(input && catalogPath && data, 'need input.tsv, reader books.json and shelf data directory');
const bytes = readFileSync(catalogPath);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '61404acefe61de8c3483df0c7ad69141b7219444f66b9fd610b61d1a4d7d1363',
  'Inspect the updated SMS catalog before using a revision other than 169136b');
const catalog = JSON.parse(bytes);
function tsv(path) {
  const [first,...lines] = readFileSync(path,'utf8').replace(/\r?\n+$/,'').split(/\r?\n/);
  const keys = first.split('\t');
  const seen = new Set();
  return lines.map(line=>{
    const fields = line.split('\t');
    assert.equal(fields.length, keys.length, 'wrong field count ' + fields[0]);
    const row = Object.fromEntries(keys.map((k,i)=>[k,fields[i]]));
    assert(row.id && !seen.has(row.id), 'empty or duplicate id ' + row.id);
    seen.add(row.id);
    return row;
  });
}
function words(s) {
  return String(s ?? '').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const extra = {
  paine:['Common Sense and Related Writings'],
  douglass:['Narrative of the Life of Frederick Douglass','Narrative of Frederick Douglass','Frederick Douglass Narrative','Narrative of the Life'],
  stowe:['Uncle Tom’s Cabin'], locke:['Second Treatise on Civil Government','Second Treatise of Civil Government','Second Treatise'],
  engels:['Condition of the Working Class in England'], equiano:['Interesting Narrative','Life of Olaudah Equiano','Life of Equiano'],
  herodotus:['Histories','The History'], thucydides:['Peloponnesian War'],
  northup:['12 Years a Slave'], atreus:['Eumenides','Libation Bearers','Oresteia'],
  dubois:['Souls of Black Folk'], anabasis:['Anabasis of Cyrus'],
  'yellow-wallpaper':['The Yellow Wall Paper'], manifesto:['Manifesto of the Communist Party']
};
const map = new Map(tsv(join(data,'phone-links.tsv')).map(r=>[r.id,r.reader]));
const candidates = tsv(join(data,'phone-works.tsv')).map(r=>{
  const work = catalog[Number(r.key)-1];
  assert.equal(r.id,work.id);
  assert.equal(r.source,work.source_page);
  const aliases = [r.title,work.title,...work.aliases,...(extra[r.id]||[])];
  const forms = [...new Set(aliases.map(s=>words(s).replace(/^the /,'')))];
  return {...r,forms,author:work.author};
});
assert([...map.values()].every(id=>candidates.some(r=>r.id===id)));
let connected=0,review=0;
console.log('id\treader\tstatus\tassignment\tauthor\tportion\treader_title\treader_author\treader_notes\treader_source');
const rows=tsv(input);
for (const row of rows) {
  const bound=map.get(row.id)||map.get(row.work_id);
  const title=words(row.title).replace(/^the /,'');
  assert(title, 'missing title in '+row.id);
  const haystack=' '+[row.title,row.portion,row.author].map(words).join(' ')+' ';
  for(const r of candidates) {
    const match=r.forms.some(x=>{
      if (r.id==='herodotus') return haystack.includes(' herodotus ');
      if (x==='yellow') return false;
      return title===x || haystack.includes(' '+x+' ');
    });
    if(bound ? bound!==r.id : !match) continue;
    const status=bound?'already linked':'manual review';
    console.log([row.id,r.id,status,row.title,row.author,row.portion,r.title,r.author,r.detail,r.source].join('\t'));
    if(bound)connected++; else review++;
  }
}
console.error('Checked '+rows.length+' readings against '+candidates.length+' pinned editions. '+connected+' existing links, '+review+' candidates needing review.');
