// The route is a line that he walks along, measured in metres (s).
// It turns two corners. Everything in the world is placed by how far along
// the route it is (s), how high (y), and how far from it (z, + is nearer to you).

export const RADIUS = 14
const TURN = (RADIUS * Math.PI) / 2

// Where each corner begins. A corner is TURN metres long.
export const corners = [97, 151]
export const cornerLength = TURN

const pieces = []
{
  let x = 0
  let z = 0
  let a = 0
  let s = 0
  for (const c of [...corners, Infinity]) {
    pieces.push({ from: s, x, z, a, arc: false })
    if (c === Infinity) break
    x += Math.cos(a) * (c - s)
    z += Math.sin(a) * (c - s)
    pieces.push({ from: c, x, z, a, arc: true })
    // centre of the corner is on the viewer's side
    const cx = x - Math.sin(a) * RADIUS
    const cz = z + Math.cos(a) * RADIUS
    a += Math.PI / 2
    x = cx + Math.sin(a) * RADIUS
    z = cz - Math.cos(a) * RADIUS
    s = c + TURN
  }
}

export function frame(s, out = {}) {
  let p = pieces[0]
  for (const q of pieces) if (s >= q.from) p = q
  const d = s - p.from
  if (p.arc) {
    const cx = p.x - Math.sin(p.a) * RADIUS
    const cz = p.z + Math.cos(p.a) * RADIUS
    const a = p.a + d / RADIUS
    out.x = cx + Math.sin(a) * RADIUS
    out.z = cz - Math.cos(a) * RADIUS
    out.a = a
  } else {
    out.x = p.x + Math.cos(p.a) * d
    out.z = p.z + Math.sin(p.a) * d
    out.a = p.a
  }
  out.arc = p.arc
  return out
}

const f = {}
let pinned = null
/** While pinned, nearby pieces are laid out flat around one spot, so buildings stay square on a corner. */
export function pin(s) {
  pinned = s
}
export function turnAt(s) {
  return frame(pinned ?? s, f).a
}

/** Turn route coordinates into a world position. */
export function place(s, y, z, target) {
  frame(pinned ?? s, f)
  const along = pinned === null ? 0 : s - pinned
  return target.set(f.x - Math.sin(f.a) * z + Math.cos(f.a) * along, y, f.z + Math.cos(f.a) * z + Math.sin(f.a) * along)
}

/** Things far behind a corner need wider spacing, because the corner fans out. */
export function spread(s, z) {
  frame(s, f)
  return f.arc ? RADIUS / (RADIUS - z) : 1
}
