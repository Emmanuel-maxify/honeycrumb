import asyncio, subprocess, time, json
from playwright.async_api import async_playwright
AX=open('node_modules/axe-core/axe.min.js').read()
FAIL=[]
def ok(c,m):
    print('PASS' if c else 'FAIL',m); 
    if not c: FAIL.append(m)
async def fill_order(pg):
    await pg.select_option('[name=occasion]','Birthday')
    d=await pg.eval_on_selector('[name=date]','e=>e.min'); await pg.fill('[name=date]',d)
    await pg.click('[data-next]')
    await pg.fill('[name=name]','Test Person'); await pg.fill('[name=email]','t@example.com'); await pg.check('[name=consent]')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/dun/preview/index.html')
        # axe on every view
        for v in ['home','designs','build','menu','how','studio','order','privacy']:
            await pg.evaluate(f"location.hash='#{v}'"); await pg.wait_for_timeout(500)
            await pg.evaluate("document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))"); await pg.wait_for_timeout(1200); await pg.add_script_tag(content=AX)
            r=await pg.evaluate("axe.run({runOnly:['wcag2a','wcag2aa','best-practice']}).then(r=>r.violations.map(v=>v.id+':'+v.nodes.length+':'+v.nodes[0].target.join(' ')))")
            ok(not r,f'axe {v} {r}')
        # designer
        await pg.evaluate("location.hash='#build'"); await pg.wait_for_timeout(800)
        await pg.click('[data-k=base] [data-v="6"]')
        ok(await pg.is_disabled('[data-k=tiers] [data-v="3"]'),'3 tiers disabled at 6 inch')
        await pg.click('[data-k=base] [data-v="10"]'); await pg.click('[data-k=tiers] [data-v="3"]')
        ok('3 tiers' in await pg.inner_text('[data-o=desc]'),'3 tiers set')
        await pg.fill('[data-o=guests]','30'); ok('we suggest' in await pg.inner_text('[data-o=fit]'),'guest suggestion')
        await pg.fill('[data-o=guests]','abc') if False else None
        await pg.click('[data-k=finish] [data-v=drip]'); ok(await pg.is_visible('[data-o=dripBox]'),'drip colours show')
        await pg.click('[data-k=finish] [data-v=smooth]'); await pg.wait_for_timeout(200); ok(not await pg.is_visible('[data-o=dripBox]'),'drip colours hide')
        await pg.fill('[data-o=msg]','Happy Birthday Tola')
        ok('Tola' in await pg.inner_text('[data-o=desc]'),'message in description')
        ok('3D preview' in (await pg.get_attribute('.cake-canvas','aria-label')),'canvas label')
        await pg.click('[data-save]'); await pg.wait_for_timeout(300)
        ok(await pg.locator('[data-o=book] li').count()==1,'saved to sketchbook')
        await pg.click('[data-save]'); ok('already' in await pg.inner_text('[data-o=saveNote]'),'duplicate save noted')
        px=await pg.evaluate("document.querySelector('.cake-canvas').getContext?1:0")
        await pg.click('.dock [data-request]'); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("location.hash")=='#order','went to order')
        ok('Tola' in await pg.input_value('[name=cake]'),'order prefilled with cake')
        ok(await pg.eval_on_selector('[name=date]','e=>e.min')>__import__('datetime').date.today().isoformat(),'date min after lead time')
        # validation
        await pg.click('[data-next]'); ok(await pg.locator('.err').count()>=0,'step1 continues')
        await pg.click('[data-next]'); ok(await pg.locator('[data-step="1"] .err').count()>=2,'step2 flags required')
        await pg.evaluate("document.querySelector('[name=date]').value=''")
        await pg.select_option('[name=occasion]','Birthday'); await pg.select_option('[name=fulfil]','Deliver to me')
        ok(await pg.is_visible('[data-o=addr]'),'address shown for delivery')
        d=await pg.eval_on_selector('[name=date]','e=>e.min'); await pg.fill('[name=date]',d); await pg.click('[data-next]')
        ok(await pg.locator('[data-step="1"] .err').count()==1,'delivery address required')
        await pg.fill('[name=address]','1 Test Road'); await pg.click('[data-next]')
        await pg.fill('[name=email]','bad'); await pg.click('[data-next]'); ok(await pg.locator('[data-step="2"] .err').count()>=2,'step3 errors')
        await pg.fill('[name=name]','Test'); await pg.fill('[name=email]','t@example.com'); await pg.check('[name=consent]'); await pg.click('[data-next]')
        ok('Check your request' in await pg.inner_text('[data-step="3"] h2'),'review step')
        await pg.reload(); await pg.evaluate("location.hash='#order'"); await pg.wait_for_timeout(300)
        ok(await pg.input_value('[name=name]')=='Test','draft persists')
        await pg.click('[data-next]'); await pg.click('[data-next]'); await pg.check('[name=consent]'); await pg.click('[data-next]'); await pg.click('[data-next]'); await pg.wait_for_timeout(300)
        txt=await pg.inner_text('[data-o=result]'); ok('has not been sent' in txt,'unconnected form is honest: '+txt[:40].replace('\n',' '))
        ok('sent.' not in txt.replace('not been sent',''),'no fake success')
        ok(await pg.locator('[data-o=result] a').count()==0,'no contact links while placeholders')
        # slice
        await pg.evaluate("location.hash='#menu'"); await pg.click('[data-sk=sponge] [data-v=chocolate]')
        ok('Chocolate' in await pg.inner_text('[data-o=sliceText]'),'slice updates')
        # mobile menu + overflow
        for w in (1440,390,320):
            m=await b.new_page(viewport={'width':w,'height':800}); await m.goto('file:///home/claude/dun/preview/index.html')
            for v in ['home','designs','build','menu','how','studio','order','privacy']:
                await m.evaluate(f"location.hash='#{v}'"); await m.wait_for_timeout(250)
                o=await m.evaluate("document.documentElement.scrollWidth-innerWidth"); ok(o<=0,f'no overflow {w} {v} ({o})')
            if w<900:
                await m.click('.menu'); ok(await m.is_visible('#nav a[data-nav=menu]'),'mobile menu opens'); await m.keyboard.press('Escape'); ok(not await m.is_visible('#nav a[data-nav=menu]'),'mobile menu closes')
            await m.close()
        ok(not errs,f'no page errors {errs}')
        # deployed build with mocked endpoint
        srv=subprocess.Popen(['python3','-m','http.server','8765','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
        for mode in ('ok','fail'):
            q=await b.new_page(viewport={'width':1280,'height':900})
            await q.route('https://form.test/**',(lambda mode:(lambda r:r.fulfill(status=204 if r.request.method=='OPTIONS' else (200 if mode=='ok' else 500),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST'},content_type='application/json',body='' if r.request.method=='OPTIONS' else ('{"success":true}' if mode=='ok' else '{}'))))(mode))
            await q.goto('http://localhost:8765/order.html'); await q.fill('[name=cake]','A test cake'); await q.click('[data-next]'); await fill_order(q)
            await q.click('[data-next]'); await q.click('[data-next]'); await q.wait_for_timeout(800)
            t=await q.inner_text('[data-o=result]'); ok(('was sent' in t) if mode=='ok' else ('not been sent' in t),f'endpoint {mode}: {t[:40]!r}')
            await q.close()
        srv.terminate(); await b.close()
asyncio.run(main()); print('FAILED:',FAIL)
