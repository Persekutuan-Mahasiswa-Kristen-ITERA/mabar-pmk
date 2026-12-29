# Rencana upgrade visual 3D
Branch `visual-3d`. Dasarnya `AUDIT-VISUAL.md`. Main tidak disentuh sampai pemilik proyek setuju.

## Arah
Satu dunia yang sama untuk semua game: **pesisir tanah Alkitab menjelang matahari terbenam**. **Gayanya anime** (permintaan pemilik proyek, 29 Desember 2026): warna bertingkat tegas, garis tepi gelap, langit berawan menggumpal, dan air bergaris buih, bukan tekstur foto. Cahaya hangat dari satu matahari, bayangan kebiruan, air hijau toska, kayu, batu pasir, dan kain warna tim. Warna emas dan cokelat PMK muncul sebagai cahaya dan bahan, bukan sebagai bidang datar.

| Game | Tempat |
|---|---|
| Lobby, podium | Undakan batu di tepi teluk, dengan kampung di belakangnya |
| Balap Bahtera | Sirkuit sungai berkelok |
| Sumo Bola | Panggung batu bundar di atas air |
| Tangkap Manna | Perkemahan di padang gurun pagi hari |
| Labirin Kompak | Lorong tembok kota batu pasir |
| Kuis, Tebak Angka | Panggung dengan tirai dan lentera |
| Gambar dan Tebak | Bengkel dengan kanvas di penyangga |
| Siapa Ngibul? | Api unggun malam hari, karakter duduk melingkar |

Teks tetap HTML di atas panel gelap, bukan 3D, supaya tajam dan terbaca dari 5 meter.

## Teknik
- **Three.js 0.188** (MIT) dengan WebGL. Dimuat terpisah, hanya di laptop, mulai saat pengaturan dibuka. HP tidak mengunduhnya.
- Logika game tetap murni dan dites tanpa grafis seperti sekarang; hanya lapisan gambar yang diganti.
- **Gaya anime:** `MeshToonMaterial` dengan tiga tingkat terang, dan garis tepi dari bentuk yang digembungkan. Air, tanah, dan awan diwarnai shader, tanpa berkas gambar.
- Phaser sudah dihapus di langkah 4c, setelah Labirin Kompak pindah ke 3D.
- Kalau WebGL gagal, game tetap bisa dimainkan dengan tampilan sederhana.

**Pengukuran awal** di laptop pengembangan (Ryzen 5 6600H, Radeon 680M, Ubuntu), adegan uji 1080p, 300 ribu segitiga, bayangan 2048:

| Layar | Waktu gambar (tengah) | p95 |
|---|---|---|
| 1, air memantul | 8,2 ms | 10,8 ms |
| 2, air memantul | 10,0 ms | 12,4 ms |
| 4, air memantul | 12,5 ms | 14,2 ms |
| 4, kualitas rendah (60 ribu segitiga, tanpa bayangan) | 3,1 ms | 5,4 ms |

Batas 60 fps adalah 16,7 ms. **Pengukuran prototipe** (adegan Balap Bahtera sebenarnya, 2 layar, 1920×1016, laptop yang sama):

| Kualitas | Waktu gambar (tengah) | p95 |
|---|---|---|
| Tinggi | 12–14 ms | 15–19 ms |
| Rendah | 8 ms | 10 ms |

Empat layar: 14,4 ms (p95 17 ms) di 1920×1016. Yang mahal adalah piksel pemandangan, bukan bahteranya, jadi 3–4 layar memakai resolusi 85% dan bayangan 1024. Game utuh di 1920×1080 dengan 8 HP simulasi dan 4 tim: 60 fps.

Tabel di atas dari adegan uji sederhana sebelum gaya anime dipilih. Air anime tidak memantulkan pemandangan, jadi kolom itu tidak dipakai lagi.

| Kualitas | Bayangan | Air | Resolusi | Sasaran |
|---|---|---|---|---|
| Tinggi | 2048 | Pola bergerak | Penuh, maks. 1920×1080 | 60 fps |
| Rendah | Tanpa bayangan jatuh | Sama | 70%, tumbuhan separuh | Minimal 30 fps di laptop lebih lemah |

Tombolnya di laptop, di sebelah tombol suara, dan pilihannya diingat. Bawaannya Tinggi; kalau fps lama di bawah 35, laptop menawarkan pindah ke Rendah.

**Anggaran:** unduhan pertama sebuah game maks. 12 MB, tekstur 1K (maks. 2K untuk tanah), model GLB terkompresi.

## Karakter
Enam avatar hewan (Dombi, Pati, Iko, Leo, Uta, Kedo) dibuat ulang sebagai 3D **buatan sendiri** di Blender lewat skrip. Tidak ada paket CC0 yang memuat keenamnya dengan gaya yang sama. Gerakannya: diam, jalan, dayung, senang, jatuh. Gambar thumbnail dan ikon HP dirender dari model yang sama. Skill `sprite-karakter` (gaya datar, tanpa software 3D) diperbarui begitu karakternya disetujui. Keenamnya sudah jadi, ditambah enam karakter tumbuhan dan benda atas permintaan pemilik proyek: Tusi (kaktus), Jami (jamur), Suri (bunga matahari), Lapi (laptop), Hapi (HP), Kopi (cangkir).

