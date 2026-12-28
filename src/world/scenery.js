import * as THREE from 'three'
import { name, projects, skills } from '../content.js'
import { Kit, font, textGeometry } from './kit.js'
import { corners, cornerLength, pin, place, spread } from './path.js'
import {
  ROOF, SEAT, SHOP_WIDTH, endAt, highStreet, length, liftAt, offices,
  platforms, screens, skillsEnd, rideFrom, rideTo, shops,
} from './track.js'

// Same world on every visit.
let seed = 7
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const between = (a, b) => a + rnd() * (b - a)
const pick = (list) => list[Math.floor(rnd() * list.length)]

const c1 = corners[0]
const c1End = c1 + cornerLength
const c2 = corners[1]
const c2End = c2 + cornerLength
const byId = Object.fromEntries(projects.map((p) => [p.id, p]))

/** Walk along the route at depth z, calling back with evenly spaced spots. */
function row(from, to, z, gap, fn) {
  let s = from
  while (s < to) {
    const g = (typeof gap === 'function' ? gap() : gap) * spread(s, z)
    pin(s + g / 2)
    fn(s + g / 2, g)
    pin(null)
    s += g
  }
}

function tree(k, s, y, z, h, leaf, trunk = '#5b4335') {
  k.cyl(s, y, z, 0.1 * h * 0.5, h * 0.5, trunk, { seg: 6 })
  k.ball(s, y + h * 0.68, z, h * 0.32, leaf, { vary: 0.08 })
  k.ball(s + h * 0.2, y + h * 0.52, z + 0.1, h * 0.2, leaf, { vary: 0.08 })
}
function pine(k, s, y, z, h, leaf) {
  k.cyl(s, y, z, 0.07 * h * 0.5, h * 0.25, '#4a3a3a', { seg: 5 })
  for (let i = 0; i < 3; i++) {
    k.cyl(s, y + h * (0.16 + i * 0.25), z, h * (0.25 - i * 0.055), h * 0.36, leaf, { top: 0, seg: 7, vary: 0.05 })
  }
}

/** Big standing letters on two posts. Clicking them opens the project. */
function sign(world, { lines, s, y, z = -3, color, side, post, board, glow, id, picture, lift = 1.5 }) {
  const width = 5.7
  const geometries = lines.map((l) => textGeometry(l, 1, 0.3))
  const widest = Math.max(...geometries.map((g) => g.boundingBox.max.x))
  const size = Math.min(width / widest, 1.15)
  const step = size * 1.28
  const group = new THREE.Group()
  const face = glow
    ? new THREE.MeshBasicMaterial({ color })
    : new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.3 })
  const edge = new THREE.MeshLambertMaterial({ color: side })
  geometries.forEach((g, i) => {
    const mesh = new THREE.Mesh(g, [face, edge])
    mesh.scale.setScalar(size)
    mesh.position.y = lift + (lines.length - 1 - i) * step
    mesh.castShadow = true
    group.add(mesh)
  })
  const w = widest * size
  const h = lines.length * step
  const k = new Kit({ local: true })
  if (board) {
    k.box(w / 2, lift - 0.42, -0.14, w + 0.9, h + 0.62, 0.2, post)
    k.box(w / 2, lift - 0.3, -0.08, w + 0.66, h + 0.38, 0.12, board)
  } else k.box(w / 2, lift - 0.24, 0.1, w + 0.3, 0.16, 0.5, post)
  const legZ = board ? -0.14 : 0.1
  k.box(0.5, 0, legZ, 0.16, lift - 0.24, 0.16, post)
  k.box(w - 0.5, 0, legZ, 0.16, lift - 0.24, 0.16, post)
  group.add(k.build())
  // A big screen on top, showing the real website
  let tall = h + lift
  if (picture) {
    const sw = 6
    const sh = sw / 2
    const base = lift + h + 0.42
    const surround = new Kit({ local: true })
    surround.box(w / 2, base - 0.12, -0.16, sw + 0.24, sh + 0.24, 0.2, post)
    group.add(surround.build())
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ color: '#0c2433', fog: false }))
    screen.position.set(w / 2, base + sh / 2, -0.04)
    group.add(screen)
    new THREE.TextureLoader(world.manager).load(picture, (map) => {
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      // Fill a 2:1 screen without stretching: keep the top of tall pictures, the middle of wide ones
      const shape = map.image.width / map.image.height / 2
      map.repeat.set(Math.min(1, 1 / shape), Math.min(1, shape))
      map.offset.set((1 - map.repeat.x) / 2, 1 - map.repeat.y)
      screen.material.map = map
      screen.material.color.set('#ffffff')
      screen.material.needsUpdate = true
      world.renderer.initTexture(map)
    })
    tall = base + sh
  }
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.6, tall, 1),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  )
  hit.position.set(w / 2, tall / 2, 0)
  hit.userData.open = id
  group.add(hit)
  world.clickable.push(hit)
  world.put(group, s, y, z)
  return group
}

/* 1. The field, at dusk ------------------------------------------------- */

