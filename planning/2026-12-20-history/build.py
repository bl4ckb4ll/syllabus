"""Join reviewed course and catalog evidence to the pinned national roster."""
import hashlib,json,re,sys
from collections import defaultdict,Counter
from pathlib import Path
from urllib.parse import urlsplit
from frame import read,write,STATES
BASE=Path(__file__).resolve().parent
DATA=BASE/'data'
def local(name):return read(DATA/(name+'.tsv'))
def link(s):
    assert urlsplit(s).scheme in ('http','https') and urlsplit(s).hostname and '\n' not in s,s
    return s
def checked(rows,key):
    out={r[key]:r for r in rows}
    assert len(out)==len(rows)
    return out
def build(repo,out):
    if not __debug__:raise RuntimeError('Use assertions when verifying sources')
    d=repo/'reading-room/web/data'
    for row in local('upstream'):
        assert hashlib.sha256((d/row['file']).read_bytes()).hexdigest()==row['sha256'],row
    def upstream(name):return read(d/(name+'.tsv'))
    out.mkdir(parents=True,exist_ok=True)
    frame=checked(local('majors'),'unitid')
    units={u:r for u,r in frame.items() if r['history']}
    old=checked(upstream('history-coverage'),'unitid')
    assert {u:r['report'] for u,r in old.items() if r['report']!='no_row' and r['state'] in STATES}=={u:r['history'] for u,r in units.items()}
    assert {r['unitid']:r['status'] for r in upstream('philosophy-frame')}=={u:r['philosophy'] for u,r in frame.items() if r['philosophy']}
    phi={u:r for r in upstream('philosophy-index') for u in r['unitid'].split('|') if u}
    visits={(r['unitid'],r['requested']):r for r in local('revisits')}
    def checked_url(u,src):
        r=visits[u,src.split('#')[0]]
        if r['status']=='error-63':return 'Recheck exceeded the file size limit'
        if r['status']!='200':return 'Recheck returned '+r['status']
        if int(r['characters'])<450:return 'Little or no text on recheck'
        return ''
    reviews=checked(local('review'),'unitid')
    assert reviews.keys()<=units.keys()
    for r in reviews.values():link(r['source_url'])
    matches={(r['unitid'],r['course']):r['role'] for r in local('connections')}
    assert len(matches)==len(local('connections'))
    paths=checked(upstream('degree-paths'),'id')
    schools={paths[r['path']]['school']:u for u,r in old.items() if r['path']}
    assert len(schools)==167
    by_path={k:schools[r['school']] for k,r in paths.items()}
    sequences={by_path[p]:r for p,r in paths.items() if r['kind']!='collection' and by_path[p] in units}
    classes=checked(upstream('degree-path-courses'),'course')
    allrows=defaultdict(list)
    keyset=set()
    def push(u,code,title,term,author,work,details,src,loc,kind):
        key=(u,code,title,term,author,work,details,src,loc)
        if kind!='earlier':
            assert key not in keyset and work.strip() and code and loc,key
        keyset.add(key)
        allrows[u].append([code,title,term,author,work,details,link(src),loc,kind,matches.get((u,code),''),checked_url(u,src) if kind!='earlier' else ''])
    for r in upstream('degree-path-readings'):
        u=by_path[r['path']]
        if u not in units:continue
        c=classes[r['course']]
        assert c['path']==r['path']
        parts=[r[k] for k in ['status','portion','edition','isbn'] if r[k]]
        push(u,c['code'],c['title'],c['term'],r['author'],r['title'],' · '.join(parts),r['source'] or c['source'],r['locator'],'earlier')
    for u in units:assert len(allrows[u])==int(old[u]['readings']),u
    new=local('new')
    for r in new:
        u=r['unitid']
        assert u in units
        push(u,*(r[k] for k in ['course','title','term','author','work','requirement','source_url','locator','evidence']))
    department=local('department')
    for r in department:
        assert r['unitid']=='169798' and r['evidence']=='assigned_in_subject_course_and_term_unknown'
    assert {(u,row[0]) for u,books in allrows.items() for row in books if row[9]}==matches.keys()
    assert all(reviews[u]['evidence']=='rule' for u,c in matches)
    assert len(units)==1245 and len(sequences)==10
    def row(u):
        a=units[u];b=old[u];r=reviews.get(u,{});p=sequences.get(u,{})
        prior=int(b['readings']);books=allrows[u];extra=books[prior:]
        groups=Counter(x[8] for x in extra)
        linked={(x[0],x[2]) for x in books if x[9]}
        ordinary=groups['course']+groups['course listing']
        status=r.get('evidence','')
        task=('Check program status' if status=='status' or not status and (a['history']=='zero' or not a['history2025']) else
              'Find a major rule' if status!='rule' and not p else
              'Find a dated course list' if not prior and not ordinary else
              'Match a course to the major' if not linked and not p else 'Fill gaps in a degree path')
        info=dict(unitid=u,institution=a['institution'],state=a['state'],city=a['city'],history=a['history'],history2024=a['history2024'],history2025=a['history2025'],english=a['english'],philosophy=a['philosophy'],
                  philosophy_rule=phi.get(u,{}).get('support',''),evidence=status,program=r.get('program',''),catalog_year=r.get('catalog_year',''),requirements=r.get('requirements',''),source_url=r.get('source_url',''),locator=r.get('locator',''),recheck=checked_url(u,r['source_url']) if r else '',
                  example_path=p.get('id',''),earlier_records=prior,added_records=len(extra),added_dated_course_records=ordinary,added_bookstore=groups['bookstore'],added_undated=groups['undated'],added_other=len(extra)-ordinary-groups['bookstore']-groups['undated'],
                  department_only=len(department) if u=='169798' else 0,linked_offerings=len(linked),next_step=task,domain=b['domains'],prior_path=b['path'],prior_search_lead=b['lead'])
        return info
    roster=sorted([row(u) for u in units],key=lambda r:(r['state'],r['institution']))
    write(out/'History-US.tsv',roster)
    write(out/'History-gaps.tsv',[r for r in roster if not (r['added_records'] or r['earlier_records'])])
    priority=[r for r in roster if r['evidence']=='rule' and not r['added_records'] and not r['earlier_records']]
    priority.sort(key=lambda r:(not (r['english'] and r['philosophy']),r['history']!='first',not r['history2025'],r['state'],r['institution']))
    write(out/'History-priority.tsv',priority)
    def count(f):return sum(bool(f(r)) for r in roster)
    counts=dict(units=len(roster),all_three=count(lambda r:r['english'] and r['philosophy']),review=len(reviews),
        rules=count(lambda r:r['evidence']=='rule'),paths=len(sequences),earlier=count(lambda r:r['earlier_records']),
        now=count(lambda r:r['earlier_records'] or r['added_records']),new_schools=count(lambda r:r['added_records'] and not r['earlier_records']),
        new_dated_schools=count(lambda r:r['added_dated_course_records'] and not r['earlier_records']),
        new_dated=sum(r['added_dated_course_records'] for r in roster),new_records=len(new),
        prior_records=sum(r['earlier_records'] for r in roster),matched=count(lambda r:r['linked_offerings']),
        linked_offerings=sum(r['linked_offerings'] for r in roster),both=count(lambda r:r['evidence']=='rule' and (r['earlier_records'] or r['added_records'])))
    assert counts['earlier']==164 and counts['prior_records']==2880
    assert sum(len(v) for v in allrows.values())==2880+len(new)
    print(counts)
    for st in ['MI','TX','CA']:
        print(st,Counter(r['evidence'] for r in roster if r['state']==st))
    more={}
    for u,p in sequences.items():
        cs=[r for r in classes.values() if r['path']==p['id']]
        parts=[[c['code'],c['title'],c['term'],c['requirement_slot'],c['placement'],c['source']] for c in cs]
        gaps=[r['description'] for r in upstream('degree-path-gaps') if r['path']==p['id']]
        more[u]=[p['title'],p['cohort'],p['scope'],p['catalog'],parts,gaps]
    library=[[r['title'],r['contributors_as_listed'],r['publication_date_as_listed']] for r in department]
    payload=dict(stats=counts,schools=roster,lists={u:v for u,v in allrows.items() if v},examples=more,emu=library,deptSource=department[0]['source_url'])
    page=(BASE/'reader.html').read_text().replace('/*INSERT_DATA*/',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    (out/'History-US.html').write_text(page)
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]))
