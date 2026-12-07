import { createCake } from './cake.js'
import { icings, finishes, designs, norm, price, servings, naira, leadDays, allergens, describe, by, sponges, fills, decors, maxTiers, tierSizes, baseSizes, sizes } from './data.js'
import { sliceSvg } from './pages.js'
const CFG = window.SITE
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const el = (tag, attrs = {}, text) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text != null) n.textContent = text; return n }
const store = { get(k, d = {}) { try { return JSON.parse(localStorage.getItem(k)) || d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ } }, del(k) { try { localStorage.removeItem(k) } catch { /* storage unavailable */ } } }
const bus = new EventTarget()
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const pretty = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const earliestOf = (c) => { const d = new Date(); d.setDate(d.getDate() + leadDays(c)); return iso(d) }
let cfg = norm(store.get('hc-cake', {})), book = store.get('hc-book', []), draft = store.get('hc-order'), request = store.get('hc-request', null)
const setCfg = (c) => { cfg = norm(c); store.set('hc-cake', cfg); bus.dispatchEvent(new Event('cake')) }
const asRequest = (thumb) => { const [lo, hi] = price(cfg), e = earliestOf(cfg); request = { id: Date.now(), text: `${describe(cfg)} Estimate ${naira(lo)} to ${naira(hi)}. Earliest date ${pretty(e)}.`, desc: describe(cfg), range: `${naira(lo)} to ${naira(hi)}`, earliest: e, thumb: thumb || '' }; store.set('hc-request', request); bus.dispatchEvent(new Event('request')) }

/* header */
const menu = $('.menu'), nav = $('#nav'), bar = $('header')
const setMenu = (o) => { nav.classList.toggle('open', o); bar.classList.toggle('open', o); document.documentElement.classList.toggle('lock', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu' }
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false) })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus() } })
$$('a', nav).forEach((a, i) => a.style.setProperty('--k', i))
const slide = $('.slide', nav), links = $$('[data-nav]', nav); let firstPlace = true
const place = (a) => {
  if (!slide) return
  if (!a || getComputedStyle(slide).display === 'none') { slide.style.opacity = 0; return }
  if (firstPlace) slide.style.transition = 'none'
  slide.style.width = a.offsetWidth + 'px'; slide.style.transform = `translateX(${a.offsetLeft}px)`; slide.style.opacity = 1
  if (firstPlace) { void slide.offsetWidth; slide.style.transition = ''; firstPlace = false }
}
const rest = () => place(links.find((a) => a.hasAttribute('aria-current')))
links.forEach((a) => { a.addEventListener('pointerenter', () => place(a)); a.addEventListener('focus', () => place(a)); a.addEventListener('blur', rest) })
nav.addEventListener('pointerleave', rest); addEventListener('resize', rest); addEventListener('hashchange', () => requestAnimationFrame(rest)); document.fonts?.ready.then(rest); rest()

/* links that carry a choice into the designer */
document.addEventListener('click', (e) => {
  const d = e.target.closest('[data-design]'); if (d) { const x = designs.find((k) => k.id === d.dataset.design); if (x) setCfg(x.cfg) }
  const c = e.target.closest('[data-carry]'); if (c && heroPick) setCfg({ ...cfg, ...heroPick })
})
let heroPick = null

/* 3D scenes: only draw while visible */
const scenes = new Set()
function mount(canvas, opts, box) {
  const cake = createCake(canvas, opts); if (!cake) return null
  const scene = { cake, on: false, frames: 90, last: 0 }; scenes.add(scene)
  const fit = () => { const r = (box || canvas).getBoundingClientRect(); if (r.width > 0 && r.height > 0) { cake.size(Math.round(r.width), Math.round(r.height)); scene.frames = 60 } }
  new ResizeObserver(fit).observe(box || canvas); fit()
  new IntersectionObserver((es) => { scene.on = es.some((e) => e.isIntersecting) }).observe(box || canvas)
  return scene
}
function loop(now) {
  for (const s of scenes) {
    if (!s.on) continue
    const live = !calm && s.cake.state.auto
    if (!live && s.frames <= 0) continue
    if (live) s.cake.state.angle += Math.min(50, now - (s.last || now)) * 0.00035
    s.last = now; s.frames--; s.cake.draw(now)
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
function drag(stage, scene) {
  let x = null
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x = e.clientX; scene.cake.state.auto = false; stage.setPointerCapture?.(e.pointerId) })
  stage.addEventListener('pointermove', (e) => { if (x == null) return; scene.cake.state.angle -= (e.clientX - x) * 0.012; x = e.clientX; scene.frames = 3 })
  const end = () => { x = null }; stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end)
}

