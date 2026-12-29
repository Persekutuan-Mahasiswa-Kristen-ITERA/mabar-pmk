# SKPL: Mabar PMK
Spesifikasi Kebutuhan Perangkat Lunak · versi 1.0 · 27 Desember 2026

## 1. Pendahuluan
### 1.1 Tujuan
Menetapkan kebutuhan Mabar PMK sebagai acuan pengembangan dan pengujian.
### 1.2 Lingkup
Party game berbasis web untuk acara PMK. Laptop menjadi layar utama, HP menjadi controller. Tanpa instalasi dan tanpa akun.
### 1.3 Istilah
| Istilah | Arti |
|---|---|
| Host / Layar | Browser di laptop, pemegang state game |
| Master Room | Pemain yang mengendalikan jalannya permainan |
| Pemain | Peserta yang bergabung lewat HP |
| Room | Sesi bermain dengan kode 4 karakter |
| Ronde | Satu soal atau satu giliran |
### 1.4 Referensi
`PRD.md` (keputusan produk), `diagram/` (model), skill di `.claude/skills/`.

## 2. Deskripsi umum
### 2.1 Perspektif produk
Aplikasi satu halaman di Vercel. Host dan HP bertukar pesan lewat Supabase Realtime. Lihat `diagram/06-arsitektur.md`.
### 2.2 Pengguna
| Pengguna | Kemampuan yang diasumsikan |
|---|---|
| Operator layar | Membuka website dan membuat room |
| Master Room | Memakai HP, memilih dan mengatur game |
| Pemain | Memindai QR dan menekan tombol |
### 2.3 Lingkungan operasi
Browser modern di laptop (Ubuntu, Chrome/Firefox) dan HP Android/iOS. Membutuhkan internet.
### 2.4 Batasan
- TypeScript, React, Vite, Supabase, Vercel; Three.js untuk game 3D (`RENCANA-3D.md`).
- Supabase Free: 200 koneksi, 100 pesan per detik.
- Versi pertama tanpa database; soal berupa berkas JSON.
### 2.5 Asumsi
Maksimal 30 pemain per room. Laptop dan HP tersambung internet selama bermain.

## 3. Kebutuhan antarmuka
- **Pengguna:** layar 16:9 di laptop; tampilan potret di HP dengan tombol minimal 48 px.
- **Perangkat keras:** kamera HP untuk memindai QR (opsional, kode bisa diketik), speaker laptop.
- **Perangkat lunak:** Supabase Realtime (Broadcast, Presence).
- **Komunikasi:** HTTPS dan WebSocket (WSS). Protokol pesan ada di skill `realtime-room`.

## 4. Kebutuhan fungsional
Prioritas: W = wajib (MVP), P = penting (tahap 2), T = tambahan.

| ID | Kebutuhan | Prio | UC |
|---|---|---|---|
| F-01 | Host membuat room dengan kode unik dan QR | W | UC01 |
| F-02 | Pemain bergabung dengan kode/QR, nama, avatar | W | UC02 |
| F-03 | Sistem menolak nama kosong/kembar dan pemain ke-31 | W | UC02 |
| F-04 | Pemain pertama menjadi Master Room | W | UC02 |
| F-05 | Peran master pindah bila terputus > 10 detik | W | UC08 |
| F-06 | Master memilih game; game yang kurang pemain dikunci | W | UC03 |
| F-07 | Master memilih kelompok, sub-kategori, jumlah soal, waktu | W | UC04 |
| F-08 | Master memulai, melanjutkan, melewati, mengakhiri | W | UC05 |
| F-09 | Kuis mendukung benar/salah, pilihan ganda, pilih banyak, urutkan, isian; soal boleh bergambar (tampil di laptop saja) | W | UC06 |
| F-10 | Satu jawaban per pemain per ronde; jawaban telat ditolak | W | UC06 |
| F-11 | Sistem menghitung poin dan menampilkan peringkat | W | UC07 |
| F-12 | HP yang tersambung ulang memulihkan nama dan skor | W | UC09 |
| F-13 | Master mengeluarkan pemain | P | UC10 |
| F-14 | Kembali ke menu game tanpa scan ulang | W | UC03 |
| F-15 | Layar bisa membisukan suara dan layar penuh | P | UC11 |
| F-16 | Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | P | UC06 |
| F-17 | Game arena: Balap Bahtera 3D (2–4 tim, 3 putaran, nakhoda memilih kapal, menyetir, dan memakai item, pendayung mengetuk, rintangan, layar terbagi per tim) dan game joystick (Sumo Bola dan Tangkap Manna sudah 3D) | T | UC06 |

