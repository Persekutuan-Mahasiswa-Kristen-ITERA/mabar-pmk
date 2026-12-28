import { buatHostArena } from '../gerak/HostView';

export const { HostView: SumoHost, siapkan: siapkanSumo } = buatHostArena({
  nama: 'Sumo Bola', ajakan: 'Dorong yang lain keluar. Arenanya makin kecil!', muat: () => import('./arena'),
});
