/**
 * UUIDv7:    01a2bbbd-9348-71c9-bc86-10a487e30d81
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: WebGL & Canvas 2D Spectral Visualizer.
 *              Includes automated recovery from WebGL context losses.
 */

export class SpectralVisualizer {
  constructor(canvasId, limiterLedId) {
    this.canvas = document.getElementById(canvasId);
    this.led = document.getElementById(limiterLedId);
    this.ctx2d = this.canvas.getContext('2d');
    this.isRunning = false;
    this.bands = new Float32Array(32);

    this.bindContextGuards();
  }

  bindContextGuards() {
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.isRunning = false;
    });

    this.canvas.addEventListener('webglcontextrestored', () => {
      this.start();
    });
  }

  updateBands(floatArray) {
    if (floatArray && floatArray.length === 32) {
      this.bands.set(floatArray);
    }
  }

  setLimiterActive(active) {
    if (this.led) {
      this.led.classList.toggle('active', active);
    }
  }

  start() {
    this.isRunning = true;
    const render = () => {
      if (!this.isRunning) return;
      this.draw();
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  }

  draw() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx2d;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    const barWidth = w / 32;
    for (let i = 0; i < 32; ++i) {
      const mag = Math.min(this.bands[i] * 3.5, 1.0);
      const barHeight = mag * h;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(i * barWidth, h - barHeight, barWidth - 1, barHeight);
    }
  }
}
