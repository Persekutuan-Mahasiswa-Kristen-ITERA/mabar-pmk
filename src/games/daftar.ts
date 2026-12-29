/** Daftar game untuk semua halaman. Logika dan soal ada di `host.ts`, yang tidak dimuat HP. */
export const DAFTAR_GAME = [
  { id: 'kuis', nama: 'Adu Kuis', ringkas: 'Jawab paling tepat dan paling cepat.', minPemain: 1, gambar: '/3d/kuis.webp' },
  { id: 'angka', nama: 'Tebak Angka', ringkas: 'Yang paling dekat menang.', minPemain: 2, gambar: '/3d/angka.webp' },
  { id: 'gambar', nama: 'Gambar dan Tebak', ringkas: 'Satu menggambar, yang lain menebak.', minPemain: 3, gambar: '/3d/gambar.webp' },
  { id: 'ngibul', nama: 'Siapa Ngibul?', ringkas: 'Satu orang dapat kata yang berbeda.', minPemain: 4, gambar: '/3d/ngibul.webp' },
  { id: 'bahtera', nama: 'Balap Bahtera', ringkas: 'Satu menyetir, yang lain mendayung.', minPemain: 2, gambar: '/3d/bahtera.webp' },
  { id: 'manna', nama: 'Tangkap Manna', ringkas: 'Rebutan manna yang jatuh, pakai joystick.', minPemain: 2, gambar: '/3d/manna.webp' },
  { id: 'sumo', nama: 'Sumo Bola', ringkas: 'Dorong yang lain keluar arena.', minPemain: 2, gambar: '/3d/sumo.webp' },
  { id: 'labirin', nama: 'Labirin Kompak', ringkas: 'Satu tim menggerakkan satu bola.', minPemain: 4, gambar: '/3d/labirin.webp' },
] as const;

export const infoGame = (id: string | undefined) => DAFTAR_GAME.find((g) => g.id === id);
