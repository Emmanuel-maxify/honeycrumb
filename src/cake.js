import * as THREE from 'three'
import { by, sponges, fills, icings, drips, ribbons, norm, tierSizes } from './data.js'

const CM = 2.54, LAYER = 2.8, FILL = 0.6, TIER_H = LAYER * 3 + FILL * 2, SHELL = 0.55
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const mats = new Map()
const mat = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o })); return mats.get(k) }
let crumb
const crumbTex = () => {
  if (crumb) return crumb; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); const r = rng(7)
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; x.beginPath(); x.arc(r() * 128, r() * 128, 0.6 + r() * 1.6, 0, 7); x.fill() }
  crumb = new THREE.CanvasTexture(c); crumb.wrapS = crumb.wrapT = THREE.RepeatWrapping; crumb.repeat.set(4, 1); crumb.colorSpace = THREE.SRGBColorSpace; return crumb
}
const shellGeo = (R, h, ridged) => {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(R, 0), new THREE.Vector2(R, h - 0.8)]
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(R - 0.8 + Math.cos(a) * 0.8, h - 0.8 + Math.sin(a) * 0.8)) } pts.push(new THREE.Vector2(0, h))
  const g = new THREE.LatheGeometry(pts, ridged ? 120 : 72)
  if (ridged) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr > R * 0.6 && p.getY(i) < h - 0.7) { const f = 1 + 0.035 * Math.sin(Math.atan2(z, x) * 36); p.setX(i, x * f); p.setZ(i, z * f) } } g.computeVertexNormals() }
  return g
}
const geos = {}
const G = (k, f) => geos[k] ||= f()

