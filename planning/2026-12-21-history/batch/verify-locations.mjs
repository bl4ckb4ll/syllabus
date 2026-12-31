// Verify the source body, item location and section for every published reading.
// This replay checks source identity and locator existence. It cannot check a
// human transcription or decide whether a particular course fulfills a major.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {documents,locate} from './extract.mjs';

const cache=process.argv[2];
assert.ok(cache,'Run from the repository root with the private cache directory as argument.');
function table(name) {
  const [header,...data]=readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/);
  const fields=header.split('\t');
  return data.map(line=>{
    const values=line.split('\t');
    assert.equal(values.length,fields.length,name);
    return Object.fromEntries(fields.map((field,i)=>[field,values[i]]));
  });
}
const receipts=table('receipts');
const pending=new Map(receipts.map(row=>[row.course,row]));
assert.equal(pending.size,receipts.length);
const books=table('readings');
const bySection=Map.groupBy(books,b=>b.course);
for(const doc of documents(cache)) {
  const receipt=pending.get(doc.course);
  assert.ok(receipt,doc.course);
  assert.deepEqual([doc.source,doc.sha256,doc.blocks.length],[receipt.source,receipt.sha256,Number(receipt.blocks)],doc.course);
  pending.delete(doc.course);
  for(const book of bySection.get(doc.course)??[]) {
    assert.equal(book.source,doc.source,book.course);
    assert.equal(locate(doc,book.locator).length,1,book.course+' '+book.locator);
  }
  bySection.delete(doc.course);
}
assert.equal(pending.size,0,'Missing cached section');
assert.equal(bySection.size,0,'Reading without a reviewed document');
console.log(receipts.length+' section digests and '+books.length+' reading locators verified.');
