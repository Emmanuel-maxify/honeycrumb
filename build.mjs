import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { buildSync } from 'esbuild'
import { firm } from './src/firm.mjs'
if (process.env.TEST_ENDPOINT) firm.formEndpoint = process.env.TEST_ENDPOINT
import { render, chrome, esc, logo } from './src/pages.js'
const js = buildSync({ entryPoints: ['src/app.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022' }).outputFiles[0].text
const fontFiles = []; let fonts = ''
for (const [name, pkg, axis] of [['Fraunces', 'fraunces', 'full'], ['Figtree', 'figtree', 'wght']]) for (const block of readFileSync(`node_modules/@fontsource-variable/${pkg}/${axis}.css`, 'utf8').match(/@font-face\s*{[^}]+}/g)) {
  const f = block.match(/url\(\.\/files\/([^)]+)\)/)[1]; fontFiles.push([pkg, f]); fonts += block.replace(/font-family:[^;]+;/, `font-family:'${name}';`).replace(/url\([^)]+\)/, `url(FONT/${f})`) + '\n'
}
const css = readFileSync('src/style.css', 'utf8')
const data64 = (p, t) => `data:${t};base64,${readFileSync(p).toString('base64')}`
const config = (preview) => `<script>window.SITE=${JSON.stringify({ name: firm.name, email: firm.contactLinks ? firm.email : '', whatsapp: firm.contactLinks ? firm.whatsapp : '', formEndpoint: preview ? '' : firm.formEndpoint, accessKey: preview ? '' : firm.accessKey, preview }).replaceAll('<', '\\u003c')}</script>`
const doc = (head, body) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`

// deployable multi-page site
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/fonts', { recursive: true }); 
for (const [pkg, f] of fontFiles) cpSync(`node_modules/@fontsource-variable/${pkg}/files/${f}`, `dist/fonts/${f}`)
writeFileSync('dist/style.css', fonts.replaceAll('FONT/', 'fonts/') + css); writeFileSync('dist/app.js', js)
const file = (id) => id === 'home' ? 'index.html' : `${id}.html`
const L = (id) => file(id)
const imgDist = (n) => `img/${n}.webp`
const pages = render(L, imgDist), c = chrome(L)
cpSync('img', 'dist/img', { recursive: true })
writeFileSync('dist/favicon.svg', logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ''))
const base = firm.siteUrl.replace(/\/$/, ''), url = (id) => `${base}/${id === 'home' ? '' : file(id)}`
for (const [id, p] of Object.entries(pages)) {
  const ld = base ? `<link rel="canonical" href="${url(id)}">\n<meta property="og:url" content="${url(id)}">\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: `${firm.name} ${firm.descriptor}`, url: base, ...(firm.contactLinks && { email: firm.email, telephone: firm.phone }) })}</script>\n` : ''
  const head = `<title>${esc(p.title)}</title>\n<meta name="description" content="${esc(p.description)}">\n<meta property="og:title" content="${esc(p.title)}">\n<meta property="og:description" content="${esc(p.description)}">\n<meta property="og:type" content="website">\n${ld}<link rel="icon" href="favicon.svg">\n<link rel="stylesheet" href="style.css">`
  const header = c.header.replace(`data-nav="${id}"`, `data-nav="${id}" aria-current="page"`)
  writeFileSync(`dist/${file(id)}`, doc(head, `${header}\n<main id="content">${p.body}</main>\n${c.footer}\n${config(false)}\n<script src="app.js"></script>`))
}
writeFileSync('dist/404.html', doc('<title>Page not found</title><base href="/"><link rel="stylesheet" href="style.css">', `${c.header}<main id="content"><div class="page-head"><div class="wrap"><h1>Page not found</h1><p><a class="btn" href="index.html">Back to the home page</a></p></div></div></main>${c.footer}${config(false)}<script src="app.js"></script>`))
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`)
if (base) writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(pages).map((id) => `<url><loc>${url(id)}</loc></url>`).join('')}</urlset>\n`)

// single-file preview
const H = (id) => `#${id}`
const imgPv = (n) => data64(`img/${n}.webp`, 'image/webp')
const pv = render(H, imgPv), pc = chrome(H)
let inlineFonts = fonts; for (const [pkg, f] of fontFiles) inlineFonts = inlineFonts.replace(`FONT/${f}`, data64(`node_modules/@fontsource-variable/${pkg}/files/${f}`, 'font/woff2'))
const body = `${pc.header}\n<main id="content">${Object.entries(pv).map(([id, p]) => `<div data-view="${id}" data-title="${esc(p.title)}"${id === 'home' ? '' : ' hidden'}>${p.body}</div>`).join('\n')}</main>\n${pc.footer}\n${config(true)}\n<script>${js.replaceAll('</script', '<\\/script')}</script>`
mkdirSync('preview', { recursive: true }); writeFileSync('preview/index.html', doc(`<title>${esc(pv.home.title)}</title>\n<style>${inlineFonts}${css}</style>`, body))
console.log(Object.keys(pages).length, 'pages; preview', (readFileSync('preview/index.html').length / 1024) | 0, 'KB', base ? '' : '(set siteUrl for canonical links and sitemap)')
