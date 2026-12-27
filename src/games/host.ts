import { KuisHost } from './kuis/HostView';
import { logikaKuis } from './kuis/logika';
import type { SisiHost } from './tipe';

/** Hanya untuk laptop: berisi soal beserta kuncinya. Jangan diimpor dari `src/player`. */
export const GAME_HOST: Record<string, SisiHost> = {
  kuis: { logika: logikaKuis, HostView: KuisHost } as unknown as SisiHost,
};
