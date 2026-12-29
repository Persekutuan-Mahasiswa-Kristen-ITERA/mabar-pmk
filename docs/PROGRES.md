# Progres
Diperbarui 29 Desember 2026.

| Tahap | Status |
|---|---|
| 0 Setup, deploy kosong | Selesai: https://mabar-pmk.vercel.app |
| 1 Room, join, lobby, master, reconnect | Kode selesai dan lolos di Supabase, **menunggu uji 3 HP asli** |
| 2a Adu Kuis | Selesai dan lolos di Supabase, **menunggu uji HP asli** |
| 2b Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | Selesai dan lolos di Supabase, **menunggu uji HP asli** |
| 3 Sprite, suara, Balap Bahtera | Selesai dan lolos di Supabase, **menunggu uji main bareng teman PMK** |
| 4 Game joystick | Tiga game jadi, **menunggu uji nyata di HP dan WiFi kampus** |
| Visual 3D (branch `visual-3d`) | Langkah 1 dan 2 disetujui. Langkah 3 dicoba dan direvisi (3b). Langkah 4a (Sumo, lobby, podium, beranda), 4b (Tangkap Manna), 4c (Labirin Kompak), 4d (Adu Kuis), 4e (Tebak Angka), 4f (Gambar dan Tebak), dan 4g (Siapa Ngibul?) **menunggu dicoba** |

## Visual 3D, revisi 5: masukan Tangkap Manna dan Balap Bahtera
**Jadi**
- Tangkap Manna: burung membawa lalu menjatuhkan manna. Tempat jatuhnya ditandai 1,5 detik lebih awal, di pasir dan di peta kecil tiap kotak layar (1 sampai 4 pemain).
- Balap Bahtera: laju dasar dan tenaga ketukan naik sekitar 20%, belok ikut dinaikkan. Arus cepat mendorong 13 m/dt (tadinya 5), masih terasa 1,2 detik setelah lewat, dengan sentakan kamera, garis angin, cipratan, dan suara; pitanya sedikit lebih lebar dan lebih terang. Peti item diganti bintang bercahaya.

**Keputusan:** peluang dan isi item tidak berubah. Dengan ketukan penuh tiga putaran sekitar 131 detik.

**Belum:** rasa kecepatan dan arus di HP asli.

## Visual 3D, langkah 4g: Siapa Ngibul?
**Jadi:** api unggun malam hari. Pemain duduk di tunggul menurut giliran bicara, yang bicara berdiri dan disorot. Dengan ini semua game sudah 3D.

**Keputusan**
- Aturan, poin, dan tampilan HP tidak berubah.
- Selama ronde, sikap karakter tidak membaca siapa pengibulnya. Sorot untuk pengibul baru muncul di layar hasil.
- Di atas 13 pemain duduknya dua baris; tanda centang/silang dan angka poin di karakter dibuang, cukup warna label dan papan peringkat. Tanda juga dibuang di game panggung lain saat barisannya dua (di atas 16).
- Dasar panggung dipisah ke `pentas.ts`, supaya tiap tempat cukup mengisi latar dan susunannya.

**Hasil uji:** 139 test dan build lolos. Dimainkan dengan 4 sampai 30 HP simulasi, tanpa WebGL, refresh, dan pembicara terputus. `qa-tester` tidak menemukan kebocoran; panel hasil yang menutupi nama saat ramai sudah diperbaiki dan diukur ulang dengan 14, 19, dan 30 HP.

**Dibiarkan:** saat ramai, nama panjang terpotong dan label yang disorot menutupi sebagian nama tetangganya; nama yang disorot tetap tampil besar di panel.

**Belum:** HP asli, laptop acara, dan internet laptop yang putus.

## Visual 3D, langkah 4e dan 4f: Tebak Angka, Gambar dan Tebak
**Jadi:** Tebak Angka memakai panggung Adu Kuis; setelah ronde selesai tiap karakter memegang papan angka tebakannya. Gambar dan Tebak punya bengkel lukis: kertas di penyangga, penggambar di atas peti, penebak berbaris. Keduanya punya thumbnail.

**Keputusan**
- Aturan, poin, dan tampilan HP tidak berubah.
- Kertas gambar tetap SVG di HTML supaya tajam; penyangga 3D mengikuti letaknya di layar. Kertasnya jadi lebih kecil daripada versi lama, dan mengecil lagi di atas 17 pemain.
- Daftar tebakan di laptop dibatasi empat baris (tadinya sampai tujuh), supaya tidak menutupi pemain.

