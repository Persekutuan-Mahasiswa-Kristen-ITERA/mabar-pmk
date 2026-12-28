# Audit visual
29 Desember 2026 · branch `visual-3d` · keadaan setelah Tahap 4.

Tiap game dimainkan dengan 1 laptop (1366×768) dan 4–5 HP simulasi (360×640). Rencananya ada di `RENCANA-3D.md`.

![Semua layar sebelum upgrade](gambar/audit-visual.webp)

## Kesimpulan
Tampilannya rapi dan terbaca, tetapi kosong. Sebagian besar layar adalah teks di atas hitam, dan game arena terlihat seperti diagram dari atas. Tidak ada tempat, cahaya, atau kedalaman, dan hampir tidak ada yang bergerak selain timer.

## Berlaku di semua layar
| Masalah | Bukti |
|---|---|
| Semua game terlihat sama | Latar hitam berkisi dan susunan yang sama di semua game giliran; pembedanya hanya judul dan tombol |
| Karakter kecil dan diam | Avatar hanya ikon di daftar dan lingkaran; paling besar di Siapa Ngibul? dan podium |
| Kemenangan datar | Podium tiga kotak; tidak ada gerak, cahaya, atau efek |
| Menu hanya teks | Delapan kartu tanpa gambar, jadi pemain baru tidak bisa membayangkan gamenya |
| Suara tipis | Hanya nada sintetis; tidak ada suasana, air, atau musik pendek |

## Per layar
| Layar | Yang jelek atau kosong | Prioritas |
|---|---|---|
| Balap Bahtera | Dilihat dari samping, dua jalur lurus tanpa belokan atau rintangan. Yang dilakukan pemain hanya mengetuk. Air hanya garis tipis | 1 |
| Labirin Kompak | Garis putih di bidang biru, bola kecil. Dengan 4 tim, bolanya sekitar 13 px di 1280×720 | 2 |
| Sumo Bola | Dua lingkaran di bidang polos. Benturan dan jatuh tidak terasa berbobot | 2 |
| Tangkap Manna | Bidang cokelat dengan elips; pemain berupa lingkaran yang bergeser, tidak berjalan | 2 |
| Adu Kuis | Sekitar separuh layar kosong. Soal tidak bisa bergambar | 3 |
| Tebak Angka | Pertanyaan dan timer saja, dua pertiga layar kosong | 3 |
| Siapa Ngibul? | Voting hanya satu kalimat di layar kosong; tidak ada ketegangan saat pengibul dibuka | 3 |
| Gambar dan Tebak | Kanvas sudah jadi pusat perhatian, tetapi bingkainya polos | 3 |
| Podium | Kosong di atas; kalau tidak ada poin, tiga kotak bernomor 1 | 2 |
| Lobby laptop | QR jelas; ruang kiri dan kanan kosong saat pemain sedikit | 3 |
| Beranda | Formulir gabung sendirian di panel besar; tidak ada gambaran tentang gamenya | 4 |
| HP | Sudah jelas dan ringan. Cukup ditambah thumbnail; 3D tidak diperlukan | 4 |

**Dipertahankan:** ukuran teks soal, empat warna jawaban beserta bentuknya, timer bersegmen, segel QR, font, logo, dan HP yang ringan.

## Transport dan puncak pesan
Batas Supabase Free 100 pesan per detik. Satu kiriman HP dihitung 2 (kirim + diterima laptop); satu siaran laptop ke 30 HP dihitung 31.

| Game | Jalur | Terus-menerus | Puncak satu detik (30 pemain) |
|---|---|---|---|
| Kuis, Tebak Angka, voting | Supabase | Hampir 0 | **±122**: 30 jawaban serentak (60) + dua siaran, karena tutup ronde langsung disiarkan (62) |
| Siapa Ngibul?, bagi kata | Supabase, kanal rahasia | Hampir 0 | ±91 |
| Gambar dan Tebak | Supabase | ±41 selama menggambar | ±99 kalau 29 orang menebak bersamaan, **±130** kalau ronde ikut selesai |
| Balap Bahtera (sekarang) | Supabase | 60 | **±120** saat waktu habis, karena semua HP menyetor sekali lagi |
| Manna, Sumo, Labirin | WebRTC | Hampir 0 | Hanya siaran, 31 |
| Sama, kalau WebRTC diblokir | Supabase | 62 | **±114**: joystick ditekan-lepas (83) + siaran (31) |
| 30 orang bergabung serentak | Supabase | Hampir 0 | ±91, belum termasuk pesan kehadiran |

Angka ini dihitung dari kode untuk kasus terburuk, yaitu semua orang di detik yang sama. Dalam uji QA Tahap 4 dengan 30 pemain di jalur cadangan, sebelum iramanya diperlambat, puncaknya 120–150 selama beberapa detik dan tidak ada yang terputus. Artinya lonjakan sesaat sejauh ini ditoleransi, tetapi beban terus-menerus harus tetap jauh di bawah 100.

**Balap Bahtera baru, 4 tim dan 30 pemain**

| | Nakhoda 5/detik | Nakhoda 4/detik |
|---|---|---|
| 4 nakhoda × 2 | 40 | 32 |
| 26 anggota, kirim tiap 2 detik × 2 | 26 | 26 |
| Terus-menerus | 66 | 58 |
| Saat laptop menyiarkan sekali | **97** | **89** |

Jadi 5 per detik masih muat, tetapi sisanya hanya 3. Rencananya: WebRTC dulu; di jalur Supabase nakhoda memakai 4 per detik kalau timnya 4, dan laptop tidak menyiarkan posisi secara berkala selama balapan. Tombol item menumpang pesan setir; mengambil dan memakai item memicu siaran, paling sering 1 per detik, jadi puncaknya tetap 89.
