import test from 'node:test';
import assert from 'node:assert/strict';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {domainGroups,matchHost,sample,verify,query} from './domains.mjs';
import {survey} from './search.mjs';

test('the full set of directory domains maps to batches, not individual hits',()=>{
  verify();
  assert.equal(domainGroups().length,156);
  assert.equal(new Set(domainGroups().flatMap(g=>g.domains)).size,1243);
  assert.equal(matchHost('https://history.sub.campus.edu/x',['campus.edu','sub.campus.edu']),'sub.campus.edu');
  assert.equal(matchHost('https://fakecampus.edu/x',['campus.edu']),undefined);
  assert.equal(matchHost('https://campus.edu@elsewhere.edu/x',['campus.edu']),undefined);
});

test('a host filter, a parsed hit, no results and a failed request are distinct',async()=>{
  const groups=['a','b','c'].map(batch=>({batch,domains:['a.edu','b.edu']}));
  const results=await survey(groups,async (request,batch)=>{
    assert.deepEqual(request.system2_search_query[0],{q:query,domains:groups[0].domains});
    if(batch==='b')return 'No results';
    if(batch==='c')throw Error('unavailable');
    return 'History 200 syllabus (https://a.edu/history200.pdf#page=2)\n【turn0search1】 Required books';
  });
  assert.match(results.batches,/1\t1\treturned\nb.*empty\nc.*unresolved/);
  assert.match(results.hits,/a.edu\thistory|a.edu\turl/);
  assert.doesNotMatch(results.hits,/page=2|b.edu/);
});

test('each PDF attempt has one receipt, including all failures',()=>{
  const read=name=>rows('planning/2026-12-18-history/discovery/'+name+'.tsv');
  const docs=sample(read('hits')),attempts=read('receipts');
  const key=({id,domain,url})=>[id,domain,url];
  assert.deepEqual(docs.map(key),attempts.map(key));
  assert.equal(new Set(attempts.map(r=>r.id)).size,215);
  const success=attempts.filter(r=>r.result==='text_extracted');
  assert.equal(success.length,143);
  for(const r of success)assert.ok(/^[a-f0-9]{64}$/.test(r.sha256) && +r.pages_checked>0);
});
