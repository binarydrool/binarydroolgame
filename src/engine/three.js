// three.js as the game sees it (vite.config.js points every `import ... from
// 'three'` here, React Three Fiber's too). One change: THREE.Clock.
//
// three r183 deprecated THREE.Clock (it now warns in the console), but React
// Three Fiber 9 still makes one for every canvas. Our canvases never let it
// keep time anyway: the frame loop (loop.js) owns the clock and FrameDriver
// writes it into state.clock.elapsedTime before every frame. So R3F gets this
// quiet stand-in with the same shape: the loop's clock, no warning.
export * from 'three-original'

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

export class Clock {
  constructor(autoStart = true) {
    this.autoStart = autoStart
    this.startTime = 0
    this.oldTime = 0
    this.elapsedTime = 0 // seconds; set by FrameDriver from the loop's clock
    this.running = false
  }
  start() {
    this.startTime = now()
    this.oldTime = this.startTime
    this.elapsedTime = 0
    this.running = true
  }
  stop() {
    this.getElapsedTime()
    this.running = false
    this.autoStart = false
  }
  getElapsedTime() {
    this.getDelta()
    return this.elapsedTime
  }
  getDelta() {
    let diff = 0
    if (this.autoStart && !this.running) {
      this.start()
      return 0
    }
    if (this.running) {
      const t = now()
      diff = (t - this.oldTime) / 1000
      this.oldTime = t
      this.elapsedTime += diff
    }
    return diff
  }
}
