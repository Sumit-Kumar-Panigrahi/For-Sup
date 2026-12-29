// Lightweight shared state matching the original her-garden store API,
// without adding an extra zustand dependency.
export const live = {
  time: 0,
  pointer: { x: 0, y: -100, z: 0, active: 0 },
  flowerHeads: [],
  headSets: {},
}

export function setHeads(key, list) {
  live.headSets[key] = list
  live.flowerHeads = Object.values(live.headSets).flat()
}

export function resetGardenLive() {
  live.time = 0
  live.pointer.x = 0
  live.pointer.y = -100
  live.pointer.z = 0
  live.pointer.active = 0
  live.headSets = {}
  live.flowerHeads = []
}
