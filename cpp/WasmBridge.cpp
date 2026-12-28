/**
 * UUIDv7:    01a2bbbd-934a-73e0-b8a8-e41bf61dd785
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-28T08:21:33Z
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
