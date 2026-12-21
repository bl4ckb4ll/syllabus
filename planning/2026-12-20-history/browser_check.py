from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
folder=Path(sys.argv[1])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2])
 for width in [1280,360,320]:
    page=b.new_page(viewport=dict(width=width,height=850),offline=True)
    page.set_default_timeout(3000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e))
    page.goto((folder/'History-US.html').resolve().as_uri())
    print(errors)
    assert not errors
    assert page.locator('#st').bounding_box()['width']>=80
    assert page.locator('#ev').bounding_box()['width']>=140
    print(page.locator('#stats').inner_text())
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    page.locator('#st').select_option('MI')
    assert page.inner_text('#count').startswith('31 ')
    page.locator('#reset').click()
    page.locator('#trio').check()
    print(page.inner_text('#count'),page.evaluate('view.length'),page.evaluate('document.getElementById("trio").checked'));assert page.inner_text('#count').startswith('714 ')
    page.locator('#reset').click()
    page.locator('#ev').select_option('priority')
    assert page.inner_text('#count').startswith('171 ')
    page.locator('#ev').select_option('missing')
    assert page.inner_text('#count').startswith('1,006 ')
    page.locator('#reset').click()
    with page.expect_download() as d:
        page.locator('#export').click()
    assert Path(d.value.path()).read_bytes()==(folder/'History-US.tsv').read_bytes()
    page.locator('[data-pick="204796,164988"]').click()
    assert 'Daughter of Time' in page.inner_text('#focus') and 'Martin Guerre' in page.inner_text('#focus')
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    page.locator('[data-pick="169798,172644"]').click()
    assert page.locator('article').count()==2 and 'Affairs of Honor' in page.inner_text('#focus')
    page.locator('[data-pick="106485"]').click()
    assert '11 courses' in page.inner_text('#focus')
    page.locator('#q').fill("Puddn’head Wilson")
    assert 'Northridge' in page.inner_text('#list')
    page.locator('#reset').click()
    page.locator('#pin').click()
    page.locator('#q').fill('Wayne State University')
    assert len(page.locator('article').all())==2
    assert 'Wayne State University' in page.inner_text('#focus')
    page.locator('#unpin').click()
    page.locator('#reset').click()
    print(page.evaluate("()=>{let n=0; for(let r of rows){let html=card(r); if(!html.includes(r.unitid)) throw Error(r.unitid); n++} return n}"))
    assert not errors
    page.close()
 b.close()
