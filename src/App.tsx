import { bacaRute } from './core/rute';
import { Host } from './host/Host';
import { Player } from './player/Player';

export function App() {
  const rute = bacaRute(window.location.pathname);
  switch (rute.halaman) {
    case 'beranda':
      return (
        <main className="halaman">
          <h1>Mabar PMK</h1>
          <p>Laptop jadi layar, HP jadi controller.</p>
          <a className="tombol" href="/host">Buka layar</a>
        </main>
      );
    case 'host':
      return <Host />;
    case 'play':
      return <Player kode={rute.kode} />;
    case 'tidak-ada':
      return (
        <main className="halaman">
          <h1>Halaman tidak ada</h1>
          <p>Cek lagi alamat atau kode room-nya.</p>
          <a className="tombol" href="/">Ke beranda</a>
        </main>
      );
  }
}
