/**
 * UUIDv7:    01a2bbbd-934a-7d20-a9b4-9a4e0725b494
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
 * Description: Client Single Page Application Orchestrator and Screen Router.
 *              Ties Web Audio, all 4 screens, visualizers, and CFF registry together.
 */

import './AccessibleXYRibbon.js';
import './AccessibleAudioSlider.js';
import { AudioLifecycleManager } from './AudioLifecycleManager.js';
import { SpectralVisualizer } from './SpectralVisualizer.js';
import { SpectralSpatialLab } from './SpectralSpatialLab.js';
import { MicrotonalTuningLab } from './MicrotonalTuningLab.js';
import { AdminCFFRegistry } from './AdminCFFRegistry.js';

class VocoderApp {
  constructor() {
    this.lifecycle = new AudioLifecycleManager('aria-status', 'dlg-mic-error');
    this.visualizer = new SpectralVisualizer('spectral-canvas', 'limiter-led');
    this.spectralSpatialLab = new SpectralSpatialLab();
    this.microtonalLab = new MicrotonalTuningLab();
    this.cffRegistry = new AdminCFFRegistry('cff-tbody');

    this.isPowerOn = false;
    this.node = null;

    this.initRouter();
    this.bindUI();
    this.buildEQRack();
  }

  initRouter() {
    const tabs = document.querySelectorAll('.nav-tab');
    const panels = document.querySelectorAll('.view-panel');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        panels.forEach(p => {
          p.classList.remove('active');
          p.hidden = true;
        });

        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');

        const viewId = `view-${tab.dataset.view}`;
        const targetPanel = document.getElementById(viewId);
        if (targetPanel) {
          targetPanel.classList.add('active');
          targetPanel.hidden = false;
        }

        this.lifecycle.announce(`Navigated to ${tab.textContent.trim()}`);
      });
    });
  }

  buildEQRack() {
    const rack = document.getElementById('eq-rack');
    if (!rack) return;
    rack.innerHTML = '';
    for (let i = 0; i < 32; ++i) {
      const col = document.createElement('div');
      col.className = 'fader-col';
      const bar = document.createElement('div');
      bar.className = 'fader-bar';
      bar.id = `eq-bar-${i}`;
      bar.style.height = `${10 + Math.sin(i * 0.25) * 8}%`;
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

    const ribbon = document.getElementById('xy-ribbon');
    if (ribbon) {
      ribbon.addEventListener('change', (e) => {
        if (this.node) {
          this.node.port.postMessage({
            type: 'PARAM_SYNC',
            payload: e.detail
          });
        }
      });
    }

    const bindSlider = (id, paramKey) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('param-change', (e) => {
          if (this.node) {
            this.node.port.postMessage({
              type: 'PARAM_SYNC',
              payload: { [paramKey]: e.detail.value }
            });
          }
        });
      }
    };

    bindSlider('sl-attack', 'attackSec');
    bindSlider('sl-release', 'releaseSec');
    bindSlider('sl-carve', 'carveDepth');
    bindSlider('sl-ghost', 'ghostBlend');
    bindSlider('sl-drywet', 'dryWet');

    const retryBtn = document.getElementById('btn-mic-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        document.getElementById('dlg-mic-error').close();
        this.startAudio();
      });
    }

    const synthBtn = document.getElementById('btn-mic-synth');
    if (synthBtn) {
      synthBtn.addEventListener('click', () => {
        document.getElementById('dlg-mic-error').close();
        this.lifecycle.announce("Using test oscillator modulator.");
      });
    }
  }

  async startAudio() {
    const ctx = await this.lifecycle.getContext();
    await ctx.audioWorklet.addModule('src/vocoder-worklet-processor.js');

    this.node = new AudioWorkletNode(ctx, 'vocoder-worklet-processor', {
      numberOfInputs: 2,
      numberOfOutputs: 1,
      outputChannelCount: [2]
    });

    // Atmospheric noise carrier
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

    // Live microphone modulator
    const stream = await this.lifecycle.acquireMicrophone();
    if (stream) {
      const micSrc = ctx.createMediaStreamSource(stream);
      micSrc.connect(this.node, 0, 1);
    }

    this.node.connect(ctx.destination);
    this.visualizer.start();
    this.lifecycle.announce("Vocoder engine running.");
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
