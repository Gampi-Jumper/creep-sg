import { goods } from './vending.js'

// Provisions for later. Six places with up to three of the same kind.
export const places = 6, stack = 3

export function satchel() {
  let cells = Array(places).fill(null)
  const open = (id) => {
    const same = cells.findIndex((c) => c?.id === id && c.n < stack)
    return same >= 0 ? same : cells.indexOf(null)
  }
  return {
    get cells() {
      return cells
    },
    get empty() {
      return cells.every((c) => !c)
    },
    room: (id) => open(id) >= 0,
    // Returns the place it went to, or -1 when nothing fits any more.
    add(id) {
      const i = open(id)
      if (i >= 0) cells[i] = { id, n: (cells[i]?.n || 0) + 1 }
      return i
    },
    // The other places keep their number, so that the keys stay the same.
    take(i) {
      const cell = cells[i]
      if (!cell) return null
      cells[i] = cell.n > 1 ? { id: cell.id, n: cell.n - 1 } : null
      return cell.id
    },
    load(saved) {
      cells = Array.from({ length: places }, (_, i) => {
        const [id, n] = Array.isArray(saved?.[i]) ? saved[i] : []
        return Object.hasOwn(goods, id) && Number.isFinite(n) && n >= 1 ? { id, n: Math.min(stack, Math.floor(n)) } : null
      })
    },
    save: () => cells.map((c) => c && [c.id, c.n]),
  }
}