$$('[data-widget=hero]').forEach((w) => {
  const canvas = $('.hero-canvas', w), base = norm({ ...designs[0].cfg, icing: 'strawberry', finish: 'smooth' })
  const scene = mount(canvas, { rain: !calm })
  if (!scene) { const img = el('img', { src: canvas.dataset.fb, alt: 'A three-tier berry cake', class: 'hero-canvas', width: 900, height: 800 }); canvas.replaceWith(img); return }
  scene.cake.set(base); drag(canvas, scene)
  $$('[data-hk]', w).forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', g).forEach((x) => x.setAttribute('aria-pressed', x === b)); heroPick = { ...(heroPick || {}), [g.dataset.hk]: b.dataset.v }; scene.cake.set({ ...base, ...heroPick }); scene.frames = 90; canvas.setAttribute('aria-label', `A cake with ${by(icings, heroPick.icing || 'strawberry').name.toLowerCase()} icing and a ${by(finishes, heroPick.finish || 'smooth').name.toLowerCase()} finish, slowly turning`) }))
})

$$('[data-widget=designer]').forEach((w) => {
  const canvas = $('.cake-canvas', w), stage = $('.stage', w), out = (k) => $(`[data-o=${k}]`, w)
  const scene = mount(canvas, {}, stage)
  if (!scene) { $('.nogl', w).hidden = false; canvas.hidden = true; $('.turn', w).hidden = true } else drag(stage, scene)
  const group = (k) => $(`[data-k=${k}]`, w), guests = out('guests'), msg = out('msg')
  function paint(fromCake = true) {
    const c = cfg, [lo, hi] = price(c)
    for (const k of ['tiers', 'base', 'sponge', 'fill', 'icing', 'finish', 'drip', 'ribbon']) $$('button', group(k)).forEach((b) => { b.setAttribute('aria-pressed', b.dataset.v === String(c[k])); if (k === 'tiers') b.disabled = +b.dataset.v > maxTiers(c.base) })
    $$('button', group('decor')).forEach((b) => b.setAttribute('aria-pressed', c.decor.includes(b.dataset.v)))
    out('dripBox').hidden = c.finish !== 'drip'
    out('spongeNote').textContent = by(sponges, c.sponge).note; out('fillNote').textContent = by(fills, c.fill).note; out('finishNote').textContent = by(finishes, c.finish).note
    out('decorNote').textContent = c.decor.length ? c.decor.map((d) => by(decors, d).name + ': ' + by(decors, d).note).join(' ') : 'No decoration selected.'
    out('price').textContent = `Estimate ${naira(lo)} to ${naira(hi)}`; out('serves').textContent = `Serves about ${servings(c)}. ${tierSizes(c).join(', ')} inch.`
    const e = earliestOf(c); out('earliest').textContent = `${pretty(e)} (${leadDays(c)} days from today)`; out('allergens').textContent = allergens(c).join(', ')
    out('desc').textContent = describe(c); if (document.activeElement !== msg) msg.value = c.msg
    canvas.setAttribute('aria-label', `3D preview: ${describe(c)}`)
    if (scene) { scene.cake.set(c); scene.frames = 90 }
  }
  w.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k] button'); if (!b || b.disabled) return
    const k = b.closest('[data-k]').dataset.k, v = b.dataset.v
    if (k === 'decor') setCfg({ ...cfg, decor: cfg.decor.includes(v) ? cfg.decor.filter((x) => x !== v) : [...cfg.decor, v] })
    else setCfg({ ...cfg, [k]: v })
  })
  $$('[data-turn]', w).forEach((b) => b.addEventListener('click', () => { if (!scene) return; scene.cake.state.auto = false; scene.cake.state.angle += +b.dataset.turn * 0.6; scene.frames = 40 }))
  msg.addEventListener('input', () => setCfg({ ...cfg, msg: msg.value }))
  guests.addEventListener('input', () => {
    const n = +guests.value, fit = out('fit')
    if (!guests.value) { fit.textContent = ''; return }
    if (!(n >= 1 && Number.isInteger(n))) { fit.textContent = 'Enter a whole number of people, like 30.'; return }
    let best = null, max = 0
    for (const base of baseSizes) for (let t = 1; t <= maxTiers(base); t++) { const c = norm({ ...cfg, base, tiers: t }), s = servings(c); max = Math.max(max, s); if (s >= n && (!best || s < best.s || (s === best.s && t < best.t))) best = { base, t, s } }
    if (!best) { fit.textContent = `The largest design serves about ${max}. For ${n} people, order two cakes or tell us in your request.`; return }
    fit.textContent = `For ${n} people we suggest ${best.t === 1 ? '1 tier' : best.t + ' tiers'} with a ${best.base} inch bottom tier, serving about ${best.s}.`
    setCfg({ ...cfg, base: best.base, tiers: best.t })
  })
  out('guests').addEventListener('blur', () => { /* keep the typed number */ })
  $('[data-reset]', w).addEventListener('click', () => { guests.value = ''; out('fit').textContent = ''; setCfg({}) })
  const key = (c) => describe(c)
  function shelf() {
    out('bookEmpty').hidden = book.length > 0
    out('book').replaceChildren(...book.map((b, i) => {
      const li = el('li'), bc = norm(b.cfg), open = el('button', { type: 'button', class: 'btn' }, 'Open'), drop = el('button', { type: 'button', class: 'link' }, 'Remove')
      if (b.thumb) li.append(el('img', { src: b.thumb, alt: `Saved cake ${i + 1}`, width: 180, height: 180 }))
      li.append(el('p', {}, `${bc.tiers === 1 ? '1 tier' : bc.tiers + ' tiers'}, ${by(sponges, bc.sponge).name.toLowerCase()}, ${by(icings, bc.icing).name.toLowerCase()} icing. ${naira(price(bc)[0])} to ${naira(price(bc)[1])}`), open, drop)
      open.onclick = () => { setCfg(b.cfg); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }) }
      drop.onclick = () => { book.splice(i, 1); store.set('hc-book', book); shelf() }; return li
    }))
  }
  $('[data-save]', w).addEventListener('click', () => {
    const note = out('saveNote')
    if (book.some((b) => key(norm(b.cfg)) === key(cfg))) { note.textContent = 'This cake is already in your sketchbook.'; return }
    if (book.length >= 4) { note.textContent = 'The sketchbook holds four cakes. Remove one to save this.'; return }
    book.push({ cfg: { ...cfg }, thumb: scene ? scene.cake.snapshot(360) : '' }); store.set('hc-book', book); shelf(); note.textContent = 'Saved to your sketchbook.'
  })
  $$('[data-request]', w).forEach((a) => a.addEventListener('click', () => asRequest(scene ? scene.cake.snapshot(360) : '')))
  bus.addEventListener('cake', () => paint()); paint(); shelf()
})

