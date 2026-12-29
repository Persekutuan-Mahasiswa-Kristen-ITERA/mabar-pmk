---
name: ui-layar-dan-hp
description: >-
  Desain tampilan layar laptop dan controller HP: warna, ukuran, animasi, suara.
  Pakai setiap membuat atau mengubah halaman dan komponen.
---
# UI layar dan HP

## Gaya
Futuristik (permintaan pemilik proyek, 28 Desember 2026) dengan warna dan logo PMK: latar gelap di laptop dan HP, kisi tipis, sudut terpotong, cincin bersegmen.

## Warna (dari brand kit PMK ITERA)
Token ada di `:root` pada `src/gaya.css`; jangan menulis hex langsung di komponen.
- `--deep` latar, `--panel` kartu dan isian, `--panel-terang` kartu terpilih dan baris daftar, `--garis` bingkai, `--gold` aksi utama, `--gold-terang` kode room, `--on-deep` teks, `--redup` teks pendamping, `--ink` teks di atas emas, `--positive`/`--negative` benar/salah.
- Benar/salah selalu dengan ikon.
- Empat jawaban: emas, cokelat, hijau, merah bata, masing-masing dengan bentuk (segitiga, belah ketupat, lingkaran, persegi).
- Warna datar. Cahaya hanya pada kode room; tanpa neon biru/ungu, gradasi, atau confetti.

## Font
Oxanium (judul, tombol, kode, angka) dan Exo 2 (teks lain). Playfair Display, Plus Jakarta Sans, Fredoka, dan Nunito sudah diganti atas permintaan pemilik proyek; jangan dipakai lagi.

## Ciri khas
- Segel: cincin emas bersegmen yang berputar pelan membingkai QR di lobby (`src/host/SegelQr.tsx`); timer memakai segmen yang sama. Panelnya di kiri; pemain berdiri di undakan 3D di kanan.
- Sudut terpotong memakai `corner-shape: bevel`; browser yang belum mendukung menampilkan sudut membulat.
- Logo resmi tidak diubah dan tidak dipotong.

## Layar laptop
16:9, pertanyaan minimal 48 px, satu fokus per layar, timer besar, kode room selalu terlihat di lobby.

## HP
Potret (game joystick dan Balap Bahtera memakai `.konsol` yang selalu melintang), satu tangan, tombol minimal 48 px, tanpa scroll saat menjawab. Selalu jelas statusnya: menunggu, terkirim, benar, salah, terputus.

## Rasa permainan
Animasi 150–300 ms, efek suara di layar saja, ada tombol mute, hormati `prefers-reduced-motion`.

Suara dibangkitkan browser di `src/host/suara.ts`, tanpa berkas audio. `bunyiUntuk` memilih bunyi dari perubahan room, jadi game baru otomatis bersuara. Browser menahan suara sampai laptop diklik sekali; tombolnya berubah menjadi "Nyalakan suara".
