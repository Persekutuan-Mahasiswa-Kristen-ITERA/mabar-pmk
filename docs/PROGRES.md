# Progres
Diperbarui 28 Desember 2026.

| Tahap | Status |
|---|---|
| 0 Setup, deploy kosong | Selesai: https://mabar-pmk.vercel.app |
| 1 Room, join, lobby, master, reconnect | Kode selesai dan lolos di Supabase, **menunggu uji 3 HP asli** |
| 2a Adu Kuis | Belum |
| 2b Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | Belum |
| 3 Sprite, suara, Balap Bahtera | Belum |
| 4 Game joystick | Belum (pilih server dulu, PRD bagian 6) |

## Tampilan
Mengikuti brand kit PMK ITERA (28 Desember 2026), kecuali font: Fredoka dan Nunito. Aturannya ada di skill `ui-layar-dan-hp`. Avatar emoji menunggu karakter asli di Tahap 3.

## Tahap 1
**Jadi:** room dan QR, ketik kode, nama dan avatar, lobby, tolak nama kembar dan pemain ke-31, alih master setelah 10 detik, sambung ulang, refresh laptop, master mengeluarkan pemain.

**Belum**
- Uji 3 HP asli: scan QR, refresh, layar mati 30 detik, pindah WiFi ke data seluler.
- Daftar game untuk master, tombol layar penuh: Tahap 2a, saat game pertama ada.
- Avatar masih emoji. Karakter asli dibuat di Tahap 3.

**Keputusan**
- Tanpa `.env`, `npm run dev` memakai transport antar-tab: hanya jalan di satu browser lewat `http://localhost`.
- `?p=2` di `/play/KODE` memberi identitas lain, khusus dev, supaya beberapa tab bisa jadi beberapa pemain.
- Supabase untuk game harus proyek terpisah dari database organisasi PMK.
- Siaran host digabung, paling sering 1 per detik, supaya 30 HP yang masuk serentak tidak membanjiri kuota.
- Host membuat sambungan baru kalau putus lebih dari 8 detik, karena supabase-js tidak menyambung ulang kanal yang ditutup server.

**Hasil uji (browser, Supabase asli):** pemain masuk 1–2 detik, alih master sekitar 12 detik, 30 HP masuk serentak dalam 1,4 detik.

## Tahap 0
Vite, React, TypeScript strict, Vitest; rute `/`, `/host`, `/play/:kode`; rewrite SPA di `vercel.json`. Tanpa library router, karena rutenya cuma tiga. Domain `mabar.pmkitera.web.id` belum dipasang.

## Yang disiapkan pemilik proyek
- [x] Repo GitHub dan proyek Vercel (Tahap 0)
- [ ] Record CNAME `mabar` (boleh menyusul)
- [x] Proyek Supabase baru, `.env`, dan env di Vercel (Tahap 1)