$$('[data-widget=slice]').forEach((w) => {
  const pick = { sponge: 'vanilla', fill: 'strawberry', icing: 'vanilla' }
  const paint = () => {
    const sp = by(sponges, pick.sponge), fl = by(fills, pick.fill), ic = by(icings, pick.icing)
    $('[data-o=slice]', w).innerHTML = sliceSvg(sp, fl, ic)
    $('[data-o=sliceText]', w).textContent = `${sp.name} sponge with ${fl.name.toLowerCase()} and ${ic.name.toLowerCase()} buttercream. ${sp.note}`
    $$('[data-sk]', w).forEach((g) => $$('button', g).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === pick[g.dataset.sk])))
  }
  w.addEventListener('click', (e) => { const b = e.target.closest('[data-sk] button'); if (!b) return; pick[b.closest('[data-sk]').dataset.sk] = b.dataset.v; paint() })
  paint()
})

$$('[data-widget=wizard]').forEach((form) => {
  const steps = $$('[data-step]', form), marks = $$('.progress li', form), last = steps.length - 1; let at = 0, sending = false
  const labels = { cake: 'Cake', extras: 'Small bakes', occasion: 'Occasion', date: 'Date needed', time: 'Time of day', fulfil: 'Collection or delivery', address: 'Delivery address', notes: 'Notes', name: 'Name', email: 'Email', phone: 'Phone', contact: 'Preferred contact' }
  const date = form.elements.date, aside = form.closest('.wrap')
  draft = draft && typeof draft === 'object' ? draft : {}
  const minDate = () => { const t = iso(new Date()); return request && request.earliest > t ? request.earliest : t }
  const sync = () => {
    if (request && draft.reqId !== request.id) { draft.cake = request.text; draft.reqId = request.id; store.set('hc-order', draft) }
    for (const k of Object.keys(labels)) { const f = form.elements[k]; if (f && draft[k] != null) f.value = draft[k] }
    date.min = minDate(); $('[data-o=earliest]', form).textContent = request ? `The earliest date for your cake is ${pretty(request.earliest)}.` : ''
    const box = $('[data-o=chosen]', aside); box.replaceChildren()
    if (request) { if (request.thumb) box.append(el('img', { src: request.thumb, alt: 'Your designed cake', width: 180, height: 180 })); box.append(el('p', {}, request.desc), el('p', { class: 'small' }, `Estimate ${request.range}. Earliest date ${pretty(request.earliest)}.`), el('a', { class: 'btn', href: designHref }, 'Change the design')) } else { box.append(el('p', {}, 'Your cake appears here once you have designed one.'), el('a', { class: 'btn', href: designHref }, 'Open the designer')) }
    addr()
  }
  const designHref = CFG.preview ? '#build' : 'build.html'
  const addr = () => { const d = (form.elements.fulfil.value || '').startsWith('Deliver'); $('[data-o=addr]', form).hidden = !d; form.elements.address.required = d }
  const read = () => Object.fromEntries(Object.keys(labels).map((k) => [k, (form.elements[k].value || '').trim()]))
  sync(); bus.addEventListener('request', () => { sync() })
  form.addEventListener('input', () => { Object.assign(draft, read()); store.set('hc-order', draft); $('[data-o=result]', form).textContent = ''; addr() })
  function show(n, focus) {
    at = n; steps.forEach((s, i) => { s.hidden = i !== n }); marks.forEach((m, i) => { m.classList.toggle('done', i < n); i === n ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current') })
    const next = $('[data-next]', form); $('[data-back]', form).hidden = n === 0; next.hidden = false; next.textContent = n === last ? 'Send my request' : n === last - 1 ? 'Review' : 'Continue'
    if (n === last) { const dl = $('.review', steps[last]); dl.textContent = ''; $('[data-o=result]', form).textContent = ''; for (const [k, v] of Object.entries(read())) { if (!v || (k === 'address' && !form.elements.address.required)) continue; const d = el('div'); d.append(el('dt', {}, labels[k]), el('dd', {}, v)); dl.append(d) } }
    if (focus) $('h2', steps[n]).focus()
  }
  function valid(n) {
    $$('.err', steps[n]).forEach((e) => e.remove()); const wrong = []
    $$('input[required],select[required],textarea[required]', steps[n]).forEach((f) => {
      f.removeAttribute('aria-invalid'); if (f.closest('[hidden]')) return
      const empty = f.type === 'checkbox' ? !f.checked : !f.value.trim()
      if (empty) wrong.push([f.closest('label'), f, f.type === 'checkbox' ? 'Tick the box to continue.' : 'This is needed.'])
      else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim())) wrong.push([f.closest('label'), f, 'Enter a full email address, like name@example.com.'])
      else if (f === date && f.value < f.min) wrong.push([f.closest('label'), f, `Choose ${pretty(f.min)} or a later date.`])
    })
    wrong.forEach(([box, f, msg], i) => { const e = el('span', { class: 'err', id: `err-${n}-${i}` }, msg); box.append(e); f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', e.id) })
    wrong[0]?.[1].focus(); return !wrong.length
  }
  const asText = () => `Cake request for ${CFG.name}\n` + Object.entries(read()).filter(([k, v]) => v && (k !== 'address' || form.elements.address.required)).map(([k, v]) => `${labels[k]}: ${v}`).join('\n')
  const notice = (title, text, ...more) => { const box = el('div', { class: 'notice' }); box.append(el('strong', {}, title), el('p', {}, text), ...more); $('[data-o=result]', form).replaceChildren(box) }
  function notSent(why) {
    const acts = el('div', { class: 'acts' }), copy = el('button', { type: 'button', class: 'btn' }, 'Copy my request'), note = el('span', { role: 'status' })
    copy.onclick = async () => { try { await navigator.clipboard.writeText(asText()); note.textContent = 'Copied' } catch { note.textContent = 'Copying is blocked here. Select the text above instead.' } }
    acts.append(copy)
    for (const [ok, href, t] of [[CFG.whatsapp, `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(asText())}`, 'Send by WhatsApp'], [CFG.email, `mailto:${CFG.email}?subject=Cake%20request&body=${encodeURIComponent(asText())}`, 'Send by email']]) if (ok) acts.append(el('a', { class: 'btn', href, target: '_blank', rel: 'noopener' }, t))
    acts.append(note); notice('Your request has not been sent.', why, el('pre', {}, asText()), acts)
  }
  async function send() {
    if (form.elements.company_site.value) return
    if (!CFG.formEndpoint) return notSent('Online delivery is not switched on yet. Copy your request so you do not lose it.')
    sending = true; const btn = $('[data-next]', form); btn.textContent = 'Sending…'; btn.disabled = true
    try {
      const r = await fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...read(), subject: `Cake request from ${read().name}`, ...(CFG.accessKey ? { access_key: CFG.accessKey } : {}) }), signal: AbortSignal.timeout(15000) })
      const body = await r.json().catch(() => ({})); if (!r.ok || body.success === false) throw new Error()
      notice('Your request was sent.', 'The form service accepted it. We will reply using your preferred contact method to confirm the details.'); store.del('hc-order'); store.del('hc-request'); draft = {}; request = null; btn.hidden = true; $('[data-back]', form).hidden = true
    } catch { notSent('The form service did not accept it. Check your connection and try again, or copy your request.'); btn.textContent = 'Try again' } finally { sending = false; btn.disabled = false }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); if (sending) return; if (at < last) { if (valid(at)) show(at + 1, true) } else if ([0, 1, 2].every((n) => { if (valid(n)) return true; show(n); valid(n); return false })) send() })
  $('[data-back]', form).addEventListener('click', () => show(at - 1, true))
  $('[data-clear]', form).addEventListener('click', () => { form.reset(); draft = {}; store.del('hc-order'); request = null; store.del('hc-request'); $$('.err', form).forEach((e) => e.remove()); $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid')); sync(); show(0, true) })
  show(0)
})

