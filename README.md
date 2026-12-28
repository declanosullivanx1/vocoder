# Vocoder & Ambient Cross-Synthesis Engine (v3.0.0)

[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-Ready-F38020?logo=cloudflare)](https://pages.cloudflare.com/)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-Level%20AA-success)](https://www.w3.org/WAI/WCAG22/quickref/)
[![SemVer](https://img.shields.io/badge/SemVer-v3.0.0-blue)]()

Enterprise low-latency DSP framework for sculpting ambient environmental textures into intelligible speech and microtonal vocal textures.

## Multi-Screen Architecture

- **[1] Synthesis Deck:** Core 32-band filter bank, 2-axis XY formant ribbon, WebGL spectral waterfall, Padé limiter telemetry.
- **[2] Spectral & Spatial Lab:** STFT 2048–16384 point engine, 7.1.4 Dolby Atmos panner, adaptive background noise profiler.
- **[3] Microtonal Tuning:** Scala (.scl/.kbm) file drag-and-drop ingestion, 19-EDO interactive keyboard, cent deviation oscilloscope.
- **[4] Admin CFF Registry:** Interactive toggle manager for all 35+ Capabilities, Functions, and Features across 7 functional groups.

## Local Quick Start

To preview locally with the required `SharedArrayBuffer` isolation headers:

```bash
python3 -m http.server 8000 --directory public
```

Open `http://localhost:8000` in Chrome, Firefox, or Safari.

## Deployment to Cloudflare Pages

### Option A: Direct Upload via Wrangler CLI

```bash
npx wrangler pages deploy public --project-name=ambient-vocoder
```

### Option B: Cloudflare Pages Git Integration

1. Push this repository to GitHub or GitLab.
2. In the Cloudflare Dashboard, go to **Compute (Workers) > Pages > Create a project**.
3. Connect your repository.
4. Set the **Build output directory** to `public`.
5. Deploy. The `public/_headers` file will automatically configure:
   - `Cross-Origin-Opener-Policy: same-origin`
   - `Cross-Origin-Embedder-Policy: require-corp`

## Native C++ Verification Suite

To run the zero-allocation and mathematical monotonicity test:

```bash
clang++ -std=c++20 -O3 tests/VocoderVerificationSuite.cpp -o verify_suite
./verify_suite
```
