// Import the reviewed Blackball reading alongside the course data. Never infer
// an edition or a selection from a title match in the syllabus.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const source = process.argv[2];
assert(source, 'Pass the Blackball checkout containing the Hegel reading');
const markdown = readFileSync(resolve(source,'sources/g-w-f-hegel/philosophy-of-right/README.md'),'utf8');
assert.equal(createHash('sha256').update(markdown).digest('hex'),
  '9d63fbf9dade39ac68873c4d9807a43a1b9248b20604a283369513f7e30b34b9',
  'Review the changed Blackball source and its selection before importing');
const reading = markdown.match(/\[Reading (ph-[a-f0-9]+)\]/)[1];
const rows = ['reading\tsection\tquestion\tde\ten\tnote\tsource'];
const sections = markdown.split(/^### §/m).slice(1);
for (const part of sections) {
  const [heading,note,,translation,english,sourceLink,german] = part.split('\n\n');
  const [label,question] = heading.split(' · ');
  const section = label.replace(', excerpt from the remark','r');
  const url = sourceLink.match(/^\[German text\]\((https:\/\/github\.com\/[^)]+)\)$/)[1];
  assert.equal(translation, '**Working translation**');
  const cells = [reading, section, question, german, english, note, url];
  assert(cells.every(cell=>cell && !/[\n\r\t]/.test(cell)));
  rows.push(cells.join('\t'));
}
assert.deepEqual(rows.slice(1).map(row=>row.split('\t')[1]), ['251','252','253','253r','254']);
writeFileSync(new URL('../../web/data/philosophy-passages.tsv',import.meta.url),rows.join('\n')+'\n');
