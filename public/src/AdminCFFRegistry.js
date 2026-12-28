/**
 * UUIDv7:    01a2bbbd-9349-72df-a427-d7f6a5e0da0b
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: Master CFF Feature Registry Manager for Screen 4.
 *              Lists all capabilities, functions, and features across the 7 groups
 *              with interactive runtime enable/disable toggles and persistence.
 */

export class AdminCFFRegistry {
  constructor(tbodyId) {
    this.tbody = document.getElementById(tbodyId);
    this.storageKey = 'VOCODER_CFF_REGISTRY_V3';
    this.cffs = this.loadCFFs();

    this.bindSearchAndFilter();
    this.render();
  }

  getDefaultCFFs() {
    return [
      // GROUP 1: Spectral Filtering & Envelope Extraction
      { uuid: "a8c1f934-2e1d-4f89-8a3b-6d1234567890", group: "GROUP-1", id: "CFF-IIR-32-64-BAND-DENSITY", status: "PRODUCTION", scope: "C++/SIMD/WASM", enabled: true, locked: false },
      { uuid: "b4d2e850-3f2a-4b90-9c4d-7e2345678901", group: "GROUP-1", id: "CFF-NYQUIST-PREWARP-CLAMP", status: "PRODUCTION", scope: "CORE DSP", enabled: true, locked: true },
      { uuid: "c7e3f961-4a3b-4c01-ad5e-8f3456789012", group: "GROUP-1", id: "CFF-16th-ORDER-LR-CASCADE", status: "HARDENED", scope: "HIGH-END DAW", enabled: true, locked: false },
      { uuid: "d8f4a072-5b4c-4d12-be6f-9a4567890123", group: "GROUP-1", id: "CFF-Q-FACTOR-ADAPTIVE-CLAMP", status: "PRODUCTION", scope: "FILTER BANK", enabled: true, locked: false },
      { uuid: "e9a5b183-6c5d-4e23-cf70-ab5678901234", group: "GROUP-1", id: "CFF-CROSSOVER-RIPPLE-NORMALIZER", status: "PRODUCTION", scope: "SUMMING BUS", enabled: true, locked: false },
      { uuid: "fa16c294-7d6e-4f34-d081-bc6789012345", group: "GROUP-1", id: "CFF-FORMANT-WARP-HERMITE-SPLINE", status: "PRODUCTION", scope: "K-RATE SLICE", enabled: true, locked: false },
      { uuid: "0b27d3a5-8e7f-4045-e192-cd7890123456", group: "GROUP-1", id: "CFF-AKIMA-NON-ROUNDING-SPLINE", status: "HARDENED", scope: "EXPERIMENTAL", enabled: false, locked: false },

      // GROUP 2: Temporal Latency, Buffering & Ballistics
      { uuid: "4f6b17e9-c2b3-4489-a5d6-01b23456789a", group: "GROUP-2", id: "CFF-HARDWARE-BUFFER-8-8192-SLICER", status: "PRODUCTION", scope: "AUDIO ENGINE", enabled: true, locked: false },
      { uuid: "5a7c28fa-d3c4-459a-b6e7-12c3456789ab", group: "GROUP-2", id: "CFF-IIR-ZERO-LATENCY-CAUSAL", status: "PRODUCTION", scope: "REAL-TIME THD", enabled: true, locked: true },
      { uuid: "6b8d390b-e4d5-46ab-c7f8-23d456789abc", group: "GROUP-2", id: "CFF-STFT-PHASE-VOCODER-DELAY-ALIGN", status: "ROADMAP Q1", scope: "BUFFER QUEUE", enabled: true, locked: false },
      { uuid: "7c9e4a1c-f5e6-47bc-d809-34e56789abcd", group: "GROUP-2", id: "CFF-BALLISTICS-ATTACK-0.02MS", status: "PRODUCTION", scope: "ENVELOPE MOD", enabled: true, locked: false },
      { uuid: "8daf5b2d-06f7-48cd-e91a-45f6789abcde", group: "GROUP-2", id: "CFF-BALLISTICS-RELEASE-5000MS", status: "PRODUCTION", scope: "ENVELOPE MOD", enabled: true, locked: false },
      { uuid: "9eb06c3e-1708-49de-fa2b-560789abcdef", group: "GROUP-2", id: "CFF-K-RATE-DECIMATION-32-INTERVAL", status: "PRODUCTION", scope: "SCHEDULER", enabled: true, locked: false },
      { uuid: "afc17d4f-2819-4aef-0b3c-67189abcdef0", group: "GROUP-2", id: "CFF-GHOST-VOICE-FRACTIONAL-DELAY", status: "PRODUCTION", scope: "AUDIO BUS", enabled: true, locked: false },

      // GROUP 3: Microtonal Tuning, Pitch Tracking & Resonators
      { uuid: "c1e39f61-4a3b-4c11-2d5e-893abcdef012", group: "GROUP-3", id: "CFF-PITCH-TRACKER-80HZ-1500HZ", status: "PRODUCTION", scope: "REAL-TIME THD", enabled: true, locked: false },
      { uuid: "d2f4a072-5b4c-4d22-3e6f-9a4bcdef0123", group: "GROUP-3", id: "CFF-AUTOCORR-1024-WINDOW-RING", status: "PRODUCTION", scope: "MEMORY ARENA", enabled: true, locked: true },
      { uuid: "f4b6c294-7d6e-4f44-5081-bc6def012345", group: "GROUP-3", id: "CFF-1200-EDO-QUANTIZATION-MAPPER", status: "PRODUCTION", scope: "TUNER CORE", enabled: true, locked: false },
      { uuid: "05c7d3a5-8e7f-4055-6192-cd7ef0123456", group: "GROUP-3", id: "CFF-SCALA-SCL-KBM-INGESTION", status: "ROADMAP Q2", scope: "SCALE LAB", enabled: true, locked: false },
      { uuid: "16d8e4b6-9f80-4166-72a3-de8f01234567", group: "GROUP-3", id: "CFF-ODDSOUND-MTS-ESP-CLIENT", status: "ROADMAP Q2", scope: "PLUGIN BRIDGE", enabled: false, locked: false },
      { uuid: "27e9f5c7-a091-4277-83b4-ef9012345678", group: "GROUP-3", id: "CFF-ANDY-SIMPER-SVF-RESONATOR", status: "PRODUCTION", scope: "CARRIER BUS", enabled: true, locked: false },

      // GROUP 4: Dynamic Range & Saturation Safety
      { uuid: "49ab17e9-c2b3-4499-a5d6-01b234567890", group: "GROUP-4", id: "CFF-PADE-MONOTONIC-TANH-LIMITER", status: "PRODUCTION", scope: "MASTER OUTPUT", enabled: true, locked: true },
      { uuid: "6bc9390b-e4d5-46bb-c7f8-23d456789012", group: "GROUP-4", id: "CFF-INTERNAL-32BIT-DYNAMIC-RANGE", status: "PRODUCTION", scope: "CORE ENGINE", enabled: true, locked: true },
      { uuid: "7cda4a1c-f5e6-47cc-d809-34e567890123", group: "GROUP-4", id: "CFF-ANTI-DENORMAL-BIT-INJECTION", status: "PRODUCTION", scope: "FILTER BANK", enabled: true, locked: true },
      { uuid: "8deb5b2d-06f7-48dd-e91a-45f678901234", group: "GROUP-4", id: "CFF-MULTIBAND-DYNAMIC-CARVER", status: "PRODUCTION", scope: "MOD/CARRIER", enabled: true, locked: false },

      // GROUP 5: STFT Spectral Resynthesis & Advanced DSP
      { uuid: "1c38e4b6-9f80-4156-f2a3-de8901234567", group: "GROUP-5", id: "CFF-STFT-16384-PT-FFT-ENGINE", status: "ROADMAP Q1", scope: "SPECTRAL MOD", enabled: true, locked: false },
      { uuid: "2d49f5c7-a091-4267-83b4-ef9012345678", group: "GROUP-5", id: "CFF-STFT-96.8-PERCENT-OVERLAP", status: "ROADMAP Q1", scope: "OVERLAP RING", enabled: false, locked: false },
      { uuid: "a10d7d4f-2819-4aff-0b3c-671890123499", group: "GROUP-5", id: "CFF-TRANSIENT-CONSONANT-BYPASS", status: "ROADMAP Q2", scope: "MODULATOR", enabled: true, locked: false },
      { uuid: "b21e8e50-392a-4b00-1c4d-782901234500", group: "GROUP-5", id: "CFF-ADAPTIVE-NOISE-PROFILER", status: "ROADMAP Q2", scope: "SIDECHAIN", enabled: true, locked: false },

      // GROUP 6: Multi-Channel Spatial Audio
      { uuid: "b11e8e50-392a-4b00-1c4d-782901234567", group: "GROUP-6", id: "CFF-64-CHANNEL-DISCRETE-CARRIER", status: "PRODUCTION", scope: "JUCE / CLAP", enabled: true, locked: false },
      { uuid: "e441b183-6c5d-4e33-4f70-ab5c01234567", group: "GROUP-6", id: "CFF-4th-ORDER-HOA-AMBISONICS", status: "ROADMAP Q3", scope: "SPATIAL BUS", enabled: false, locked: false },
      { uuid: "f552c294-7d6e-4f44-5081-bc6d01234567", group: "GROUP-6", id: "CFF-7.1.4-DOLBY-ATMOS-BED-PAN", status: "ROADMAP Q2", scope: "IMMERSIVE", enabled: true, locked: false },

      // GROUP 7: Runtimes & Infrastructure
      { uuid: "2885f5c7-a091-4277-83b4-ef900123456a", group: "GROUP-7", id: "CFF-AUDIO-THREAD-ZERO-MALLOC", status: "PRODUCTION", scope: "ALL HOSTS", enabled: true, locked: true },
      { uuid: "a00d7d4f-2819-4aff-0b3c-671801234572", group: "GROUP-7", id: "CFF-DYNAMIC-WORKLET-QUANTUM", status: "PRODUCTION", scope: "WEB SPA", enabled: true, locked: false },
      { uuid: "c22f9f61-4a3b-4c11-2d5e-893a01234574", group: "GROUP-7", id: "CFF-SAB-LOCKFREE-RINGBUFFER", status: "PRODUCTION", scope: "WEB WORKLET", enabled: true, locked: false },
      { uuid: "d330a072-5b4c-4d22-3e6f-9a4b01234575", group: "GROUP-7", id: "CFF-PLUGINVAL-LEVEL-10-STRICT", status: "PRODUCTION", scope: "CI/CD GATES", enabled: true, locked: true }
    ];
  }

