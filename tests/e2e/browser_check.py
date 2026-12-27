"""Browser acceptance check.  Needs: pip install playwright, Chrome, API on :8000 and dist on :5173.

    python tests/e2e/browser_check.py
"""
from playwright.sync_api import sync_playwright
import json, os, sys
res=[]
def ok(n,c): res.append((n,bool(c))); print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--no-sandbox']); cx=b.new_context(viewport=dict(width=1440,height=900),accept_downloads=True); pg=cx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:5173/#design'); pg.wait_for_selector('#f_power_kw',timeout=60000)
    pg.fill('#f_power_kw','1050'); pg.press('#f_power_kw','Tab'); ok('editing marks results stale', pg.locator('.banner.warn:has-text("Inputs have changed")').count()==1)
    pg.fill('#f_power_kw','-5'); pg.press('#f_power_kw','Tab'); ok('invalid number flagged in place', pg.get_attribute('#f_power_kw','aria-invalid')=='true' and 'Minimum' in pg.inner_text('#e_power_kw'))
    pg.fill('#f_power_kw','1050'); pg.press('#f_power_kw','Tab'); pg.click('.strip [data-a=run]'); pg.wait_for_function("document.querySelector('.strip').innerText.includes('up to date')",timeout=60000); ok('run clears stale marker', pg.locator('.banner.warn:has-text("Inputs have changed")').count()==0)
    pg.evaluate("location.hash='overview'"); pg.wait_for_selector('.kpis'); ok('inputs survive navigation, result uses 1,050 kW', '1,050' in pg.inner_text('.kv') or '1,050' in pg.inner_text('.adv'))
    pg.evaluate("location.hash='design'"); pg.wait_for_selector('#f_fault'); ok('draft preserved across navigation', pg.input_value('#f_power_kw')=='1050')
    pg.select_option('#f_fault','cooling_anomaly'); pg.click('.strip [data-a=run]'); pg.wait_for_function("document.querySelector('.strip').innerText.includes('up to date')",timeout=60000); pg.evaluate("location.hash='control'"); pg.wait_for_selector('.adv'); ok('cooling anomaly withholds advice with reason', 'COOLING_ANOMALY' in pg.inner_text('.adv') and pg.locator('.moves').count()==0)
    pg.evaluate("location.hash='design'"); pg.wait_for_selector('#f_preset'); pg.select_option('#f_fault','none'); pg.select_option('#f_preset','commercial'); pg.wait_for_timeout(200); ok('capacity preset fills rates', pg.input_value('#f_feed_kg_h')=='3000'); pg.click('.strip [data-a=run]'); pg.wait_for_function("document.querySelector('.strip').innerText.includes('up to date')",timeout=60000)
    ok('commercial size runs', pg.locator('.banner.bad').count()==0)
    pg.evaluate("location.hash='furnace'"); pg.wait_for_selector('.viewer canvas'); pg.wait_for_timeout(800); pr=lambda a: pg.get_attribute(f'.viewer [data-a={a}]','aria-pressed'); st=[pr('cut'),pr('labels')]; pg.click('.viewer [data-a=cut]'); pg.click('.viewer [data-a=labels]'); ok('3D section and label toggles change state', [pr('cut'),pr('labels')]==['false','false'] and st==['true','true']); pg.click('.viewer [data-a=reset]')
    pg.click('[data-tab=sec]'); ok('section view', pg.locator('[data-body] svg').count()==1)
    pg.click('.player [data-p=reset]'); t0=pg.inner_text('.player output'); pg.click('.player [data-p=play]'); pg.wait_for_timeout(900); pg.click('.player [data-p=play]'); ok('replay advances and pauses', pg.inner_text('.player output')!=t0)
    pg.evaluate("location.hash='trends'"); pg.wait_for_timeout(700); c=pg.locator('.chart').first; xt=lambda: '|'.join(pg.locator('.chart').nth(3).locator('text[text-anchor=middle]').all_text_contents()); x0=xt(); bx=c.locator('.plot svg').bounding_box(); pg.mouse.move(bx['x']+150,bx['y']+60); pg.mouse.down(); pg.mouse.move(bx['x']+300,bx['y']+60,steps=5); pg.mouse.up(); pg.wait_for_timeout(200); ok('drag zoom changes the time axis of another chart', xt()!=x0); pg.click('[data-a=unzoom]')
    c.locator('[data-a=table]').click(); ok('chart has table view', c.locator('table').count()==1)
    with pg.expect_download() as d: c.locator('[data-a=csv]').click()
    ok('CSV download has units', '[°C]' in open(d.value.path(),encoding='utf-8-sig').read(300))
    pg.evaluate("location.hash='report'"); pg.wait_for_timeout(500)
    with pg.expect_download() as d: pg.click('[data-x=json]')
    j=json.load(open(d.value.path())); ok('JSON export carries input, seed, status', j['resolved']['seed']==7 and 'SYNTHETIC' in j['meta']['status'])
    pg.evaluate("location.hash='charge'"); pg.wait_for_selector('[data-val]'); pg.click('[data-val]'); pg.wait_for_selector('[data-out] .banner'); ok('blend check returns grade and closure text', 'Feasible ranges' in pg.inner_text('[data-out]'))
    pg.evaluate("location.hash='flow'"); pg.wait_for_selector('.unit'); pg.locator('.unit[data-u=ladle]').focus(); pg.keyboard.press('Enter'); ok('flowsheet unit opens by keyboard','alloy' in pg.inner_text('.det').lower())
    pg.evaluate("location.hash='literature'"); pg.wait_for_selector('ol.refs li'); ok('literature view lists linked references', pg.locator('ol.refs a[href^="https://"]').count()>=20 and pg.locator('[data-b] tbody tr').count()>=12)
    pg.locator('[data-ref]').first.click(); pg.wait_for_timeout(200); ok('a source number moves to its reference', pg.evaluate("document.activeElement.id").startswith('ref-'))
    pg.evaluate("location.hash='economics'"); pg.wait_for_timeout(400); t=pg.inner_text('#view'); ok('EU recovery targets shown with both dates', '31 December 2027' in t and '31 December 2031' in t and 'upper bounds' in t)
    pg.evaluate("location.hash='chemistry'"); pg.wait_for_timeout(500); t=pg.inner_text('#view'); ok('both patent windows, oxygen ladder and alloy split shown', 'US 11,661,638' in t and 'US 12,438,209' in t and 'Oxygen potential ladder' in t and 'alloy layer' in t.lower() or 'metal layers' in t)
    pg.evaluate("location.hash='validation'"); pg.wait_for_selector('[data-v] table'); t=pg.inner_text('#view'); ok('validation compares both revisions and shows the blind case', 'Error, revision 1' in t and 'Blind test of revision 2' in t)
    pg.evaluate("location.hash='design'"); pg.wait_for_selector('#f_li_pre_pct'); pg.select_option('#f_preset','demo'); pg.wait_for_timeout(200); pg.fill('#f_li_pre_pct','55'); pg.press('#f_li_pre_pct','Tab'); pg.click('.strip [data-a=run]'); pg.wait_for_function("document.querySelector('.strip').innerText.includes('up to date')",timeout=60000); pg.evaluate("location.hash='economics'"); pg.wait_for_timeout(400); ok('early lithium recovery reaches the ledger', 'Early lithium recovery step' in pg.inner_text('#view'))
    ok('no page errors', not errs); print(errs[:5])
    pg2=cx.new_page(); pg2.add_init_script("HTMLCanvasElement.prototype.getContext=(o=>function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)"); pg2.goto('http://localhost:5173/#furnace'); pg2.wait_for_selector('[data-body] svg',timeout=60000); ok('WebGL failure falls back to section', 'WebGL is not available' in pg2.inner_text('[data-body]'))
    pg3=cx.new_page(); pg3.route('**/api/v1/**',lambda r:r.abort()); pg3.goto('http://localhost:5173/'); pg3.wait_for_selector('.banner.bad',timeout=20000); ok('offline state explains and offers retry', pg3.locator('[data-a=retry]').count()>=1 and 'Cannot reach' in pg3.inner_text('.banner.bad'))
    b.close()
print(sum(c for _,c in res),'of',len(res)); 

sys.exit(0 if all(c for _, c in res) else 1)