## Balap Bahtera
![Memilih kapal, balapan 4 tim, kabut, ikan besar, HP nakhoda](gambar/bahtera-lengkap.webp)

- **Kamera** di belakang bahtera, sedikit di atas, ikut miring di belokan. Layar dibagi: 1 penuh, 2 kiri-kanan, 3–4 kisi 2×2 (3 tim: kotak keempat berisi minimap besar).
- **Kapal** dipilih nakhoda sebelum hitung mundur (paling lama 20 detik): *Bahtera* (kokoh), *Perahu Layar* (kencang, belok lebar), *Rakit* (lincah, pelan). Ketiganya dibuat seimbang.
- **Lintasan** sirkuit sungai tertutup 864 m, 3 putaran, sekitar 3 menit, dengan belokan, batu, batang kayu, pusaran air, arus cepat, dan gapura finis. Menabrak memperlambat, tidak menghentikan.
- **Nakhoda** menyetir dengan jempol kiri dan menekan tombol item dengan jempol kanan. HP melintang; kalau dipegang tegak, halamannya yang diputar. Dipilih acak dan berganti tiap balapan. Kalau terputus, anggota lain menggantikan.
- **Anggota** mengetuk untuk tenaga. Tenaga tim = rata-rata ketukan anggota, jadi jumlah anggota tidak membuat menang. Tanpa ketukan bahtera tetap melaju pelan.
- **Tim tanpa pengetuk** (nakhoda sendirian) mendapat tenaga otomatis setara ketukan sedang. Kalau nakhodanya terputus, bahtera mengikuti arus di tengah sungai sampai ia kembali.
- **Jumlah tim** paling banyak 4 dan dikurangi otomatis: 1 pemain 1 tim, 2–3 pemain 2 tim, mulai 4 pemain minimal dua orang per tim. Jadi 5 pemain bermain dalam 2 tim.
- **Selesai** 30 detik setelah tim pertama finis, atau paling lama 5 menit. Yang belum finis diurutkan menurut jarak.
- **Pemain telat** masuk sebagai anggota tim yang paling sedikit orangnya.
- **Item** dari bintang bercahaya yang melayang di atas air (tadinya peti, tetapi terlihat seperti rintangan), satu per bahtera: *angin dorong* (cepat 2,5 detik), *ombak* (menggoyang bahtera di depan), *pelindung* (menahan satu gangguan atau tabrakan), *jala* (ditinggal di belakang, menjerat yang lewat), *kabut* (menutupi layar lawan 5 detik), *kail* (menarik ke kapal di depan), *ikan besar* (menarik kapal 4 detik dan kebal). Tim di belakang lebih sering dapat angin, kail, dan ikan; yang memimpin lebih sering dapat pelindung dan jala.
- **Layar** menampilkan posisi, minimap, item, dan hitung mundur dengan aba-aba.
- **Pesan:** pendayung mengirim kecepatan mengetuk, bukan tiap ketukan, jadi pesan yang hilang tidak merusak apa pun. WebRTC dulu. Cadangan Supabase: nakhoda 5 per detik (4 kalau 4 tim), anggota tiap 2 detik dengan waktu mulai diacak. Irama joystick yang sekarang (sekitar 1 per detik dengan 30 pemain) terlalu jarang untuk menyetir, jadi nakhoda punya irama sendiri. Tombol item menumpang pesan setir (y ke atas), jadi tidak menambah pesan. Item yang dipegang bukan rahasia (terlihat di layar), jadi ikut siaran biasa, paling sering 1 per detik.
- Nama item, lintasan, dan bentuknya rancangan sendiri; tidak meniru game balap yang sudah ada.

