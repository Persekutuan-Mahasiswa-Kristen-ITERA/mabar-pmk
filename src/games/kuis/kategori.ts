import { z } from 'zod';

export const Kelompok = z.enum(['sekolah', 'umum', 'pmk']);
export const Jenjang = z.enum(['sd', 'smp', 'sma']);
export type Kelompok = z.infer<typeof Kelompok>;
export type Jenjang = z.infer<typeof Jenjang>;

export const NAMA_JENJANG: Record<Jenjang, string> = { sd: 'SD', smp: 'SMP', sma: 'SMA' };

export const KATEGORI: Record<Kelompok, { nama: string; sub: Record<string, string> }> = {
  sekolah: {
    nama: 'Sekolah',
    sub: {
      matematika: 'Matematika',
      ipa: 'IPA',
      ips: 'IPS',
      'bahasa-indonesia': 'B. Indonesia',
      'bahasa-inggris': 'B. Inggris',
    },
  },
  umum: {
    nama: 'Umum',
    sub: {
      indonesia: 'Indonesia',
      dunia: 'Dunia',
      'sains-seru': 'Sains Seru',
      olahraga: 'Olahraga',
      logika: 'Logika',
    },
  },
  pmk: {
    nama: 'PMK',
    sub: {
      'perjanjian-lama': 'Perjanjian Lama',
      'perjanjian-baru': 'Perjanjian Baru',
      'tokoh-alkitab': 'Tokoh Alkitab',
      'mukjizat-perumpamaan': 'Mukjizat & Perumpamaan',
      'lengkapi-ayat': 'Lengkapi Ayat',
      'seputar-pmk': 'Seputar PMK',
    },
  },
};

export interface PilihanKategori {
  kelompok: Kelompok;
  jenjang?: Jenjang | undefined;
  kategori: string;
}

export const kunciKategori = (p: PilihanKategori) =>
  [p.kelompok, p.jenjang, p.kategori].filter(Boolean).join('/');

export const namaKategori = (p: PilihanKategori) =>
  [KATEGORI[p.kelompok].sub[p.kategori] ?? p.kategori, p.jenjang && NAMA_JENJANG[p.jenjang]].filter(Boolean).join(' ');
