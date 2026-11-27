// Things you can use (look at them within reach, then E or a click).
// Each one: { object (a mesh to aim at; it may be hidden: only its shape
// counts), enabled(), use(), hover(on), reach (Run 19, optional: meters,
// else config.interact.reach) }. Interact.jsx checks what's under
// the center dot a few times a second. A plain array (walked by index, so
// checking it makes no garbage).
export const usables = []

export function addUsable(u) {
  usables.push(u)
  return () => {
    const i = usables.indexOf(u)
    if (i >= 0) usables.splice(i, 1)
    u.hover?.(false)
  }
}
