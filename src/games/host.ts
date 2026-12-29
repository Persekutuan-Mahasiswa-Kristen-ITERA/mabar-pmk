import { AngkaHost } from './angka/HostView';
import { logikaAngka } from './angka/logika';
import { BahteraHost, BahteraJuara, siapkanBahtera } from './bahtera/HostView';
import { logikaBahtera } from './bahtera/logika';
import { GambarHost } from './gambar/HostView';
import { logikaGambar } from './gambar/logika';
import { KuisHost } from './kuis/HostView';
import { logikaKuis } from './kuis/logika';
import { LabirinHost, LabirinJuara, siapkanLabirin } from './labirin/HostView';
import { logikaLabirin } from './labirin/logika';
import { MannaHost, siapkanManna } from './manna/HostView';
import { logikaManna } from './manna/logika';
import { NgibulHost } from './ngibul/HostView';
import { logikaNgibul } from './ngibul/logika';
import { siapkanPanggung } from './panggung/Panggung3D';
import { siapkanSumo, SumoHost } from './sumo/HostView';
import { logikaSumo } from './sumo/logika';
import type { SisiHost } from './tipe';

/** Hanya untuk laptop: berisi soal, kunci, dan kata rahasia. Jangan diimpor dari `src/player`. */
export const GAME_HOST: Record<string, SisiHost> = {
  kuis: { logika: logikaKuis, HostView: KuisHost, siapkan: siapkanPanggung, tigaD: true } as unknown as SisiHost,
  angka: { logika: logikaAngka, HostView: AngkaHost, siapkan: siapkanPanggung, tigaD: true } as unknown as SisiHost,
  gambar: { logika: logikaGambar, HostView: GambarHost, siapkan: siapkanPanggung, tigaD: true } as unknown as SisiHost,
  ngibul: { logika: logikaNgibul, HostView: NgibulHost, siapkan: siapkanPanggung, tigaD: true } as unknown as SisiHost,
  bahtera: { logika: logikaBahtera, HostView: BahteraHost, JuaraView: BahteraJuara, siapkan: siapkanBahtera, tigaD: true } as unknown as SisiHost,
  manna: { logika: logikaManna, HostView: MannaHost, siapkan: siapkanManna, tigaD: true } as unknown as SisiHost,
  sumo: { logika: logikaSumo, HostView: SumoHost, siapkan: siapkanSumo, tigaD: true } as unknown as SisiHost,
  labirin: { logika: logikaLabirin, HostView: LabirinHost, JuaraView: LabirinJuara, siapkan: siapkanLabirin, tigaD: true } as unknown as SisiHost,
};