function field(world) {
  const k = new Kit()
  for (const [z, h, color, gap] of [
    [-62, 13, '#6f6f94', 26], [-42, 8, '#5b6480', 19], [-27, 4.4, '#4c5c62', 14],
  ]) {
    row(-50, 34, z, gap, (s) => k.ball(s + between(-4, 4), -h * 0.35, z, between(0.9, 1.3) * gap * 0.62, color, { squash: h / gap }))
  }
  row(-34, 36, -14, 3.6, (s) => rnd() > 0.35 && pine(k, s + between(-1, 1), 0, -14 + between(-4, 3), between(2.6, 5.4), pick(['#3b5a52', '#436557', '#35504f'])))
  row(-30, 37, -8.5, 2, (s, g) => {
    k.box(s, 0, -8.5, 0.14, 1, 0.14, '#7a5b49')
    k.box(s + g / 2, 0.4, -8.5, g, 0.1, 0.06, '#8c6a54')
    k.box(s + g / 2, 0.74, -8.5, g, 0.1, 0.06, '#8c6a54')
  })
  // grass between you and the path
  row(-26, 38, 5, 0.9, (s) => {
    const z = between(3.4, 6.4)
    for (let i = 0; i < 3; i++) k.cyl(s + between(-0.3, 0.3), 0, z, 0.07, between(0.25, 0.6), pick(['#66754f', '#75804f', '#53684b']), { top: 0, seg: 4, rz: between(-0.3, 0.3) })
  })
  row(-26, 36, -5, 2.6, (s) => rnd() > 0.45 && k.ball(s, 0, between(-7, -4.6), between(0.14, 0.4), '#8b8593', { squash: 0.7, vary: 0.1 }))
  // a signpost: this way
  k.box(23.4, 0, -2.4, 0.16, 2.3, 0.16, '#6b4c3b')
  k.box(23.9, 1.55, -2.28, 2, 0.6, 0.12, '#f1d9b5')
  k.box(24.9, 1.63, -2.28, 0.43, 0.43, 0.12, '#f1d9b5', { rz: Math.PI / 4 })
  k.text('projects', 23.05, 1.74, -2.22, 0.27, '#3a2a25', { depth: 0.03 })
  world.scene.add(k.build())
  world.scene.add(heroLetters(world))
}

function heroLetters(world) {
  const group = new THREE.Group()
  const face = new THREE.MeshLambertMaterial({ color: '#fff3df', emissive: '#fff3df', emissiveIntensity: 0.35 })
  const edge = new THREE.MeshLambertMaterial({ color: '#d8573d' })
  const letters = [...name].map((ch) => {
    const mesh = new THREE.Mesh(textGeometry(ch, 1, 0.5), [face, edge])
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    mesh.geometry.computeBoundingBox()
    return { mesh, drop: Math.min(0, mesh.geometry.boundingBox.min.y + 0.02), advance: (font.data.glyphs[ch]?.ha ?? 600) / 1000 }
  })
  // One line on wide screens, two on phones.
  world.onLayout.push((narrow) => {
    const rows = narrow ? [letters.slice(0, Math.ceil(letters.length / 2)), letters.slice(Math.ceil(letters.length / 2))] : [letters]
    const target = narrow ? 5.6 : 10.4
    const widest = Math.max(...rows.map((r) => r.reduce((n, l) => n + l.advance, 0)))
    const size = target / widest
    rows.forEach((r, i) => {
      let x = narrow ? 6.9 : 7
      for (const l of r) {
        l.x = x
        l.y = (narrow ? (rows.length - 1 - i) * size * 1.02 : 0) - l.drop * size
        l.mesh.scale.setScalar(size)
        l.mesh.position.set(x, l.y, -3.2)
        x += l.advance * size
      }
    })
  })
  // They drop in when the page opens.
  world.animate.push(({ since, still }) => {
    letters.forEach((l, i) => {
      const t = still ? 1 : THREE.MathUtils.clamp((since - 0.15 - i * 0.055) / 0.7, 0, 1)
      const fall = t < 0.55 ? 1 - (t / 0.55) ** 2 : 0
      const bounce = t >= 0.55 && t < 1 ? Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.05 : 0
      l.mesh.position.y = (l.y ?? 0) + (fall * 9 + bounce * 6)
    })
  })
  return group
}

/* 2. CodeGame: the city at night ---------------------------------------- */

const MINT = '#7dffce'

function tower(k, s, z, w, h, d, wall, lights, chance) {
  k.box(s, 0, z, w, h, d, wall, { vary: 0.03 })
  const front = z + d / 2 + 0.03
  const cols = Math.max(2, Math.floor(w / 1.1))
  const rows = Math.floor(h / 1.5)
  const step = w / cols
  for (let r = 1; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      if (rnd() > chance) continue
      k.pane(s - w / 2 + step * (i + 0.5), r * 1.5 + 0.3, front, step * 0.5, 0.62, pick(lights))
    }
  }
}

