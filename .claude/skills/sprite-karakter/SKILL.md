---
name: sprite-karakter
description: >-
  Cara membuat karakter avatar PMK, sprite, animasi, dan aset 2D tanpa software 3D.
  Pakai saat membuat avatar, spritesheet, ikon, latar, atau aset game lain.
---
# Sprite dan karakter

Semua karakter punya dua versi: 3D bergaya anime untuk laptop (`scripts/3d/buat-model.py`, lihat skill `aset-visual`) dan sprite datar di bawah ini untuk HP dan daftar pemain. Ciri dan warnanya harus sama di keduanya.

## Karakter avatar
| Nama | Wujud | Ciri |
|---|---|---|
| Dombi | domba | bulat, telinga turun |
| Pati | merpati | putih, daun zaitun |
| Iko | ikan | pipih, mata besar |
| Leo | singa | surai tebal |
| Uta | unta | punuk, syal |
| Kedo | keledai | telinga panjang |
| Tusi | kaktus | pot, duri, bunga di kepala |
| Jami | jamur | topi merah berbintik |
| Suri | bunga matahari | kelopak kuning |
| Lapi | laptop | wajah di layar, hati di punggung |
| Hapi | HP | wajah di layar, kamera di punggung |
| Kopi | cangkir | gagang, uap |

Tidak harus hewan: tumbuhan dan benda boleh, asal punya mata dan siluet yang jelas.

Tuhan Yesus tidak dijadikan avatar atau karakter yang bisa diserang.

## Gaya
Flat, outline `#281E18` tebal, bentuk sederhana yang terbaca saat kecil. Warna dari skill `ui-layar-dan-hp`, boleh tambah putih dan satu warna aksen per karakter. Siluet tiap karakter harus beda.

## Cara membuat
- Semua digambar di `scripts/buat-sprite.mjs`, lalu `node scripts/buat-sprite.mjs` menulis SVG berlapis ke `public/sprites/{nama}/{biasa,senang,sedih}.svg`. Jangan mengubah berkas hasilnya.
- Di React pakai `<Avatar id rasa />` (ukuran mengikuti `font-size`). `sedih` dipakai untuk pemain terputus, `senang` untuk pemenang.
- Gerak sederhana (idle, lompat) pakai tween: naik-turun, squash and stretch.
- Perlu spritesheet: frame 128×128, 4–8 frame, diekspor PNG dengan skrip, sertakan JSON atlas.
- Buat satu karakter dulu, lihat hasilnya di layar, baru lanjut ke yang lain.

## Aset luar
Utamakan CC0 (misalnya Kenney). Catat sumber dan lisensi di `public/CREDITS.md`. Jangan menjiplak karakter game atau kartun lain.
