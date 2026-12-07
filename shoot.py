import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,(w,h) in {'d':(1440,900),'m':(390,844)}.items():
            pg = await b.new_page(viewport={'width':w,'height':h})
            errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            await pg.goto('file:///home/claude/dun/preview/index.html')
            for v in ['home','build','menu','order','how']:
                await pg.evaluate(f"location.hash='#{v}'"); await pg.wait_for_timeout(1800)
                await pg.evaluate("document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))")
                await pg.screenshot(path=f'shots/{name}-{v}.png', full_page=(v!='build'))
            print(name, errs)
        await b.close()
asyncio.run(main())