function city(world) {
  const from = 38
  const to = c1 + 8
  const near = new Kit()
  const far = new Kit()
  const warm = ['#ffcf7a', '#ffb35c', '#ffe3a8']
  for (const [z, wMin, wMax, hMin, hMax, wall, chance] of [
    [-15, 4, 6.5, 6, 13, '#17455a', 0.42],
    [-26, 5, 9, 11, 21, '#1a5367', 0.34],
    [-42, 7, 12, 17, 32, '#1d6072', 0.22],
  ]) {
    row(from - z * 0.12, to, z, () => between(wMin, wMax) + 0.8, (s, g) => {
      const w = Math.min((g - 0.8) / spread(s, z), wMax)
      const h = between(hMin, hMax)
      tower(far, s, z, w, h, 5, wall, rnd() > 0.45 ? warm : [MINT, '#bdfff0', '#58d8c4'], chance)
      if (rnd() > 0.5) far.box(s + between(-1, 1), h, z, 0.12, between(1, 3), 0.12, wall)
    })
  }

  // Shop signs written in C++
  const code = [['cout <<', '#ffcf7a'], ['int main()', MINT], ['while(true)', '#ff8fa3'], ['cin >>', '#ffcf7a'], ['return 0;', MINT], ['#include', '#8fd8ff']]
  code.forEach(([text, color], i) => {
    const s = 42 + i * 9.6
    if (Math.abs(s - 66) < 4) return
    const y = between(6.4, 8.4)
    const w = textGeometry(text, 0.72, 0.1).boundingBox.max.x
    far.box(s + w / 2, y - 0.42, -12.3, w + 0.8, 1.5, 0.2, '#0c2f40')
    far.box(s + w / 2, y - 0.42, -12.16, w + 0.8, 0.06, 0.04, color, { glow: true })
    far.text(text, s, y, -12.15, 0.72, color, { depth: 0.1, glow: true })
  })

  // Street level
  row(from, to, -9, 5.4, (s) => {
    near.cyl(s, 0, -9, 0.07, 3.6, '#0f3446', { seg: 6 })
    near.box(s + 0.4, 3.5, -9, 0.9, 0.1, 0.2, '#0f3446')
    near.pane(s + 0.5, 3.48, -8.86, 0.6, 0.07, '#e9fff7')
  })
  row(from + 2, to, 4.6, 7, (s) => {
    near.box(s, 0, 4.6, 0.3, 0.8, 0.3, '#0f3446')
    near.pane(s, 0.66, 4.77, 0.2, 0.1, MINT)
  })

  // Platforms
  for (const [a, b, h] of platforms) {
    const w = b - a
    const mid = (a + b) / 2
    near.box(mid, h - 0.45, 0, w, 0.45, 3, '#2a7486')
    near.box(mid, h - 0.16, 1.53, w, 0.1, 0.06, MINT, { glow: true })
    near.box(mid, h - 0.32, 1.53, w, 0.03, 0.06, '#3fbfa6', { glow: true })
    for (let x = a + 0.5; x < b - 0.2; x += 1.7) {
      near.box(x + 0.35, 0, -0.4, 0.5, h - 0.45, 0.8, '#1c5a6d', { vary: 0.05 })
    }
  }

  // Arcade cabinets on the big platform
  const [pa, pb, ph] = platforms[2]
  for (const [s, body, screen] of [[pb - 1.5, '#ff6f6a', '#d6fff1'], [pb - 2.9, '#ffc857', '#c5fbff']]) {
    near.box(s, ph, -1, 0.95, 1.05, 0.9, body)
    near.box(s, ph + 1.05, -1.2, 0.95, 1, 0.5, body)
    near.pane(s, ph + 1.52, -0.94, 0.72, 0.6, screen)
    near.box(s, ph + 1.98, -1.05, 0.95, 0.24, 0.8, '#fff1d6')
    near.ball(s - 0.2, ph + 1.14, -0.72, 0.07, '#17333f')
  }
  world.scene.add(near.build(), far.build())

  sign(world, {
    id: 'codegame', picture: byId.codegame.images[0], lines: byId.codegame.sign, s: pa + 6.6, y: ph, z: -1.2, lift: 2.55,
    color: MINT, side: '#1f8f7c', post: '#1f8f7c', board: '#0b2c3c', glow: true,
  })

  // Pieces of code to pick up mid-jump
  const glyphs = ['{', '}', '#', '&&', '%', '->', ';']
  const gaps = [[39, 42.4, 0, 1.4], [46.4, 50, 1.4, 2.8], [54, 57.6, 2.8, 4.2]]
  for (let i = 2; i < platforms.length; i++) {
    const next = platforms[i + 1]
    gaps.push([platforms[i][1], next ? next[0] : platforms[i][1] + 2.6, platforms[i][2], next ? next[2] : 0])
  }
  gaps.forEach(([a, b, y0, y1], i) => {
    const g = textGeometry(glyphs[i % glyphs.length], 0.75, 0.2)
    g.center()
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffcf7a' : '#ffffff' }))
    const s = (a + b) / 2 + 0.2
    const y = (y0 + y1) / 2 + 2.6
    const holder = new THREE.Group()
    holder.add(mesh)
    world.put(holder, s, y, 0)
    let size = 1
    world.animate.push(({ time, dt, at, still }) => {
      const taken = at.s > s - 0.15
      size = THREE.MathUtils.damp(size, taken ? 0 : 1, taken ? 16 : 9, dt)
      holder.visible = size > 0.02
      mesh.scale.setScalar(size * (taken ? 1.5 : 1))
      if (still) return
      mesh.rotation.y = Math.sin(time * 1.6 + i) * 0.6
      mesh.position.y = Math.sin(time * 2 + i) * 0.12
    })
  })

  // Bugs. It is C++, after all.
  for (const [a, b] of [[47, 53], [73, 79], [88, 94]]) {
    const k = new Kit({ local: true })
    k.ball(0, 0.32, 0, 0.32, '#ff5d5d', { squash: 0.8 })
    k.ball(0.26, 0.3, 0, 0.18, '#48202f')
    for (const x of [-0.18, 0, 0.18]) k.box(x, 0, 0.22, 0.05, 0.22, 0.05, '#48202f')
    k.pane(0.34, 0.36, 0.17, 0.08, 0.08, '#ffffff')
    const bug = k.build()
    world.scene.add(bug)
    world.animate.push(({ time, still }) => {
      const t = still ? 1 : time * 0.9 + a
      const s = a + ((Math.sin(t) + 1) / 2) * (b - a)
      world.put(bug, s, still ? 0 : Math.abs(Math.sin(time * 14)) * 0.05, 2.1)
      bug.scale.x = Math.cos(t) >= 0 ? 1 : -1
    })
  }
}

