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

Metode A (Klasik):  
1. Grayscale: karena grayscale sudah cukup untuk tracking pergerakan berdasarkan intensitas cahaya jadi tidak perlu RGB, dan komputasi lebih murah.  
2. GaussianBlur: untuk meredam noise grain dari sensor kamera agar tidak dianggap seperti sudut palso atau membuat pelacakan bergetar.  
3. CLAHE: meratakan kontras lokal pada area di bahu agar tepi bahu tetap jelas meski pencahayaan ruangan berubah atau baju gelap.  
4. GoodFeaturesToTrack: memilih hingga (maks 25) titik sudut yang kuat dalam frame dalam kotak ROI.  
5. Lucas-Kanade: melacak perpindahan titik titik tersebut dari frame sebelumnya ke frame sekarang.  
6. median dy -> y(t): mengambil nilai median dari gerak vertikal agar tidak rentan terhadap 1-2 titik liar/outlier, lalu membalik tanda -dy agar bahu naik bernilai positif, lalu di append/akumulasi menjadi sinyal di posisi y(t).  

Metode B (Pose):  
1. MediaPipe Pose (titik 11 & 12): mendeteksi secara langsung koordinat di bahu kiri (11) dan bahu kanan (12) secara otomatis tanpa perlu membuat ROI manual.  
2. Cek visibility: mengabaikan frame ketika bahu tidak terliohat jelas (visibility < 0.5) agar koordinat tebakan tidak salah dan merusak buffer sinyal.  
3. (-(y_kiri + y_kanan) / 2) / lebar_bahu -> y(t): rata rata tinggi kedua bahu (untuk menggabungkan nilai vertikal kedua bahu agar tetap stabil saat terjadi kemiringan namun tetap bertambah dan menurut ketika respirasi <karena 22 nya naik turun>), lalu minus agar arahnya berubah (tarik nafas nilai nya y naik, karena komputer y0 nya terkecil di atas), terakhir lebar bahu untuk normalisasi agar sinyal tetap konsisten meski jarak duduk dari kamera berubah.  

Pengolahan Sinyal & Estimasi BPM:  
- Sliding window (25s): menyimpan historu 25 detik terakhir (minimal 10 sebelum dihitung) karena perlu beberapa sikls untuk baca pola periodiknya.  
- Resample (15Hz): FPS webcam tidak konstan, sedangakn filter digital dan FFT mewajibkan jarak antar sample yang sama; 15 Hz cukup diatas ambang batas Teorema Nyquist-Shannon untuk nafas (~0.7Hz).  
- Linear Detrend: membuang drift akibat posture tubuh perlahan bergeser.  
- Butterworth Band-pass (0.1 - 0.7 Hz, SOS): filter agar mengambil nafas manusia (6-42 nafas/menit), dan membuang noise lambat (<0.1Hz) ataupun noise cepat (>0,7Hz). Bentuk SOS + sosfiltfilt agar stabil dan tidak meggeser fase di grafik.  
- Periodogram Hann: mengubah sinyal waktu menjadi spektrum daya frekuensi untuk mencari frekuensi domain nafas. Hann Window mengurangi kebocoran spektrum di tepi window, dan zero padding membuat resolusi BPM makin halus.  
- EMA -> BPM: mengalikan frekuensi puncak dengan 60 untuk mendapatkan BPM (Breath Per Minute), lalu di smoothing pakai Exponential Moving Average agar angka tidak tampak loncat loncat.  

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

| Metode | Kondisi | Manual (BPM) | Aplikasi (BPM) | Galat (BPM) |
|---|---|---:|---:|---:|
| Metode A (Klasik) | Napas lambat | 18 | 18.4 | 0.4 |
| Metode A (Klasik) | Napas cepat | 23 | 24.6 | 1.6 |
| Metode B (Pose) | Napas lambat | 16 | 15.4 | 0.6 |
| Metode B (Pose) | Napas cepat | 27 | 26.4 | 0.6 |

## Kesimpulan & Keterbatasan

### Kesimpulan

- **Metode terbaik:** **Metode B (Pose)** lebih stabil dan akurat (galat konsisten `0.6` BPM pada napas lambat maupun cepat) dibandingkan **Metode A (Klasik)** (galat rata-rata `1.0` BPM, dengan galat naik hingga `1.6` BPM saat napas cepat) serta tidak memerlukan pemilihan ROI manual.
- **Pengaruh preprocessing:** Kombinasi `Resampling (15 Hz) -> Linear Detrend -> Band-pass Butterworth (0.1-0.7 Hz, SOS)` berhasil menghilangkan drift postur dan noise frekuensi tinggi (terlihat pada perbandingan garis `Mentah` vs `Terfilter`), sehingga puncak frekuensi napas terbaca jelas oleh Periodogram Hann.

### Keterbatasan

- Membutuhkan waktu inisialisasi minimal ~10 detik sebelum angka BPM pertama muncul.
- Sensitif terhadap gerakan tubuh besar (bergeser, menoleh, berbicara) yang mengacaukan sinyal napas sementara.
- Pada Metode A (Klasik), pelacakan Lucas-Kanade bergantung pada kontras/tekstur tepi bahu di dalam ROI dan pencahayaan ruangan yang cukup.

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