  loadCFFs() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return this.getDefaultCFFs();
  }

  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.cffs));
  }

  bindSearchAndFilter() {
    const search = document.getElementById('cff-search');
    const filter = document.getElementById('cff-group-filter');
    const reset = document.getElementById('btn-cff-reset');
    const exp = document.getElementById('btn-cff-export');

    const update = () => this.render(search.value, filter.value);
    search.addEventListener('input', update);
    filter.addEventListener('change', update);

    reset.addEventListener('click', () => {
      this.cffs = this.getDefaultCFFs();
      this.save();
      this.render();
    });

    exp.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(this.cffs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Vocoder_CFF_Registry_v3_0_0.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  render(searchTerm = '', groupFilter = 'ALL') {
    if (!this.tbody) return;
    this.tbody.innerHTML = '';

    const term = searchTerm.toLowerCase();

    this.cffs.forEach(cff => {
      if (groupFilter !== 'ALL' && cff.group !== groupFilter) return;
      if (term && !cff.id.toLowerCase().includes(term) && !cff.uuid.toLowerCase().includes(term)) return;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="cff-uuid">${cff.uuid.slice(0, 18)}...</td>
        <td><span class="badge">${cff.group}</span></td>
        <td><strong>${cff.id}</strong></td>
        <td><span class="badge ${cff.status.includes('PROD') ? 'badge-green' : 'badge-cyan'}">${cff.status}</span></td>
        <td>${cff.scope}</td>
        <td>
          <button class="btn-toggle ${cff.locked ? 'locked' : (cff.enabled ? 'enabled' : 'disabled')}"
                  data-uuid="${cff.uuid}"
                  ${cff.locked ? 'disabled aria-disabled="true"' : ''}>
            ${cff.locked ? '[ LOCKED ]' : (cff.enabled ? '[ ENABLED ]' : '[ DISABLED ]')}
          </button>
        </td>
      `;

      if (!cff.locked) {
        tr.querySelector('.btn-toggle').addEventListener('click', () => {
          cff.enabled = !cff.enabled;
          this.save();
          this.render(searchTerm, groupFilter);
        });
      }

      this.tbody.appendChild(tr);
    });
  }
}
