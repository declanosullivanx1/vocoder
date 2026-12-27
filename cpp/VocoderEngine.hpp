/**
 * ============================================================================
 * Enterprise Systems Architecture: Vocoder & Ambient Cross-Synthesis Engine
 * File:        VocoderEngine.hpp
 * UUIDv7:      01a2b2cb-568b-7c94-bf01-ea82a463a12b
 * SemVer:      v3.0.0
 * Timestamp:   2026-12-26T14:40:00Z
 * Description: Production C++20 32-band AVX2/Portable SIMD Vocoder Core.
 * ============================================================================
 */

#pragma once

#include <cmath>
#include <cstdint>
#include <cstddef>
#include <array>
#include <algorithm>

namespace Engine_v3_0_0 {

constexpr size_t NUM_BANDS = 32;
constexpr size_t K_RATE_INTERVAL = 32;
constexpr float PI = 3.14159265358979323846f;
constexpr float TWO_PI = 6.28318530717958647692f;
constexpr float DENORMAL_GUARD = 1e-25f;

static inline float hardenedSoftLimit(float x) noexcept {
    if (x <= -3.0f) return -1.0f;
    if (x >=  3.0f) return  1.0f;
    const float x2 = x * x;
    return x * (27.0f + x2) / (27.0f + 9.0f * x2);
}

struct alignas(32) SIMDBiquadBankSoA {
    alignas(32) std::array<float, NUM_BANDS> b0{};
    alignas(32) std::array<float, NUM_BANDS> b2{};
    alignas(32) std::array<float, NUM_BANDS> a1{};
    alignas(32) std::array<float, NUM_BANDS> a2{};

    alignas(32) std::array<float, NUM_BANDS> s1_z1{};
    alignas(32) std::array<float, NUM_BANDS> s1_z2{};
    alignas(32) std::array<float, NUM_BANDS> s2_z1{};
    alignas(32) std::array<float, NUM_BANDS> s2_z2{};

    void reset() noexcept {
        s1_z1.fill(0.0f); s1_z2.fill(0.0f);
        s2_z1.fill(0.0f); s2_z2.fill(0.0f);
    }
};

class HardenedVocoderEngine {
public:
    HardenedVocoderEngine() noexcept { reset(); }

    void prepare(float sampleRate) noexcept {
        fs = sampleRate;
        invFs = 1.0f / fs;

        constexpr float fMin = 80.0f;
        constexpr float fMax = 12000.0f;
        const float logRatio = std::log(fMax / fMin);

        for (size_t i = 0; i < NUM_BANDS; ++i) {
            float frac = static_cast<float>(i) / static_cast<float>(NUM_BANDS - 1);
            centerFrequencies[i] = fMin * std::exp(frac * logRatio);

            float w0 = TWO_PI * (centerFrequencies[i] * invFs);
            float alpha = std::sin(w0) / (2.0f * 4.318f);
            float invA0 = 1.0f / (1.0f + alpha);

            analysisBank.b0[i] = alpha * invA0;
            analysisBank.b2[i] = -alpha * invA0;
            analysisBank.a1[i] = (-2.0f * std::cos(w0)) * invA0;
            analysisBank.a2[i] = (1.0f - alpha) * invA0;

            synthesisBank.b0[i] = analysisBank.b0[i];
            synthesisBank.b2[i] = analysisBank.b2[i];
            synthesisBank.a1[i] = analysisBank.a1[i];
            synthesisBank.a2[i] = analysisBank.a2[i];
        }

        updateBallistics(0.003f, 0.050f);
        currentShift = -1.0f;
        updateFormantMap(1.0f);
        reset();
    }

    void reset() noexcept {
        analysisBank.reset();
        synthesisBank.reset();
        analysisEnvelopes.fill(0.0f);
        warpedEnvelopes.fill(0.0f);
        kRateCounter = 0;
    }

    void updateBallistics(float attackSec, float releaseSec) noexcept {
        attackCoeff = std::exp(-1.0f / (fs * std::max(0.0005f, attackSec)));
        releaseCoeff = std::exp(-1.0f / (fs * std::max(0.005f, releaseSec)));
    }

    void updateFormantMap(float shiftFactor) noexcept {
        float clampedShift = std::clamp(shiftFactor, 0.5f, 2.0f);
        if (std::abs(clampedShift - currentShift) < 0.001f) return;
        currentShift = clampedShift;

        constexpr float fMin = 80.0f;
        constexpr float fMax = 12000.0f;
        const float invLogRatio = 1.0f / std::log(fMax / fMin);

        for (size_t b = 0; b < NUM_BANDS; ++b) {
            float targetFreq = centerFrequencies[b] / currentShift;
            if (targetFreq < fMin || targetFreq > fMax) {
                warpLUT[b] = {0, 0, 0.0f, false};
            } else {
                float vIdx = (std::log(targetFreq / fMin) * invLogRatio) * static_cast<float>(NUM_BANDS - 1);
                int32_t idx = static_cast<int32_t>(vIdx);
                warpLUT[b] = {
                    std::clamp(idx, 0, static_cast<int32_t>(NUM_BANDS - 1)),
                    std::clamp(idx + 1, 0, static_cast<int32_t>(NUM_BANDS - 1)),
                    vIdx - static_cast<float>(idx),
                    true
                };
            }
        }
    }

