// Shared by the pages, the cake model and the designer. Prices are placeholder estimates: replace them with the shop's real prices.
export const sponges = [
  { id: 'vanilla', name: 'Vanilla bean', color: '#f0d48f', factor: 1, note: 'A soft golden crumb flecked with vanilla.' },
  { id: 'chocolate', name: 'Chocolate', color: '#4b2a1b', factor: 1, note: 'Deep cocoa, moist and not too sweet.' },
  { id: 'redvelvet', name: 'Red velvet', color: '#a3202f', factor: 1.1, note: 'Light cocoa and buttermilk tang under a red crumb.' },
  { id: 'lemon', name: 'Lemon', color: '#f4df7a', factor: 1.05, note: 'Bright and zesty, with lemon in the crumb.', },
  { id: 'coconut', name: 'Coconut', color: '#f7efe1', factor: 1.05, note: 'Coconut milk sponge with toasted coconut.', extra: 'coconut' },
  { id: 'carrot', name: 'Carrot and spice', color: '#d28a3a', factor: 1.1, note: 'Warm spice, grated carrot and walnuts.', extra: 'walnuts' },
  { id: 'pineapple', name: 'Pineapple', color: '#f3c845', factor: 1.05, note: 'Tropical, juicy and gently tart.' },
]
export const fills = [
  { id: 'vanilla', name: 'Vanilla buttercream', color: '#fff0c9', note: 'Smooth and classic.' },
  { id: 'strawberry', name: 'Strawberry jam', color: '#e63b5c', note: 'Fruity and bright, with a little cream.' },
  { id: 'ganache', name: 'Chocolate ganache', color: '#2d170f', note: 'Rich and glossy.' },
  { id: 'curd', name: 'Lemon curd', color: '#f7d33f', note: 'Sharp and sunny.' },
  { id: 'cream', name: 'Cream cheese', color: '#fff7e6', note: 'Tangy and light.' },
  { id: 'pineapple', name: 'Pineapple jam', color: '#f0b429', note: 'Sweet with a bit of bite.' },
]
export const icings = [
  { id: 'vanilla', name: 'Vanilla', color: '#fff1d6' }, { id: 'strawberry', name: 'Strawberry', color: '#ffadc0' },
  { id: 'pistachio', name: 'Pistachio', color: '#b9e0a6' }, { id: 'lilac', name: 'Lilac', color: '#d1bff5' },
  { id: 'sky', name: 'Sky', color: '#b4dcf6' }, { id: 'butter', name: 'Butter yellow', color: '#ffdf85' },
  { id: 'coral', name: 'Coral', color: '#ff9a82' }, { id: 'cocoa', name: 'Cocoa', color: '#7a4a35' },
]
export const finishes = [
  { id: 'smooth', name: 'Smooth', note: 'Clean sides with a beaded border.' }, { id: 'ridged', name: 'Ridged', note: 'Textured, combed sides.' },
  { id: 'naked', name: 'Naked', note: 'Sponge layers on show, lightly frosted.' }, { id: 'drip', name: 'Drip', note: 'A glossy pour with drips down the sides.' },
]
export const drips = [{ id: 'chocolate', name: 'Dark chocolate', color: '#2f170e' }, { id: 'caramel', name: 'Caramel', color: '#c9812b' }, { id: 'white', name: 'White chocolate', color: '#fff3d9' }, { id: 'raspberry', name: 'Raspberry', color: '#d6254f' }]
export const ribbons = [{ id: 'strawberry', name: 'Strawberry', bg: '#ef476f', fg: '#ffffff' }, { id: 'cocoa', name: 'Cocoa', bg: '#35190f', fg: '#ffe9b8' }, { id: 'pistachio', name: 'Pistachio', bg: '#a8d5a2', fg: '#233a1f' }, { id: 'butter', name: 'Butter', bg: '#ffd97a', fg: '#4a2a12' }]
export const decors = [
  { id: 'berries', name: 'Fresh berries', price: 6000, note: 'Strawberries, blueberries and raspberries.' },
  { id: 'macarons', name: 'Macarons', price: 8000, note: 'Pastel almond macarons.', extra: 'almonds', lead: 1 },
  { id: 'flowers', name: 'Buttercream flowers', price: 9000, note: 'Piped by hand.', lead: 1 },
  { id: 'sprinkles', name: 'Sprinkles', price: 1500, note: 'A confetti mix.' },
  { id: 'gold', name: 'Gold flakes', price: 4000, note: 'Edible gold leaf.' },
  { id: 'candles', name: 'Candles', price: 1500, note: 'Three candles, supplied.' },
]
export const sizes = [{ d: 4, serves: 6, price: 14000 }, { d: 6, serves: 12, price: 28000 }, { d: 8, serves: 24, price: 45000 }, { d: 10, serves: 38, price: 70000 }, { d: 12, serves: 56, price: 100000 }]
export const baseSizes = [6, 8, 10, 12]
export const by = (list, id) => list.find((x) => x.id === id) || list[0]

