/** Daftar game untuk semua halaman. Logika dan soal ada di `host.ts`, yang tidak dimuat HP. */
export const DAFTAR_GAME = [
  { id: 'kuis', nama: 'Adu Kuis', ringkas: 'Jawab paling tepat dan paling cepat.', minPemain: 1 },
] as const;

export const infoGame = (id: string | undefined) => DAFTAR_GAME.find((g) => g.id === id);
