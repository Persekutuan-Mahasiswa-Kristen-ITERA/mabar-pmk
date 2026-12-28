import { AngkaPengaturan, AngkaPlayer } from './angka/PlayerView';
import { BahteraAkhir, BahteraPengaturan, BahteraPlayer } from './bahtera/PlayerView';
import { GambarPengaturan, GambarPlayer } from './gambar/PlayerView';
import { KuisPlayer } from './kuis/PlayerView';
import { KuisPengaturan } from './kuis/Pengaturan';
import { NgibulPengaturan, NgibulPlayer } from './ngibul/PlayerView';
import type { SisiHp } from './tipe';

export const GAME_HP: Record<string, SisiHp> = {
  kuis: { Pengaturan: KuisPengaturan, PlayerView: KuisPlayer },
  angka: { Pengaturan: AngkaPengaturan, PlayerView: AngkaPlayer },
  gambar: { Pengaturan: GambarPengaturan, PlayerView: GambarPlayer },
  ngibul: { Pengaturan: NgibulPengaturan, PlayerView: NgibulPlayer },
  bahtera: { Pengaturan: BahteraPengaturan, PlayerView: BahteraPlayer, AkhirView: BahteraAkhir, yakinLewati: true },
};
