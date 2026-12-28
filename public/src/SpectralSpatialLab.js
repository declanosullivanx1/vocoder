/**
 * UUIDv7:    01a2bbbd-9348-7f2e-a4ae-4d93e624044e
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: Controller for Screen 2: STFT phase-vocoder, 7.1.4 Atmos panner,
 *              and background noise field profiler.
 */

export class SpectralSpatialLab {
  constructor() {
    this.azimuth = 0.0;
    this.elevation = 15.0;
    this.initCanvas();
  }

  initCanvas() {
    const canvas = document.getElementById('spatial-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      // Draw spherical coordinate rings
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 80, 0, Math.PI * 2);
      ctx.arc(w / 2, h / 2, 40, 0, Math.PI * 2);
      ctx.stroke();

      // Draw listener center
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      // Draw speaker nodes
      const speakers = [
        { label: 'L', x: w/2 - 60, y: h/2 - 50 },
        { label: 'C', x: w/2, y: h/2 - 70 },
        { label: 'R', x: w/2 + 60, y: h/2 - 50 },
        { label: 'Ls', x: w/2 - 75, y: h/2 + 20 },
        { label: 'Rs', x: w/2 + 75, y: h/2 + 20 }
      ];

      ctx.fillStyle = '#71717a';
      ctx.font = '10px monospace';
      speakers.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(s.label, s.x - 3, s.y - 6);
      });
    };
    draw();
  }
}
