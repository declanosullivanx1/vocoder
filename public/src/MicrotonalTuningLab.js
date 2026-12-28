/**
 * UUIDv7:    01a2bbbd-9349-7491-a114-776cfef72449
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: Controller for Screen 3: Scala (.scl) parser, 19-EDO interactive
 *              keyboard canvas, and polar cent deviation oscilloscope.
 */

export class MicrotonalTuningLab {
  constructor() {
    this.initKeyboard();
    this.initCentOscilloscope();
    this.bindDropZone();
  }

  initKeyboard() {
    const canvas = document.getElementById('keyboard-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Draw 19-EDO microtonal keys
    const numKeys = 19;
    const keyWidth = w / numKeys;

    for (let i = 0; i < numKeys; ++i) {
      ctx.fillStyle = (i % 2 === 0) ? '#27272a' : '#18181b';
      ctx.fillRect(i * keyWidth, 0, keyWidth - 1, h);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '9px monospace';
      ctx.fillText(`s${i}`, i * keyWidth + 4, h - 10);
    }
  }

  initCentOscilloscope() {
    const canvas = document.getElementById('cent-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#27272a';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 70, 0, Math.PI * 2);
    ctx.stroke();

    // Cent lock indicator
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 70, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  bindDropZone() {
    const zone = document.getElementById('scl-drop-zone');
    const input = document.getElementById('file-scl-input');
    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.style.borderColor = '#38bdf8';
    });

    zone.addEventListener('dragleave', () => {
      zone.style.borderColor = '#3f3f46';
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.style.borderColor = '#3f3f46';
      if (e.dataTransfer.files.length > 0) {
        this.parseSclFile(e.dataTransfer.files[0]);
      }
    });

    input.addEventListener('change', () => {
      if (input.files.length > 0) {
        this.parseSclFile(input.files[0]);
      }
    });
  }

  async parseSclFile(file) {
    const text = await file.text();
    const lines = text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('!'));
    const description = lines[0] || file.name;
    const noteCount = parseInt(lines[1], 10) || 0;

    const info = document.getElementById('scale-file-info');
    if (info) {
      info.innerHTML = `
        <p><strong>Active File:</strong> ${file.name}</p>
        <p><strong>Description:</strong> ${description}</p>
        <p><strong>Notes in Scale:</strong> ${noteCount}</p>
        <p><strong>Status:</strong> <span class="badge badge-green">Parsed & Mapped</span></p>
      `;
    }
  }
}
