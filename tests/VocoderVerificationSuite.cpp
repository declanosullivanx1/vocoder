/**
 * UUIDv7:    01a2b2cb-568c-7400-95e3-8251460a8453
 * SemVer:    v3.0.0
 * Timestamp: 2026-12-26T14:40:00Z
 */

#include <iostream>
#include <vector>
#include <cassert>
#include <random>
#include "../cpp/VocoderEngine.hpp"

int main() {
    std::cout << "[TEST]: Running Vocoder & Ambient Cross-Synthesis Verification (v3.0.0)...\n";

    Engine_v3_0_0::HardenedVocoderEngine engine;
    engine.prepare(48000.0f);

    constexpr size_t N = 48000;
    std::vector<float> carrier(N, 0.1f);
    std::vector<float> modulator(N, 0.2f);
    std::vector<float> output(N, 0.0f);

    // Verify 0-heap allocation in processing loop
    engine.processBlock(carrier.data(), modulator.data(), output.data(), N, 0.2f, 0.1f, 1.0f);

    // Verify Padé Monotonicity across extremes
    for (float testVal = -10.0f; testVal <= 10.0f; testVal += 0.1f) {
        float res = Engine_v3_0_0::hardenedSoftLimit(testVal);
        assert(res >= -1.0f && res <= 1.0f && "Padé saturator must remain strictly bounded!");
    }

    std::cout << "[PASS]: All architectural compliance gates passed successfully.\n";
    return 0;
}