**Hasil uji:** 138 test dan build lolos. Dimainkan dengan 3 sampai 30 HP simulasi, tanpa WebGL, kualitas rendah, beberapa giliran sampai podium, penggambar terputus, dan gambar 4000 titik. `qa-tester` tidak menemukan kebocoran; 1 temuan sedang dan 1 ringan diperbaiki.

**Dibiarkan:** panel kanan terpotong di jendela 1024x768 ke bawah; nama panjang terpotong saat pemain banyak; salah ketik satu huruf pada tebakan tetap tampil di laptop.

**Belum:** HP asli dan sentuhan jari.

## Visual 3D, langkah 4d: Adu Kuis
**Jadi:** Adu Kuis di panggung kayu bertirai dengan lentera. Semua pemain (sampai 30) berdiri di bawah panel soal dan bereaksi. Soal boleh bergambar, dan ada thumbnail.

**Keputusan**
- Selama ronde karakter hanya menunjukkan siapa yang sudah menjawab. Benar atau salah baru terlihat setelah ronde selesai, karena layarnya dilihat semua orang.
- Gambar soal hanya tampil di laptop dan tidak dikirim ke HP. Belum ada soal yang bergambar.
- Panggungnya (`games/panggung/`) dan barisan pemainnya (`grafis/barisan.ts`, dipakai juga lobby dan podium) dibuat bersama untuk game panel lain. Digambar sekitar 30 fps.
- Pertanyaan panjang di layar setinggi 720 piksel memakai huruf 42 px, di bawah patokan 48 px, supaya muat di atas panggung.

**Hasil uji:** 138 test dan build lolos. Dimainkan sampai podium dengan 3, 4, 5, 6, 14, dan 30 HP simulasi, di ukuran 1024×768 sampai 1920×1080, juga tanpa WebGL, kualitas rendah, dan setelah refresh. `qa-tester` menemukan 4 hal ringan; 3 diperbaiki.

**Dibiarkan:** kalau pemain dikeluarkan, pemain sesudahnya berganti warna dan muncul ulang (sudah begitu di lobby).

**Belum:** HP asli dan laptop acara.

## Visual 3D, langkah 4c: Labirin Kompak
**Jadi:** Labirin Kompak 3D di lorong kota batu pasir, layar terbagi untuk 1–4 tim, minimap per tim (peta besar kalau 3 tim), anggota tim berlari di belakang bola, dan thumbnail. Phaser dihapus.

**Keputusan**
- Tiap tim punya labirin sendiri dengan jalan yang sama, jadi bola lawan hanya terlihat di minimap.
- Aturan dan poin tidak berubah. Karakter yang berlari hanya hiasan (`labirin/awak.ts`), paling banyak empat per tim.
- `Host3D` bertambah `Bilah` untuk isi kotak tiap tim.

**Bug lama yang diperbaiki:** semua tarikan joystick di Labirin terbaca kedaluwarsa, sehingga bola tidak bergerak. Nomor urut anggota ikut terkirim sebagai batas `basi`.

**Hasil uji:** 136 test dan build lolos. Ronde tamat dengan 1, 3, 4, 6, 9, dan 30 HP simulasi, sekitar 58 fps di 1920×1080 dengan 30 HP dan 4 tim. Refresh, pemain masuk dan pergi, tanpa WebGL, dan kualitas rendah lolos. `qa-tester` menemukan 5 hal ringan; 3 diperbaiki.

**Dibiarkan:** tarikan HP yang putus mendadak masih terhitung sampai 2,5 detik; HP menulis "posisi 1" saat semua tim 0 poin.

**Belum:** HP asli, 30 pemain sungguhan, dan suaranya.

## Visual 3D, langkah 4b: Tangkap Manna
**Jadi:** Tangkap Manna 3D di perkemahan padang gurun, dengan layar terbagi untuk 1–4 pemain, satu kamera bersama untuk 5 ke atas, thumbnail, dan bunyi sendiri untuk manna emas.

**Keputusan**
- Arah kamera tetap (tidak berputar mengikuti karakter), jadi arah joystick tidak pernah berubah di tengah lari.
- Poin, laju, dan kemunculan manna tidak berubah. Satu tambahan di simulasi: karakter yang bertumpuk pelan-pelan saling menggeser, karena di 3D badannya terlihat menembus.
- Di atas 14 pemain nama diganti nomor yang juga tertulis di HP, sama seperti Sumo.
- `Lukisan` sekarang mendukung layar terbagi; Labirin akan memakainya juga.