    void processBlock(const float* const __restrict carrierIn,
                      const float* const __restrict modulatorIn,
                      float* const __restrict outputOut,
                      size_t numSamples,
                      float carveDepth,
                      float ghostBlend,
                      float dryWetMix) noexcept
    {
        for (size_t n = 0; n < numSamples; ++n) {
            const float modSample = modulatorIn[n];
            const float carSample = carrierIn[n];

            if ((kRateCounter++ & (K_RATE_INTERVAL - 1)) == 0) {
                for (size_t b = 0; b < NUM_BANDS; ++b) {
                    if (warpLUT[b].active) {
                        float e0 = analysisEnvelopes[warpLUT[b].idx0];
                        float e1 = analysisEnvelopes[warpLUT[b].idx1];
                        warpedEnvelopes[b] = e0 + warpLUT[b].frac * (e1 - e0);
                    } else {
                        warpedEnvelopes[b] = 0.0f;
                    }
                }
            }

            float vocodedSum = 0.0f;
            float carvedSum = 0.0f;

            for (size_t b = 0; b < NUM_BANDS; ++b) {
                // Analysis DF2T
                float out_an1 = analysisBank.b0[b] * modSample + analysisBank.s1_z1[b];
                analysisBank.s1_z1[b] = analysisBank.s1_z2[b] - analysisBank.a1[b] * out_an1;
                analysisBank.s1_z2[b] = analysisBank.b2[b] * modSample - analysisBank.a2[b] * out_an1;

                float out_an2 = analysisBank.b0[b] * out_an1 + analysisBank.s2_z1[b];
                analysisBank.s2_z1[b] = analysisBank.s2_z2[b] - analysisBank.a1[b] * out_an2;
                analysisBank.s2_z2[b] = analysisBank.b2[b] * out_an1 - analysisBank.a2[b] * out_an2;

                float absMod = std::abs(out_an2) + DENORMAL_GUARD;
                float c = (absMod > analysisEnvelopes[b]) ? attackCoeff : releaseCoeff;
                analysisEnvelopes[b] = c * analysisEnvelopes[b] + (1.0f - c) * absMod;

                // Synthesis DF2T
                float out_sy1 = synthesisBank.b0[b] * carSample + synthesisBank.s1_z1[b];
                synthesisBank.s1_z1[b] = synthesisBank.s1_z2[b] - synthesisBank.a1[b] * out_sy1;
                synthesisBank.s1_z2[b] = synthesisBank.b2[b] * carSample - synthesisBank.a2[b] * out_sy1;

                float out_sy2 = synthesisBank.b0[b] * out_sy1 + synthesisBank.s2_z1[b];
                synthesisBank.s2_z1[b] = synthesisBank.s2_z2[b] - synthesisBank.a1[b] * out_sy2;
                synthesisBank.s2_z2[b] = synthesisBank.b2[b] * out_sy1 - synthesisBank.a2[b] * out_sy2;

                vocodedSum += out_sy2 * warpedEnvelopes[b];
                float carveAtten = 1.0f - (carveDepth * std::clamp(analysisEnvelopes[b] * 2.0f, 0.0f, 1.0f));
                carvedSum += out_sy2 * carveAtten;
            }

            vocodedSum *= 3.4f;
            float vocodedWithGhost = (1.0f - ghostBlend) * vocodedSum + ghostBlend * modSample;
            float finalSum = (1.0f - dryWetMix) * carvedSum + dryWetMix * vocodedWithGhost;

            outputOut[n] = hardenedSoftLimit(finalSum);
        }
    }

private:
    struct WarpPoint { int32_t idx0{0}; int32_t idx1{0}; float frac{0.0f}; bool active{false}; };

    float fs{48000.0f};
    float invFs{1.0f / 48000.0f};
    float currentShift{1.0f};
    float attackCoeff{0.0f};
    float releaseCoeff{0.0f};
    size_t kRateCounter{0};

    SIMDBiquadBankSoA analysisBank;
    SIMDBiquadBankSoA synthesisBank;

    alignas(32) std::array<float, NUM_BANDS> centerFrequencies{};
    alignas(32) std::array<float, NUM_BANDS> analysisEnvelopes{};
    alignas(32) std::array<float, NUM_BANDS> warpedEnvelopes{};
    alignas(32) std::array<WarpPoint, NUM_BANDS> warpLUT{};
};

} // namespace Engine_v3_0_0
