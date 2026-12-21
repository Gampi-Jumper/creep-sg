// Black for a moment while everything is moved somewhere else.
export function curtain() {
  let act = null, age = 0, veil = 0, closed = false
  return {
    get veil() {
      return veil
    },
    // Nobody can do anything while it is moving.
    get busy() {
      return !!act || closed
    },
    drop(what) {
      if (act || closed) return false
      act = what
      age = 0
      return true
    },
    clear() {
      act = null
      closed = false
      veil = 0
    },
    tick(dt) {
      if (!act && !closed) return
      age += dt
      if (act) {
        veil = Math.min(1, age / 0.4)
        if (veil < 1) return
        const now = act
        act = null
        closed = true
        age = 0
        now()
        return
      }
      // The new place needs a moment to be loaded.
      veil = Math.max(0, 1 - Math.max(0, age - 0.25) / 0.9)
      if (!veil) closed = false
    },
  }
}
