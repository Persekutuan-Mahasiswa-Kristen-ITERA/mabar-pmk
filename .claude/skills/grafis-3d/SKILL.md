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

## Dunia dan cahaya
- Satu tempat: pesisir tanah Alkitab, matahari rendah. Satu `DirectionalLight` hangat yang membuat bayangan, ditambah cahaya dari HDRI. Cahaya lain tanpa bayangan.
- 1 satuan = 1 meter, Y ke atas, model menghadap -Z.
- `ACESFilmicToneMapping`, keluaran sRGB, kabut sewarna cakrawala.
- Bahan `MeshStandardMaterial`, dipakai bersama. Warna tim hanya di kain, bendera, dan garis lambung.

## Kamera
- Mengikuti dari belakang dengan peredam yang tidak tergantung fps: `1 - exp(-k * dt)`.
- Tidak menembus dinding atau air. Yang penting tetap di dua pertiga tengah layar.
- Guncangan kecil dan singkat. Dengan `prefers-reduced-motion`: tanpa guncangan, tanpa miring, tanpa perubahan FOV.

## Layar terbagi
Satu renderer dengan `setViewport` dan `setScissor`. Bayangan dihitung sekali per frame, bukan per layar. Kotak HTML untuk nama tim, posisi, dan item mengikuti pembagian yang sama.

## Kualitas
| | Tinggi | Rendah |
|---|---|---|
| Bayangan | 2048 | Bercak sederhana |
| Air | Memantul, kecuali 3–4 layar | Tanpa pantulan |
| Resolusi | Penuh, maks. 1920×1080 | 70% |
| Partikel | Penuh | Seperempat |

## Anggaran per frame
- 60 fps = 16,7 ms, sasaran gambar ≤ 12 ms di Radeon 680M, p95 di bawah 16 ms.
- ≤ 300 panggilan gambar per layar, ≤ 750 ribu segitiga total (300 ribu untuk 3–4 layar), ≤ 60 tekstur.
- Benda berulang memakai `InstancedMesh`. Jangan membuat objek baru di dalam putaran frame.

## Keluar dari game
Hentikan putaran, `dispose()` geometri, bahan, tekstur, dan target gambar, lalu `renderer.dispose()` dan `forceContextLoss()`. Uji buka-tutup 10 kali: tidak ada kanvas atau konteks tersisa.

## Mengukur
Chromium headless memakai GPU asli dengan `--use-angle=gl-egl --enable-gpu --ignore-gpu-blocklist`; pastikan nama GPU-nya bukan SwiftShader. Ukur waktu sampai `readPixels` selesai, laporkan nilai tengah dan p95, di 1, 2, dan 4 layar.
