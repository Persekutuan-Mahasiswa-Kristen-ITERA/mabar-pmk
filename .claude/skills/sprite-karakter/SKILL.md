---
name: sprite-karakter
description: >-
  Cara membuat karakter avatar PMK, sprite, animasi, dan aset 2D tanpa software 3D.
  Pakai saat membuat avatar, spritesheet, ikon, latar, atau aset game lain.
---
# Sprite dan karakter

## Karakter avatar (usulan, boleh diganti)
| Nama | Hewan | Ciri |
|---|---|---|
| Dombi | domba | bulat, telinga turun |
| Pati | merpati | putih, daun zaitun |
| Iko | ikan | pipih, mata besar |
| Leo | singa | surai tebal |
| Uta | unta | punuk, syal |
| Kedo | keledai | telinga panjang |

Tuhan Yesus tidak dijadikan avatar atau karakter yang bisa diserang.

## Gaya
Flat, outline `#281E18` tebal, bentuk sederhana yang terbaca saat kecil. Warna dari skill `ui-layar-dan-hp`, boleh tambah putih dan satu warna aksen per karakter. Siluet tiap karakter harus beda.

## Cara membuat
- Gambar sebagai SVG berlapis (badan, mata, kaki) di `public/sprites/{nama}/`.
- Gerak sederhana (idle, lompat, senang, sedih) pakai tween: naik-turun, squash and stretch.
- Perlu spritesheet: frame 128×128, 4–8 frame, diekspor PNG dengan skrip, sertakan JSON atlas.
- Buat satu karakter dulu, lihat hasilnya di layar, baru lanjut ke yang lain.

## Aset luar
Utamakan CC0 (misalnya Kenney). Catat sumber dan lisensi di `public/CREDITS.md`. Jangan menjiplak karakter game atau kartun lain.
