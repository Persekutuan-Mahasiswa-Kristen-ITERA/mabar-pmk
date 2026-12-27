# Mabar PMK
Party game web untuk PMK: laptop jadi layar, HP jadi controller. Posisi pengerjaan ada di `docs/PROGRES.md`.

## Dokumen
- `docs/PRD.md` — keputusan produk dan tahapan
- `docs/SKPL.md` — kebutuhan perangkat lunak
- `docs/diagram/` — use case, aktivitas, sequence, class, ERD, arsitektur
- `docs/PROGRES.md` — tahap yang sudah dan belum selesai
- `AGENTS.md`, `CLAUDE.md`, `.claude/` — panduan agent, skill, subagent

## Menjalankan
Butuh Node 22.12 atau lebih baru.

```
npm install
npm run dev -- --host
```

Buka alamat `Network` yang muncul di terminal, dari laptop dan dari HP di WiFi yang sama. Pakai alamat IP, bukan `localhost`.

Untuk main dengan HP, aplikasi butuh Supabase: salin `.env.example` menjadi `.env`, lalu isi. Tanpa `.env`, room hanya jalan antar-tab di satu browser lewat `http://localhost`; tambahkan `?p=2` di `/play/KODE` untuk jadi pemain lain.

- `npm test` — unit test
- `npm run build` — cek tipe dan build ke `dist/`
