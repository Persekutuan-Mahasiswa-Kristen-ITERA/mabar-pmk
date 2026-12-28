import { buatHostArena } from '../gerak/HostView';
import type { StateArena } from '../gerak/logika';
import { JuaraTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import type { LaporanLabirin } from './logika';

export const { HostView: LabirinHost, siapkan: siapkanLabirin } = buatHostArena({
  nama: 'Labirin Kompak', ajakan: 'Satu bola untuk satu tim. Tarik ke arah yang sama!', muat: () => import('./arena'),
});

export const LabirinJuara = ({ state, pemain }: Pick<PropsHost<StateArena<LaporanLabirin>>, 'state' | 'pemain'>) => (
  <JuaraTim tim={state.tim ?? []} skorTim={state.skorTim ?? []} pemain={pemain} gambar={(t) => <span className={`bola-tim tim-${t}`} />} />
);
