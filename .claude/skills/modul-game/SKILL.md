---
name: modul-game
description: >-
  Kontrak untuk menambah game baru, termasuk gambar-tebak,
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
- **Balap Bahtera (3D):** langkahnya pilih → siap → balap → akhir. Pilihan kapal lewat `input` biasa, hanya dari nakhoda. HP memakai `.konsol` (selalu melintang; CSS memutar halaman saat HP tegak, dan `Joystick` ikut menukar sumbu). Nakhoda mengirim setir (x), pendayung mengirim kecepatan mengetuk (y negatif), keduanya lewat jalur joystick. Tombol item = y ke atas (-1) pada pesan setir. Irama cadangan: nakhoda 200–250 ms, pendayung 2 detik. Simulasi, item, dan rintangan di `simulasi.ts` (letaknya di `lintasan.ts`, peluang item di `item.ts`, sifat kapal di `kapal.ts`), efek di `efek.ts`, putaran di `balapan.ts`, gambar di `adegan.ts`.
- **Joystick** (manna, sumo, labirin): pakai `src/games/gerak/`. Game baru cukup menulis `simulasi.ts` (murni, dites), `logika.ts` (`buatLogikaArena`), putaran (turunan `Putaran` di `gerak/putaran.ts`, contoh `sumo/gelanggang.ts`), dan `adegan.ts` (3D), lalu bungkus dengan `buatHost3D` (game per tim menambah `Bilah` untuk isi tiap kotak layar, contoh `labirin/HostView.tsx`) dan pasang `gerak: true` di `player.ts`. Arah dibaca lewat `gerak(id)`; null berarti HP-nya tidak memberi kabar. Jangan `ids.map(gerak)`: nomor urutnya terbaca sebagai `basi`, dan semua tarikan jadi null. Arena melapor lewat `tandai()`, dan laporannya harus cukup untuk melanjutkan setelah laptop di-refresh.
- **Per tim:** pakai `LayarTim.tsx` (laptop) dan `HpTim.tsx` (HP).

## Three.js
Game yang isinya panel (kuis, tebakan) dibungkus `Panggung3D` dari `src/games/panggung/`: beri daftar orang beserta sikapnya, isinya tetap HTML. Latarnya dipilih lewat `tempat` (`panggung`, `bengkel`, atau `api`). Contoh: `kuis/HostView.tsx`, `gambar/HostView.tsx`.

Game 3D memakai skill `grafis-3d`. Contoh: `src/games/sumo/` (satu kamera), `src/games/manna/` (layar terbagi atau satu kamera), `src/games/labirin/` (layar per tim), `src/games/bahtera/`.
