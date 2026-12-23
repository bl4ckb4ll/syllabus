// The expected digests come from the reviewed repository, never the supplied archive.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadCaptures,loadGuide,verifyLists} from '../syllabus-edition.mjs';

export function verifyCache(directory, captures=loadCaptures()) {
  let total=0;
  for (const {id,bytes,sha256} of captures) {
    assert.match(id,/^[0-9a-f]{20}$/);
    const body=readFileSync(join(directory,id));
    assert.equal(body.length,Number(bytes),'Length changed for '+id);
    assert.equal(createHash('sha256').update(body).digest('hex'),sha256,'Digest changed for '+id);
    total+=body.length;
  }
  return {documents:captures.length,bytes:total};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw Error('Supply the directory containing the raw response bodies');
  verifyLists(loadGuide());
  const result=verifyCache(process.argv[2]);
  console.log('Verified '+result.documents+' documents, '+result.bytes+' bytes');
}
