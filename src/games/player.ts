import { AngkaPengaturan, AngkaPlayer } from './angka/PlayerView';
import { BahteraAkhir, BahteraPengaturan, BahteraPlayer } from './bahtera/PlayerView';
import { GambarPengaturan, GambarPlayer } from './gambar/PlayerView';
import { LabirinPengaturan, MannaPengaturan, SumoPengaturan } from './gerak/Pengaturan';
import { buatPemainArena, LabirinAkhir } from './gerak/PlayerView';
import { KuisPlayer } from './kuis/PlayerView';
import { KuisPengaturan } from './kuis/Pengaturan';
import { NgibulPengaturan, NgibulPlayer } from './ngibul/PlayerView';
import type { SisiHp } from './tipe';

export const GAME_HP: Record<string, SisiHp> = {
  kuis: { Pengaturan: KuisPengaturan, PlayerView: KuisPlayer },
  angka: { Pengaturan: AngkaPengaturan, PlayerView: AngkaPlayer },
  gambar: { Pengaturan: GambarPengaturan, PlayerView: GambarPlayer },
  ngibul: { Pengaturan: NgibulPengaturan, PlayerView: NgibulPlayer },
  bahtera: { Pengaturan: BahteraPengaturan, PlayerView: BahteraPlayer, AkhirView: BahteraAkhir, yakinLewati: true, gerak: true },
  manna: { Pengaturan: MannaPengaturan, PlayerView: buatPemainArena('Kejar mannanya!', true), yakinLewati: true, gerak: true },
  sumo: { Pengaturan: SumoPengaturan, PlayerView: buatPemainArena('Dorong mereka keluar!', true), yakinLewati: true, gerak: true },
  labirin: { Pengaturan: LabirinPengaturan, PlayerView: buatPemainArena('Tarik bareng!'), AkhirView: LabirinAkhir, yakinLewati: true, gerak: true },
};
