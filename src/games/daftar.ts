/** Daftar game untuk semua halaman. Logika dan soal ada di `host.ts`, yang tidak dimuat HP. */
export const DAFTAR_GAME = [
  { id: 'kuis', nama: 'Adu Kuis', ringkas: 'Jawab paling tepat dan paling cepat.', minPemain: 1 },
  { id: 'angka', nama: 'Tebak Angka', ringkas: 'Yang paling dekat menang.', minPemain: 2 },
  { id: 'gambar', nama: 'Gambar dan Tebak', ringkas: 'Satu menggambar, yang lain menebak.', minPemain: 3 },
  { id: 'ngibul', nama: 'Siapa Ngibul?', ringkas: 'Satu orang dapat kata yang berbeda.', minPemain: 4 },
  { id: 'bahtera', nama: 'Balap Bahtera', ringkas: 'Ketuk secepat mungkin bersama timmu.', minPemain: 2 },
] as const;

export const infoGame = (id: string | undefined) => DAFTAR_GAME.find((g) => g.id === id);
