// Project only reviewed decisions. Discovery and match approval are separate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {rows,table,data} from '../../../../reading-room/source/history/intake.mjs';
import {isbns,readingISBNs} from '../../../../reading-room/source/history/discover-archive.mjs';
import {parseReadings} from '../../../../reading-room/source/history/discover-archive-title.mjs';
const path=name=>new URL(name+'.tsv', import.meta.url);
const sha=s=>createHash('sha256').update(s).digest('hex');
const clean=value=>String(value ?? '').replace(/\s+/gu,' ').trim();
const key=r=>JSON.stringify([r.title,r.author,r.edition,r.isbn]);
function ledger(name) {
  const [header,...lines]=readFileSync(path(name),'utf8').replace(/\n$/,'').split('\n');
  const keys=header.split('\t');
  return lines.map(line=>{
    const values=line.split('\t');
    assert.equal(values.length,keys.length,name+' '+line);
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
  });
}
const publishers={
  yawp:['Read The American Yawp online','https://www.americanyawp.com/','Open textbook. Check the syllabus for the volume and chapter numbers.'],
  reader:['Read The American Yawp Reader online','https://www.americanyawp.com/reader/','Primary sources organized by chapter.'],
  us:['Read U.S. History at OpenStax','https://openstax.org/details/books/us-history','Free text. Check the chapter and the edition assigned.'],
  world1:['Read World History, Volume 1 at OpenStax','https://openstax.org/details/books/world-history-volume-1','Volume 1 covers history to 1500. Check the assigned passages.'],
  world2:['Read World History, Volume 2 at OpenStax','https://openstax.org/details/books/world-history-volume-2','Volume 2 starts in 1400. Check the assigned passages.']
};
function receiptIndex(cache) {
  const queries=new Map();
  for(const row of ledger('queries')) {
    assert.equal(row.query,sha(row.url));
    assert.match(row.url,/^https:\/\/archive\.org\/advancedsearch\.php\?/);
    assert.match(row.hash,/^[0-9a-f]{64}$/);
    assert(!queries.has(row.query));
    if(cache) {
      const bytes=readFileSync(resolve(cache,row.query+'.json'));
      assert.equal(sha(bytes),row.hash);
      const {response}=JSON.parse(bytes), params=new URL(row.url).searchParams;
      const limit=Number(params.get('rows'));
      assert.equal(response.start,(Number(params.get('page'))-1)*limit);
      assert.equal(response.docs.length,Math.min(limit,response.numFound-response.start));
      row.docs=response.docs;
    }
    queries.set(row.query,row);
  }
  return queries;
}
export function project(books,cache) {
  const decisions=new Map(), queries=receiptIndex(cache);
  const previous=new Map(rows(data+'degree-path-readings.tsv')
    .filter(r=>!r.provenance.includes('/batch/')).map(r=>[r.id,r]));
  const linked=rows(data+'degree-path-copies.tsv'), byISBN=rows(data+'degree-path-archive.tsv');
  const phones=rows(data+'phone-links.tsv');
  const copies=[],phone=[];
  const sources=ledger('sources');
  for(const row of ledger('review')) {
    const k=key(row), group=decisions.get(k)??[];
    assert(row.title && row.basis && ['publisher','phone','isbn','earlier','title','fallback','syllabus'].includes(row.method));
    if(row.method==='publisher') {
      assert(Object.hasOwn(publishers,row.identifier));
      assert.equal(row.evidence,publishers[row.identifier][1]);
    } else if(row.method==='phone') {
      const old=previous.get(row.evidence) || rows(data+'works.tsv').find(r=>r.id===row.evidence);
      assert(old && phones.some(r=>(r.id===old.id||(old.work_id&&r.id===old.work_id))&&r.reader===row.identifier),row.evidence);
    } else {
      assert.match(row.identifier,/^[a-zA-Z0-9][\w.-]+$/);
      assert(['Access restricted','Access unverified'].includes(row.access));
      if(row.method==='syllabus') {
        const source=sources.find(s=>s.identifier===row.identifier && s.course===row.evidence);
        assert(source && source.locator && row.catalog_title && row.creator);
        assert.equal(source.url,'https://archive.org/metadata/'+row.identifier);
        assert.match(source.hash,/^[0-9a-f]{64}$/);
        if(cache) {
          const bytes=readFileSync(resolve(cache,source.hash+'.json'));
          assert.equal(sha(bytes),source.hash);
          const doc=JSON.parse(bytes).metadata;
          assert.equal(doc.identifier,row.identifier);
          assert.equal(clean(doc.title),row.catalog_title);
          assert.equal(clean(doc.creator),row.creator);
          assert.equal(clean(doc.date),row.year);
          assert.equal(String(doc['access-restricted-item'])==='true'?'Access restricted':'Access unverified',row.access);
        }
      } else if(row.method==='earlier') {
        assert(previous.has(row.evidence),row.evidence);
        const item=byISBN.find(r=>r.reading===row.evidence&&r.identifier===row.identifier);
        const link=linked.find(r=>r.reading===row.evidence&&r.url==='https://archive.org/details/'+row.identifier);
        assert(item?.access===row.access || link?.detail.startsWith(row.access+'.'),row.evidence);
      } else {
        const query=queries.get(row.evidence);
        assert(query && row.catalog_title,row.evidence);
        if(row.method==='isbn') {
          assert(readingISBNs(row).includes(row.code),row.title);
          assert(new URL(query.url).searchParams.get('q').includes(row.code));
        }
        if(cache) {
          const doc=query.docs.find(d=>d.identifier===row.identifier);
          assert(doc,row.identifier);
          assert.equal(clean(doc.title),row.catalog_title);
          assert.equal(clean(doc.creator),row.creator);
          assert.equal(clean(doc.year),row.year);
          if(row.method==='isbn')assert(isbns(doc.isbn).includes(row.code));
          assert.equal(row.access,String(doc['access-restricted-item'])==='true'?'Access restricted':'Access unverified');
        }
      }
    }
    group.push(row);
    decisions.set(k,group);
  }
  for(const book of books) {
    for(const review of decisions.get(key(book))??[]) {
      const id=book.id;
      if(review.method==='syllabus') {
        if(review.evidence!==book.course)continue;
        const source=sources.find(s=>s.identifier===review.identifier && s.course===book.course);
        assert.equal(source.source,book.source);
      }
      if(review.method==='phone') {
        // Editions can start after the assigned extract or omit companions.
        if(review.portion===book.portion)phone.push({id,reader:review.identifier});
      } else if(review.method==='publisher') {
        const [label,url,detail]=publishers[review.identifier];
        copies.push({reading:id,label,url,detail});
      } else {
        const label='Archive.org catalog record'+(review.year?' ('+review.year+')':'');
        copies.push({reading:id,label,url:'https://archive.org/details/'+review.identifier,
          detail:review.access+'. '+review.basis});
      }
    }
  }
  assert.equal(new Set(phone.map(r=>r.id)).size,phone.length);
  assert.equal(new Set(copies.map(r=>r.reading+' '+r.url)).size,copies.length);
  return {copies:table(['reading','label','url','detail'],copies),phone:table(['id','reader'],phone)};
}
if(process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [mode,input,cache]=process.argv.slice(2);
  assert(['--check','--write'].includes(mode) && input,'Expected --check|--write ../readings.tsv [PRIVATE_DIRECTORY]');
  const books=parseReadings(readFileSync(input,'utf8'));
  const result=project(books,cache);
  for(const [name,body] of Object.entries(result)) {
    if(mode==='--write')writeFileSync(path(name),body);
    else assert.equal(readFileSync(path(name),'utf8'),body);
    console.log(name,body.split('\n').length-2);
  }
}
