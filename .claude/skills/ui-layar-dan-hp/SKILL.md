---
name: ui-layar-dan-hp
description: >-
  Desain tampilan layar laptop dan controller HP: warna, ukuran, animasi, suara.
  Pakai setiap membuat atau mengubah halaman dan komponen.
---
# UI layar dan HP

## Warna (brand kit PMK ITERA)
Token ada di `:root` pada `src/gaya.css`; jangan menulis hex langsung di komponen.
`--deep:#3D2A13` `--title:#482D0A` `--walnut:#62431F` `--ink:#2C1E11` `--body:#5F4627` `--gold:#C9A227` `--gold-soft:#FAF1D6` `--cream:#F8F6F2` `--on-deep:#FBF5E4` benar `#2E7D4F` salah `--negative:#B3412F`
- Layar laptop: latar deep, teks on-deep, aksen gold. HP: latar cream, kartu putih, tombol walnut.
- Gold tidak dipakai untuk teks di latar terang. Benar/salah selalu dengan ikon.
- Empat jawaban: emas, cokelat, hijau, merah bata, masing-masing dengan bentuk (segitiga, belah ketupat, lingkaran, persegi).
- Warna datar: tanpa gradasi, bayangan hias, dan confetti neon.

## Font
Fredoka (judul, tombol, kode, nama di layar) dan Nunito (teks lain). Jangan memakai Playfair Display atau Plus Jakarta Sans dari brand kit; pemilik proyek menolaknya untuk Mabar PMK.

## Ciri khas
Segel: cincin emas bertulisan melingkar membingkai hal terpenting di layar (QR di lobby, `src/host/SegelQr.tsx`). Pemain duduk di kiri dan kanannya. Logo resmi tidak diubah dan tidak dipotong.

## Layar laptop
16:9, pertanyaan minimal 48 px, satu fokus per layar, timer besar, kode room selalu terlihat di lobby.

## HP
Potret, satu tangan, tombol minimal 48 px, tanpa scroll saat menjawab. Selalu jelas statusnya: menunggu, terkirim, benar, salah, terputus.

## Rasa permainan
Animasi 150–300 ms, efek suara di layar saja, ada tombol mute, hormati `prefers-reduced-motion`.
