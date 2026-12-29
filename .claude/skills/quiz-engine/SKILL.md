---
name: quiz-engine
description: >-
  Format soal, lima tipe jawaban, penilaian, dan poin untuk game Adu Kuis.
  Pakai saat membuat atau mengubah logika kuis, tampilan jawaban, atau skor.
---
# Quiz engine

## Tipe
```ts
type Soal = { id: string; kelompok: 'sekolah'|'umum'|'pmk'; jenjang?: 'sd'|'smp'|'sma';
  kategori: string; pertanyaan: string; sumber?: string;
  gambar?: { berkas: string; alt: string; sumber: string } } & (
  | { tipe: 'benar_salah'; kunci: boolean }
  | { tipe: 'pilihan_ganda'; opsi: string[]; kunci: number }
  | { tipe: 'pilih_banyak'; opsi: string[]; kunci: number[] }
  | { tipe: 'urutkan'; item: string[] }   // disimpan dalam urutan benar
  | { tipe: 'isian'; kunci: string[] });  // semua ejaan yang diterima
```

`gambar` hanya tampil di laptop. `publikkan` tidak mengirimnya, karena nama berkas atau `alt` bisa membocorkan jawaban.

## Tampilan laptop
Panel HTML di atas panggung 3D (`src/games/panggung/`). Selama ronde karakter hanya menunjukkan siapa yang sudah menjawab; benar atau salah baru terlihat setelah ronde selesai.

## Tampilan HP
- benar/salah: 2 tombol besar.
- pilihan ganda: 4 tombol, warna + huruf (jangan warna saja).
- pilih banyak: centang lalu **Kirim**; tulis jumlah yang harus dipilih.
- urutkan: ketuk item sesuai urutan (lebih andal daripada drag), ada tombol ulang.
- isian: input teks + Kirim.

Host mengacak opsi dan item tiap tampil, serta mengirim soal tanpa kunci.

## Poin
`ketepatan` bernilai 0–1:
- benar/salah, pilihan ganda, isian: 1 atau 0.
- pilih banyak: `max(0, (benar_dipilih - salah_dipilih) / jumlah_kunci)`.
- urutkan: posisi yang tepat / jumlah item.

`poin = round(500 * ketepatan + (ketepatan === 1 ? 500 * sisaWaktu / durasi : 0))`

Bonus cepat hanya untuk jawaban sempurna. Waktu diukur dengan jam host.

## Normalisasi isian
Huruf kecil, trim, spasi ganda jadi satu, buang tanda baca. Bandingkan dengan tiap isi `kunci`.

## Wajib diuji
Unit test untuk tiap tipe: benar, salah, sebagian, kosong, telat, kirim dua kali.
