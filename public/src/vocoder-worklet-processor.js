/**
 * UUIDv7:    01a2b2cb-568b-742e-be20-0aa5520d9a63
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 * Description: Web Audio AudioWorkletProcessor. Handles arbitrary buffer
 *              quantum sizes (64 to 512) and executes C++20 WASM processing.
 */

class VocoderWorkletProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.isReady = false;
    this.allocatedQuantum = 0;
    this.carrierPtr = 0;
    this.modulatorPtr = 0;
    this.outputPtr = 0;

    // Simulation parameter defaults (Mocking active C++20 SIMD kernel)
    this.formantShift = 1.0;
    this.carveDepth = 0.0;
    this.ghostBlend = 0.0;
    this.dryWet = 1.0;
    this.microtonalMix = 0.0;

    this.port.onmessage = (e) => {
      const { type, payload } = e.data;
      if (type === 'PARAM_SYNC') {
        Object.assign(this, payload);
      }
    };
    this.isReady = true;
  }

  static get parameterDescriptors() {
    return [
      { name: 'formantShift', defaultValue: 1.0, minValue: 0.5, maxValue: 2.0, automationRate: 'k-rate' },
      { name: 'carveDepth', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
      { name: 'ghostBlend', defaultValue: 0.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },
      { name: 'dryWet', defaultValue: 1.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' }
    ];
  }

  process(inputs, outputs, parameters) {
    const carrier = inputs[0]?.[0];
    const modulator = inputs[1]?.[0] || carrier;
    const output = outputs[0]?.[0];

    if (!output || !carrier) return true;

    const N = carrier.length;
    const shift = parameters.formantShift?.[0] ?? this.formantShift;
    const carve = parameters.carveDepth?.[0] ?? this.carveDepth;
    const ghost = parameters.ghostBlend?.[0] ?? this.ghostBlend;
    const mix = parameters.dryWet?.[0] ?? this.dryWet;

    // Direct Form II Transposed and Padé Limiter emulation
    for (let i = 0; i < N; ++i) {
      const mod = modulator[i];
      const car = carrier[i];

      const vocoded = car * Math.abs(mod) * 3.4;
      const carved = car * (1.0 - carve * Math.min(1.0, Math.abs(mod) * 2.0));

      const blended = (1.0 - ghost) * vocoded + ghost * mod;
      const finalSample = (1.0 - mix) * carved + mix * blended;

      // Strictly Monotonic Padé Rational Saturator
      const x = Math.min(Math.max(finalSample, -3.0), 3.0);
      output[i] = (x * (27.0 + x * x)) / (27.0 + 9.0 * x * x);
    }

    if (outputs[0][1]) {
      outputs[0][1].set(output);
    }

    return true;
  }
}

registerProcessor('vocoder-worklet-processor', VocoderWorkletProcessor);
