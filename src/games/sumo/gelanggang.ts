import type { AvatarId } from '../../core/avatar';
import { bunyikan } from '../../host/suara';
import type { StateArena } from '../gerak/logika';
import { Putaran, type Kabar, type Masukan } from '../gerak/putaran';
import { warnaPeserta } from '../gerak/warna';
import type { LaporanSumo } from './logika';
import { jariArena, jariBola, majuSumo, susunBola, type Bola, type Kena } from './simulasi';

/** Benturan pelan tidak perlu bunyi. */
const BENTURAN_BUNYI = 260;
/** Refresh HP tidak langsung menggugurkan. */
const TUNGGU_KEMBALI = 8_000;

export interface PemainSumo {
  id: string;
  nomor: number;
  nama: string;
  avatar: AvatarId;
  warna: string;
  /** null berarti sudah jatuh. */
  bola: Bola | null;
  juara: boolean;
}
export interface BingkaiSumo {
  ronde: string;
  orang: PemainSumo[];
  jari: number;
  /** ms sejak mulai; negatif selama hitung mundur. */
  lewat: number;
  durasi: number;
  selesai: boolean;
  /** Benturan sejak bingkai sebelumnya. */
  kena: Kena[];
}
export type PanelSumo = { orang: PemainSumo[]; bertahan: number; arena: number; jari: number };

const muatAdegan = () => import('./adegan');
export const siapkanSumo = () => void muatAdegan().catch(() => {});

export class Gelanggang extends Putaran<LaporanSumo, BingkaiSumo, PanelSumo> {
  private bola = new Map<string, Bola>();
  private jatuh: string[][] = [];
  private jari = 0;
  private kena: Kena[] = [];
  private arena = 0;

  constructor(masukan: () => Masukan<LaporanSumo>, kabari: (k: Kabar<PanelSumo>) => void) {
    super(masukan, kabari, muatAdegan);
  }

  protected buka({ peserta, laporan }: StateArena<LaporanSumo>) {
    this.jatuh = laporan.jatuh.map((k) => [...k]);
    this.jari = jariBola(peserta.length);
    this.kena = [];
    this.arena = 0;
    // Setelah laptop di-refresh, yang masih bertahan disusun ulang dari tepi.
    this.bola = susunBola(peserta.filter((id) => !this.jatuh.flat().includes(id)));
  }

  protected maju(dt: number, lewat: number, { state, pemain, gerak }: Masukan<LaporanSumo>) {
    // Sudah ada pemenang: tidak ikut jatuh sambil menunggu ronde ditutup.
    if (state.peserta.length > 1 && this.bola.size <= 1) return;
    const arena = jariArena(lewat, state.durasi);
    if (this.arena && arena < this.arena) bunyikan('runtuh');
    this.arena = arena;
    const { jatuh, benturan, kena } = majuSumo(this.bola, dt, gerak, this.jari, arena);
    this.kena.push(...kena);
    // Yang sudah pergi tidak boleh menang hanya karena bolanya diam.
    const pergi = [...this.bola.keys()].filter((id) => {
      const p = pemain.find((x) => x.id === id);
      return !p || (p.terputusSejak !== null && Date.now() - p.terputusSejak > TUNGGU_KEMBALI);
    });
    for (const id of pergi) this.bola.delete(id);
    jatuh.push(...pergi);
    if (benturan > BENTURAN_BUNYI) bunyikan('bentur');
    if (jatuh.length === 0) return;
    this.jatuh.push(jatuh);
    this.tandai(true);
    bunyikan('jatuh');
  }

  protected laporan = () => ({ jatuh: this.jatuh.map((k) => [...k]) });

  private orang({ state, pemain }: Masukan<LaporanSumo>): PemainSumo[] {
    const tertinggi = Math.max(1, ...Object.values(state.poin));
    return state.peserta.flatMap((id, i) => {
      const p = pemain.find((x) => x.id === id);
      if (!p) return [];
      return { id, nomor: i + 1, nama: p.nama, avatar: p.avatar, warna: warnaPeserta(i), bola: this.bola.get(id) ?? null, juara: state.tahap === 'hasil' && state.poin[id] === tertinggi };
    });
  }

  protected bacaAdegan(m: Masukan<LaporanSumo>, lewat: number): BingkaiSumo {
    const { state } = m;
    const kena = this.kena;
    this.kena = [];
    return { ronde: `${state.sesi}:${state.indeks}`, orang: this.orang(m), jari: this.jari, lewat, durasi: state.durasi, selesai: state.tahap === 'hasil', kena };
  }

  protected bacaPanel(m: Masukan<LaporanSumo>, lewat: number): PanelSumo {
    return { orang: this.orang(m), bertahan: this.bola.size, arena: jariArena(lewat, m.state.durasi), jari: this.jari };
  }
}
