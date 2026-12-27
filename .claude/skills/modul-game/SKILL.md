---
name: modul-game
description: >-
  Kontrak untuk menambah game baru, termasuk game 2D dengan Phaser 4, gambar-tebak,
  Siapa Ngibul, dan game joystick. Pakai setiap membuat atau mengubah game.
---
# Modul game

Tiap game ada di `src/games/{id}/`. Kontraknya di `src/games/tipe.ts`, didaftarkan di tiga berkas:
- `daftar.ts`: id, nama, ringkasan, minimal pemain (dipakai laptop dan HP).
- `host.ts`: `{ logika, HostView }`, hanya dimuat laptop. Kunci dan soal hanya boleh diimpor dari sini.
- `player.ts`: `{ Pengaturan, PlayerView }`, hanya dimuat HP.

Dipisah supaya bank soal dan kunci tidak ikut terunduh ke HP pemain.

`LogikaGame` murni, tanpa DOM: `init(opsi)`, `reduce(state, kejadian, { kini, hadir })`, `tahap`, `roundId`, `skor`, `publicState`. Kejadian: `input`, `detak` (tiap 200 ms), `lanjut`, `lewati`, `akhiri`, `geser` (jeda host dikembalikan ke pemain). `publicState` tidak boleh memuat kunci selama tahap `ronde`; sisa waktu di dalamnya bernama `sisa` supaya tidak memicu siaran.

Opsional: `rahasia(state)` mengembalikan isi pesan per pemain (dikirim lewat kanal rahasia), `langkah(state)` menandai pergantian di dalam ronde yang harus langsung terasa.

Bagian siap pakai: `alat.ts` (acak, normalkan, poin, skor), `Layar.tsx` (Timer, Papan), `Hp.tsx` (`pakaiKirim`, Terkirim, SkorSaya), `Pilihan.tsx` (`buatPengaturan`).

Kerangka umum sudah menangani pilih/batal/mulai, cek master dan `roundId`, tombol Lewati/Lanjut/Akhiri, layar juara, dan snapshot. Game baru tidak perlu mengubah `core/`.

## Catatan per game
- **Tebak Angka:** pertanyaan berjawaban bilangan bulat di `angka/soal.json`. Tiga jarak terdekat mendapat 1000, 600, 300; jarak sama poinnya sama.
- **Gambar dan Tebak:** kirim goresan dikumpulkan tiap 200 ms sebagai titik (0–1), bukan gambar. Hanya penggambar yang menerima kata. Goresan berhenti di laptop, tidak disiarkan ke HP. Penebak boleh menebak berkali-kali dan mendapat 500–1000; penggambar mendapat 1000 dikali bagian penebak yang berhasil. Kata dan sinonim di `gambar/kata.ts`.
- **Siapa Ngibul?:** semua dapat kata sama kecuali satu (kata mirip). Bergiliran memberi petunjuk, lalu voting. Kata dikirim lewat channel rahasia; pengibul tidak diberi tahu bahwa katanya beda. Petunjuk diucapkan langsung, bukan diketik. Penebak benar 500; pengibul lolos 1000 kalau suaranya bukan yang terbanyak sendirian.
- **Balap Bahtera:** HP menghitung tap dan mengirim jumlahnya tiap 500 ms; host membatasi tap yang tidak wajar. Uji kuota dengan jumlah pemain asli (30 HP = 60 pesan masuk, sekitar 120 kejadian/detik, terlalu banyak; perbesar jeda jadi 1 detik).
- **Joystick:** jangan mulai sebelum transport lokal/berbayar diputuskan (lihat PRD bagian 6).

## Phaser 4
- Hanya di host, lazy load. Pakai API Phaser 4; cek dokumentasi karena banyak contoh di internet masih Phaser 3.
- Arena 1280×720, skala FIT. Hancurkan instance saat keluar game.
