---
name: modul-game
description: >-
  Kontrak untuk menambah game baru, termasuk game 2D dengan Phaser 4, gambar-tebak,
  Siapa Ngibul, dan game joystick. Pakai setiap membuat atau mengubah game.
---
# Modul game

Tiap game ada di `src/games/{id}/`. Kontraknya di `src/games/tipe.ts`, didaftarkan di tiga berkas:
- `daftar.ts`: id, nama, ringkasan, minimal pemain (dipakai laptop dan HP).
- `host.ts`: `{ logika, HostView }`, hanya dimuat laptop. Opsional `JuaraView` (pengganti podium umum) dan `siapkan` (unduh bagian besar sejak pengaturan dibuka). Kunci dan soal hanya boleh diimpor dari sini.
- `player.ts`: `{ Pengaturan, PlayerView }`, hanya dimuat HP. Opsional `AkhirView` dan `yakinLewati`.

Dipisah supaya bank soal dan kunci tidak ikut terunduh ke HP pemain.

`LogikaGame` murni, tanpa DOM: `init(opsi)`, `reduce(state, kejadian, { kini, hadir })`, `tahap`, `roundId`, `skor`, `publicState`. Kejadian: `input`, `detak` (tiap 200 ms), `lanjut`, `lewati`, `akhiri`, `geser` (jeda host dikembalikan ke pemain). `publicState` tidak boleh memuat kunci selama tahap `ronde`; sisa waktu di dalamnya bernama `sisa` supaya tidak memicu siaran.

Opsional: `rahasia(state)` mengembalikan isi pesan per pemain (dikirim lewat kanal rahasia), `langkah(state)` menandai pergantian di dalam ronde yang harus langsung terasa.

Bagian siap pakai: `alat.ts` (acak, normalkan, poin, skor), `Layar.tsx` (Timer, Papan), `Hp.tsx` (`pakaiKirim`, Terkirim, SkorSaya), `Pilihan.tsx` (`buatPengaturan`).

Kerangka umum sudah menangani pilih/batal/mulai, cek master dan `roundId`, tombol Lewati/Lanjut/Akhiri, layar juara, dan snapshot. Game baru tidak perlu mengubah `core/`.

## Catatan per game
- **Tebak Angka:** pertanyaan berjawaban bilangan bulat di `angka/soal.json`. Tiga jarak terdekat mendapat 1000, 600, 300; jarak sama poinnya sama.
- **Gambar dan Tebak:** kirim goresan dikumpulkan tiap 200 ms sebagai titik (0–1), bukan gambar. Hanya penggambar yang menerima kata. Goresan berhenti di laptop, tidak disiarkan ke HP. Penebak boleh menebak berkali-kali dan mendapat 500–1000; penggambar mendapat 1000 dikali bagian penebak yang berhasil. Kata dan sinonim di `gambar/kata.ts`.
- **Siapa Ngibul?:** semua dapat kata sama kecuali satu (kata mirip). Bergiliran memberi petunjuk, lalu voting. Kata dikirim lewat channel rahasia; pengibul tidak diberi tahu bahwa katanya beda. Petunjuk diucapkan langsung, bukan diketik. Penebak benar 500; pengibul lolos 1000 kalau suaranya bukan yang terbanyak sendirian.
- **Balap Bahtera:** HP mengirim jumlah ketukan keseluruhan tiap 1 detik (bukan selisih, jadi pesan hilang tidak merusak); saat kirim tiap HP diacak. Jeda 0,5 detik melewati kuota untuk 30 HP. Host membatasi 15 ketukan per detik. Laju tim = rata-rata anggota yang tersambung; finis di 100 ketukan rata-rata atau 40 detik. Setelah tim pertama finis, host menunggu 1,5 detik supaya kiriman terakhir tim lain ikut dibandingkan. Poin 1000, 600, 300, 100 untuk semua anggota; tim yang tidak bergerak 0. Jarak tidak disiarkan ke HP.
- **Joystick** (manna, sumo, labirin): pakai `src/games/gerak/`. Game baru cukup menulis `simulasi.ts` (murni, dites), `logika.ts` (`buatLogikaArena`), dan `arena.ts` (turunan `AdeganGerak`), lalu pasang `gerak: true` di `player.ts`. Arah dibaca lewat `gerak(id)`; null berarti HP-nya tidak memberi kabar. Arena melapor lewat `tandai()`, dan laporannya harus cukup untuk melanjutkan setelah laptop di-refresh.
- **Per tim:** pakai `LayarTim.tsx` (laptop) dan `HpTim.tsx` (HP).

## Phaser 4
- Hanya di host, lazy load. Pakai API Phaser 4; cek dokumentasi karena banyak contoh di internet masih Phaser 3.
- Dokumentasi yang cocok dengan versinya ada di `node_modules/phaser/skills/`.
- Arena 1280×720, skala FIT. Contoh: `bahtera/arena.ts`, dipanggil React lewat `buatArena().atur()`. Hancurkan instance saat keluar game.
