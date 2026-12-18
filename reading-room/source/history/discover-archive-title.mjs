// Search for possible copies when the assigned book has no usable ISBN.
// Use one collection's readings.tsv (IDs derived from course and line), or a
// table with stable IDs. Review title, author, volume and edition by hand.
// node discover-archive-title.mjs readings.tsv --save /tmp/archive > candidates.tsv
// Use --offline /tmp/archive to replay the same response bytes.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readingISBNs} from './discover-archive.mjs';

function compact(value) {
  return (Array.isArray(value) ? value.join('; ') : String(value ?? '')).replace(/\s+/gu, ' ').trim();
}
function words(s) {
  return compact(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function terms(row) {
  const creator = words(row.author.split(/,|;| and | & | \(| et al\b/i)[0]).split(' ').at(-1);
  const title = words(row.title.split(':')[0]).replace(/^the /,'').split(' ').slice(0,7).join(' ');
  if (!title || !creator || creator.length < 2 || creator === 'anonymous') return;
  return {title,creator,clause:'(title:"' + title + '" AND creator:"' + creator + '")'};
}
const sha256 = b => createHash('sha256').update(b).digest('hex');

export async function findCopies(rows, get) {
  const queries = new Map();
  for (const r of rows) {
    if (readingISBNs(r).length) continue;
    const search = terms(r);
    if (!search) continue;
    if (!queries.has(search.clause)) queries.set(search.clause, {...search, readings:[]});
    queries.get(search.clause).readings.push(r);
  }
  const searches = [...queries.values()];
  const output = [];
  for (let i=0; i<searches.length; i+=8) {
    const batch = searches.slice(i,i+8);
    const q = 'mediatype:texts AND (' + batch.map(b=>b.clause).join(' OR ') + ')';
    const limit = 250;
    const pages = [];
    let total;
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({q, 'fl[]':'identifier,title,creator,year,access-restricted-item',
        'sort[]':'identifier asc', page, rows:limit, output:'json'});
      const url = 'https://archive.org/advancedsearch.php?' + params;
      const bytes = await get(url);
      const {response} = JSON.parse(bytes);
      const start = (page - 1) * limit;
      if (!Array.isArray(response?.docs) || !Number.isInteger(response.numFound) ||
          response.numFound < 0 || response.start !== start)
        throw Error('Unexpected response for ' + url);
      total ??= response.numFound;
      if (response.numFound !== total || response.docs.length !== Math.min(limit, total - start))
        throw Error('Incomplete or changing Archive.org results for ' + url);
      const receipt = {page, query:sha256(url), batch_hash:sha256(bytes)};
      pages.push({docs:response.docs, receipt});
      if (start + response.docs.length === total) break;
    }
    for (const item of batch) {
      const matches = [];
      for (const {docs, receipt} of pages) {
        for (const d of docs) {
          if (typeof d?.identifier !== 'string' || !/^[A-Za-z0-9][\w.-]+$/.test(d.identifier)) continue;
          if (!(' '+words(d.title)+' ').includes(' '+item.title+' ') ||
              !words(d.creator).split(' ').includes(item.creator)) continue;
          matches.push({...receipt, identifier:d.identifier, title:d.title, creator:d.creator, year:d.year,
            access:String(d['access-restricted-item']) === 'true' ? 'Access restricted' : 'Access unverified'});
        }
      }
      for (const r of item.readings) {
        const base = {reading:r.id, assigned_title:r.title, author:r.author, edition:r.edition, pages:pages.length};
        if (!matches.length) output.push({...base, ...pages[0].receipt, status:'no candidate'});
        for (const match of matches) output.push({...base, ...match, status:'review'});
      }
    }
  }
  return output;
}

export function parseReadings(text) {
  const [first,...body] = text.replace(/\r?\n$/, '').split(/\r?\n/);
  const keys = first.split('\t');
  if (!keys.includes('title') || !keys.includes('author') || !(keys.includes('id') || keys.includes('course')))
    throw Error('Expected title, author and id or course columns');
  const seen = new Set();
  return body.map((line,i) => {
    const fields = line.split('\t');
    if (fields.length !== keys.length) throw Error('Incorrect column count on line ' + (i+2));
    const row = Object.fromEntries(keys.map((k,j) => [k,fields[j]]));
    if (!keys.includes('id') && row.course) row.id = row.course + '-r' + (i+2);
    if (!row.id || seen.has(row.id) || !row.title) throw Error('Missing ID or title, or repeated ID on line ' + (i+2));
    seen.add(row.id);
    return row;
  });
}

async function main() {
  const {positionals, values} = parseArgs({allowPositionals:true, options:{save:{type:'string'}, offline:{type:'string'}}});
  if (positionals.length !== 1 || (values.save && values.offline))
    throw Error('Usage: node discover-archive-title.mjs readings.tsv [--save DIR | --offline DIR]');
  const rows = parseReadings(await readFile(positionals[0],'utf8'));
  if (values.save) await mkdir(values.save,{recursive:true});
  const out = await findCopies(rows, async url=>{
    const filename = sha256(url)+'.json';
    if (values.offline) return readFile(resolve(values.offline,filename));
    const res = await fetch(url,{signal:AbortSignal.timeout(60000)});
    if (!res.ok) throw Error(res.status+' '+url);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (values.save) await writeFile(resolve(values.save,filename),bytes);
    return bytes;
  });
  const fields = ['reading','identifier','title','creator','year','access','assigned_title','author','edition','query','batch_hash','page','pages','status'];
  console.log(fields.join('\t'));
  for (const match of out) console.log(fields.map(k=>compact(match[k])).join('\t'));
}

if(process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch(e=>{console.error(e.message);process.exitCode=1;});
