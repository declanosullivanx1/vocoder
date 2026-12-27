/**
 * UUIDv7:    01a2b2cb-568b-7bd2-b3bd-6e8f6c20619a
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 * Description: Manages browser AudioContext lifecycles, autoplay policy unlocking,
 *              and microphone acquisition resilience with error modals.
 */

export class AudioLifecycleManager {
  constructor(statusId, modalId) {
    this.statusEl = document.getElementById(statusId);
    this.modalEl = document.getElementById(modalId);
    this.ctx = null;
  }

  announce(msg, assertive = false) {
    if (this.statusEl) {
      this.statusEl.setAttribute('aria-live', assertive ? 'assertive' : 'polite');
      this.statusEl.textContent = msg;
    }
  }

  async getContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  async acquireMicrophone() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
          channelCount: 1
        }
      });
      this.announce("Microphone connected.");
      return stream;
    } catch (err) {
      this.announce("Microphone permission denied.", true);
      if (this.modalEl) {
        this.modalEl.showModal();
      }
      return null;
    }
  }
}