**Hasil uji:** 135 test dan build lolos. Dengan 1, 2, 3, 4, 6, dan 30 HP simulasi sampai podium, 60 fps (30 pemain di 1920×1080). Refresh laptop dan HP, pemain masuk dan pergi di tengah ronde, tanpa WebGL, kualitas rendah, dan tab laptop tersembunyi lolos. `qa-tester` menemukan 6 hal (0 kritis); 5 diperbaiki.

**Dibiarkan:** nama bisa bertumpuk kalau banyak pemain berkumpul di satu tempat (paling terasa di 10–14 pemain bernama panjang).

**Belum:** HP asli, 30 pemain sungguhan, dan suaranya.

## Visual 3D, langkah 4a: Sumo Bola, lobby, podium, beranda
**Jadi:** Sumo Bola 3D di panggung batu di tengah teluk; lobby 3D tempat karakter pemain melompat masuk; podium 3D untuk semua game; beranda bergambar; HP untuk Sumo, Manna, dan Labirin sekarang melintang seperti Balap Bahtera.

**Keputusan**
- Arena tidak lagi mengecil halus: enam cincin batunya runtuh satu per satu, dari sepertiga ronde sampai 93%. Cincin yang akan runtuh memerah dan bergetar dulu. Poin tidak berubah.
- Bagian 3D Balap Bahtera yang bisa dipakai bersama pindah ke `src/grafis/`.
- Titik tengah joystick ada di tempat jempol mendarat, di mana saja di dalam kotaknya.
- Di beranda, gambar latarnya hasil tangkapan adegan, jadi HP tidak mengunduh Three.js.
- Kalau WebGL gagal: Sumo memakai denah dari atas, lobby dan podium memakai tampilan biasa.

**Hasil uji:** 134 test dan build lolos. Sumo dengan 1, 2, 3, 4, 6, dan 30 HP simulasi sampai podium, 60 fps di 1366×768 dan (30 pemain) 1920×1080. Refresh, pemain pergi, tanpa WebGL, dan kualitas rendah lolos. `qa-tester` menemukan 8 hal tampilan (0 kritis); 6 diperbaiki. Ditemukan juga bahwa simulasi berhenti saat tab laptop disembunyikan padahal waktunya jalan; sudah diperbaiki di Sumo dan Balap Bahtera.

**Dibiarkan:** papan hasil bisa menutupi pemain yang mengapung; angka hitung mundur sesaat menutupi bola di depan.

**Belum:** HP asli dan 30 pemain sungguhan.

## Visual 3D, langkah 3b: revisi Balap Bahtera
Masukan pemilik proyek: setir susah dikendalikan, HP harus melintang, kapal kebesaran, tantangan kurang, lintasan per putaran, item lebih beragam, pilih kapal dulu, dan karakter jangan hewan saja.

**Jadi:** sirkuit 3 putaran, sungai lebih lebar, kapal 28% lebih kecil, 20 batu, 6 batang hanyut, 4 pusaran air, tiga kapal pilihan, empat item baru (jala, kabut, kail, ikan besar), dan enam karakter baru (Tusi, Jami, Suri, Lapi, Hapi, Kopi).

**Keputusan**
- HP selalu melintang. iPhone tidak mengizinkan web memutar layar, jadi saat HP tegak halamannya yang diputar lewat CSS.
- Titik tengah setir ada di tempat jempol mendarat. Geseran kecil berbelok sedikit, dan kapal meluruskan diri saat dilepas.
- Nakhoda punya 20 detik untuk memilih kapal; kalau tidak memilih, ia memakai Bahtera. Balapan langsung dihitung mundur begitu semua sudah memilih.
- Balapan kini sekitar 3 menit (paling lama 5), jadi pilihannya 1, 2, atau 3 balapan.
- `core/avatar.ts` bertambah enam avatar, karena daftar avatar memang disimpan di sana.

**Hasil uji:** 134 test dan build lolos. Balapan penuh 2 dan 4 tim (4 dan 8 HP simulasi) tamat dalam 161–170 detik. Empat tim di 1920×1080: sekitar 59 fps. `qa-tester` menemukan 7 hal (0 kritis), semuanya diperbaiki.

**Dibiarkan:** jala, ombak, dan jeda peti hilang kalau laptop di-refresh.

**Belum:** HP asli, 30 pemain sungguhan, dan penilaian suara oleh telinga manusia.