## Game lain
- **Sumo Bola:** kamera miring dari belakang yang pelan-pelan mendekat. Karakter di dalam bola kaca. Lantai terdiri dari enam cincin batu yang memerah dan bergetar 1,5 detik, lalu runtuh satu per satu dari luar. Yang jatuh mengapung di air.
- **Tangkap Manna:** 1–4 pemain memakai layar terbagi dengan kamera di belakang tiap karakter (3 pemain: kotak keempat menampilkan seluruh lapangan). Lebih dari 4 pemain memakai satu kamera dari belakang rombongan, karena 30 kamera tidak mungkin terbaca. Arah kameranya tetap, tidak ikut berputar, supaya "atas" di joystick selalu berarti menjauh dari kamera. Manna dibawa burung yang melintas lalu dijatuhkan (paling banyak 9 burung sekaligus, selebihnya jatuh sendiri supaya pemain tidak tertutup). Cincin di pasir menandai tempat manna mendarat sejak masih dibawa. Di layar terbagi tiap kotak punya peta kecil berisi letak pemain, manna, dan tempat jatuh berikutnya; dengan satu kamera seluruh lapangan sudah terlihat, jadi tanpa peta. Bakul di punggung terisi menurut poin.
- **Labirin Kompak:** layar terbagi per tim, kamera belakang-atas mengikuti bola, dengan minimap kecil (3 tim: kotak keempat berisi peta besar). Tiap tim punya labirin sendiri dengan jalan yang sama. Kamera memperlihatkan seluruh labirin selama hitung mundur, lalu turun ke bola. Arahnya tetap, seperti Tangkap Manna. Sampai empat anggota terlihat berlari di belakang bola.
- **Adu Kuis:** panggung kayu bertirai di belakang panel soal, dengan lentera di tepi. Semua pemain berdiri di sepertiga bawah layar: berpikir, melompat sekali saat jawabannya masuk, lalu bersorak atau menunduk setelah ronde selesai. Sampai 16 orang satu baris, selebihnya dua baris. Field `gambar` opsional per soal (`public/soal/`, dengan teks alternatif dan sumber), hanya tampil di laptop.
- **Tebak Angka:** panggung yang sama dengan Adu Kuis. Setelah ronde selesai tiap karakter memegang papan berisi angka tebakannya; selama ronde angkanya disembunyikan supaya tidak ditiru.
- **Gambar dan Tebak:** bengkel lukis dengan kertas di penyangga. Kertasnya tetap HTML supaya tajam, dan penyangga 3D mengikuti letaknya. Penggambar berdiri di atas peti di samping kertas, penebak berbaris di depannya.
- **Siapa Ngibul?:** api unggun malam hari di antara tenda. Pemain duduk di tunggul mengelilingi api menurut giliran bicara, dalam busur yang terbuka ke kamera supaya mukanya kelihatan; di atas 13 orang jadi dua baris. Yang sedang bicara berdiri dan disorot. Pengibul baru disorot setelah voting selesai.

## Daftar aset
Lisensi dicek di situs resminya pada 29 Desember 2026. Tiap aset yang jadi dipakai dicek lagi, lalu dicatat di `public/CREDITS.md`.

| Kebutuhan | Kandidat | Lisensi |
|---|---|---|
| Karakter, bahtera, gapura, panggung, item | Buatan sendiri di Blender | Milik proyek |
| Langit, air, tanah, tumbuhan, bangunan, partikel | Buatan sendiri di kode (`src/grafis/`, `bahtera/dunia.ts`) | Milik proyek |
| Efek suara | Kenney: Impact Sounds, Interface Sounds | CC0 |
| Musik pendek | Kenney: Music Jingles | CC0 |
| Suara air dan angin | Dibangkitkan browser, seperti suara sekarang | Milik proyek |

**Tidak dipakai**
- Tekstur dan HDRI foto dari Poly Haven dan ambientCG: CC0, tetapi bertabrakan dengan gaya anime.
- Kenney Pirate Kit, Watercraft Kit, Cube Pets: CC0, tetapi bentuk kotak berwarna datar tidak cocok dengan dunia ini.
- Poly Haven `dutch_ship_*` dan `ship_pinnace`: kapal Eropa, 110–180 ribu segitiga, bukan bahtera.
- Paket Quaternius berlisensi QAL: bukan CC0. Lisensi Quaternius harus dicek per paket.

## Urutan
| Langkah | Isi | Selesai kalau |
|---|---|---|
| 1 | Audit, rencana, daftar aset | Pemilik proyek menulis "lanjut" |
| 2 | Prototipe Balap Bahtera: 1 lintasan, 2 tim, menyetir, tap, 2 karakter 3D, minimap, posisi, dua kualitas | Dicoba dengan HP asli |
| 3 | Balap Bahtera lengkap: 3–4 tim, item, rintangan, 6 karakter, efek menang, suara | Dicoba |
| 3b | Revisi: 3 putaran, pilih kapal, HP melintang, item baru, 6 karakter baru | Dicoba dan disetujui |
| 4a–4g | Sumo, Manna, Labirin, Kuis, Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | Berhenti di tiap game |

Thumbnail tiap game dibuat bersama gamenya. Lobby, podium, dan beranda ikut di langkah 4a karena memakai karakter yang sama.

## Risiko
| Risiko | Penanganan |
|---|---|
| Karakter buatan sendiri kurang bagus | Dua karakter dulu di prototipe, dinilai pemilik proyek sebelum yang lain dibuat |
| 3–4 layar di bawah 60 fps | Garis tepi tumbuhan jauh dimatikan dulu, lalu bayangan; ukur di tiap langkah |
| Menyetir terasa telat di jalur Supabase | Belokan lebar, setir dihaluskan di laptop; uji khusus dengan WebRTC dimatikan |
| Laptop acara lebih lemah | Kualitas rendah dan tampilan sederhana |
| Unduhan lambat di WiFi acara | Dimuat sejak pengaturan dibuka, ada tanda kemajuan |

## Keputusan pemilik proyek (disetujui 29 Desember 2026)
1. Tangkap Manna dengan lebih dari 4 pemain: satu kamera bersama dari belakang rombongan.
2. Skill `ui-layar-dan-hp` melarang gradasi dan confetti. Larangan tetap untuk panel dan HP, tidak berlaku untuk adegan 3D dan efek menang.
