import * as THREE from 'three'
import { corners, cornerLength } from './path.js'
import { highStreet, liftAt } from './track.js'

// The walk runs from one evening into the next day. Each zone is a time of day.
// ink is the colour of the stick figure: black by day, chalk at night.

const dusk = {
  top: '#3a4f8f', low: '#f4a27c', ground: '#59694f', path: '#c9a884',
  light: '#ffc9a0', lightPower: 2.4, sky: '#a9b4ea', skyPower: 1.7,
  ink: '#15141b', sun: 13, moon: -40, stars: 0.15, near: 34, far: 150,
}
const night = {
  top: '#0c2540', low: '#1f6a78', ground: '#123544', path: '#1d4d5c',
  light: '#e2f4ff', lightPower: 1.7, sky: '#9fd6e2', skyPower: 1.5,
  ink: '#f3f7ef', sun: -45, moon: 34, stars: 1, near: 30, far: 125,
}
const morning = {
  top: '#e9a35c', low: '#ffd9a3', ground: '#c98f62', path: '#8d5a48',
  light: '#ffd9a6', lightPower: 3, sky: '#ffd2ac', skyPower: 1.6,
  ink: '#1d1412', sun: 20, moon: -40, stars: 0, near: 36, far: 150,
}
const day = {
  top: '#3f8fe3', low: '#d9f0fb', ground: '#8cbf7a', path: '#e9e4d6',
  light: '#fff6e0', lightPower: 3, sky: '#cfe6ff', skyPower: 1.8,
  ink: '#14171f', sun: 75, moon: -40, stars: 0, near: 50, far: 190,
}

const marks = [
  [22, dusk],
  [40, night],
  [corners[0] - 6, night],
  [corners[0] + cornerLength - 2, morning],
  [corners[1] + 4, morning],
  [Math.min(corners[1] + cornerLength + 6, highStreet), day],
  [liftAt, day],
]

const parse = (zone) =>
  Object.fromEntries(
    Object.entries(zone).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v]),
  )
const parsed = marks.map(([s, zone]) => [s, parse(zone)])

export function makeZone() {
  return parse(dusk)
}

export function zoneAt(s, out) {
  let i = 0
  while (i < parsed.length - 1 && s > parsed[i + 1][0]) i++
  const [s0, a] = parsed[i]
  const [s1, b] = parsed[Math.min(i + 1, parsed.length - 1)]
  const t = s1 > s0 ? THREE.MathUtils.clamp((s - s0) / (s1 - s0), 0, 1) : 0
  const k = t * t * (3 - 2 * t)
  for (const key in out) {
    if (out[key].isColor) out[key].lerpColors(a[key], b[key], k)
    else out[key] = a[key] + (b[key] - a[key]) * k
  }
  // Is he drawn in chalk or in black? The writing on screen follows.
  out.chalk = out.ink.r > 0.3
  return out
}
