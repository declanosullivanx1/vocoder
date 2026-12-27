/**
 * UUIDv7:    01a2b2cb-568b-7f0b-a9e0-71339ff1ba95
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 * Description: Lock-free SPSC Circular RingBuffer backed by SharedArrayBuffer.
 */

export class SharedAudioRingBuffer {
  constructor(sharedBuffer) {
    this.buffer = sharedBuffer;
    this.state = new Int32Array(this.buffer, 0, 3);
    this.capacity = this.state[2];
    this.storage = new Float32Array(this.buffer, 16, this.capacity);
  }

  static create(capacity) {
    const headerBytes = 16;
    const storageBytes = capacity * Float32Array.BYTES_PER_ELEMENT;
    const sab = new SharedArrayBuffer(headerBytes + storageBytes);

    const state = new Int32Array(sab, 0, 3);
    state[0] = 0;        // writeIndex
    state[1] = 0;        // readIndex
    state[2] = capacity; // capacity
    return sab;
  }

  availableRead() {
    const write = Atomics.load(this.state, 0);
    const read = Atomics.load(this.state, 1);
    let diff = write - read;
    if (diff < 0) diff += this.capacity;
    return diff;
  }

  availableWrite() {
    return this.capacity - 1 - this.availableRead();
  }

  push(elements) {
    const len = elements.length;
    if (this.availableWrite() < len) return false;

    const write = Atomics.load(this.state, 0);
    const end = Math.min(len, this.capacity - write);

    this.storage.set(elements.subarray(0, end), write);
    if (len > end) {
      this.storage.set(elements.subarray(end, len), 0);
    }

    Atomics.store(this.state, 0, (write + len) % this.capacity);
    return true;
  }

  pull(outputArray) {
    const len = outputArray.length;
    if (this.availableRead() < len) return false;

    const read = Atomics.load(this.state, 1);
    const end = Math.min(len, this.capacity - read);

    outputArray.set(this.storage.subarray(read, read + end), 0);
    if (len > end) {
      outputArray.set(this.storage.subarray(0, len - end), end);
    }

    Atomics.store(this.state, 1, (read + len) % this.capacity);
    return true;
  }
}
