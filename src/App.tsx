import { lazy, Suspense } from 'react';
import { Beranda } from './Beranda';
import { bacaRute } from './core/rute';
import { HalamanPesan } from './ui';

// Dipisah supaya HP tidak ikut mengunduh soal dan kuncinya.
const Host = lazy(() => import('./host/Host').then((m) => ({ default: m.Host })));
const Player = lazy(() => import('./player/Player').then((m) => ({ default: m.Player })));
const TesLaptop = lazy(() => import('./tes/TesLaptop').then((m) => ({ default: m.TesLaptop })));
const TesHp = lazy(() => import('./tes/TesHp').then((m) => ({ default: m.TesHp })));

export const App = () => (
  <Suspense>
    <Halaman />
  </Suspense>
);

function Halaman() {
  const rute = bacaRute(window.location.pathname);
  switch (rute.halaman) {
    case 'beranda':
      return <Beranda />;
    case 'host':
      return <Host />;
    case 'play':
      return <Player kode={rute.kode} />;
    case 'tes':
      return rute.kode ? <TesHp kode={rute.kode} /> : <TesLaptop />;
    case 'tidak-ada':
      return (
        <HalamanPesan judul="Halaman tidak ada">
          <p>Cek lagi alamat atau kode room-nya.</p>
          <a className="tombol" href="/">Ke beranda</a>
        </HalamanPesan>
      );
  }
}
