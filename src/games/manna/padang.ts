import type { AvatarId } from '../../core/avatar';
import { bunyikan } from '../../host/suara';
import type { StateArena } from '../gerak/logika';
import { Putaran, type Kabar, type Masukan } from '../gerak/putaran';
import { warnaPeserta } from '../gerak/warna';
import type { LaporanManna } from './logika';
import { buatPadang, majuPadang, samakanOrang, type Manna, type PadangManna } from './simulasi';

export interface PemainManna {
  id: string;
  nomor: number;
  nama: string;
  avatar: AvatarId;
  warna: string;
  poin: number;
  x: number;
  y: number;
  juara: boolean;
  putus: boolean;
}
export interface BingkaiManna {
  ronde: string;
  orang: PemainManna[];
  manna: readonly Manna[];
  /** Yang terambil sejak bingkai sebelumnya. */
  ambil: { id: string; manna: Manna }[];
  /** ms sejak mulai; negatif selama hitung mundur. */
  lewat: number;
  selesai: boolean;
}
export type PanelManna = Pick<BingkaiManna, 'orang' | 'manna'>;

const muatAdegan = () => import('./adegan');
export const siapkanManna = () => void muatAdegan().catch(() => {});

export class Padang extends Putaran<LaporanManna, BingkaiManna, PanelManna> {
  private isi: PadangManna = buatPadang({});
  private ambil: BingkaiManna['ambil'] = [];

  constructor(masukan: () => Masukan<LaporanManna>, kabari: (k: Kabar<PanelManna>) => void) {
    super(masukan, kabari, muatAdegan);
  }

  protected buka({ laporan }: StateArena<LaporanManna>) {
    this.isi = buatPadang(laporan.poin);
    this.ambil = [];
  }

  protected maju(dt: number, _: number, { gerak }: Masukan<LaporanManna>) {
    const terambil = majuPadang(this.isi, dt, gerak, Math.random);
    if (terambil.length === 0) return;
    this.ambil.push(...terambil);
    this.tandai();
    bunyikan(terambil.some((t) => t.manna.emas) ? 'emas' : 'ambil');
  }

  protected laporan = () => ({ poin: { ...this.isi.poin } });

  private orang({ state, pemain }: Masukan<LaporanManna>): PemainManna[] {
    samakanOrang(this.isi, state.peserta.filter((id) => pemain.some((p) => p.id === id)), Math.random);
    const tertinggi = Math.max(1, ...Object.values(state.poin));
    return state.peserta.flatMap((id, i) => {
      const p = pemain.find((x) => x.id === id);
      const o = this.isi.orang.get(id);
      if (!p || !o) return [];
      return { id, nomor: i + 1, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), poin: this.isi.poin[id] ?? 0, x: o.x, y: o.y, juara: state.tahap === 'hasil' && state.poin[id] === tertinggi, putus: p.terputusSejak !== null };
    });
  }

  protected bacaAdegan(m: Masukan<LaporanManna>, lewat: number): BingkaiManna {
    const { ambil } = this;
    this.ambil = [];
    return { ronde: `${m.state.sesi}:${m.state.indeks}`, orang: this.orang(m), manna: this.isi.manna, ambil, lewat, selesai: m.state.tahap === 'hasil' };
  }

  protected bacaPanel(m: Masukan<LaporanManna>): PanelManna {
    // Tanpa gambar atau saat tab disembunyikan, yang terambil tidak perlu ditumpuk.
    if (document.hidden) this.ambil = [];
    return { orang: this.orang(m), manna: [...this.isi.manna] };
  }
}
