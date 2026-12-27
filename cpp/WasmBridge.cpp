/**
 * UUIDv7:    01a2b2cb-568c-7a9d-9d3a-357c8fdd43b5
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 */

#include "VocoderEngine.hpp"
#include <emscripten/emscripten.h>
#include <cstdlib>

extern "C" {

EMSCRIPTEN_KEEPALIVE
void* vocoder_create(float sampleRate) {
    auto* engine = new Engine_v3_0_0::HardenedVocoderEngine();
    engine->prepare(sampleRate);
    return reinterpret_cast<void*>(engine);
}

EMSCRIPTEN_KEEPALIVE
void vocoder_destroy(void* handle) {
    if (handle) delete reinterpret_cast<Engine_v3_0_0::HardenedVocoderEngine*>(handle);
}

EMSCRIPTEN_KEEPALIVE
void vocoder_process(void* handle, const float* carrier, const float* modulator, float* output, int numSamples, float carve, float ghost, float mix) {
    if (!handle) return;
    auto* engine = reinterpret_cast<Engine_v3_0_0::HardenedVocoderEngine*>(handle);
    engine->processBlock(carrier, modulator, output, static_cast<size_t>(numSamples), carve, ghost, mix);
}

}