/* 3. Redbrick: the freight yard, first thing ----------------------------- */

const BRICK = '#b8472f'

function brickWall(k, s, z, w, h, d, color) {
  k.box(s, 0, z, w, h, d, color)
  const front = z + d / 2
  for (let i = 0; i < (w * h) / 2.4; i++) {
    k.box(s + between(-w / 2 + 0.4, w / 2 - 0.4), Math.round(between(0.2, h - 0.4) / 0.24) * 0.24, front, 0.5, 0.2, 0.04, color, { vary: 0.13 })
  }
}

function container(k, s, y, z, color) {
  k.box(s, y, z, 5.6, 2.3, 2.3, color, { vary: 0.04 })
  for (let i = 0; i < 9; i++) k.box(s - 2.45 + i * 0.61, y + 0.18, z + 1.16, 0.2, 1.94, 0.07, color, { vary: 0.02 })
}

function lorry(k, { cab, load }) {
  // 0 is the middle, it drives towards +x
  k.box(0, 0.62, 0, 9.4, 0.22, 1.9, '#3b3033')
  k.box(3.75, 0.7, 0, 1.9, 2.3, 2.1, cab)
  k.box(4.3, 1.75, 0, 0.86, 0.86, 2.14, '#ffe7bd')
  k.box(4.72, 0.55, 0, 0.12, 0.4, 2.1, '#f6e4cf')
  k.box(4.72, 1.02, 0.75, 0.08, 0.2, 0.3, '#fff7d8', { glow: true })
  k.box(-1.05, 0.84, 0, 7.3, 0.16, 2.2, '#7b5140')
  load(k)
}

function wheels(xs) {
  return xs.map((x) => {
    const k = new Kit({ local: true })
    k.cyl(0, 0, -1.05, 0.46, 2.1, '#221c1f', { seg: 14, rx: Math.PI / 2 })
    k.cyl(0, 0, 1.02, 0.22, 0.06, '#e8d6c0', { seg: 5, rx: Math.PI / 2 })
    const g = k.build()
    g.position.set(x, 0.46, 0)
    return g
  })
}

