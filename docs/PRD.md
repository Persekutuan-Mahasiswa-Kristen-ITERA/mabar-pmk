# PRD: Mabar PMK
Versi 1.0 · 27 Desember 2026

## 1. Ringkasan
Website party game untuk acara PMK. Laptop jadi layar utama, HP tiap pemain jadi controller lewat browser, tanpa install.

**Berhasil kalau:**
- Pemain bisa bergabung dalam < 30 detik lewat QR.
- 30 pemain bisa main kuis 20 soal tanpa error yang menghentikan permainan.
- Pindah antar game tidak perlu scan ulang.

## 2. Peran
| Peran | Perangkat | Bisa apa |
|---|---|---|
| Layar (host) | Laptop | Buat room, tampilkan QR, soal, arena, skor. Sumber kebenaran state game |
| Master room | HP pemain pertama | Pilih game dan pengaturan, mulai, lanjut, keluarkan pemain |
| Pemain | HP | Isi nama, pilih avatar, menjawab / mengendalikan |

Kalau master terputus, peran pindah ke pemain tertua yang masih tersambung.

## 3. Alur
1. Laptop: **Buat Room** → kode 4 karakter + QR.
2. HP: scan → nama + avatar → lobby.
3. Master pilih game. Game dengan pemain kurang dari minimal dikunci.
4. Master atur pengaturan game, lalu mulai.
5. Main → hasil per ronde → juara.
6. Kembali ke menu game dengan room dan pemain yang sama.

## 4. MVP: Adu Kuis
Pengaturan: kelompok → sub-kategori → jumlah soal (5/10/20) → waktu per soal (10/20/30 detik).

| Kelompok | Sub-kategori |
|---|---|
| Sekolah | SD / SMP / SMA → Matematika, IPA, IPS, B. Indonesia, B. Inggris |
| Umum | Indonesia, Dunia, Sains Seru, Olahraga, Logika |
| PMK | Perjanjian Lama, Perjanjian Baru, Tokoh Alkitab, Mukjizat & Perumpamaan, Lengkapi Ayat, Seputar PMK |

Tipe soal: benar/salah, pilihan ganda, pilih 2 atau lebih, mengurutkan, isian. Aturan poin ada di skill `quiz-engine`.

**Kriteria diterima**
- [ ] Kunci jawaban tidak pernah dikirim ke HP sebelum waktu habis.
- [ ] Satu pemain hanya bisa menjawab satu kali per soal.
- [ ] Soal selesai saat waktu habis atau semua pemain sudah menjawab.
- [ ] HP yang di-refresh kembali ke room dengan nama dan skor yang sama.
- [ ] Master bisa lanjut, lewati soal, dan akhiri game.

## 5. Daftar game
| Tahap | Game | Min. pemain | Input HP |
|---|---|---|---|
| MVP | Adu Kuis (3D, panggung bertirai) | 1 | Tombol, teks |
| 2 | Tebak Angka (3D, panggung bertirai, paling dekat menang) | 2 | Angka |
| 2 | Gambar dan Tebak (3D, bengkel lukis) | 3 | Kanvas, teks |
| 2 | Siapa Ngibul? (3D, api unggun malam hari, satu orang dapat kata beda) | 4 | Voting |
| 3 | Balap Bahtera (3D, 3 putaran, 2–4 tim: nakhoda memilih kapal, menyetir, dan memakai item, pendayung mengetuk) | 2 | Setir, tombol item, dan tap |
| 4 | Tangkap Manna (3D, perkemahan di gurun), Sumo Bola (3D, lantai batu runtuh dari pinggir), Labirin Kompak (3D, layar terbagi per tim) | 2–4 | Joystick |
| Nanti | Bom Waktu, Ular Tangga Kuis, Tebak Gambar, Survei ala Family 100 | — | — |

## 6. Arsitektur
- **Frontend:** Vite + React + TypeScript, di-deploy ke Vercel.
- **Alamat:** `mabar.pmkitera.web.id` (domain di Vercel, record CNAME `mabar`).
- **Rute:** `/` (beranda), `/host` (layar), `/play/:kode` (HP), `/tes` dan `/tes/:kode` (cek sambungan langsung).
- **Komunikasi:** Supabase Realtime (Broadcast + Presence), dibungkus antarmuka `Transport`.
- **Game 3D:** Three.js bergaya anime, hanya dimuat di layar laptop, dengan pilihan kualitas rendah. Sasaran 60 fps, minimal 30.
- **Data:** soal berupa JSON di repo. Versi pertama tanpa database dan tanpa login.

**Batas yang perlu diperhatikan (Supabase paket Free):** 200 koneksi bersamaan dan 100 pesan per detik. Satu broadcast ke banyak HP dihitung per penerima. Kuis aman untuk 30 pemain kalau HP hanya mengirim saat menjawab. **Game joystick bisa melewati batas** (8 pemain × 10 pesan/detik = sekitar 160 kejadian/detik). Untuk tahap 4 dipakai WebRTC (HP langsung ke laptop, Supabase hanya untuk perkenalan awal). Kalau jaringan memblokir, HP otomatis memakai Supabase dengan irama lebih jarang: tetap bisa dimainkan, tetapi gerakannya kurang halus. Halaman `/tes` menunjukkan jalur mana yang didapat.

## 7. Kebutuhan lain
- HP: layar potret (game joystick dan Balap Bahtera selalu melintang), tombol minimal 48 px, ringan di HP lama.
- Laptop: terbaca dari jarak 5 meter, rasio 16:9, ada tombol layar penuh dan matikan suara.
- Privasi: hanya nama panggilan; tidak menyimpan data pribadi.
- Konten: nama, gambar, suara, dan soal buatan sendiri atau berlisensi bebas.

## 8. Tahapan
| Tahap | Isi | Selesai kalau |
|---|---|---|
| 0 | Setup proyek, deploy kosong | URL Vercel terbuka |
| 1 | Room, join, lobby, master, reconnect | 3 HP asli masuk dan bertahan setelah refresh |
| 2a | Adu Kuis 5 tipe soal | Satu permainan 10 soal tamat |
| 2b | Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | Tiap game tamat dan kembali ke menu |
| 3 | Sprite, karakter, suara, Balap Bahtera | Uji main bareng teman PMK |
| 4 | Game joystick | Gerakan terasa responsif di uji nyata |

## 9. Belum diputuskan
- Siapa yang menulis dan memeriksa bank soal PMK.
- Upgrade visual 3D sedang dikerjakan di branch `visual-3d`: lihat `AUDIT-VISUAL.md` dan `RENCANA-3D.md`. Bagian 5 dan 6 diperbarui saat tiap game selesai.
- Apakah jalur cadangan cukup nyaman di WiFi kampus: menunggu hasil `/tes` dan uji main di sana.
