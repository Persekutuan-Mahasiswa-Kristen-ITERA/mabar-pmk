# AGENTS.md
Panduan untuk AI coding agent di proyek ini. Produk: `docs/PRD.md`. Kebutuhan: `docs/SKPL.md`. Model: `docs/diagram/`.

## Proyek
Party game web: laptop = layar (host), HP = controller. Untuk acara PMK. Bahasa UI: Indonesia.

## Stack
Vite, React, TypeScript (strict), Supabase Realtime, Three.js dan Phaser 4 (hanya host), Zod, Vitest. Deploy Vercel.

## Perintah (dibuat di tahap 0)
- `npm run dev` — server lokal (pakai `--host` agar HP bisa akses)
- `npm run build` — cek tipe dan build
- `npm test` — Vitest

## Struktur
```
src/
  core/        room, transport, protokol, pemain
  host/        halaman layar laptop
  player/      halaman HP
  games/<id>/  satu folder per game
  content/     soal JSON
public/sprites/
```

## Aturan wajib
1. Host adalah sumber kebenaran. HP hanya mengirim input dan menampilkan state.
2. Kunci jawaban, peran rahasia, dan kata rahasia tidak boleh masuk ke pesan yang bisa dibaca pemain lain.
3. Semua pesan masuk divalidasi dengan Zod.
4. Game baru tidak boleh mengubah `core/` tanpa alasan yang dijelaskan.
5. Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Jangan commit `.env`; jangan pernah menaruh service role / secret key di frontend.
6. Aset harus buatan sendiri atau berlisensi bebas; catat sumber di `public/CREDITS.md`.

## Cara kerja
- Kerjakan satu tahap PRD per sesi. Buat rencana singkat dulu.
- Selesai = build lolos, test lolos, dan dicoba dengan 1 tab host + 2 tab pemain.
- Kalau dokumen kurang jelas atau saling bertentangan, tanya. Jangan menambah fitur sendiri.
- Commit kecil dengan pesan yang jelas.