function yard(world) {
  const k = new Kit()
  const from = c1 + 13
  const colors = [BRICK, '#d98b3a', '#2f7c78', '#efe0c4', '#8f3324', '#3f5f7d']

  // warehouses behind
  row(from - 6, c2 + 4, -21, 17, (s) => {
    const w = 15.6
    const h = between(7, 9)
    brickWall(k, s, -21, w, h, 9, pick(['#a9432d', '#b8502f', '#9b3c2b']))
    for (let i = 0; i < 4; i++) k.wedge(s - w / 2 + (i + 0.5) * (w / 4), h, -21, w / 4, 1.7, 9, '#6f3a33')
    for (let i = 0; i < 3; i++) {
      const x = s - 4.8 + i * 4.8
      k.box(x, 0, -16.45, 3.2, 3.6, 0.1, '#f0dcc0')
      for (let r = 0; r < 6; r++) k.box(x, 0.3 + r * 0.56, -16.38, 3.2, 0.06, 0.06, '#d3b692')
      k.pane(x, 5.4, -16.44, 2, 0.9, '#ffe2a0')
    }
  })
  row(from - 10, c2 + 20, -46, 13, (s) => {
    k.box(s, 0, -46, between(8, 13), between(8, 15), 8, '#c5714a', { vary: 0.06 })
    if (rnd() > 0.45) k.cyl(s + 2, 0, -44, 0.9, between(15, 23), '#b3603f', { top: 0.7, seg: 10 })
  })

  // containers
  row(from + 1, c2 - 1, -10.5, 6.5, (s) => {
    if (s > 125 && s < 139) return
    const high = rnd() > 0.5 ? 2 : rnd() > 0.4 ? 3 : 1
    for (let i = 0; i < high; i++) container(k, s + between(-0.25, 0.25), i * 2.34, -10.5, pick(colors))
  })

  // pallets, cones, tyres
  for (const [s, z] of [[121.5, -3], [123, -3.4], [126.5, -3.3], [146, -3.3], [147.7, -3.1]]) {
    for (let i = 0; i < 2; i++) k.box(s, i * 0.22, z, 1.3, 0.13, 1.1, '#c48f5c', { vary: 0.08 })
    k.box(s - 0.1, 0.44, z, 1, 0.8, 0.9, '#dcae76', { vary: 0.06 })
    if (rnd() > 0.4) k.box(s + 0.1, 1.24, z, 0.7, 0.55, 0.7, '#cd9a62')
  }
  row(from, c2, 3.8, 3.4, (s) => {
    k.box(s, 0, 3.8, 0.42, 0.05, 0.42, '#e05b2b')
    k.cyl(s, 0.05, 3.8, 0.16, 0.55, '#ef6a33', { top: 0.15, seg: 8 })
    k.cyl(s, 0.26, 3.8, 0.125, 0.12, '#fff3e0', { top: 0.8, seg: 8 })
  })

  // the road round the second corner
  row(c2, c2End + 4, -11, 3.4, (s) => tree(k, s + between(-0.6, 0.6), 0, -11 + between(-3, 2.5), between(3, 5.2), pick(['#7f9b52', '#9aa94f', '#6b8c55'])))
  row(c2 - 2, c2End + 8, -30, 9, (s) => k.ball(s, -2, -30, between(6, 9), '#a5b060', { squash: 0.7, vary: 0.05 }))
  row(c2, c2End + 6, -58, 26, (s) => k.ball(s, -4, -58, 17, '#b9b487', { squash: 0.75 }))
  row(c2 - 6, c2End + 3, -4.6, 6, (s) => {
    k.cyl(s, 0, -4.6, 0.07, 4.6, '#5a4a48', { seg: 6 })
    k.box(s, 4.55, -4.1, 0.16, 0.1, 1.2, '#5a4a48')
  })
  world.scene.add(k.build())

  sign(world, { id: 'redbrick', picture: byId.redbrick.images[0], lines: byId.redbrick.sign, s: 131.4, y: 0, color: '#fff1dc', side: BRICK, post: '#f0dcc0', board: '#7d2a1a' })

  // the lorry he hitches a ride on
  const body = new Kit({ local: true })
  lorry(body, {
    cab: BRICK,
    load(b) {
      b.box(-0.1, 1, -0.32, 1.5, SEAT - 1, 1.2, '#dcae76')
      b.box(-0.1, 1.42, 0.3, 1.5, 0.1, 0.04, '#b98350')
      b.box(-2, 1, -0.2, 1.7, 1.35, 1.6, '#cf9c62')
      b.box(-3.75, 1, -0.1, 1.4, 0.95, 1.5, '#e2b884')
      b.box(1.6, 1, -0.45, 1.3, 0.8, 1, '#c98f56')
    },
  })
  const truck = body.build()
  const spin = wheels([3.6, -2.4, -3.6])
  truck.add(...spin)
  world.animate.push(({ at, time, still, speed }) => {
    const s = THREE.MathUtils.clamp(at.s, rideFrom, rideTo)
    world.put(truck, s + 0.1, still ? 0 : Math.sin(time * 24) * Math.min(Math.abs(speed) / 60, 0.03), 0)
    for (const w of spin) w.rotation.z = -s / 0.46
  })

  // forklifts at work
  for (const [a, b, z, rate, color] of [[118, 130, -6.8, 0.34, '#f2b13c'], [133, 146, -6, 0.27, '#e8763a']]) {
    const f = new Kit({ local: true })
    f.box(-0.2, 0.3, 0, 1.5, 0.75, 1, color)
    f.box(-0.2, 1.9, 0, 1.1, 0.08, 1, '#3b3033')
    for (const x of [-0.65, 0.3]) f.box(x, 1.05, 0.42, 0.07, 0.86, 0.07, '#3b3033')
    f.box(0.68, 0.1, 0, 0.1, 2.3, 0.7, '#3b3033')
    f.box(1.2, 0.36, 0, 1, 0.07, 0.6, '#3b3033')
    f.box(1.25, 0.43, 0, 0.9, 0.8, 0.9, '#dcae76')
    f.ball(-0.2, 1.62, 0, 0.2, '#1d1412')
    f.box(-0.2, 1, 0, 0.12, 0.5, 0.12, '#1d1412')
    for (const x of [-0.65, 0.35]) f.cyl(x, 0.24, 0.42, 0.24, 0.16, '#221c1f', { seg: 10, rx: Math.PI / 2 })
    const lift = f.build()
    world.scene.add(lift)
    world.animate.push(({ time, still }) => {
      const t = still ? 0.8 : time * rate + a
      world.put(lift, a + ((Math.sin(t) + 1) / 2) * (b - a), 0, z, Math.cos(t) >= 0 ? 0 : Math.PI)
    })
  }

  // a crane carrying a container back and forth
  const crane = new Kit()
  for (const s of [139.5, 149.5]) for (const z of [-14.5, -7]) crane.box(s, 0, z, 0.45, 11, 0.45, '#e39a34')
  crane.box(144.5, 11, -14.5, 11.4, 0.7, 0.7, '#e39a34')
  crane.box(144.5, 11, -7, 11.4, 0.7, 0.7, '#e39a34')
  world.scene.add(crane.build())
  const hook = new Kit({ local: true })
  hook.box(0, 0, 0, 1.4, 0.6, 8.6, '#6f3a33')
  hook.box(-1.6, -3, 0, 0.05, 3, 0.05, '#4a3231')
  hook.box(1.6, -3, 0, 0.05, 3, 0.05, '#4a3231')
  hook.box(0, -0.1, 0, 3.4, 0.1, 0.3, '#4a3231')
  container(hook, 0, -5.3, 0, '#2f7c78')
  const load = hook.build()
  world.scene.add(load)
  world.animate.push(({ time, still }) => world.put(load, 144.5 + (still ? 0 : Math.sin(time * 0.35) * 2), 11.7, -10.75))
}

