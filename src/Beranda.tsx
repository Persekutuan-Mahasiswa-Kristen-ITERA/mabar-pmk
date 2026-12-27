import { useState } from 'react';
import { POLA_KODE } from './core/kode';
import { lupakanRoom } from './host/sesi';

export function Beranda() {
  const [kode, setKode] = useState('');
  const sah = POLA_KODE.test(kode);
  return (
    <main className="halaman">
      <h1>Mabar PMK</h1>
      <p>Laptop jadi layar, HP jadi controller.</p>
      <form
        className="formulir"
        onSubmit={(e) => {
          e.preventDefault();
          if (sah) location.assign(`/play/${kode}`);
        }}
      >
        <label htmlFor="kode">Kode room dari layar</label>
        <input
          id="kode"
          className="isian-kode"
          value={kode}
          onChange={(e) => setKode(e.target.value.replace(/\s/g, '').toUpperCase())}
          maxLength={4}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        {kode.length === 4 && !sah && (
          <p className="galat" role="alert">✕ Kode tidak memakai huruf I, L, O atau angka 0, 1.</p>
        )}
        <button className="tombol" disabled={!sah}>Gabung</button>
      </form>
      <a className="tombol polos" href="/host" onClick={lupakanRoom}>Buat Room di laptop</a>
    </main>
  );
}
