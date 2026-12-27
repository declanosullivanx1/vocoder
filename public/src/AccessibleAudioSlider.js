/**
 * UUIDv7:    01a2b2cb-568b-7c39-ac33-28f18cd42c9c
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 * Description: Input-sanitized audio slider with tabular numeric displays
 *              and unit formatting. Enforces WCAG 2.2 touch targets.
 */

export class AccessibleAudioSlider extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.label = this.getAttribute('label') || 'Control';
    this.unit = this.getAttribute('unit') || '';
    this.min = parseFloat(this.getAttribute('min')) || 0.0;
    this.max = parseFloat(this.getAttribute('max')) || 1.0;
    this.step = parseFloat(this.getAttribute('step')) || 0.01;
    this.value = parseFloat(this.getAttribute('value')) || this.min;

    this.render();
    this.bindEvents();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          font-size: 0.8125rem;
          color: #a1a1aa;
        }
        .readout {
          font-family: ui-monospace, SFMono-Regular, monospace;
          font-variant-numeric: tabular-nums;
          color: #f4f4f5;
          font-weight: 500;
        }
        .slider-track {
          position: relative;
          display: flex;
          align-items: center;
          height: 32px; /* 32px touch target */
        }
        input[type="range"] {
          width: 100%;
          height: 6px;
          accent-color: #3b82f6;
          cursor: pointer;
          margin: 0;
        }
        input[type="range"]:focus-visible {
          outline: 2px solid #38bdf8;
          outline-offset: 4px;
        }
      </style>
      <div class="header">
        <label id="lbl">${this.label}</label>
        <span class="readout" id="display">${this.formatValue(this.value)}</span>
      </div>
      <div class="slider-track">
        <input type="range"
               id="range"
               aria-labelledby="lbl"
               min="${this.min}"
               max="${this.max}"
               step="${this.step}"
               value="${this.value}" />
      </div>
    `;
    this.range = this.shadowRoot.getElementById('range');
    this.display = this.shadowRoot.getElementById('display');
  }

  formatValue(v) {
    if (this.unit === 'ms') return `${(v * 1000).toFixed(1)} ms`;
    if (this.unit === 'dB') return `-${(v * 36.0).toFixed(1)} dB`;
    if (this.unit === '%') return `${(v * 100).toFixed(0)} %`;
    return `${v.toFixed(2)} ${this.unit}`.trim();
  }

  bindEvents() {
    this.range.addEventListener('input', (e) => {
      let raw = parseFloat(e.target.value);
      // Hard boundary sanitization against NaN / Infinity
      if (isNaN(raw) || !isFinite(raw)) raw = this.min;
      this.value = Math.min(Math.max(raw, this.min), this.max);

      this.display.textContent = this.formatValue(this.value);
      this.range.setAttribute('aria-valuetext', this.formatValue(this.value));

      this.dispatchEvent(new CustomEvent('param-change', {
        detail: { value: this.value },
        bubbles: true,
        composed: true
      }));
    });
  }
}
customElements.define('accessible-audio-slider', AccessibleAudioSlider);