/* 4. The high street, for any extra projects ----------------------------- */

function street(world) {
  if (!shops.length) return
  const k = new Kit()
  for (const { project, s } of shops) {
    const color = project.color ?? '#2f7f6d'
    const w = SHOP_WIDTH - 1.6
    const x = s + 3.6
    k.box(x, 0, -8, w, 6.6, 5, '#f4ead9', { vary: 0.03 })
    k.box(x, 6.6, -8, w + 0.5, 0.35, 5.4, color)
    k.box(x, 3, -5.1, w - 1, 0.18, 1.6, color, { rx: 0.35 })
    k.box(x - w / 4, 0.7, -5.48, w / 2 - 1.4, 2, 0.06, '#9fd0e6')
    k.box(x + w / 4, 0, -5.48, 1.5, 2.6, 0.06, color)
    for (let i = 0; i < 5; i++) k.box(x - w / 2 + (i + 0.5) * (w / 5), 4.3, -5.48, 1.2, 1.3, 0.06, '#9fd0e6')
    tree(k, s - 3.6, 0, -4, 3.4, '#5f9e57')
    sign(world, { id: project.id, picture: project.images?.[0], lines: project.sign ?? [project.title], s: s + 0.4, y: 0, color: '#ffffff', side: '#27323a', post: '#ffffff', board: color })
  }
  world.scene.add(k.build())
}

/* 5. First Shift: offices, lift, roof ------------------------------------ */

const ORANGE = '#f79a2e'
const NAVY = '#1c3a5e'

function clerk(k, s, y, z, facing) {
  const ink = '#14171f'
  k.ball(s, y + 1.28, z, 0.17, ink)
  k.box(s, y + 0.62, z, 0.08, 0.54, 0.08, ink)
  k.box(s + facing * 0.2, y + 0.92, z, 0.42, 0.07, 0.07, ink)
  k.box(s + facing * 0.17, y + 0.6, z, 0.4, 0.08, 0.08, ink)
  k.box(s + facing * 0.36, y + 0.12, z, 0.08, 0.5, 0.08, ink)
  k.box(s - facing * 0.06, y, z, 0.42, 0.56, 0.4, '#e4572e')
}

