"""Check institutional identities, scope, all reviewed links and offline reproduction."""
from pathlib import Path
from collections import Counter
import sys,tempfile
from build import build,local,DATA
from frame import read,STATES
from discover import discover
from revisit import sources
from national import generate,status,subject

def check(repo,cache):
    assert __debug__
    assert subject('54.01') is None and subject('54.0101')=='history'
    assert subject('54.0108')=='history' and subject('50.0703') is None
    assert subject('23.0101')=='english' and subject('23.1302') is None
    assert status({})=='' and status({('2024','1','54.0101'):0})=='zero'
    assert status({('2024','2','54.0101'):1})=='second_only'
    assert status({('2024','2','54.0101'):1,('2025','1','54.0101'):1})=='first'
    roster=local('majors')
    raw=generate(cache)
    assert [{k:str(v) for k,v in r.items()} for r in raw]==roster
    assert len(roster)==1341 and sum(bool(r['english']) for r in roster)==1263
    assert sum(bool(r['philosophy']) for r in roster)==757
    assert Counter(r['history'] for r in roster if r['history'])==dict(first=1193,second_only=6,zero=46)
    assert sum(all(r[k] for k in ('history','philosophy','english')) for r in roster)==714
    assert set(discover(repo,repo/'reading-room/web/data/history-coverage.tsv'))=={(r['unitid'],r['requested']) for r in local('discovery')}
    assert sources()==sorted((r['unitid'],r['requested']) for r in local('revisits'))
    assert len(local('new'))==418 and len(local('department'))==250
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)
        build(repo,p)
        rows=read(p/'History-US.tsv')
        assert len(rows)==1245
        assert len(read(p/'History-gaps.tsv'))==1006
        assert len(read(p/'History-priority.tsv'))==171
        assert {r['state'] for r in rows if r['evidence']=='rule'}==STATES
        assert all(r['evidence'] for r in rows if r['state'] in ('CA','MI','TX'))
        by_id={r['unitid']:r for r in rows}
        assert by_id['171137']['history']=='zero' and by_id['171137']['evidence']=='rule'
        assert by_id['169798']['department_only']=='250' and by_id['169798']['added_records']=='0'
        assert by_id['172644']['added_bookstore']=='36' and by_id['172644']['added_dated_course_records']=='0'
        assert by_id['110608']['linked_offerings']=='1'
        assert by_id['164988']['linked_offerings']=='2'
        assert '176044' not in by_id and '154022' in by_id
        assert by_id['154022']['state']=='AZ' and by_id['154022']['history2025']=='54.0101:1:10'
        assert not any(r['state'] in ('PR','GU') for r in rows)
        for r in rows:
            assert int(r['added_records'])==sum(int(r[k]) for k in ('added_bookstore','added_dated_course_records','added_undated','added_other'))
        assert len({(r['unitid'],r['course'],r['term'],r['work']) for r in local('new')})==len(local('new'))
        print('Verified national records, discovery, institutional joins, course evidence and gap lists.')
if __name__=='__main__': check(Path(sys.argv[1]),Path(sys.argv[2]))
