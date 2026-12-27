import { KuisPlayer } from './kuis/PlayerView';
import { KuisPengaturan } from './kuis/Pengaturan';
import type { SisiHp } from './tipe';

export const GAME_HP: Record<string, SisiHp> = {
  kuis: { Pengaturan: KuisPengaturan, PlayerView: KuisPlayer },
};
