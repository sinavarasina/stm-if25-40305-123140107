# Tugas 3 - Pelacakan Napas dari Gerak Bahu

> [!CAUTION]
> Tugas ini dikerjakan dengan bantuan LLM menggunakan [GEMINI, WORK, NEON medium](https://share.gemini.google/xXMOlJDa3sTb) dan `agy-cli` untuk kode.

- **URL App:** https://sinavarasina.github.io/stm-if25-40305-123140107/
- **Video Demo:** https://youtu.be/9i3Y93RkRDE

## Cara Pakai

1. Buka URL app dan tunggu status menjadi **Siap**.
2. Pilih metode (**Klasik** atau **Pose**), klik **Mulai**, lalu izinkan kamera.
3. Duduk tegak dengan jarak 50-80 cm sehingga kedua bahu terlihat jelas.
4. Pada mode **Klasik**, klik dan seret kotak ROI di area tepi bahu.
5. Tunggu ~10 detik sampai angka laju napas dan grafik sinyal muncul.

## Rancangan Pipeline

```text
Webcam (RGBA)
  |-- Metode A (Klasik): Grayscale -> GaussianBlur -> CLAHE -> GoodFeaturesToTrack -> Lucas-Kanade -> median dy -> y(t)
  |-- Metode B (Pose)  : MediaPipe Pose (titik 11 & 12) -> cek visibility -> -y_mid / lebar_bahu -> y(t)
  v
Sliding Window (25 dtk) -> Resampling (15 Hz) -> Linear Detrend -> Band-pass Butterworth (0.1-0.7 Hz, SOS) -> Periodogram Hann -> EMA -> BPM
```

_(TODO: lengkapi penjelasan alasan tiap langkah dengan bahasa sendiri.)_

### Parameter Utama

| Parameter | Nilai |
|---|---|
| Window sinyal | 25 detik (minimal 10 detik) |
| Target resampling | 15 Hz |
| Band-pass filter | 0.1 - 0.7 Hz (order 3, zero-phase SOS) |
| Update BPM | 0.5 detik, EMA alpha 0.25 |
| Visibility pose | >= 0.5 |
| Fitur klasik | Maksimal 25 titik (re-deteksi jika < 5) |

## Perbandingan Sinyal (Mentah vs Terfilter)

![Perbandingan sinyal napas 1](assets/signal_compare_1.jpg)

![Perbandingan sinyal napas 2](assets/signal_compare_2.jpg)

## Uji Mandiri

| Kondisi | Manual (BPM) | Klasik (BPM) | Galat Klasik | Pose (BPM) | Galat Pose |
|---|---:|---:|---:|---:|---:|
| Napas pelan | - | - | - | - | - |
| Napas normal | - | - | - | - | - |
| Napas cepat | - | - | - | - | - |

## Kesimpulan & Keterbatasan

_(TODO: isi kesimpulan metode/preprocessing terbaik dan keterbatasan dari hasil uji mandiri.)_

## Struktur Direktori

```text
03_respiratory_tracking/
├── assets/             # Screenshot hasil perbandingan sinyal
├── python/
│   ├── contracts/      # Kontrak tipe dan factory output
│   ├── signal_proc/    # Buffer, resampling, detrend, bandpass, estimasi BPM
│   ├── tracking/       # Metode klasik, pose, FPS, session
│   ├── pipeline.py     # Entry point worker
│   └── tests/          # Unit test pytest
└── webstack/
    └── src/
        ├── app/        # Komposisi utama
        ├── components/ # UI kamera, kontrol, metrik, grafik, log console
        ├── hooks/      # State kamera, loop frame, sesi, tema, log
        ├── services/   # Frame grabber dan MediaPipe Pose Landmarker
        ├── types/      # Kontrak TypeScript
        └── workers/    # Pyodide Web Worker dan handler pipeline
```

## Development

Python (dari root repositori):

```bash
uv sync
uv run pytest
uv run ruff check
uv run ruff format --check
uv run ty check
```

Frontend (`03_respiratory_tracking/webstack`):

```bash
cd 03_respiratory_tracking/webstack
npm ci
npm run dev
```

Build & cek kualitas kode:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run build
```

## Privasi

Video kamera diproses 100% lokal di browser dan tidak pernah disimpan atau dikirim ke server.