## Visual 3D, langkah 3: Balap Bahtera lengkap
**Jadi:** 2–4 tim, item (angin dorong, ombak, pelindung), batu, batang hanyut, arus cepat, enam karakter 3D, layar juara dengan konfeti, suara air dan item, dan thumbnail di menu.

**Keputusan**
- Tombol item menumpang pesan setir, jadi kuota Supabase tidak bertambah. Tekanannya ditahan 0,6 detik supaya sampai di jalur cadangan.
- Tim di belakang lebih sering mendapat angin, yang di depan lebih sering mendapat pelindung. Ombak hanya mengenai yang di depan pengirimnya.
- Menabrak batu memperlambat, tidak menghentikan. Tim tanpa kabar dari nakhodanya menghindari batu sendiri.
- Peti yang diambil muncul lagi setelah 4 detik, supaya yang di belakang tetap kebagian.

**Hasil uji:** 128 test dan build lolos. Balapan penuh dengan 2, 3, dan 4 tim (5–8 HP simulasi) tamat dalam 73–91 detik, 60 fps di 1920×1080. Refresh, jalur cadangan, tanpa WebGL, dan nakhoda keluar lolos. `qa-tester` menemukan 4 hal (0 kritis), semuanya diperbaiki.

**Dibiarkan:** ombak yang sedang berjalan dan jeda peti hilang kalau laptop di-refresh; HP yang dimiringkan harus digulir.

**Belum:** HP asli, 30 pemain sungguhan, dan penilaian suara oleh telinga manusia.

## Visual 3D, langkah 2: prototipe Balap Bahtera
**Jadi:** sungai 3D bergaya anime dengan kamera di belakang bahtera, 2 tim dengan layar terbagi, nakhoda menyetir, pendayung mengetuk, peta kecil, posisi, hitung mundur, dan kualitas tinggi atau rendah. Dombi dan Leo sudah 3D.

**Keputusan**
- Simulasi (`simulasi.ts`) terpisah dari gambar (`adegan.ts`), jadi bisa dites dan balapan tetap jalan lewat peta kalau WebGL gagal.
- Setir dan ketukan lewat jalur joystick yang sudah ada. Pendayung mengirim kecepatan mengetuk.
- Letak bahtera disimpan tiap setengah detik, jadi refresh laptop tidak mengulang balapan.
- Karakter dan bahtera dibuat `scripts/3d/buat-model.py` (Blender). Pemandangan dibuat di kode, tanpa aset luar.

**Hasil uji:** 123 test dan build lolos, 60 fps di 1920×1080 dengan 5 HP simulasi. `qa-tester` menemukan 3 hal (0 kritis), 2 diperbaiki.

**Dibiarkan:** sentuhan setir yang sangat singkat (di bawah 0,2 detik) bisa tidak sampai di jalur cadangan; pendayung yang mengubah kode halamannya bisa mengaku mengetuk penuh.

## Tampilan
Gaya futuristik (28 Desember 2026) dengan warna dan logo brand kit PMK ITERA; font Oxanium dan Exo 2. Aturannya ada di skill `ui-layar-dan-hp`.

## Tahap 4
**Jadi:** Tangkap Manna, Sumo Bola, dan Labirin Kompak, dengan joystick di HP (tombol panah juga bisa, untuk mencoba dari laptop).

**Keputusan game**
- Arah joystick lewat WebRTC tiap 50 ms. Selama belum tersambung atau diblokir, lewat Supabase paling cepat tiap 200 ms dan melambat kalau pemain banyak, supaya di bawah 100 kejadian per detik. HP mencoba jalur langsung lagi setelah 3 detik, lalu tiap 15 detik. Pesan `gerak` dan `tawaran` harus membawa token pemainnya.
- Arah joystick tidak masuk state room. Arena di laptop menghitung gerakan 60 kali per detik, lalu melapor ke logika game (`src/games/gerak/`), yang mengurus ronde, waktu, dan poin.
- Tangkap Manna: 50 poin, emas 150. Sumo: 1000 untuk yang bertahan terakhir, 0 untuk yang pertama jatuh, sisanya dibagi rata; arena menyusut. Labirin: arah bola adalah rata-rata tarikan anggota, poin tim 1000/600/300/100, dan setelah tim pertama sampai yang lain punya 15 detik.
- Labirin butuh minimal 4 orang, dua per tim. Kalau orangnya kurang, jumlah tim dikurangi otomatis.
- Laptop di-refresh: poin manna, urutan jatuh sumo, dan posisi bola labirin tetap; pemain sumo yang bertahan disusun ulang dari tepi.
- Laptop terputus: arena berhenti dan waktunya digeser. Pemain sumo yang pergi lebih dari 8 detik dianggap jatuh. Sumo di atas 14 orang memakai nomor, bukan nama.

