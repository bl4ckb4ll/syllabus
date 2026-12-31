// Adapter for text search results. The caller provides a search service or
// replays saved responses. Do not write provider snippets into the repository.
import {domainGroups, query, searchGroup} from './domains.mjs';
import {table} from '../../../reading-room/source/history/intake.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function parseResults(raw) {
  const parts = raw.split(/\n-{20,}\n/).filter(s => s.includes('【turn'));
  const results = [];
  for (const part of parts) {
    const match = part.match(/\((https?:\/\/[^\n]+)\)\s*\n【turn/);
    if (!match) continue;
    const url = match[1].split(' ; rewritten')[0].split('#')[0].trim();
    const title = part.slice(0,match.index).trim().replace(/\s+/g,' ');
    const snippet = part.slice(part.indexOf('【turn')).split('; '+query+';').at(-1);
    results.push({url,title,snippet});
  }
  return {results, returned:parts.length, status:parts.length ? 'returned' :
    /no (?:results|matches)/i.test(raw) ? 'empty' : 'unresolved'};
}

export async function survey(groups, search) {
  const batches = [], leads = new Map();
  for (const group of groups) {
    let raw = '';
    const result = await searchGroup(group, async ({q,domains,n_results,n_tokens}) => {
      try {
        raw = await search({system2_search_query:[{q,domains}],n_results,n_tokens},group.batch);
      } catch { return []; }
      return parseResults(raw).results;
    });
    const {returned,status} = parseResults(raw);
    batches.push({...result,returned,status});
    for (const h of result.hits) leads.set(JSON.stringify(h),h);
  }
  return {batches:table(['batch','domains','returned','matched','status'],batches),
    hits:table(['batch','domain','signal','url'],[...leads.values()].sort((a,b) =>
      Buffer.compare(Buffer.from(Object.values(a).join('\t')),Buffer.from(Object.values(b).join('\t')))))};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cache,out] = process.argv.slice(2);
  if (!cache || !out) throw Error('Use search.mjs CACHE EMPTY_OUTPUT_DIRECTORY');
  const result = await survey(domainGroups(),(_,batch) => readFileSync(join(cache,batch+'.txt'),'utf8'));
  for (const [name,text] of Object.entries(result)) writeFileSync(join(out,name+'.tsv'),text,{flag:'wx'});
}
