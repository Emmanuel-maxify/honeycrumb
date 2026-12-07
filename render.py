import base64, io, json, pathlib, re, subprocess
from PIL import Image
from playwright.sync_api import sync_playwright
subprocess.run('npx --no-install esbuild src/render.js --bundle --format=iife --outfile=.render.js --log-level=warning', shell=True, check=True)
ids = re.findall(r"id: '([a-z-]+)', name", open('src/data.js').read().split('export const designs')[1])
pathlib.Path('img').mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page()
    pg.on('pageerror', lambda e: print('ERR', e))
    pg.set_content('<!doctype html><body></body>'); pg.add_script_tag(content=pathlib.Path('.render.js').read_text())
    for i in ids:
        data = pg.evaluate('(i) => shot(i)', i)
        im = Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA'); bb = im.getbbox(); 
        if bb: pad = 20; im = im.crop((max(0, bb[0]-pad), max(0, bb[1]-pad), min(im.width, bb[2]+pad), min(im.height, bb[3]+pad)))
        im.save(f'img/{i}.webp', quality=86, method=6); print(i, im.size)
    b.close()