/* motion */
const ruler = $('.ruler span')
$$('.rail').forEach((r) => { r.tabIndex = 0; r.setAttribute('role', 'region'); r.setAttribute('aria-label', 'Favourite designs, scroll sideways') })
if (!calm) {
  document.documentElement.classList.add('js')
  const list = $$('.page-head .wrap>*:not(.head-art), .split, .rail, .move, .bakes li, .band>*, .stitch details, .narrow>h2, .two>*, .cols>*, .scard, .hero-text>*, .more, .grid>.dcard, .slice')
  const set = new Set(list), seen = new Map()
  const keep = list.filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true })
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' })
  for (const e of keep) { const n = seen.get(e.parentElement) || 0; seen.set(e.parentElement, n + 1); e.classList.add('rv'); e.style.setProperty('--d', `${Math.min(n, 5) * 80}ms`); io.observe(e) }
}
let tick = false
const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => {
  tick = false; const max = document.documentElement.scrollHeight - innerHeight
  bar.classList.toggle('scrolled', scrollY > 16)
  if (ruler) ruler.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`
  if (calm) return
  $$('[data-par]').forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; const k = r.top + r.height / 2 - innerHeight / 2; e.style.setProperty('--py', `${(k * -0.07).toFixed(1)}px`); e.style.setProperty('--rot', `${(k * 0.02).toFixed(2)}deg`) })
}) }
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('hashchange', () => setTimeout(onScroll, 50)); onScroll()
if (!calm && !matchMedia('(hover:none)').matches) $$('[data-tilt]').forEach((t) => {
  const max = +t.dataset.tilt || 6
  t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; t.style.setProperty('--ry', `${(x * max * 2).toFixed(2)}deg`); t.style.setProperty('--rx', `${(-y * max * 2).toFixed(2)}deg`); t.style.setProperty('--mx', `${(x + 0.5) * 100}%`); t.style.setProperty('--my', `${(y + 0.5) * 100}%`) })
  t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg') })
})

/* single-file preview: plain #name routes */
if (CFG.preview) {
  const views = $$('[data-view]')
  const go = () => { const id = location.hash.slice(1) || 'home', view = views.find((v) => v.dataset.view === id); if (!view) return; views.forEach((v) => { v.hidden = v !== view }); document.title = view.dataset.title; $$('[data-nav]').forEach((a) => a.dataset.nav === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0) }
  addEventListener('hashchange', go); go()
  $('[data-skip]').addEventListener('click', (e) => { e.preventDefault(); $('#content').setAttribute('tabindex', '-1'); $('#content').focus() })
}
