import { readZipEntries } from './zip.js'

const COLOURS = {
  black: [0, 0, 0], white: [255, 255, 255], grey: [128, 128, 128],
  red: [220, 30, 30], pink: [245, 90, 150], orange: [255, 130, 0],
  yellow: [250, 220, 0], green: [40, 170, 60], teal: [0, 170, 170],
  blue: [30, 80, 220], purple: [130, 60, 190], brown: [120, 70, 30],
  beige: [225, 200, 160], silver: [190, 190, 195], gold: [210, 170, 50],
}

function nearestColour(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex || '')
  if (!m) return null
  const rgb = m.slice(1).map((h) => parseInt(h, 16))
  let best = null
  let dist = Infinity
  for (const [name, ref] of Object.entries(COLOURS)) {
    const d = ref.reduce((s, v, i) => s + (v - rgb[i]) ** 2, 0)
    if (d < dist) {
      dist = d
      best = name
    }
  }
  return best
}

function configList(text, key) {
  const m = new RegExp(`^; ${key} = (.*)$`, 'm').exec(text)
  return m ? m[1].split(';').map((v) => v.trim().replace(/^"|"$/g, '')) : []
}

export function parseGcode(text) {
  const colours = configList(text, 'filament_colour')
  const types = configList(text, 'filament_type')
  const names = configList(text, 'filament_settings_id').map((n) => n.replace(/\s*@.*$/, ''))

  const filament = (i) => {
    const colour = colours[i] || '#888888'
    return { slot: i + 1, colour, colourKey: nearestColour(colour), name: names[i] || types[i] || 'Filament' }
  }

  let layer = 0
  let z = 0
  let current = null
  let start = null
  const changes = []
  const used = new Set()

  for (const raw of text.split('\n')) {
    const line = raw.trimStart()
    if (line.startsWith('M73 L')) {
      layer = parseInt(line.slice(5), 10)
    } else if (line.startsWith('; Z_HEIGHT: ')) {
      z = parseFloat(line.slice(12))
    } else if (line.startsWith('M620 S')) {
      const m = /^M620 S(\d+)A/.exec(line)
      if (!m) continue
      const idx = Number(m[1])
      if (idx >= 255) continue
      used.add(idx)
      if (current === null) {
        current = idx
        start = filament(idx)
      } else if (idx !== current) {
        changes.push({ layer: Math.max(layer, 1), z, from: filament(current), to: filament(idx) })
        current = idx
      }
    }
  }

  return { start, changes, filaments: [...used].sort((a, b) => a - b).map(filament) }
}

export async function parseFile(file) {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.gcode')) {
    return [{ plate: null, result: parseGcode(await file.text()) }]
  }
  if (!lower.endsWith('.3mf')) throw new Error('UNSUPPORTED_FILE')

  const entries = await readZipEntries(await file.arrayBuffer(), (n) => /^Metadata\/plate_\d+\.gcode$/.test(n))
  const plates = Object.keys(entries)
    .map((name) => ({ name, nr: Number(/plate_(\d+)/.exec(name)[1]) }))
    .sort((a, b) => a.nr - b.nr)
  if (!plates.length) throw new Error('NO_GCODE')

  const dec = new TextDecoder()
  return plates.map(({ name, nr }) => ({ plate: nr, result: parseGcode(dec.decode(entries[name])) }))
}
