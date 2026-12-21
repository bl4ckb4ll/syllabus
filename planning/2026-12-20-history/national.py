"""Rebuild the national roster and verify the three sets against program offerings."""
import re,sys
from collections import defaultdict
from frame import Path,read,write,table,STATES,YEARS
here=Path(__file__).resolve().parent
def subject(c):
    if re.fullmatch(r'54\.01[0-9]{2}',c):return 'history'
    return {'38.0101':'philosophy','23.0101':'english'}.get(c)
def status(t):
    if not t:return ''
    if any(v for (_,k,_),v in t.items() if k=='1'):return 'first'
    if any(t.values()):return 'second_only'
    return 'zero'
def generate(cache):
    cache.mkdir(parents=True,exist_ok=True)
    inputs={(r['year'],r['role']):r for r in read(here/'ipeds-sources.tsv')}
    units={}
    data=defaultdict(lambda:defaultdict(dict))
    for y in YEARS:
        directory={r['UNITID']:r for r in table(cache,inputs[y,'directory']) if r['STABBR'] in STATES}
        units.update(directory)
        check=set()
        for r in table(cache,inputs[y,'programs']):
            u,c=r['UNITID'],r['CIPCODE']
            if u in directory and subject(c) and int(r['PBACHL'])>0:check.add((u,subject(c)))
        selected=set()
        for r in table(cache,inputs[y,'completions']):
            u,c,k=r['UNITID'],r['CIPCODE'],r['MAJORNUM']
            s=subject(c)
            if not s or u not in directory or r['AWLEVEL']!='5':continue
            assert k in ['1','2'] and r['XCTOTALT']=='R' and r['CTOTALT'].isdigit() and (y,k,c) not in data[u][s],r
            selected.add((u,s))
            data[u][s][y,k,c]=int(r['CTOTALT'])
        assert selected==check, selected^check
    out=[]
    for u,sub in sorted(data.items()):
        d=units[u]
        o=dict(unitid=u,institution=d['INSTNM'],state=d['STABBR'],city=d['CITY'],website=d['WEBADDR'].strip())
        for s in ['history','english','philosophy']:
            o[s]=status(sub[s])
            for y in YEARS:
                o[s+y]='|'.join(f'{c}:{k}:{v}' for (a,k,c),v in sorted(sub[s].items()) if a==y)
        out.append(o)
    return out
if __name__=='__main__':
    out=generate(Path(sys.argv[1]))
    for s in ['history','english','philosophy']:
        print(s,sum(bool(r[s]) for r in out))
    print('Union',len(out),'all three',sum(all(r[s] for s in ['history','english','philosophy']) for r in out))
    write(Path(sys.argv[2]),out)