function park(world) {
  const k = new Kit()
  const from = c2End + 6
  // skyline
  for (const [z, wMin, wMax, hMin, hMax] of [[-26, 6, 9, 9, 20], [-46, 8, 13, 16, 29], [-74, 11, 17, 22, 36]]) {
    row(from + 2, length + 60, z, () => between(wMin, wMax) + 2.4, (s, g) => {
      const w = (g - 2.4) / spread(s, z)
      const h = between(hMin, hMax)
      k.box(s, 0, z, w, h, 6, pick(['#f7fbff', '#e6f0f8', '#fff4d6', '#dfeaf5']))
      const rows = Math.floor(h / 2)
      for (let r = 1; r < rows; r++) k.box(s, r * 2, z + 3, w - 0.9, 0.95, 0.06, pick(['#7db7e8', '#93c5ee', '#6ba9de']))
    })
  }
  row(c2End + 2, liftAt - 2, -13, 4.4, (s) => tree(k, s, 0, -13 + between(-3, 2), between(3.4, 5), pick(['#5f9e57', '#76b062', '#4f8f58'])))
  row(offices - 6, liftAt - 4, -5.8, 8, (s) => {
    k.box(s, 0.45, -5.8, 2, 0.1, 0.6, '#c98f56')
    k.box(s, 0.6, -6.1, 2, 0.5, 0.08, '#c98f56')
    for (const x of [-0.8, 0.8]) k.box(s + x, 0, -5.8, 0.1, 0.45, 0.5, '#5b6470')
  })
  row(highStreet - 4, liftAt + 30, 4, 4.4, (s) => {
    k.box(s, 0, 4.6, 2, 0.45, 0.6, ORANGE)
    for (let i = 0; i < 4; i++) k.ball(s - 0.7 + i * 0.46, 0.55, 4.6, 0.26, '#5f9e57', { vary: 0.1 })
  })

  // the office block, cut open so you can see everyone inside
  const a = liftAt + 1.5
  const b = endAt + 12
  const w = b - a
  const mid = (a + b) / 2
  k.box(mid, 0, -6, w, ROOF - 0.05, 7, '#f3f7fb')
  const rooms = ['#ffe39a', '#bfe0ff', '#ffc9b5', '#cdeccb', '#ffe39a', '#d9d2ff']
  for (let i = 0; i < 6; i++) {
    const y = i * 3
    k.box(mid, y, 0, w, 0.22, 5, '#ffffff')
    k.box(mid, y + 0.22, -2.45, w, 2.78, 0.1, rooms[i], { glow: true })
    // Further along you only ever see the top floor.
    const until = i === 5 ? b - 1 : Math.min(b - 1, liftAt + 34)
    for (let s = a + 2.6, n = 0; s < until; s += 4.4, n++) {
      if (n % 2) k.box(s + 2.1, y, 0.1, 0.14, 3, 4.6, '#ffffff')
      const desk = y + 0.22
      k.box(s, desk + 0.76, 0.6, 1.5, 0.08, 0.8, '#b98350')
      k.box(s - 0.65, desk, 0.6, 0.08, 0.76, 0.7, '#b98350')
      k.box(s + 0.65, desk, 0.6, 0.08, 0.76, 0.7, '#b98350')
      k.box(s - 0.1, desk + 0.84, 0.6, 0.5, 0.42, 0.06, '#27323a', { ry: 0.9 })
      if ((i + n) % 4 !== 3) clerk(k, s - 1.2, desk, 0.6, 1)
      if ((i + n) % 3 !== 1) clerk(k, s + 1.2, desk, 0.6, -1)
      k.box(s, y + 2.72, 0.6, 1.3, 0.07, 0.3, '#fffbe6', { glow: true })
    }
  }
  k.box(a + 0.1, 0, 0, 0.24, ROOF, 5, '#ffffff')
  k.box(mid, ROOF - 0.3, -3.5, w, 0.3, 12, '#e3e9ef')

  // roof
  k.box(mid, ROOF, -9.2, w, 0.9, 0.3, '#ffffff')
  k.box(a + 9, ROOF, -7, 3, 1.5, 2, '#cfd8e0')
  k.box(a + 12.8, ROOF, -7.4, 1.8, 1, 1.6, '#cfd8e0')
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) k.box(a + 4 + x, ROOF, -6.5 + z, 0.14, 1.6, 0.14, '#5b6470')
  k.cyl(a + 4, ROOF + 1.6, -6.5, 1.3, 2.1, '#c98f56', { seg: 14 })
  k.cyl(a + 4, ROOF + 3.7, -6.5, 1.45, 0.9, '#8f5a3a', { top: 0, seg: 14 })
  for (const x of [endAt + 7.6]) {
    k.box(x, ROOF + 0.35, -1.4, 1.7, 0.1, 0.7, NAVY)
    k.box(x - 0.9, ROOF + 0.4, -1.4, 0.1, 0.9, 0.7, NAVY, { rz: 0.5 })
    k.cyl(x - 0.2, ROOF, -2.2, 0.05, 2.7, '#ffffff', { seg: 6 })
    k.cyl(x - 0.2, ROOF + 2.4, -2.2, 1.5, 0.7, ORANGE, { top: 0, seg: 8 })
  }

  // lift rails
  for (const x of [-1.25, 1.25]) k.box(liftAt + x, 0, -1.3, 0.16, ROOF + 3.4, 0.16, NAVY)
  for (let y = 3; y <= ROOF; y += 3) k.box(liftAt, y, -1.3, 2.6, 0.12, 0.12, NAVY)
  k.box(liftAt, ROOF + 3.3, -1, 2.9, 0.3, 1.6, NAVY)
  world.scene.add(k.build())

  sign(world, { id: 'firstshift', picture: byId.firstshift.images[0], lines: byId.firstshift.sign, s: offices + 6.4, y: 0, color: ORANGE, side: '#8a4d0c', post: '#ffffff', board: '#12263f' })
  sign(world, { id: 'contact', lines: ['Say', 'hello'], s: endAt + 1.6, y: ROOF, z: -2.6, lift: 1, color: '#ff5a3c', side: '#a12d18', post: '#5b6470' })

  const car = new Kit({ local: true })
  car.box(0, -0.1, 0, 2.2, 0.1, 2.2, ORANGE)
  car.box(0, 2.75, 0, 2.2, 0.16, 2.2, ORANGE)
  for (const x of [-1.05, 1.05]) for (const z of [-1.05, 1.05]) car.box(x, 0, z, 0.08, 2.75, 0.08, ORANGE)
  car.box(0, 0.9, -1.05, 2.1, 0.06, 0.06, ORANGE)
  const lift = car.build()
  world.animate.push(({ at }) => {
    const y = at.type === 'lift' ? at.y : at.s > liftAt - 0.01 ? ROOF : 0
    world.put(lift, liftAt, y, 0)
  })

  for (const { site, s } of screens) {
    sign(world, {
      id: site.id, picture: site.images[0], lines: [site.title], s: s + 1.5, y: ROOF, z: -2.8, lift: 1.05,
      color: site.letters, side: '#27323a', post: '#ffffff', board: site.board,
    })
  }
  washing(world)
}

