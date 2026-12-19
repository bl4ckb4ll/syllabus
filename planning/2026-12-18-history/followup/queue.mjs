// Reconstruct the previous 205 unresolved schools without relying on a moving UI.
import {rows,table} from '../../../reading-room/source/history/intake.mjs';
import {national} from '../../../reading-room/source/history/national.mjs';
import {reportingUnits} from '../../../reading-room/source/history/coverage.mjs';
import {allowed} from './review.mjs';
import {pathToFileURL} from 'node:url';
const read = name=>rows(national+name+'.tsv');
export function previousLeads() {
  const units = reportingUnits([2024,2025].map(y=>read('frame/institutions'+y)));
  const previous = new Set(read('campuses').map(r=>r.unitid));
  const web = read('discovery/hits');
  const cc = read('cc-national/output/candidates');
  const out = [];
  for (const {unitid,domains,report} of units.values()) {
    if (report==='no_row' || previous.has(unitid)) continue;
    const matches = new Set(web.filter(r=>domains.has(r.domain)).map(r=>r.url));
    const archived = new Set(cc.filter(r=>unitid===r.unitid).map(r=>r.url));
    for (const url of new Set([...matches,...archived])) {
      const via = [matches.has(url)&&'search',archived.has(url)&&'crawl'].filter(Boolean).join('|');
      out.push({unitid,via,url,action:allowed(url)?'request':'outside_scope'});
    }
  }
  return out.sort((a,b)=>a.unitid-b.unitid||Buffer.compare(Buffer.from(a.url),Buffer.from(b.url)));
}
export const requestList = leads => [...new Set(leads.filter(r=>r.action==='request').map(r=>r.url))];
if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const leads=previousLeads();
  if (process.argv[2]==='urls') console.log(requestList(leads).join('\n'));
  else process.stdout.write(table(['unitid','via','action','url'],leads));
}
