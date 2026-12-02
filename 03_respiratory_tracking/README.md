# Tugas 3 - Respiratory Tracking

Workspace React + TypeScript (Vite) dengan eksekusi Python di browser melalui **Pyodide** (Web Worker + Comlink), siap deploy ke **GitHub Pages**.

## Struktur Direktori

```text
03_respiratory_tracking/
├── python/                  # Modul Python (di-mount otomatis ke Pyodide /app)
│   ├── hello.py             # Contoh modul starter
│   └── tests/               # Unit test pytest
└── webstack/                # Frontend React + TypeScript + Vite
    └── src/
        ├── types/           # Deklarasi tipe *.py?raw
        └── workers/pyodide/ # Runtime Pyodide, mount FS, Comlink worker & handlers
```

## Development

### Python (dari root repositori `multimedia-uv`)

```bash
uv run pytest
uv run ruff check
uv run ruff format
uv run ty check
```

### Frontend (`03_respiratory_tracking/webstack`)

```bash
cd 03_respiratory_tracking/webstack
npm run dev
```

Perintah kualitas kode & build:

```bash
npm run lint
npm run format
npm run format:check
npm run typecheck
npm run build
```

## Menambahkan Paket Pyodide (contoh: `numpy`, `scipy`)

Saat membutuhkan paket ilmiah di browser, panggil `await pyodide.loadPackage(['numpy', 'scipy'])` di `webstack/src/workers/pyodide/runtime.ts`.

## Deploy ke GitHub Pages

Workflow sudah tersedia di `.github/workflows/deploy-pages.yml`. Pastikan di pengaturan repositori GitHub:
**Settings → Pages → Build and deployment → Source** diset ke **GitHub Actions**.
