// Things you can use (look at them within reach, then E or a click).
// Each one: { object (a mesh to aim at), enabled(), use(), hover(on) }.
// Interact.jsx checks what's under the center dot a few times a second.
export const usables = new Set()

export function addUsable(u) {
  usables.add(u)
  return () => {
    usables.delete(u)
    u.hover?.(false)
  }
}
