# Sistem Teknologi Multimedia (`multimedia-uv`)

Workspace tugas mata kuliah Sistem Teknologi Multimedia menggunakan manajemen environment modern dengan [`uv`](https://docs.astral.sh/uv/) dan **JupyterLab**.

## Setup Awal

Pastikan `uv` sudah terinstal, lalu sinkronkan environment:

```bash
uv sync
```

Untuk mendaftarkan kernel Jupyter (opsional, agar muncul di JupyterLab & VS Code dengan nama proyek):

```bash
uv run python -m ipykernel install --user --name multimedia-uv --display-name "Python 3.12 (multimedia-uv)"
```

## Menjalankan JupyterLab

```bash
uv run jupyter lab
```

## Manajemen Dependensi

- Menambah library runtime (untuk kode/notebook):
  ```bash
  uv add <nama-paket>
  ```
- Menambah tool development (masuk ke `[dependency-groups]` `dev`):
  ```bash
  uv add --dev <nama-paket>
  ```
- Menjalankan skrip Python di environment proyek:
  ```bash
  uv run python <script.py>
  ```
