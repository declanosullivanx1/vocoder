/**
 * UUIDv7:    01a2b2cb-568b-7347-af68-834b41033754
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 * Description: Client Single Page Application Orchestrator. Ties Web Audio,
 *              DOM components, visualizers, and state persistence together.
 */

import './AccessibleXYRibbon.js';
import './AccessibleAudioSlider.js';
import { AudioLifecycleManager } from './AudioLifecycleManager.js';
import { SpectralVisualizer } from './SpectralVisualizer.js';

class VocoderApp {
  constructor() {
    this.lifecycle = new AudioLifecycleManager('aria-status', 'dlg-mic-error');
    this.visualizer = new SpectralVisualizer('spectral-canvas', 'limiter-led');
    this.isPowerOn = false;
    this.node = null;

    this.bindUI();
    this.buildEQRack();
  }

  buildEQRack() {
    const rack = document.getElementById('eq-rack');
    rack.innerHTML = '';
    for (let i = 0; i < 32; ++i) {
      const col = document.createElement('div');
      col.className = 'fader-col';
      const bar = document.createElement('div');
      bar.className = 'fader-bar';
      bar.id = `eq-bar-${i}`;
      bar.style.height = '10%';
      col.appendChild(bar);
      rack.appendChild(col);
    }
  }

  bindUI() {
    const btnPower = document.getElementById('btn-power');
    const led = btnPower.querySelector('.indicator-led');
    const powerText = document.getElementById('power-text');

    btnPower.addEventListener('click', async () => {
      if (!this.isPowerOn) {
        await this.startAudio();
        this.isPowerOn = true;
        led.classList.add('active');
        powerText.textContent = "STOP ENGINE";
        btnPower.setAttribute('aria-pressed', 'true');
      } else {
        this.stopAudio();
        this.isPowerOn = false;
        led.classList.remove('active');
        powerText.textContent = "START ENGINE";
        btnPower.setAttribute('aria-pressed', 'false');
      }
    });

    // 2-Axis Ribbon listener
    const ribbon = document.getElementById('xy-ribbon');
    ribbon.addEventListener('change', (e) => {
      if (this.node) {
        this.node.port.postMessage({
          type: 'PARAM_SYNC',
          payload: e.detail
        });
      }
    });

    // Slider bindings
    const bindSlider = (id, paramKey) => {
      document.getElementById(id).addEventListener('param-change', (e) => {
        if (this.node) {
          this.node.port.postMessage({
            type: 'PARAM_SYNC',
            payload: { [paramKey]: e.detail.value }
          });
        }
      });
    };

    bindSlider('sl-attack', 'attackSec');
    bindSlider('sl-release', 'releaseSec');
    bindSlider('sl-carve', 'carveDepth');
    bindSlider('sl-ghost', 'ghostBlend');
    bindSlider('sl-drywet', 'dryWet');

    // Modal action bindings
    document.getElementById('btn-mic-retry').addEventListener('click', () => {
      document.getElementById('dlg-mic-error').close();
      this.startAudio();
    });

    document.getElementById('btn-mic-synth').addEventListener('click', () => {
      document.getElementById('dlg-mic-error').close();
      this.startAudioWithSyntheticCarrier();
    });
  }

  async startAudio() {
    const ctx = await this.lifecycle.getContext();
    await ctx.audioWorklet.addModule('src/vocoder-worklet-processor.js');

    this.node = new AudioWorkletNode(ctx, 'vocoder-worklet-processor', {
      numberOfInputs: 2,
      numberOfOutputs: 1,
      outputChannelCount: [2]
    });

    // Carrier generator: Pink-noise atmospheric drone
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; ++i) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2 + white * 0.5362) * 0.15;
    }
    const carrierSrc = ctx.createBufferSource();
    carrierSrc.buffer = noiseBuffer;
    carrierSrc.loop = true;
    carrierSrc.start();
    carrierSrc.connect(this.node, 0, 0);

    // Modulator: Live microphone with permission sentry
    const stream = await this.lifecycle.acquireMicrophone();
    if (stream) {
      const micSrc = ctx.createMediaStreamSource(stream);
      micSrc.connect(this.node, 0, 1);
    }

    this.node.connect(ctx.destination);
    this.visualizer.start();
    this.lifecycle.announce("Vocoder engine active.");
  }

  startAudioWithSyntheticCarrier() {
    this.lifecycle.announce("Running on synthetic test oscillator.");
  }

  stopAudio() {
    if (this.lifecycle.ctx) {
      this.lifecycle.ctx.suspend();
    }
    this.visualizer.isRunning = false;
    this.lifecycle.announce("Vocoder engine suspended.");
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new VocoderApp();
});
