import { chatter, moreProjects, moreWebsites, projects } from '../content.js'

// Turns scrolling into a journey: a list of moves, each using some pixels of scroll.

const PX = { walk: 44, jump: 70, ride: 34, lift: 55 }
const STOP_PX = 560
const byId = Object.fromEntries(projects.map((p) => [p.id, p]))

const moves = []
const lines = []
export const stops = []
export const platforms = []

let s = 6
let y = 0
let px = 0

function move(type, toS, toY, length, extra) {
  moves.push({ type, s0: s, s1: toS, y0: y, y1: toY, from: px, to: px + length, ...extra })
  s = toS
  y = toY
  px += length
}
const walk = (to) => move('walk', to, y, (to - s) * PX.walk)
const jump = (to, toY, height = 1.1) => move('jump', to, toY, (to - s) * PX.jump, { height })
function stop(id, label, say, { pixels = STOP_PX, button = 'See the project' } = {}) {
  const from = px
  lines.push({ from: from - 130, to: from + pixels + 60, text: say, stop: id, button })
  move('stop', s + 1, y, pixels, { id })
  if (label) stops.push({ id, label, px: from + pixels * 0.4 })
}
function say(text, length, delay = 0) {
  lines.push({ from: px + delay, to: px + delay + length, text })
}

// 1. The field
stops.push({ id: 'start', label: 'Start', px: 0 })
lines.push({ from: -1, to: 420, text: chatter.start })
say(chatter.walk, 480, 520)
walk(39)

// 2. CodeGame: night city, jumping between platforms
say(chatter.jump, 420, -120)
const hop = (to, height, length) => {
  jump(to, height)
  platforms.push([s - 0.7, s + length + 0.7, height])
  walk(s + length)
}
hop(42.4, 1.4, 4)
hop(50, 2.8, 4)
hop(57.6, 4.2, 4.5)
stop('codegame', byId.codegame.title, byId.codegame.say)
walk(s + 6)
platforms[platforms.length - 1][1] = s + 0.7
hop(s + 3.4, 2.8, 3.6)
hop(s + 3.4, 1.4, 3.6)
jump(s + 3.4, 0)
walk(101)

// 3. Round the corner to the freight yard, then a ride on the truck
say(chatter.corner, 480)
walk(130)
stop('redbrick', byId.redbrick.title, byId.redbrick.say)
walk(138.4)
export const SEAT = 2.05
export const rideFrom = 141.6
say(chatter.ride, 700, 60)
jump(rideFrom, SEAT, 1.3)
export const rideTo = 186
move('ride', rideTo, SEAT, (rideTo - s) * PX.ride)
jump(s + 3.4, 0, 0.9)

// 4. The high street: one shop for every extra project
export const SHOP_WIDTH = 17
export const highStreet = s + 2
export const shops = moreProjects.map((project, i) => {
  const at = highStreet + 4 + i * SHOP_WIDTH
  walk(at)
  stop(project.id, project.title, project.say)
  return { project, s: at }
})

// 5. First Shift: past the sign, into the lift, up to the roof
export const offices = highStreet + moreProjects.length * SHOP_WIDTH
walk(offices + 5)
stop('firstshift', byId.firstshift.title, byId.firstshift.say)
walk(offices + 14.5)
export const liftAt = s
export const ROOF = 18
say(chatter.lift, 700, 60)
move('lift', s, ROOF, ROOF * PX.lift)
say(chatter.roof, 700, 200)
walk(liftAt + 23)
export const skillsEnd = s

// 6. The rooftop gallery: one screen for every other website
export const screens = []
if (moreWebsites.length) {
  say(chatter.websites, 330)
  walk(s + 9)
  moreWebsites.forEach((site, i) => {
    if (i) walk(s + 7)
    if (!i) stops.push({ id: 'websites', label: 'More websites', px: px + 110 })
    screens.push({ site, s })
    stop(site.id, null, site.say, { pixels: 280, button: 'See the website' })
  })
  walk(s + 11)
}
export const endAt = s
lines.push({ from: px - 130, to: Infinity, text: chatter.end, stop: 'contact', button: 'Skills and contact' })
stops.push({ id: 'contact', label: 'Say hello', px: px + 300 })
move('stop', s + 0.6, y, 300, { id: 'contact' })

export const total = px
export const length = s

export function sample(at, out) {
  const p = Math.min(Math.max(at, 0), total)
  let m = moves[0]
  for (const n of moves) {
    if (p >= n.from) m = n
    else break
  }
  const k = Math.min((p - m.from) / (m.to - m.from), 1)
  out.type = m.type
  out.k = k
  out.id = m.id
  out.s = m.s0 + (m.s1 - m.s0) * k
  out.y = m.y0 + (m.y1 - m.y0) * k
  if (m.type === 'jump') out.y += 4 * m.height * k * (1 - k)
  if (m.type === 'lift') out.y = m.y0 + (m.y1 - m.y0) * (k * k * (3 - 2 * k))
  return out
}

/** Which speech bubble belongs to this point of the scroll (-1 for none). */
export function lineAt(p) {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (p >= lines[i].from && p <= lines[i].to) return i
  }
  return -1
}
export const getLine = (i) => lines[i]

export function stopAt(p) {
  let best = 0
  stops.forEach((q, i) => {
    if (p >= q.px - 420) best = i
  })
  return best
}