## 5. Spesifikasi use case
### UC01 Buat Room
- **Aktor:** Operator layar. **Awal:** halaman beranda terbuka.
- **Alur:** tekan Buat Room → sistem membuat kode → subscribe channel → tampilkan QR dan lobby.
- **Gagal:** server realtime tidak tersambung → pesan galat dan tombol coba lagi.

### UC02 Gabung Room
- **Aktor:** Pemain. **Awal:** room ada.
- **Alur:** scan/ketik kode → isi nama dan avatar → kirim `join` → host memvalidasi → `joined` → lobby.
- **Alternatif:** nama kembar atau room penuh → `rejected` dengan alasan.
- **Gagal:** 5 detik tanpa balasan → "Room tidak ditemukan".

### UC03 Pilih Game
- **Aktor:** Master. **Awal:** di lobby.
- **Alur:** lihat daftar → pilih → host memeriksa minimal pemain → tampilkan pengaturan.

### UC04 Atur Pengaturan
- **Aktor:** Master. **Alur (kuis):** kelompok → jenjang bila Sekolah → sub-kategori → jumlah soal → waktu.
- **Alternatif:** soal kurang dari jumlah diminta → pakai yang tersedia dan beri tahu.

### UC05 Kendalikan Permainan
- **Aktor:** Master. **Alur:** mulai → lanjut tiap ronde → akhiri.
- **Aturan:** perintah dari selain master diabaikan.

### UC06 Jawab / Kirim Input
- **Aktor:** Pemain. **Awal:** ronde berjalan.
- **Alur:** pilih jawaban → kirim → host memvalidasi → HP menampilkan "terkirim".
- **Akhir:** ronde selesai saat waktu habis atau semua sudah menjawab.

### UC07 Lihat Skor
Setelah ronde, layar menampilkan jawaban benar dan peringkat; HP menampilkan poin sendiri.

### UC08 Alih Master
Dipicu sistem saat master terputus; pemain tersambung tertua menjadi master.

### UC09 Sambung Ulang
HP mengirim `join` dengan `playerId` lama → host memulihkan data → kirim state terkini.

### UC10 Keluarkan Pemain
Master memilih pemain → konfirmasi → host menghapus dan menolak `playerId` itu selama room hidup.

### UC11 Atur Layar
Operator menekan tombol bisu atau layar penuh di laptop.

## 6. Kebutuhan non-fungsional
| ID | Kebutuhan | Cara uji |
|---|---|---|
| NF-01 | Bergabung < 30 detik sejak scan | Stopwatch, 3 HP |
| NF-02 | Input tampil di layar < 1 detik pada jaringan normal | Uji main |
| NF-03 | 30 pemain, 20 soal tanpa putus permainan | Skrip simulasi |
| NF-04 | Kunci jawaban tidak dikirim sebelum ronde selesai | Periksa pesan |
| NF-05 | Hanya nama panggilan; tidak ada data pribadi | Tinjauan kode |
| NF-06 | Teks terbaca dari 5 meter | Uji ruangan |
| NF-07 | Game baru tidak perlu mengubah modul inti | Tinjauan kode |

## 7. Aturan bisnis
Poin: lihat skill `quiz-engine`. Waktu memakai jam host.

## 8. Keterbatasan keamanan yang diketahui
Channel publik bisa didengar siapa pun yang mengetahui kode room, termasuk jawaban pemain lain dan token channel rahasia. Karena `playerId` ada di state publik, orang yang paham teknis juga bisa memalsukan pesan pemain lain, termasuk perintah master. Berkas soal juga bisa diunduh oleh yang paham teknis. Ini diterima untuk acara santai; jangan dipakai untuk lomba berhadiah tanpa server yang memvalidasi.