export const defaults = { tiers: 2, base: 8, sponge: 'vanilla', fill: 'strawberry', icing: 'strawberry', finish: 'smooth', drip: 'chocolate', decor: ['flowers', 'berries'], msg: '', ribbon: 'cocoa' }
export const maxTiers = (base) => Math.min(3, Math.floor((base - 4) / 2) + 1)
export function norm(c) {
  const o = { ...defaults, ...c }; o.base = baseSizes.includes(+o.base) ? +o.base : 8; o.tiers = Math.max(1, Math.min(maxTiers(o.base), +o.tiers || 1))
  o.decor = [...new Set((o.decor || []).filter((d) => decors.some((x) => x.id === d)))]; o.msg = String(o.msg || '').slice(0, 24)
  for (const [k, list] of [['sponge', sponges], ['fill', fills], ['icing', icings], ['finish', finishes], ['drip', drips], ['ribbon', ribbons]]) if (!list.some((x) => x.id === o[k])) o[k] = defaults[k]
  return o
}
export const tierSizes = (c) => Array.from({ length: c.tiers }, (_, i) => c.base - 2 * i)
export const servings = (c) => tierSizes(c).reduce((s, d) => s + by(sizes.map((x) => ({ ...x, id: x.d })), d).serves, 0)
export function price(c) {
  const sp = by(sponges, c.sponge); let t = tierSizes(c).reduce((s, d) => s + sizes.find((x) => x.d === d).price * sp.factor, 0)
  if (c.finish === 'ridged') t += 2000 * c.tiers; if (c.finish === 'drip') t += 5000; t += 8000 * (c.tiers - 1)
  for (const d of c.decor) t += by(decors, d).price; if (c.msg.trim()) t += 2000
  const r = (x) => Math.round(x / 500) * 500; return [r(t * 0.92), r(t * 1.08)]
}
export const leadDays = (c) => [3, 5, 7][c.tiers - 1] + (c.finish === 'drip' ? 1 : 0) + (c.decor.some((d) => by(decors, d).lead) ? 1 : 0)
export function allergens(c) {
  const a = ['wheat', 'egg', 'milk']; const sp = by(sponges, c.sponge); if (sp.extra) a.push(sp.extra); for (const d of c.decor) { const e = by(decors, d).extra; if (e) a.push(e) } return [...new Set(a)]
}
export const naira = (n) => '₦' + Math.round(n).toLocaleString('en-NG')
export function describe(c) {
  const sz = tierSizes(c).map((d) => `${d} inch`).join(', '), join = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || ''
  const fin = c.finish === 'drip' ? `drip finish in ${by(drips, c.drip).name.toLowerCase()}` : `${c.finish} finish`
  return `${c.tiers === 1 ? '1 tier' : c.tiers + ' tiers'} (${sz}), ${by(sponges, c.sponge).name.toLowerCase()} sponge with ${by(fills, c.fill).name.toLowerCase()}, ${by(icings, c.icing).name.toLowerCase()} buttercream, ${fin}${c.decor.length ? ', decorated with ' + join(c.decor.map((d) => by(decors, d).name.toLowerCase())) : ''}${c.msg.trim() ? `, ribbon message “${c.msg.trim()}”` : ''}. Serves about ${servings(c)}.`
}
export const designs = [
  { id: 'berry-bloom', name: 'Berry bloom', occasion: 'Birthdays and showers', blurb: 'Vanilla sponge in strawberry buttercream, topped with piped flowers and fresh berries.', cfg: { tiers: 2, base: 8, sponge: 'vanilla', fill: 'strawberry', icing: 'strawberry', finish: 'smooth', decor: ['flowers', 'berries'] } },
  { id: 'midnight-drip', name: 'Midnight drip', occasion: 'Anniversaries and parties', blurb: 'Chocolate sponge and ganache, a dark glossy drip, macarons and a dusting of gold.', cfg: { tiers: 2, base: 8, sponge: 'chocolate', fill: 'ganache', icing: 'cocoa', finish: 'drip', drip: 'chocolate', decor: ['macarons', 'gold'] } },
  { id: 'lemon-cloud', name: 'Lemon cloud', occasion: 'Afternoon tea and small gatherings', blurb: 'One tall lemon cake with curd, combed white sides and a crown of berries.', cfg: { tiers: 1, base: 8, sponge: 'lemon', fill: 'curd', icing: 'vanilla', finish: 'ridged', decor: ['berries'] } },
  { id: 'naked-coconut', name: 'Naked coconut', occasion: 'Garden parties', blurb: 'Coconut sponge with pineapple jam, left bare at the sides and finished with flowers and fruit.', cfg: { tiers: 2, base: 8, sponge: 'coconut', fill: 'pineapple', icing: 'vanilla', finish: 'naked', decor: ['flowers', 'berries'] } },
  { id: 'pistachio-party', name: 'Pistachio party', occasion: 'Big celebrations', blurb: 'Three tiers in soft green with confetti sprinkles and candles, for a crowd.', cfg: { tiers: 3, base: 10, sponge: 'vanilla', fill: 'vanilla', icing: 'pistachio', finish: 'smooth', decor: ['sprinkles', 'candles'] } },
  { id: 'velvet-vow', name: 'Velvet vow', occasion: 'Engagements and weddings', blurb: 'Red velvet with cream cheese, white icing, a few piped flowers and a ribbon for your words.', cfg: { tiers: 2, base: 8, sponge: 'redvelvet', fill: 'cream', icing: 'vanilla', finish: 'smooth', decor: ['flowers'], msg: 'Forever', ribbon: 'strawberry' } },
]
