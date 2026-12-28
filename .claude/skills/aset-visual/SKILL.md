---
name: aset-visual
description: >-
  Gaya, sumber, lisensi, dan pengolahan model 3D, tekstur, langit, partikel, gambar, dan suara
  untuk Mabar PMK. Pakai setiap menambah atau mengganti aset.
---
# Aset visual

## Gaya
Semi-realistis yang hangat: bentuk sederhana dan bulat, bahan nyata (kayu, batu pasir, kain, air), cahaya senja. Hindari campuran model kotak berwarna datar dengan tekstur foto.

Siluet harus terbaca dari 5 meter. Karakter lebih terang daripada latarnya.

## Lisensi
- Hanya CC0 atau buatan sendiri. Lisensi lain: tanya pemilik proyek dulu.
- Cek di halaman aset itu sendiri, bukan dari ingatan atau situs pengumpul.
- **Quaternius** punya dua lisensi, CC0 dan QAL. Pakai yang CC0 saja, cek per paket.
- **Kenney**, **Poly Haven**, **ambientCG**: CC0.
- Jangan meniru karakter, item, lintasan, logo, atau musik dari Mario Kart maupun game dan film lain.
- Tuhan Yesus tidak dijadikan karakter.
- Langsung catat di `public/CREDITS.md`: berkas, nama aset, pembuat, tautan, lisensi, perubahan.

## Karakter
Dombi, Pati, Iko, Leo, Uta, Kedo, buatan sendiri. Sumbernya skrip Blender di `scripts/3d/`, bukan berkas hasil yang diubah tangan. Ciri tiap karakter mengikuti skill `sprite-karakter`. Satu kerangka gerak: diam, jalan, dayung, senang, jatuh.

## Mengolah
| Jenis | Bentuk akhir | Batas |
|---|---|---|
| Model utama | GLB terkompresi | 15 ribu segitiga, 500 KB |
| Benda kecil | GLB | 3 ribu segitiga |
| Tekstur | WebP 1K, tanah maks. 2K | 400 KB per berkas |
| Langit | HDR 1K untuk cahaya | 2 MB |
| Suara | OGG/MP3 mono | 100 KB |
| Thumbnail | WebP 640×360 | 40 KB |

- Simpan di `public/3d/{game atau umum}/`. Unduhan pertama satu game maks. 12 MB.
- Asal skala, titik pusat, dan arah hadap diperiksa di adegan game, bukan di penampil model.
- Setelah menambah aset, ambil screenshot layar game dan lihat. Kalau tidak menyatu dengan yang lain, ganti.

## Gambar soal
Field `gambar` opsional: berkas lokal, teks alternatif, dan sumber. Jangan sampai gambar atau nama berkasnya membocorkan jawaban.
