/** Alat murni yang dipakai beberapa game. */

/** Jawaban yang dikirim di detik terakhir masih punya waktu menempuh jaringan. */
export const TENGGANG_JARINGAN = 800;

export function acakDaftar<T>(daftar: readonly T[], acak: () => number): T[] {
  const hasil = [...daftar];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j]!, hasil[i]!];
  }
  return hasil;
}

export const normalkan = (teks: string) =>
  teks.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\p{C}]/gu, '').replace(/\s+/g, ' ').trim();

/** 500 untuk jawaban sempurna, ditambah sampai 500 lagi kalau cepat. */
export function hitungPoin(ketepatan: number, sisa: number, durasi: number): number {
  const bonus = ketepatan === 1 ? (500 * Math.min(Math.max(sisa, 0), durasi)) / durasi : 0;
  return Math.round(500 * ketepatan + bonus);
}

export function tambahSkor(skor: Readonly<Record<string, number>>, poin: Readonly<Record<string, number>>): Record<string, number> {
  const hasil = { ...skor };
  for (const [id, n] of Object.entries(poin)) hasil[id] = (hasil[id] ?? 0) + n;
  return hasil;
}
