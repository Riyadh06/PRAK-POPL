# StudyTrack

Dashboard produktivitas belajar untuk mahasiswa: jadwal kuliah, daftar tugas dengan deadline, timer pomodoro, grafik progres mingguan, serta **StudyTrack AI — Personal Study Assistant** berbasis Google Gemini API.

## Latar belakang, tujuan, dan manfaat

**Latar belakang.** Mahasiswa sering kewalahan mengatur jadwal kuliah, tugas, dan waktu belajar karena informasinya tersebar di banyak tempat.

**Tujuan.** Menyediakan satu tempat untuk mencatat jadwal, memantau deadline, melacak waktu belajar, dan berkonsultasi dengan asisten AI yang memahami aktivitas akademik pengguna.

**Manfaat.** Mahasiswa bisa melihat prioritas harian dengan cepat, menjaga fokus lewat pomodoro, melihat perkembangan belajarnya dari grafik, serta berdiskusi materi kuliah maupun evaluasi belajar langsung dengan StudyTrack AI.

**Target pengguna.** Mahasiswa yang ingin mengatur kegiatan akademiknya secara mandiri.

## Fitur

- **Beranda:** ringkasan kuliah hari ini, tugas terdekat, dan menit belajar.
- **Jadwal kuliah:** tambah, ubah, hapus; kuliah yang sedang berlangsung ditandai.
- **Tugas:** tambah, ubah, hapus, filter status dan mata kuliah, urut deadline atau prioritas, penanda terlambat dan hampir jatuh tempo.
- **Pomodoro:** mode fokus dan istirahat, durasi bisa diatur, sesi fokus tercatat otomatis.
- **Progres:** grafik jam belajar 7 hari terakhir dan grafik status tugas (Recharts).
- **StudyTrack AI:**
  - *General AI Chat*: tanya jawab materi perkuliahan, rangkuman, persiapan ujian, dan contoh kode dengan dukungan percakapan multi-turn & streaming.
  - *Context-Aware Study Assistant*: memahami data aktual tugas, jadwal kuliah, dan aktivitas Pomodoro pengguna dari browser tanpa mengarang data.
  - *Riwayat Percakapan*: buat chat baru, buka riwayat lama, ubah judul, hapus chat, dan salin jawaban AI (tersimpan di `localStorage` terpisah dengan key `studytrack:ai-chats`).

## Arsitektur & Teknologi

- **Frontend:** React 18, TypeScript, Vite, React Router, Recharts, `localStorage` (dengan arsitektur Container-Presenter, Custom Hooks, dan OOP Service Layer).
- **Backend:** Node.js, Express, TypeScript, Zod (validasi request), `express-rate-limit`, dan `@google/genai` (Google Gemini SDK resmi).
- **Deployment:** Docker + Docker Compose + Nginx (menyajikan frontend SPA sekaligus meneruskan `/api/` ke container backend melalui jaringan internal Docker).

## Struktur folder

```
├── server/                 backend Express + TypeScript + Gemini API
│   ├── src/
│   │   ├── config/         validasi environment variables
│   │   ├── routes/         endpoint /api/health, /api/ai/status, /api/chat, /api/chat/stream
│   │   ├── schemas/        validasi payload dengan Zod
│   │   └── services/       integrasi Gemini SDK & system prompt builder
│   └── Dockerfile
├── src/
│   ├── components/         komponen UI bersama (Layout, Modal, EmptyState, PageHeader, icons)
│   ├── features/           satu folder per fitur (dashboard, schedule, tasks, pomodoro, stats, ai)
│   ├── hooks/              custom hooks (useSchedule, useTasks, usePomodoro, useStats, useAIChat, useTheme)
│   ├── services/           class OOP: StorageService, BaseService, ScheduleService, TaskService, PomodoroService, AIContextService, AIChatService
│   ├── types/              definisi tipe data
│   └── utils/              fungsi bantu tanggal dan deadline
├── docker-compose.yml      orkestrasi frontend (Nginx) + backend (Express)
├── Dockerfile              build container frontend
└── nginx.conf              konfigurasi SPA routing dan reverse proxy /api/
```

