# LoRa 433MHz Microclimate Telemetry Dashboard

Dashboard monitoring IoT real-time untuk jaringan sensor mikroklimat berbasis **LoRa 433MHz** dengan dukungan **Store-and-Forward Relay (`R2`)**. Dibangun menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, dan **Supabase Realtime**.

## Fitur Utama

- **Real-Time Telemetry Stream:** Pembaruan data otomatis melalui Supabase Realtime (`postgres_changes`) tanpa perlu refresh halaman.
- **Dual-Node & Relay Monitoring:** Memantau Node 1 (`N1`) dan Node 2 (`N2` / Relay `R2`) beserta status rute transmisi (`Direct` vs `Relay R2`) serta kualitas sinyal (`RSSI` & `SNR`).
- **Visualisasi & Log Paket:** Grafik tren sensor interaktif dengan Recharts, filter rentang data (`20` / `40` / `60` paket), dan tabel log 20 paket terakhir dalam zona waktu WIB (`Asia/Jakarta`).
- **Secure Device Ingest API:** Endpoint khusus `POST /api/telemetry` dengan autentikasi `x-device-token` (constant-time verification), validasi tipe & rentang payload, serta penulisan ke database menggunakan `SUPABASE_SERVICE_ROLE_KEY` di sisi server.
- **Hardened Frontend & Export:** Proteksi Row Level Security (RLS) read-only untuk client browser, HTTP security headers di `next.config.ts`, dan sanitasi CSV formula injection saat export data.

## Arsitektur Sistem

```mermaid
flowchart LR
  N1["Node 1 (ESP32-C3: DHT22, BMP280, HC-SR04)"] -->|LoRa 433MHz| GW["Gateway (ESP32-S3 + Ra-02 + OLED)"]
  N1 -.->|Terhalang / Relay| N2
  N2["Node 2 / Relay R2 (ESP32: Rain ADC, BMP180)"] -->|LoRa 433MHz| GW
  GW -->|"HTTP POST /api/telemetry (x-device-token)"| API["Next.js Route Handler"]
  API -->|"INSERT (Service Role)"| DB[("Supabase PostgreSQL + RLS")]
  DB -->|"Realtime SELECT (Anon Key)"| UI["Next.js Telemetry Dashboard"]
```

- **Gateway**: ESP32-S3 + LoRa Ra-02 433MHz + OLED 0.96" mengirim JSON terstruktur ke endpoint `POST /api/telemetry`.
- **Node 1 (`N1`)**: ESP32-C3 dengan sensor **DHT22** (Suhu & Kelembaban), **BMP280** (Tekanan Udara), dan **HC-SR04** (Jarak/Ketinggian Ultrasonik).
- **Node 2 (`N2` / Relay `R2`)**: ESP32 dengan sensor **Hujan ADC 12-bit** (`0–4095`) dan **BMP180** (Suhu & Tekanan Udara), sekaligus berfungsi sebagai **Relay Store-and-Forward (`R2`)** untuk meneruskan paket `N1` saat terhalang.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Charts:** Recharts
- **Database & Realtime:** Supabase (PostgreSQL, Row Level Security, Realtime)

## Setup Database Supabase

Jalankan skrip [`supabase/schema.sql`](./supabase/schema.sql) di **Supabase SQL Editor** untuk:
1. Membuat tabel `public.telemetry` beserta constraint validasi (`node_id in ('N1', 'N2')`, `rain` `0–4095`).
2. Mengaktifkan **Row Level Security (RLS)** dengan policy `SELECT` saja untuk role `anon` (client browser tidak dapat `INSERT`/`UPDATE`/`DELETE`).
3. Mengaktifkan publikasi `supabase_realtime` untuk tabel `telemetry`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `bigint` | Primary key |
| `created_at` | `timestamptz` | Waktu paket masuk |
| `node_id` | `text` | `'N1'` atau `'N2'` |
| `is_relay` | `boolean` | `true` = via Relay `R2`, `false` = Direct |
| `temperature` | `real` | Suhu (°C) |
| `humidity` | `real` | Kelembaban (%) |
| `pressure` | `real` | Tekanan udara (hPa) |
| `distance` | `real` | Jarak ultrasonik HC-SR04 (cm) |
| `rain` | `integer` | Nilai ADC 12-bit (`< 1500` Hujan Deras, `1500–3000` Gerimis/Basah, `> 3000` Kering) |
| `rssi` | `integer` | Kekuatan sinyal (dBm) |
| `snr` | `real` | Signal-to-Noise Ratio (dB) |

## API Ingest Gateway (`POST /api/telemetry`)

Gateway ESP32-S3 mengirim data sensor ke `POST /api/telemetry` dengan header dan payload JSON berikut:

- **Headers:**
  - `Content-Type: application/json`
  - `x-device-token: <TELEMETRY_DEVICE_TOKEN>`
- **Contoh Body JSON:**
  ```json
  {
    "node_id": "N1",
    "is_relay": false,
    "temperature": 29.4,
    "humidity": 76.2,
    "pressure": 1009.8,
    "distance": 42.5,
    "rain": null,
    "rssi": -78,
    "snr": 8.5
  }
  ```

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan isi seluruh variabelnya:

```bash
cp .env.example .env.local
```

Daftar Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL` — URL proyek Supabase (publik untuk client)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Anon key Supabase (publik untuk client, dibatasi RLS `SELECT`)
- `SUPABASE_SERVICE_ROLE_KEY` — Service role key Supabase (**khusus server**, jangan pernah diawali `NEXT_PUBLIC_`)
- `TELEMETRY_DEVICE_TOKEN` — Token rahasia acak untuk autentikasi header `x-device-token` dari ESP32-S3 (**khusus server**)

2. Install dependencies dan jalankan development server:

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Deploy ke Vercel

1. Push repository ke GitHub (pastikan `.env.local` tidak ikut ter-commit).
2. Buka [Vercel Dashboard](https://vercel.com/new), pilih **Import Git Repository** (Framework Preset: **Next.js**).
3. Tambahkan keempat Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan `TELEMETRY_DEVICE_TOKEN`) di pengaturan proyek Vercel.
4. Klik **Deploy**.
