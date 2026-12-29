import { useState } from 'react';
import { POLA_KODE } from './core/kode';
import { lupakanRoom } from './core/simpanan';
import { Galat, Logo } from './ui';

export function Beranda() {
  const [kode, setKode] = useState('');
  const sah = POLA_KODE.test(kode);
  const salah = kode.length === 4 && !sah;
  return (
    <main className="beranda">
      <picture className="beranda-latar">
        <source media="(max-width: 799px)" srcSet="/3d/beranda-hp.webp" />
        <img src="/3d/beranda.webp" alt="" width={1190} height={1080} />
      </picture>
      <section className="sambutan">
        <Logo />
        <h1>Mabar PMK</h1>
        <p>Laptop jadi layar, HP jadi controller. Senang kamu di sini.</p>
        <a className="tombol buat-room" href="/host" onClick={lupakanRoom}>Buat room di laptop ini</a>
      </section>
      <section className="gabung">
        <form
          className="formulir"
          onSubmit={(e) => {
            e.preventDefault();
            if (sah) location.assign(`/play/${kode}`);
          }}
        >
          <h2>Gabung lewat HP</h2>
          <label htmlFor="kode">Kode room di layar laptop</label>
          <input
            id="kode"
            className="isian-kode"
            value={kode}
            onChange={(e) => setKode(e.target.value.replace(/\s/g, '').toUpperCase())}
            maxLength={4}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={salah}
            aria-describedby={salah ? 'galat-kode' : undefined}
          />
          {salah && <Galat id="galat-kode">Kode tidak memakai huruf I, L, O atau angka 0, 1.</Galat>}
          <button className="tombol" disabled={!sah}>Gabung</button>
        </form>
      </section>
    </main>
  );
}
