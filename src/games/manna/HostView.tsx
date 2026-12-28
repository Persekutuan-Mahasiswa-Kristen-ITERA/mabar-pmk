import { buatHostArena } from '../gerak/HostView';

export const { HostView: MannaHost, siapkan: siapkanManna } = buatHostArena({
  nama: 'Tangkap Manna', ajakan: 'Kejar manna yang jatuh. Yang emas nilainya tiga kali!', muat: () => import('./arena'),
});