export function createCake(canvas, { still = false, rain = false } = {}) {
  let renderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still }) } catch { return null }
  renderer.setPixelRatio(still ? 1 : Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 600), world = new THREE.Group(), cake = new THREE.Group(); scene.add(world); world.add(cake)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf2d3c4, 1.15))
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1); key.position.set(-40, 80, 55); scene.add(key)
  const fillL = new THREE.DirectionalLight(0xcfe4ff, 0.7); fillL.position.set(60, 30, 40); scene.add(fillL)
  const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(0, 40, -70); scene.add(rim)
  // stand
  const stand = new THREE.Group(); world.add(stand)
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 72), mat('#ffffff', { roughness: 0.3 })); plate.position.y = -0.6; stand.add(plate)
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(1, 0.22, 10, 72), mat('#e8b830', { metalness: 0.85, roughness: 0.28 })); rimM.rotation.x = Math.PI / 2; rimM.position.y = -0.2; stand.add(rimM)
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 9, 32), mat('#ffffff', { roughness: 0.3 })); stem.position.y = -5.7; stand.add(stem)
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(8, 8.8, 1.1, 56), mat('#ffffff', { roughness: 0.3 })); foot.position.y = -10.6; stand.add(foot)
  const sh = document.createElement('canvas'); sh.width = sh.height = 128; const sx = sh.getContext('2d'), gr = sx.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(60,30,40,.38)'); gr.addColorStop(1, 'rgba(60,30,40,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -11.2; world.add(shadow)

  const state = { angle: 0.5, dist: 120, auto: !still, pop: 1, lift: 0 }
  let cfg = norm({}), total = 20, extra = 2, baseR = 10, flames = [], rainMesh = null, rainData = null, W = 800, Ht = 600, shift = 0

  function clear() { cake.traverse((o) => { if (o.isInstancedMesh) o.dispose() }); while (cake.children.length) cake.remove(cake.children[0]) }
  function ribbonTex(c, w, h) {
    const rb = by(ribbons, c.ribbon), cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const x = cv.getContext('2d')
    x.fillStyle = rb.bg; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = rb.fg; x.globalAlpha = 0.5; x.fillRect(0, 10, cv.width, 4); x.fillRect(0, cv.height - 14, cv.width, 4); x.globalAlpha = 1
    const msg = c.msg.trim(); let size = cv.height * 0.58; const fam = '"Fraunces", Georgia, serif'; x.font = `600 ${size}px ${fam}`; while (x.measureText(msg).width > cv.width * 0.86 && size > 20) { size -= 4; x.font = `600 ${size}px ${fam}` }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(msg, cv.width / 2, cv.height / 2 + size * 0.04); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
  }
  function build() {
    clear(); flames = []; const c = cfg, sizesIn = tierSizes(c), sp = by(sponges, c.sponge), fl = by(fills, c.fill), ic = by(icings, c.icing), dr = by(drips, c.drip), rnd = rng(11)
    const naked = c.finish === 'naked', drip = c.finish === 'drip', ridged = c.finish === 'ridged'; let y = 0; const surfaces = []; const radii = sizesIn.map((d) => (d * CM) / 2); baseR = radii[0] + SHELL
    sizesIn.forEach((d, k) => {
      const r = radii[k], R = r + SHELL, Ht2 = TIER_H + 0.5, g = new THREE.Group(); g.position.y = y; cake.add(g)
      if (naked) {
        for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(G('cyl' + r, () => new THREE.CylinderGeometry(r, r, LAYER, 64)), mat(sp.color, { roughness: 0.95, map: crumbTex() })); m.geometry = new THREE.CylinderGeometry(r, r, LAYER, 64); m.position.y = i * (LAYER + FILL) + LAYER / 2; g.add(m)
          if (i < 2) { const f = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.22, r + 0.22, FILL + 0.1, 64), mat(fl.color, { roughness: 0.4 })); f.position.y = i * (LAYER + FILL) + LAYER + FILL / 2; g.add(f) } }
        const cap = new THREE.Mesh(shellGeo(r + 0.1, 0.9, false), mat(ic.color)); cap.position.y = TIER_H - 0.4; g.add(cap)
      } else {
        const s = new THREE.Mesh(shellGeo(R, Ht2, ridged), mat(ic.color, { roughness: 0.62 })); g.add(s)
        if (!drip) { const n = Math.floor((2 * Math.PI * R) / 1.25), inst = new THREE.InstancedMesh(G('bead', () => new THREE.SphereGeometry(0.62, 12, 8)), mat(ic.color, { roughness: 0.55 }), n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; m4.makeTranslation(Math.cos(a) * (R + 0.1), 0.42, Math.sin(a) * (R + 0.1)); inst.setMatrixAt(i, m4) } g.add(inst) }
      }
      const topY = naked ? TIER_H + 0.5 : Ht2; let poolH = 0
      if (drip) {
        poolH = 0.45; const pool = new THREE.Mesh(shellGeo(R + 0.18, poolH, false), mat(dr.color, { roughness: 0.18 })); pool.position.y = Ht2 - 0.05; g.add(pool)
        const n = Math.round((2 * Math.PI * R) / 3.1), r2 = rng(40 + k)
        for (let i = 0; i < n; i++) { const a = ((i + r2() * 0.5) / n) * Math.PI * 2, L = r2() < 0.32 ? 1 + r2() * 1.2 : 2.2 + r2() * 5.2, w = 0.5 + r2() * 0.3
          const d1 = new THREE.Mesh(new THREE.CylinderGeometry(w, w, L, 12), mat(dr.color, { roughness: 0.18 })), d2 = new THREE.Mesh(new THREE.SphereGeometry(w, 12, 10), mat(dr.color, { roughness: 0.18 }))
          const rr = R + 0.08; d1.position.set(Math.cos(a) * rr, Ht2 - 0.05 - L / 2, Math.sin(a) * rr); d2.position.set(Math.cos(a) * rr, Ht2 - 0.05 - L, Math.sin(a) * rr); g.add(d1, d2) }
      }
      const upper = sizesIn[k + 1] ? radii[k + 1] + SHELL : 0
      surfaces.push({ y: y + topY + poolH - (drip ? 0.05 : 0) + (naked ? 0 : 0), rIn: upper ? upper + 0.9 : 0, rOut: R - 1.0, k, top: !upper })
      y += topY + poolH - (naked ? 0.1 : 0.1)
    })
    total = y + 0.5
    const spots = (s, n, seed) => { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rad = Math.sqrt(s.rIn * s.rIn + r() * (s.rOut * s.rOut - s.rIn * s.rIn)); out.push([Math.cos(a) * rad, s.y, Math.sin(a) * rad, r()]) } return out }
    const area = (s) => Math.PI * (s.rOut * s.rOut - s.rIn * s.rIn), usable = surfaces.filter((s) => s.rOut - s.rIn > 1.6)
    const has = (id) => c.decor.includes(id), add = (o) => cake.add(o)
    if (has('berries')) usable.forEach((s, si) => { const n = Math.max(2, Math.min(14, Math.round(area(s) * 0.05))); spots(s, n, 100 + si).forEach(([x, yy, z, q], i) => {
      const t = q < 0.45 ? 0 : q < 0.8 ? 1 : 2, g = new THREE.Group(); g.position.set(x, yy, z)
      if (t === 0) { const b = new THREE.Mesh(G('straw', () => new THREE.SphereGeometry(1.05, 14, 12)), mat('#e0223f', { roughness: 0.35 })); b.scale.set(1, 1.2, 1); b.position.y = 1.1; const lf = new THREE.Mesh(G('leaf', () => new THREE.ConeGeometry(0.75, 0.5, 6)), mat('#3f9a4a')); lf.position.y = 2.25; lf.rotation.x = Math.PI; g.add(b, lf) }
      else if (t === 1) { const b = new THREE.Mesh(G('blue', () => new THREE.SphereGeometry(0.62, 12, 10)), mat('#2c3a8a', { roughness: 0.4 })); b.position.y = 0.6; g.add(b) }
      else { const b = new THREE.Mesh(G('rasp', () => new THREE.IcosahedronGeometry(0.8, 1)), mat('#c81e55', { roughness: 0.45, flatShading: true })); b.position.y = 0.75; g.add(b) } add(g) }) })
    if (has('macarons')) usable.forEach((s, si) => { const n = Math.max(2, Math.min(9, Math.round(area(s) * 0.03))), cols = ['#ffb3c8', '#bfe6c4', '#d9c6f7', '#ffe08a', '#a9dcf5']; spots(s, n, 200 + si).forEach(([x, yy, z, q], i) => {
      const g = new THREE.Group(), col = cols[Math.floor(q * 5) % 5], top = new THREE.Mesh(G('mac', () => new THREE.SphereGeometry(1.7, 20, 12)), mat(col, { roughness: 0.6 })), bot = top.clone(); top.scale.y = 0.42; bot.scale.y = 0.42; top.position.y = 0.62; bot.position.y = -0.62; bot.rotation.x = Math.PI
      const cr = new THREE.Mesh(G('mcr', () => new THREE.CylinderGeometry(1.6, 1.6, 0.8, 20)), mat('#fff5e0')); g.add(top, bot, cr); g.rotation.z = Math.PI / 2 + (q - 0.5) * 0.5; g.rotation.y = q * 6; g.position.set(x, yy + 1.75, z); add(g) }) })
    if (has('flowers')) usable.forEach((s, si) => { const n = Math.max(1, Math.min(7, Math.round(area(s) * 0.022))), cols = ['#ff9fb8', '#fff7ee', '#ffd66b', '#d7c3ff']; spots(s, n, 300 + si).forEach(([x, yy, z, q]) => {
      const g = new THREE.Group(), col = cols[Math.floor(q * 4) % 4], sc = 0.9 + q * 0.6; for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(G('petal', () => new THREE.SphereGeometry(0.95, 12, 8)), mat(col, { roughness: 0.5 })); p.scale.set(1, 0.4, 1.3); const a = (i / 6) * Math.PI * 2; p.position.set(Math.cos(a) * 1.05, 0.5, Math.sin(a) * 1.05); p.rotation.y = -a; g.add(p) }
      const ce = new THREE.Mesh(G('fc', () => new THREE.SphereGeometry(0.55, 10, 8)), mat('#ffc83d')); ce.position.y = 0.8; g.add(ce); const lf = new THREE.Mesh(G('lf2', () => new THREE.SphereGeometry(0.7, 10, 8)), mat('#6fb866')); lf.scale.set(1.6, 0.25, 0.8); lf.position.set(1.9, 0.25, 0.3); g.add(lf); g.scale.setScalar(sc); g.rotation.set((q - 0.5) * 0.3, q * 9, 0); g.position.set(x, yy, z); add(g) }) })
    if (has('sprinkles')) { const cols = ['#ff5d73', '#ffd23f', '#3bb273', '#4d7cfe', '#ffffff', '#b57bff'].map((x) => new THREE.Color(x)); let total2 = 0; const list = []; usable.forEach((s, si) => { const n = Math.round(area(s) * 1.1); spots(s, n, 400 + si).forEach((p) => list.push(p)) }); total2 = list.length
      const inst = new THREE.InstancedMesh(G('spr', () => new THREE.CapsuleGeometry(0.1, 0.6, 3, 6)), new THREE.MeshStandardMaterial({ roughness: 0.5 }), total2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), rr = rng(5)
      list.forEach(([x, yy, z, rv], i) => { e.set(Math.PI / 2, 0, 0); q.setFromEuler(e); const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rv * 6.28); q.premultiply(q2); m4.compose(new THREE.Vector3(x, yy + 0.12, z), q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, m4); inst.setColorAt(i, cols[Math.floor(rr() * cols.length)]) }); add(inst) }
    if (has('gold')) { const list = []; const rr = rng(9); usable.forEach((s, si) => spots(s, Math.round(area(s) * 0.25), 500 + si).forEach((p) => list.push({ top: true, p })))
      sizesIn.forEach((d, k) => { const R = radii[k] + SHELL, y0 = surfaces[k].y - TIER_H - 0.5 + (k ? 0 : 0); for (let i = 0; i < 14; i++) { const a = rr() * Math.PI * 2; list.push({ top: false, a, R, y: y0 + 1 + rr() * (TIER_H - 2), rv: rr() }) } })
      const inst = new THREE.InstancedMesh(G('flk', () => new THREE.BoxGeometry(0.06, 0.8, 0.6)), mat('#e8b830', { metalness: 0.9, roughness: 0.22 }), list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
      list.forEach((it, i) => { if (it.top) { const [x, yy, z, rv] = it.p; e.set(Math.PI / 2 + (rv - 0.5) * 0.3, rv * 6, 0.2); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, yy + 0.08, z), q, new THREE.Vector3(1, 1, 1)) } else { e.set((it.rv - 0.5) * 0.9, -it.a, (it.rv - 0.5) * 0.8); q.setFromEuler(e); m4.compose(new THREE.Vector3(Math.cos(it.a) * (it.R + 0.1), it.y, Math.sin(it.a) * (it.R + 0.1)), q, new THREE.Vector3(1, 1, 1)) } inst.setMatrixAt(i, m4) }); add(inst) }
    if (has('candles')) { const s = surfaces.at(-1), cols = ['#ffd1dc', '#c9e8ff', '#fff2a8']; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), x = (i - 1) * Math.min(2.6, s.rOut / 2); g.position.set(x, s.y, i === 1 ? -0.8 : 0.4)
      const body = new THREE.Mesh(G('cdl', () => new THREE.CylinderGeometry(0.36, 0.36, 5.4, 14)), mat(cols[i], { roughness: 0.6 })); body.position.y = 2.7; const fm = new THREE.Mesh(G('fl', () => new THREE.SphereGeometry(0.42, 10, 10)), new THREE.MeshBasicMaterial({ color: '#ffb23d' })); fm.scale.set(0.7, 1.5, 0.7); fm.position.y = 6.2; const f2 = new THREE.Mesh(G('fl2', () => new THREE.SphereGeometry(0.22, 8, 8)), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); f2.scale.set(0.7, 1.4, 0.7); f2.position.y = 6.05; g.add(body, fm, f2); flames.push(fm, f2); add(g) } }
    if (c.msg.trim()) { const R = radii[0] + SHELL + 0.12, w = Math.min(26, R * 2.0), h = 3.4, len = w / R, m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 64, 1, true, -len / 2, len), new THREE.MeshStandardMaterial({ map: ribbonTex(c, w, h), roughness: 0.5, side: THREE.DoubleSide })); m.position.y = 5.6; add(m) }
    const rr = Math.max(radii[0] + 4.2, 11); extra = has('candles') ? 9 : (has('flowers') || has('berries') || has('macarons')) ? 4.5 : 1.5; plate.scale.set(rr, 1, rr); rimM.scale.set(rr, rr, 1); shadow.scale.set(rr * 3.1, rr * 3.1, 1)
    state.pop = 0.94
  }
  function frame() { const fov = (cam.fov * Math.PI) / 180, asp = W / Ht, hNeed = (total + extra + 13) * 1.1, wNeed = (baseR * 2 + 20) * 1.1; const dh = hNeed / 2 / Math.tan(fov / 2), dw = wNeed / 2 / (Math.tan(fov / 2) * asp); return Math.max(dh, dw, 60) }
  if (rain) {
    const n = 130; rainData = Array.from({ length: n }, (_, i) => { const r = rng(i * 7 + 3); return { x: (r() - 0.5) * 150, y: r() * 110 - 30, z: (r() - 0.5) * 50 - 8, s: 4 + r() * 7, rx: r() * 6, ry: r() * 6, v: 0.2 + r() * 0.5 } })
    const cols = ['#ff7a90', '#ffd23f', '#6fcf97', '#6f8cff', '#ffffff', '#b57bff'].map((x) => new THREE.Color(x)); rainMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.45, 2.2, 3, 6), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n); rainData.forEach((d, i) => rainMesh.setColorAt(i, cols[i % cols.length])); scene.add(rainMesh)
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vv = new THREE.Vector3(), ss = new THREE.Vector3()
  function draw(now = 0) {
    const t = now / 1000; state.pop += (1 - state.pop) * 0.14; cake.scale.setScalar(state.pop); const want = frame(); state.dist += (want - state.dist) * 0.12
    const el = 0.3, a = state.angle; cam.position.set(Math.sin(a) * Math.cos(el) * state.dist, (total + extra) * 0.42 + Math.sin(el) * state.dist * 0.5 + 1, Math.cos(a) * Math.cos(el) * state.dist); cam.lookAt(0, (total + extra) * 0.42 - 3, 0)
    flames.forEach((f, i) => { f.scale.y = 1.4 + Math.sin(t * 9 + i * 2) * 0.18; f.scale.x = f.scale.z = 0.65 + Math.sin(t * 7 + i) * 0.06 })
    if (rainMesh) rainData.forEach((d, i) => { const yy = ((d.y - t * 5 * d.v * 3 + 40) % 110 + 110) % 110 - 40; ee.set(d.rx + t * d.v, d.ry + t * d.v * 0.6, 0); qq.setFromEuler(ee); vv.set(d.x, yy, d.z); ss.setScalar(d.s / 8); m4.compose(vv, qq, ss); rainMesh.setMatrixAt(i, m4); rainMesh.instanceMatrix.needsUpdate = true })
    renderer.render(scene, cam)
  }
  function size(w, h, sh = 0) { W = w; Ht = h; shift = sh; renderer.setSize(w, h, false); cam.aspect = w / h; if (sh) cam.setViewOffset(w, h, -w * sh, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix() }
  function set(c) { cfg = norm(c); build() }
  function snapshot(px = 420) { draw(0); const o = document.createElement('canvas'); o.width = o.height = px; const x = o.getContext('2d'), s = Math.min(canvas.width, canvas.height); x.drawImage(canvas, (canvas.width - s) / 2, (canvas.height - s) / 2, s, s, 0, 0, px, px); return o.toDataURL('image/webp', 0.8) }
  set({}); state.dist = frame()
  return { state, set, draw, size, snapshot, renderer, get total() { return total }, setRainStatic() { } }
}