**Hasil uji:** 119 test dan build lolos. `qa-tester` menemukan 11 hal (0 kritis), 8 diperbaiki.

**Dibiarkan:** labirin 4 tim memang kecil di layar 1280x720; tim labirin yang ditinggal semua anggotanya baru terisi kalau ada pemain baru; podium labirin kosong kalau diakhiri tanpa poin; pesan `input` dan `master` belum memeriksa token (sudah begitu sejak Tahap 1).

**Belum:** joystick di HP asli, WiFi kampus, dan kelancaran arena di laptop acara dengan 30 pemain.

**Jadi:** halaman tes `/tes` (laptop) dan `/tes/KODE` (HP). HP mencoba tersambung langsung ke laptop, lalu mengukur jeda dan pesan hilang dengan irama joystick (10 pesan per detik).

**Keputusan**
- Jalur joystick: WebRTC (pilihan pemilik proyek, 28 Desember 2026). Server Socket.IO di laptop tidak menolong kalau WiFi mengisolasi perangkat.
- `core/` bertambah `transport/langsung.ts` dan pesan `tawaran`/`jawaban`, supaya bisa dipakai semua game joystick.
- Untuk mengenali alamat jaringan, browser menghubungi server STUN Cloudflare dan Google. Isi permainan tidak lewat sana, tetapi alamat IP perangkat terlihat oleh server itu.

## Tahap 3
**Jadi:** enam karakter (Dombi, Pati, Iko, Leo, Uta, Kedo) dengan wajah biasa, senang, dan sedih; efek suara di laptop dengan tombol bisu; Balap Bahtera dengan arena Phaser.

**Keputusan**
- PRD tidak merinci aturan Balap Bahtera, jadi ini pilihan kami: 2–4 tim dibagi acak, 1/3/5 balapan, laju tim memakai rata-rata ketukan supaya tim besar tidak otomatis menang. Rinciannya di skill `modul-game`.
- Tidak ada musik latar, hanya efek suara. Semuanya dibuat sendiri, jadi tidak perlu lisensi.
- Mode coba (permintaan pemilik proyek): `/host?coba` membuka semua game tanpa minimal pemain. Room biasa tetap memakai batas PRD.
- `core/` berubah: `avatar.ts` (emoji diganti alamat gambar) dan penanda `coba` di room, karena batas pemain diperiksa di laptop dan ditampilkan di HP.
- Phaser (sekitar 410 kB setelah dikompres) hanya diunduh laptop, mulai saat master membuka pengaturan Balap Bahtera.
- Lewati di Balap Bahtera minta konfirmasi, karena tombolnya dekat dengan area ketuk.

**Hasil uji:** 94 test dan build lolos. `qa-tester` menemukan 12 hal, 10 diperbaiki. Di Supabase asli, balapan 30 HP simulasi tamat sekitar 18 detik.

**Dibiarkan:** ketukan kurang dari 1 detik terakhir hilang kalau HP di-refresh, dan tim yang hanya unggul tipis kadang kalah (sekitar 5–8% balapan, menurut simulasi) karena HP mengirim tiap 1 detik demi kuota.

**Belum:** uji main bareng dengan HP asli, termasuk suara lewat pengeras dan koneksi HP yang naik turun.

## Tahap 2b
**Jadi:** Tebak Angka (40 pertanyaan), Gambar dan Tebak (80 kata), Siapa Ngibul? (45 pasangan kata), dan kanal rahasia per pemain. Aturan poin ada di skill `modul-game`.

**Keputusan**
- PRD tidak merinci aturan ketiga game, jadi ini pilihan kami: poin, jumlah ronde, waktu, dan sumber angka (pertanyaan pengetahuan, bukan angka acak).
- `core/` berubah: `join` membawa token kanal rahasia, ada pesan `secret`, dan `Transport.sendRahasia`. Ini fondasi yang memang dirancang di skill `realtime-room`, bukan khusus satu game.
- Petunjuk di Siapa Ngibul? diucapkan, tidak diketik. Pemain yang masuk di tengah ronde ikut mulai ronde berikutnya.
- Goresan hanya tampil di laptop. Kalau penggambar pergi lebih dari 8 detik, gilirannya selesai.
- Tebakan yang memuat jawaban ("gambar ular") tampil di laptop sebagai "hampir benar!".

