import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {readingISBNs} from '../../../reading-room/source/history/discover-archive.mjs';

const base='planning/2026-12-21-history/';
const ledger=name=>rows(base+'access/'+name+'.tsv');
const assignments=new Map();
for(const folder of ['portals','recovery']) {
  for(const [index,row] of rows(base+folder+'/readings.tsv').entries()) {
    const id=row.course+'-r'+(index+2);
    assert(!assignments.has(id));
    assignments.set(id,{...row,folder});
  }
}

test('each Archive decision identifies a reading and a permitted search',()=>{
  const review=ledger('review');
  assert.equal(review.length,assignments.size);
  assert.deepEqual(new Set(review.map(r=>r.reading)),new Set(assignments.keys()));
  const matches=ledger('matches');
  for(const r of review) {
    const row=assignments.get(r.reading);
    assert.equal(row.folder,r.folder);
    const withISBN=readingISBNs(row).length>0;
    assert(['isbn','title','fallback','no_terms'].includes(r.method));
    if(r.method==='isbn') assert(withISBN && r.isbn_result.includes('review'));
    if(r.method==='title') assert(!withISBN);
    if(r.method==='fallback') assert(withISBN && r.isbn_result==='no match');
    const hits=matches.filter(m=>m.reading===r.reading);
    assert(hits.length<=Number(r.candidates));
    assert(hits.every(m=>m.method===r.method && m.isbn_result===r.isbn_result));
    assert.equal(r.decision,hits.length?'accepted':Number(r.candidates)?'declined':r.method==='no_terms'?'no_terms':'no_match');
    assert.equal(r.accepted,hits.map(m=>m.identifier).join('|')||'-');
  }
});

test('accepted copies carry catalog evidence, query receipts and access flags',()=>{
  const queries=ledger('queries');
  for(const r of queries) {
    assert.equal(createHash('sha256').update(r.url).digest('hex'),r.query);
    assert.match(r.url,/^https:\/\/archive\.org\/advancedsearch\.php\?/);
    assert.match(r.hash,/^[0-9a-f]{64}$/);
  }
  const copies=ledger('copies'), matches=ledger('matches');
  assert.equal(copies.length,matches.length);
  assert.equal(new Set(copies.map(r=>r.reading+' '+r.url)).size,copies.length);
  for(const [i,r] of matches.entries()) {
    const row=assignments.get(r.reading), copy=copies[i];
    assert.equal(r.assigned_title,row.title.trim().replace(/\s+/gu,' '));
    assert.equal(r.assigned_author,row.author.trim().replace(/\s+/gu,' '));
    assert.equal(r.edition,row.edition.trim().replace(/\s+/gu,' '));
    assert(queries.some(q=>q.folder===row.folder && q.query===r.query));
    if(r.method==='isbn') assert(readingISBNs(row).includes(r.isbn));
    assert(r.title);
    if(!r.creator) {
      assert.equal(r.method,'isbn');
      assert.match(copy.detail,/catalog search omits the editor/);
    }
    assert.equal(copy.reading,r.reading);
    assert.equal(copy.url,'https://archive.org/details/'+r.identifier);
    assert(['Access unverified','Access restricted'].includes(r.access));
    assert(copy.detail.startsWith(r.access+'. '));
  }
});

test('phone links follow the reviewed passage, including rejected starts',()=>{
  const links=rows('reading-room/web/data/phone-links.tsv').filter(r=>assignments.has(r.id));
  const editions=rows('reading-room/web/data/phone-works.tsv');
  const decisions=ledger('phone-sources');
  assert.equal(decisions.length,8);
  assert.equal(links.length,6);
  assert.equal(new Set(decisions.map(r=>r.reading)).size,decisions.length);
  for(const r of decisions) {
    assert(assignments.has(r.reading));
    assert(editions.some(entry=>entry.id===r.reader && entry.key===r.key));
    assert.equal(r.start_found,'yes');
    assert.match(r.source_git_blob_sha1,/^[a-f0-9]{40}$/);
    assert(Number(r.bytes)>0 && r.note);
    const link=links.find(l=>l.id===r.reading);
    if(r.decision==='matched') assert.equal(link?.reader,r.reader);
    else {
      assert.equal(r.decision,'declined');
      assert.equal(link,undefined);
    }
  }
  assert.deepEqual(decisions.filter(r=>r.decision==='declined').map(r=>r.reader),['herodotus','thucydides']);
});