## Persyaratan instalasi

- Node.js 20+ dan npm
- Docker & Docker Compose (untuk menjalankan via container)
- Google Gemini API Key (gratis di Google AI Studio)

## Cara memperoleh Gemini API Key & konfigurasi `.env`

1. Kunjungi [Google AI Studio API Keys](https://aistudio.google.com/apikey) dan login dengan akun Google.
2. Klik **Create API key** dan salin API Key yang dihasilkan.
3. Salin file `.env.example` menjadi `.env` di root proyek (dan/atau `server/.env` jika menjalankan backend terpisah):
   ```bash
   cp .env.example .env
   ```
4. Isi variabel di `.env`:
   ```env
   GEMINI_API_KEY=isi_api_key_kamu_di_sini
   GEMINI_MODEL=gemini-3.5-flash
   PORT=3001
   NODE_ENV=development
   CORS_ORIGIN=http://localhost:5173
   ```

> **Keamanan:** Jangan pernah menaruh API Key di frontend atau meng-commit file `.env` ke Git. File `.env` sudah diabaikan di `.gitignore` dan `.dockerignore`.

## Menjalankan secara lokal (Development)

Jalankan **backend** dan **frontend** pada dua terminal terpisah:

**Terminal 1 — Backend (port 3001):**
```bash
cd server
npm install
npm run dev
```

**Terminal 2 — Frontend (port 5173):**
```bash
npm install
npm run dev
```

Buka **http://localhost:5173**. Vite otomatis meneruskan request `/api/*` ke `http://localhost:3001`.

## Menjalankan dengan Docker Compose

Pastikan file `.env` di root proyek sudah berisi `GEMINI_API_KEY`, lalu jalankan:

```bash
docker compose up --build
```

Buka **http://localhost:8080**. Nginx akan menyajikan aplikasi React dan meneruskan seluruh request `/api/` ke container backend secara internal.

## Daftar endpoint backend

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Memeriksa status kesehatan server backend |
| `GET` | `/api/ai/status` | Memeriksa apakah `GEMINI_API_KEY` terkonfigurasi dan model aktif (tanpa mengekspos API Key) |
| `POST` | `/api/chat` | Mengirim pesan, riwayat percakapan, dan konteks StudyTrack ke Gemini API (respons JSON) |
| `POST` | `/api/chat/stream` | Mengirim pesan dan menerima respons Gemini API secara bertahap via Server-Sent Events (SSE) |

## Catatan batas penggunaan & keterbatasan

- **Gemini Free Tier:** Google AI Studio free tier memiliki batas *Requests Per Minute (RPM)* dan *Requests Per Day (RPD)*. Jika kuota tercapai, aplikasi akan menampilkan pesan error informatif tanpa crash.
- **Autentikasi:** Saat ini StudyTrack belum memiliki sistem login/autentikasi pengguna; endpoint `/api/chat` dilindungi oleh validasi skema Zod, batas payload (100KB), timeout request, dan rate limiter per IP (`express-rate-limit`), namun tetap merupakan endpoint publik sampai autentikasi ditambahkan di pengembangan berikutnya.

## Mengatasi error umum

- **"API Key belum dikonfigurasi" / HTTP 503:** Pastikan file `.env` sudah dibuat, `GEMINI_API_KEY` terisi tanpa spasi ekstra, dan server backend sudah di-restart.
- **HTTP 429 (Quota / Rate Limit):** Batas permintaan free tier Gemini atau rate limiter lokal (25 req/menit) tercapai. Tunggu 1 menit lalu coba kembali.
- **CORS error saat development:** Pastikan `CORS_ORIGIN` di `.env` sesuai dengan URL frontend (`http://localhost:5173` untuk Vite atau `http://localhost:8080` untuk Docker).