**Hasil uji:** 77 test dan build lolos. `qa-tester` menemukan 9 hal, 8 diperbaiki dan diuji ulang. Di Supabase asli, 30 HP simulasi menerima kata rahasia dalam 0,9 detik dan 29 tebakan serentak masuk semua.

**Dibiarkan:** Siapa Ngibul? tetap berjalan sampai waktu habis kalau pemain berkurang di bawah minimal; master bisa menekan Akhiri. PRD belum mengatur ini.

**Belum:** uji di HP asli (papan ketik, sentuhan, layar mati), dan pemeriksaan pertanyaan Alkitab di Tebak Angka ke teks TB oleh manusia.

## Tahap 2a
**Jadi:** master memilih game dan mengatur kuis (kelompok, jenjang, kategori, jumlah soal, waktu); lima tipe jawaban; poin dengan bonus cepat; hasil dan peringkat tiap soal; podium; lewati, lanjut, akhiri, kembali ke menu; tombol layar penuh; 260 soal (26 sub-kategori, masing-masing 10).

**Belum**
- Baru 10 soal per sub-kategori. Pilihan 20 soal memainkan 10 dan memberi tahu master.
- Soal PMK sudah diperiksa agen, belum oleh manusia. Izin mengutip Terjemahan Baru (LAI) belum dicek.
- Mengeluarkan pemain hanya bisa di lobby, tidak saat game berjalan (SKPL tidak menyebut fasenya).

**Keputusan**
- Kode game dipisah: `host.ts` (logika, soal, kunci) hanya dimuat laptop, `player.ts` hanya dimuat HP. Kunci tidak ada di berkas maupun pesan yang diterima HP selama ronde.
- `core/` berubah untuk semua game, bukan khusus kuis: pesan `input`, perintah master, fase room, dan peringkat.
- "Terkirim" baru tampil setelah laptop mengakui jawaban. Tanpa pengakuan 4 detik, pemain bisa mengirim ulang; jawaban pertama yang dihitung.
- Pemain yang terputus ditunggu 8 detik sebelum ronde boleh selesai tanpa dia.
- Tombol master mengabaikan ketukan 0,7 detik setelah berganti, supaya ketukan ganda tidak melompati soal.
- Refresh laptop menjeda waktu soal.

**Hasil uji (browser, Supabase asli):** 30 HP main 10 soal, tidak ada jawaban hilang, soal muncul di semua HP dalam 0,3 detik (pada satu putaran, dua soal butuh 2–3 detik).

## Tahap 1
**Jadi:** room dan QR, ketik kode, nama dan avatar, lobby, tolak nama kembar dan pemain ke-31, alih master setelah 10 detik, sambung ulang, refresh laptop, master mengeluarkan pemain.

**Belum**
- Uji 3 HP asli: scan QR, refresh, layar mati 30 detik, pindah WiFi ke data seluler.

**Keputusan**
- Tanpa `.env`, `npm run dev` memakai transport antar-tab: hanya jalan di satu browser lewat `http://localhost`.
- `?p=2` di `/play/KODE` memberi identitas lain (untuk mencoba sendirian), supaya beberapa tab bisa jadi beberapa pemain.
- Supabase untuk game harus proyek terpisah dari database organisasi PMK.
- Siaran host digabung, paling sering 1 per detik, supaya 30 HP yang masuk serentak tidak membanjiri kuota.
- Host membuat sambungan baru kalau putus lebih dari 8 detik, karena supabase-js tidak menyambung ulang kanal yang ditutup server.

**Hasil uji (browser, Supabase asli):** pemain masuk 1–2 detik, alih master sekitar 12 detik, 30 HP masuk serentak dalam 1,4 detik.

## Tahap 0
Vite, React, TypeScript strict, Vitest; rute `/`, `/host`, `/play/:kode`; rewrite SPA di `vercel.json`. Tanpa library router, karena rutenya cuma tiga. Domain `mabar.pmkitera.web.id` belum dipasang.

## Yang disiapkan pemilik proyek
- [x] Repo GitHub dan proyek Vercel (Tahap 0)
- [ ] Record CNAME `mabar` (boleh menyusul)
- [x] Proyek Supabase baru, `.env`, dan env di Vercel (Tahap 1)
