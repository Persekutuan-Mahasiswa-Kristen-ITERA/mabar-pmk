---
name: grafis-3d
description: >-
  Aturan adegan 3D Mabar PMK dengan Three.js: struktur, kamera, cahaya, air, layar terbagi,
  kualitas, dan performa. Pakai setiap membuat atau mengubah tampilan 3D di laptop.
---
# Grafis 3D

Rencana dan alasan: `docs/RENCANA-3D.md`. Aset: skill `aset-visual`.

## Batas
- Three.js hanya di laptop dan dimuat lewat `import()`. Berkas yang diimpor `src/player` atau `src/games/player.ts` tidak boleh menyentuhnya; cek hasil build.
- Simulasi, poin, dan ronde tetap murni di `logika.ts` dan `simulasi.ts`, dites tanpa grafis. Adegan hanya membaca keadaan dan menggambar.
- Teks yang harus dibaca memakai HTML di atas kanvas, dengan panel gelap di belakangnya.
- Versi Three.js berubah cepat. Cek contoh di `node_modules/three/examples/jsm/` sebelum memakai API dari ingatan.

## Gaya anime
- Bahan dari `src/grafis/toon.ts`: `buatBentuk` menggabungkan geometri berwarna jadi satu, `pasang` dan `pasangBanyak` menambah garis tepinya. Jangan memakai `MeshStandardMaterial` atau tekstur foto.
- Warna permukaan besar (air, tanah) dihitung di shader dengan batas tegas (`toonDunia` di `grafis/alam.ts`), bukan gradasi.
- Derau shader dibaca dari tekstur acak bersama. Menghitungnya per piksel pernah membuat satu bingkai 21 ms, padahal dengan tekstur 13 ms.
- Detail muka tidak diberi garis tepi: nama bahannya di Blender diawali `muka_`. Bahan bernama `tim` diganti warna tim.

## Dunia dan cahaya
- Satu tempat: pesisir tanah Alkitab, matahari rendah. Satu `DirectionalLight` hangat yang membuat bayangan, ditambah `HemisphereLight` kebiruan. Letakkan matahari di belakang kamera: dari depan, karakter jadi gelap. Cahaya lain tanpa bayangan.
- 1 satuan = 1 meter, Y ke atas, model menghadap -Z.
- Tanpa tone mapping supaya warnanya tetap cerah, keluaran sRGB, kabut sewarna cakrawala.
- Urutan gambar: benda, tanah, air, langit. Warna tim hanya di kain, bendera, dan garis lambung.

## Modul bersama (`src/grafis/`)
- `lukisan.ts`: dasar adegan satu layar atau terbagi lewat `bagiLayar()` (cahaya, partikel, label nama, ukuran layar, pembersihan) dan `gerakkanTokoh`. Turunannya memanggil `mulaiGambar(dt)`, mengatur isi dan kamera, lalu `selesaiGambar()`.
- `alam.ts` (tanah, air, langit, taburan), `teluk.ts` (dunia Sumo, lobby, podium), `gudang.ts` (model karakter dan kapal), `partikel.ts` (cipratan, konfeti).
- `barisan.ts`: `Barisan` (karakter yang berdiri dan bereaksi) dan `LukisanSantai` (memutar dirinya sendiri, sekitar 30 fps karena bisa lama terbuka). Dipakai lobby dan podium (`src/host/dermaga.ts`) serta game panel (`src/games/panggung/`): `Pentas` (`pentas.ts`) berisi lantai, barisan, label, dan kamera; `PanggungTirai`, `Bengkel`, dan `ApiUnggun` (`api.ts`, malam, dengan kamera dan susunan duduk sendiri) mengisi latarnya.
- Nama di atas adegan lewat `tulis()`: teks HTML yang diproyeksikan, bukan tekstur.

## Kamera
- Mengikuti dari belakang dengan peredam yang tidak tergantung fps: `1 - exp(-k * dt)`.
- Tidak menembus dinding atau air. Yang penting tetap di dua pertiga tengah layar.
- Guncangan kecil dan singkat. Dengan `prefers-reduced-motion`: tanpa guncangan, tanpa miring, tanpa perubahan FOV.

## Layar terbagi
Satu renderer dengan `setViewport` dan `setScissor`. Untuk 3–4 layar turunkan resolusi (85%) dulu: yang mahal biasanya piksel pemandangan. Bayangan dihitung per layar, hanya di sekitar bahtera layar itu. Kotak HTML untuk nama tim, posisi, dan item mengikuti pembagian yang sama.

## Kualitas
| | Tinggi | Rendah |
|---|---|---|
| Bayangan | 2048 | Tidak ada |
| Tumbuhan | Penuh | Separuh |
| Resolusi | Penuh, maks. 1920×1080 | 70% |
| Partikel | Penuh | Seperempat |

## Anggaran per frame
- 60 fps = 16,7 ms, sasaran gambar ≤ 12 ms di Radeon 680M, p95 di bawah 16 ms.
- ≤ 300 panggilan gambar per layar. Jumlah segitiga ikut menghitung garis tepi dan bayangan; 2,5 juta untuk 2 layar masih 60 fps.
- Benda berulang memakai `InstancedMesh`. Jangan membuat objek baru di dalam putaran frame.

## Keluar dari game
Hentikan putaran, `dispose()` geometri, bahan, tekstur, dan target gambar, lalu `renderer.dispose()` dan `forceContextLoss()`. Uji buka-tutup 10 kali: tidak ada kanvas atau konteks tersisa.

## Mengukur
Chromium headless memakai GPU asli dengan `--use-angle=gl-egl --enable-gpu --ignore-gpu-blocklist`; pastikan nama GPU-nya bukan SwiftShader. Ukur waktu sampai `readPixels` selesai, laporkan nilai tengah dan p95, di 1, 2, dan 4 layar.
