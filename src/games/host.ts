import { AngkaHost } from './angka/HostView';
import { logikaAngka } from './angka/logika';
import { BahteraHost, BahteraJuara, siapkanBahtera } from './bahtera/HostView';
import { logikaBahtera } from './bahtera/logika';
import { GambarHost } from './gambar/HostView';
import { logikaGambar } from './gambar/logika';
import { KuisHost } from './kuis/HostView';
import { logikaKuis } from './kuis/logika';
import { NgibulHost } from './ngibul/HostView';
import { logikaNgibul } from './ngibul/logika';
import type { SisiHost } from './tipe';

/** Hanya untuk laptop: berisi soal, kunci, dan kata rahasia. Jangan diimpor dari `src/player`. */
export const GAME_HOST: Record<string, SisiHost> = {
  kuis: { logika: logikaKuis, HostView: KuisHost } as unknown as SisiHost,
  angka: { logika: logikaAngka, HostView: AngkaHost } as unknown as SisiHost,
  gambar: { logika: logikaGambar, HostView: GambarHost } as unknown as SisiHost,
  ngibul: { logika: logikaNgibul, HostView: NgibulHost } as unknown as SisiHost,
  bahtera: { logika: logikaBahtera, HostView: BahteraHost, JuaraView: BahteraJuara, siapkan: siapkanBahtera } as unknown as SisiHost,
};
