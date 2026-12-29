---
name: bank-soal
description: >-
  Cara menulis dan memeriksa soal kuis SD, SMP, SMA, pengetahuan umum, dan PMK/Alkitab.
  Pakai setiap menambah, mengubah, atau mengimpor soal.
---
# Bank soal

Simpan di `src/content/{kelompok}/{kategori}.json`, format di skill `quiz-engine`. Lihat `contoh.json`.

## Aturan menulis
- Satu soal satu hal, maksimal sekitar 140 karakter.
- Pengecoh masuk akal dan panjangnya seimbang.
- Pertanyaan maksimal 110 huruf, opsi dan kunci maksimal 32 huruf (ruang di layar laptop dan HP 360x640).
- Soal bergambar: berkas di `public/soal/` (huruf kecil dan tanda hubung), pertanyaan maksimal 60 huruf, `alt` tidak menyebut jawabannya, `sumber` berisi asal dan lisensi. HP tidak menampilkan gambar, jadi tulis "di gambar" supaya pemain melihat layar. Catat juga di `public/CREDITS.md`.
- Soal `urutkan` hanya boleh punya satu susunan yang benar. Isian menampung semua ejaan wajar, termasuk dengan satuan.
- Hindari "semua benar" dan pertanyaan jebakan negatif.
- Hindari fakta yang cepat berubah (pejabat, rekor).
- Jenjang mengikuti materi yang lazim di kelas itu.

## Soal PMK
- Isi `sumber` dengan referensi ayat.
- Lengkapi ayat: sebut terjemahannya, pilih potongan pendek, dan cek izin pemakaian terjemahan itu.
- Hindari soal yang jawabannya berbeda antar denominasi.
- Soal Alkitab dari AI wajib dicek manusia terhadap teksnya sebelum dipakai.

## Target awal
10 soal per sub-kategori yang mau dipakai duluan, campur kelima tipe.
