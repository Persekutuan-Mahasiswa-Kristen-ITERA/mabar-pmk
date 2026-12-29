import type { Arah } from '../../core/gerak';
import type { AvatarId } from '../../core/avatar';
import { bunyikan } from '../../host/suara';
import type { StateArena } from '../gerak/logika';
import { Putaran, type Kabar, type Masukan } from '../gerak/putaran';
import type { LaporanLabirin } from './logika';
import { arahTim, buatLabirin, majuBola, petak, sampaiTujuan, type Labirin } from './simulasi';

export interface AnggotaTim {
  id: string;
  avatar: AvatarId;
  putus: boolean;
}
export interface TimLabirin {
  anggota: AnggotaTim[];
  bola: readonly [number, number];
  /** Hasil tarikan bersama. */
  arah: Arah;
  /** Petak tersisa ke tujuan. */
  jauh: number;
  /** ms sejak mulai, null kalau belum sampai. */
  finis: number | null;
  juara: boolean;
}
export interface BingkaiLabirin {
  ronde: string;
  peta: Labirin;
  tim: TimLabirin[];
  /** ms sejak mulai; negatif selama hitung mundur. */
  lewat: number;
  selesai: boolean;
}
export type PanelLabirin = Pick<BingkaiLabirin, 'peta' | 'tim'>;

const muatAdegan = () => import('./adegan');
export const siapkanLabirin = () => void muatAdegan().catch(() => {});

export class Lorong extends Putaran<LaporanLabirin, BingkaiLabirin, PanelLabirin> {
  private isi!: LaporanLabirin;
  private peta!: Labirin;

  constructor(masukan: () => Masukan<LaporanLabirin>, kabari: (k: Kabar<PanelLabirin>) => void) {
    super(masukan, kabari, muatAdegan);
  }

  protected buka({ laporan }: StateArena<LaporanLabirin>) {
    this.isi = structuredClone(laporan);
    this.peta = buatLabirin(laporan.benih);
  }

  protected maju(dt: number, lewat: number, { state, gerak }: Masukan<LaporanLabirin>) {
    this.isi.bola.forEach((b, t) => {
      if (this.isi.finis[t] !== null) return;
      const arah = arahTim(state.tim?.[t] ?? [], gerak);
      if (arah.x === 0 && arah.y === 0) return;
      const baru = majuBola(b, arah, dt, this.peta);
      this.isi.bola[t] = baru;
      this.isi.jauh[t] = this.peta.jauh[petak(...baru)]!;
      const sampai = sampaiTujuan(baru);
      if (sampai) {
        this.isi.finis[t] = Math.round(lewat);
        bunyikan('finis');
      }
      this.tandai(sampai);
    });
  }

  protected laporan = () => structuredClone(this.isi);

  private tim({ state, pemain, gerak }: Masukan<LaporanLabirin>): TimLabirin[] {
    const semua = state.tim ?? [];
    const poin = semua.map((anggota) => state.poin[anggota[0] ?? ''] ?? 0);
    const tertinggi = Math.max(1, ...poin);
    const main = state.tahap === 'ronde' && state.langkah === 'main';
    return semua.map((anggota, t) => ({
      anggota: anggota.flatMap((id) => pemain.find((p) => p.id === id) ?? []).map(({ id, avatar, terputusSejak }) => ({ id, avatar, putus: terputusSejak !== null })),
      bola: this.isi.bola[t]!,
      arah: main && this.isi.finis[t] === null ? arahTim(anggota, gerak) : { x: 0, y: 0 },
      jauh: this.isi.jauh[t]!,
      finis: this.isi.finis[t]!,
      juara: state.tahap === 'hasil' && poin[t] === tertinggi,
    }));
  }

  protected bacaAdegan(m: Masukan<LaporanLabirin>, lewat: number): BingkaiLabirin {
    return { ronde: `${m.state.sesi}:${m.state.indeks}`, peta: this.peta, tim: this.tim(m), lewat, selesai: m.state.tahap === 'hasil' };
  }

  protected bacaPanel = (m: Masukan<LaporanLabirin>): PanelLabirin => ({ peta: this.peta, tim: this.tim(m) });
}
