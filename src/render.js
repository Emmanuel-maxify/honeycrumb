import { createCake } from './cake.js'
import { designs } from './data.js'
window.shot = (id) => {
  const d = designs.find((x) => x.id === id), c = document.createElement('canvas'); document.body.append(c)
  const m = createCake(c, { still: true }); m.size(900, 900); m.set(d.cfg); m.state.angle = 0.55; m.state.pop = 1; m.state.dist = 0
  for (let i = 0; i < 40; i++) m.draw(0)
  const out = c.toDataURL('image/png'); m.renderer.dispose(); m.renderer.forceContextLoss(); c.remove(); return out
}