/** The skills, hung out to dry. */
function washing(world) {
  const list = skills.slice(0, 8)
  const start = liftAt + 4
  const gap = (skillsEnd - 1 - start) / list.length
  const y = ROOF + 5.3
  const k = new Kit()
  k.box(start + (gap * list.length) / 2 - gap / 2, y, -2, gap * list.length + 1, 0.04, 0.04, '#5b6470')
  for (const s of [start - gap / 2 - 0.5, start + gap * list.length - gap / 2 + 0.5]) k.box(s, ROOF, -2, 0.12, 5.6, 0.12, '#5b6470')
  const colors = ['#ff5a3c', '#ffffff', ORANGE, NAVY]
  list.forEach((skill, i) => {
    const color = colors[i % colors.length]
    const dark = color === '#ffffff' || color === ORANGE
    const w = Math.min(gap - 0.35, 2.2)
    const h = 1.35
    const cloth = new Kit({ local: true })
    cloth.box(0, -h, 0, w, h, 0.04, color)
    const g = textGeometry(skill, 1, 0.03)
    const size = Math.min((w - 0.3) / g.boundingBox.max.x, 0.42)
    cloth.add(g.index ? g.toNonIndexed() : g, (-g.boundingBox.max.x * size) / 2, -h / 2 - size * 0.36, 0.025, size, size, 1, dark ? '#14171f' : '#ffffff')
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) cloth.box(x, -0.12, 0.03, 0.07, 0.22, 0.07, '#c98f56')
    const mesh = cloth.build()
    const s = start + i * gap
    world.put(mesh, s, y, -2)
    world.animate.push(({ time, still }) => {
      mesh.rotation.x = still ? 0 : Math.sin(time * 1.7 + i * 0.8) * 0.13
    })
  })
  world.scene.add(k.build())
}

/* Everywhere ------------------------------------------------------------- */

function road(world) {
  // The path itself, as one long ribbon.
  const p = []
  const index = []
  const v = new THREE.Vector3()
  const end = liftAt + 1.4
  const n = Math.ceil((end + 40) / 0.8)
  for (let i = 0; i <= n; i++) {
    const s = -40 + ((end + 40) * i) / n
    for (const z of [-2.9, 2.6]) {
      place(s, 0.015, z, v)
      p.push(v.x, v.y, v.z)
    }
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, world.pathMaterial)
  mesh.receiveShadow = true
  world.scene.add(mesh)
}

function clouds(world) {
  const spots = []
  row(-30, 34, -70, 24, (s) => spots.push([s, between(16, 26), -70, '#f3b8a6']))
  row(c1End - 6, c2 + 4, -70, 26, (s) => spots.push([s, between(20, 30), -70, '#fff0d8']))
  row(c2 + 6, length + 60, -84, 30, (s) => spots.push([s, between(24, 44), -84, '#ffffff']))
  // at night the clouds nearly disappear
  world.animate.push(() => cloudMaterial.color.set('#ffffff').lerp(nightCloud, world.zone.stars))
  for (const [s, y, z, color] of spots) {
    const k = new Kit({ local: true })
    for (let i = 0; i < 4; i++) k.ball(i * 3 - 4.5, between(-0.4, 0.6), between(-1, 1), between(2, 3.4), color, { squash: 0.55 })
    const cloud = k.build()
    cloud.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = false
        o.receiveShadow = false
        o.material = cloudMaterial
      }
    })
    world.scene.add(cloud)
    const phase = rnd() * 6
    world.animate.push(({ time, still }) => world.put(cloud, s + (still ? 0 : Math.sin(time * 0.05 + phase) * 4), y, z))
  }
}
const nightCloud = new THREE.Color('#1c4a5c')
const cloudMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })

export function buildScenery(world) {
  seed = 7
  road(world)
  field(world)
  city(world)
  yard(world)
  street(world)
  park(world)
  clouds(world)
}

