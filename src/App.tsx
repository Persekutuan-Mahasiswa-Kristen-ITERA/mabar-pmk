import { Beranda } from './Beranda';
import { bacaRute } from './core/rute';
import { Host } from './host/Host';
import { Player } from './player/Player';
import { HalamanPesan } from './ui';

export function App() {
  const rute = bacaRute(window.location.pathname);
  switch (rute.halaman) {
    case 'beranda':
      return <Beranda />;
    case 'host':
      return <Host />;
    case 'play':
      return <Player kode={rute.kode} />;
    case 'tidak-ada':
      return (
        <HalamanPesan judul="Halaman tidak ada">
          <p>Cek lagi alamat atau kode room-nya.</p>
          <a className="tombol" href="/">Ke beranda</a>
        </HalamanPesan>
      );
  }
}
