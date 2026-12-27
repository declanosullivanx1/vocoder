# Vocoder & Ambient Cross-Synthesis Engine (v3.0.0)

[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-Ready-F38020?logo=cloudflare)](https://pages.cloudflare.com/)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-Level%20AA-success)](https://www.w3.org/WAI/WCAG22/quickref/)
[![SemVer](https://img.shields.io/badge/SemVer-v3.0.0-blue)]()

Enterprise low-latency DSP framework for sculpting ambient environmental textures into intelligible speech and microtonal vocal textures.

## Features

- **32-Band Linkwitz-Riley Bank:** 24 dB/octave IIR bandpass analysis and synthesis filters.
- **Dynamic Carver:** Real-time sidechain spectral notches carved directly into noise beds.
- **Monotonic Padé Limiter:** Strictly monotonic Padé saturation preventing polarity inversion up to $+40\text{ dBFS}$.
- **Web Audio SPA:** Zero-copy `SharedArrayBuffer` ringbuffers and touch-compliant custom elements.
- **Cloudflare Pages Optimized:** Pre-configured with `COOP` and `COEP` security headers.

## Local Quick Start

To preview locally with required `SharedArrayBuffer` isolation headers:

```bash
python3 -m http.server 8000 --directory public
```

Open `http://localhost:8000` in Chrome, Firefox, or Safari.

## Deployment to Cloudflare Pages

### Option A: Direct Upload via Wrangler CLI

```bash
npx wrangler pages deploy public --project-name=ambient-vocoder
```

### Option B: Cloudflare Pages Dashboard

1. Push this repository to GitHub or GitLab.
2. In Cloudflare Dashboard, navigate to **Compute (Workers) > Pages > Create a project**.
3. Connect your repository.
4. Set **Build output directory** to `public`.
5. Deploy. `public/_headers` will automatically apply required isolation headers.

## C++ Verification Suite

To run the native C++ zero-allocation and mathematical monotonicity test:

```bash
clang++ -std=c++20 -O3 tests/VocoderVerificationSuite.cpp -o verify_suite
./verify_suite
```
