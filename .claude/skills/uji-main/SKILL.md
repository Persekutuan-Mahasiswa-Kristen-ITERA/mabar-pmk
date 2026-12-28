---
name: uji-main
description: >-
  Cara menguji game multi-perangkat di lokal dan di Vercel. Pakai sebelum menyatakan
  fitur selesai atau saat ada bug sambungan.
---
# Uji main

1. `npm test` dan `npm run build`.
2. `npm run dev -- --host`. Laptop buka `/host` lewat alamat IP laptop (bukan localhost) agar QR benar.
3. HP tidak bisa membuka? Cek WiFi sama, `sudo ufw allow 5173`, atau pakai hotspot.
4. Skenario: 3 pemain; refresh satu HP; matikan layar HP 30 detik; master keluar; telat masuk; tekan Kirim dua kali; refresh laptop.
5. Sebelum acara: uji di URL Vercel dengan HP asli, lalu simulasikan 30 pemain dengan skrip dan pantau error kuota.
6. Mencoba sendirian: buka `/host?coba` (minimal pemain tidak berlaku). Tab lain bisa jadi pemain tambahan lewat `/play/KODE?p=2`, `?p=3`, dst.
7. Cek proyek Supabase aktif sehari sebelum acara.
