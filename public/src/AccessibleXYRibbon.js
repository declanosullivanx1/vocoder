/**
 * UUIDv7:    01a2bbbd-9348-7faf-8d7f-63100432deb8
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: Accessible 2-Axis XY Controller for Formant Warp & Dynamic Carver.
 *              Complies with WCAG 2.2 AA (SC 2.1.1, SC 2.5.8, SC 1.4.11).
 */

export class AccessibleXYRibbon extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._x = 1.0; // Formant: 0.5 to 2.0
    this._y = 0.0; // Carve: 0.0 to 1.0
    this.isDragging = false;
    this.rafScheduled = false;
  }

  connectedCallback() {
    this.render();
    this.bindEvents();
    this.updateAria();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          position: relative;
          width: 100%;
          height: 100%;
          background: #000000;
          border: 1px solid var(--border-dim, #3f3f46);
          border-radius: 4px;
          touch-action: none;
          outline: none;
          user-select: none;
        }
        :host(:focus-visible) {
          border-color: #38bdf8;
          box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.4);
        }
        .grid-axis {
          position: absolute;
          background: #27272a;
          pointer-events: none;
        }
        .grid-x { width: 100%; height: 1px; top: 50%; }
        .grid-y { height: 100%; width: 1px; left: 50%; }
        .handle {
          position: absolute;
          width: 28px;
          height: 28px;
          margin-left: -14px;
          margin-top: -14px;
          background: #3b82f6;
          border: 2px solid #ffffff;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
          pointer-events: none;
          transition: transform 0.05s ease-out;
        }
        .handle::after {
          content: "";
          position: absolute;
          top: -8px; left: -8px; right: -8px; bottom: -8px;
          min-width: 44px; min-height: 44px;
        }
      </style>
      <div class="grid-axis grid-x"></div>
      <div class="grid-axis grid-y"></div>
      <div class="handle" id="handle"></div>
    `;
    this.handle = this.shadowRoot.getElementById('handle');
    this.updateVisualPosition();
  }

  bindEvents() {
    this.setAttribute('tabindex', '0');
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Formant Shift and Dynamic Carve Pad');

    this.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.setPointerCapture(e.pointerId);
      this.updateFromPointer(e);
    });

    this.addEventListener('pointermove', (e) => {
      if (this.isDragging) this.updateFromPointer(e);
    });

    const endDrag = (e) => {
      if (this.isDragging) {
        this.isDragging = false;
        try { this.releasePointerCapture(e.pointerId); } catch (_) {}
      }
    };
    this.addEventListener('pointerup', endDrag);
    this.addEventListener('pointercancel', endDrag);

    // 2-Axis Keyboard Navigation
    this.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.05 : 0.01;
      let handled = false;

      switch (e.key) {
        case 'ArrowLeft':  this._x = Math.max(0.5, this._x - step); handled = true; break;
        case 'ArrowRight': this._x = Math.min(2.0, this._x + step); handled = true; break;
        case 'ArrowUp':    this._y = Math.min(1.0, this._y + step); handled = true; break;
        case 'ArrowDown':  this._y = Math.max(0.0, this._y - step); handled = true; break;
        case 'Home':       this._x = 1.0; this._y = 0.0;            handled = true; break;
      }

      if (handled) {
        e.preventDefault();
        this.syncState();
      }
    });
  }

  updateFromPointer(e) {
    const rect = this.getBoundingClientRect();
    const nx = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0.0), 1.0);
    const ny = Math.min(Math.max(1.0 - (e.clientY - rect.top) / rect.height, 0.0), 1.0);

    this._x = 0.5 + nx * 1.5; // [0.5, 2.0]
    this._y = ny;             // [0.0, 1.0]

    this.syncState();
  }

  syncState() {
    if (!this.rafScheduled) {
      this.rafScheduled = true;
      requestAnimationFrame(() => {
        this.updateVisualPosition();
        this.updateAria();
        this.dispatchEvent(new CustomEvent('change', {
          detail: { formantShift: this._x, carveDepth: this._y },
          bubbles: true,
          composed: true
        }));
        this.rafScheduled = false;
      });
    }
  }

  updateVisualPosition() {
    if (!this.handle) return;
    const px = ((this._x - 0.5) / 1.5) * 100;
    const py = (1.0 - this._y) * 100;
    this.handle.style.left = `${px}%`;
    this.handle.style.top = `${py}%`;
  }

  updateAria() {
    this.setAttribute('aria-valuemin', '0.5');
    this.setAttribute('aria-valuemax', '2.0');
    this.setAttribute('aria-valuenow', this._x.toFixed(2));
    this.setAttribute('aria-valuetext',
      `Formant Warp ${this._x.toFixed(2)}x, Carve Depth -${(this._y * 36.0).toFixed(1)} decibels`
    );
  }
}
customElements.define('accessible-xy-ribbon', AccessibleXYRibbon);
