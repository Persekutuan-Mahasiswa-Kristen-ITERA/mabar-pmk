import { buatPengaturan } from '../Pilihan';
import { JUMLAH_RONDE, TIM_LABIRIN, WAKTU_ARENA } from './tipe';

const ronde = { judul: 'Jumlah ronde', pilihan: JUMLAH_RONDE };
const waktu = { judul: 'Waktu per ronde', pilihan: WAKTU_ARENA, satuan: ' detik' };

export const MannaPengaturan = buatPengaturan('Tangkap Manna', 'Geser joystick dan kumpulkan manna yang jatuh dari langit.', ronde, waktu);
export const SumoPengaturan = buatPengaturan('Sumo Bola', 'Dorong yang lain keluar arena. Yang bertahan paling lama menang.', ronde, waktu);
export const LabirinPengaturan = buatPengaturan(
  'Labirin Kompak', 'Satu tim menggerakkan satu bola bersama. Tim dibagi acak, minimal dua orang per tim.',
  ronde, { judul: 'Jumlah tim', pilihan: TIM_LABIRIN, awal: 2, satuan: ' tim' },
);
