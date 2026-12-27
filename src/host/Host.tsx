import { useEffect, useState } from 'react';
import { renderSVG } from 'uqr';
import { gambarAvatar } from '../core/avatar';
import { MAKS_PEMAIN } from '../core/room';
import { pakaiToko } from '../core/toko';
import { SesiHost } from './sesi';

export function Host() {
  const [sesi] = useState(() => new SesiHost());
  const { room, status, galat } = pakaiToko(sesi);

  useEffect(() => {
    sesi.mulai();
    return sesi.tutup;
  }, [sesi]);

  if (status === 'gagal') {
    return (
      <main className="halaman">
        <h1>Room gagal dibuat</h1>
        <p role="alert">{galat}</p>
        <button className="tombol" onClick={sesi.mulai}>Coba lagi</button>
      </main>
    );
  }
  if (status === 'menghubungkan') {
    return (
      <main className="halaman">
        <h1>Menyiapkan room…</h1>
      </main>
    );
  }

  const alamat = `${location.origin}/play/${room.kode}`;
  return (
    <main className="layar">
      {status === 'putus' && <p className="pita" role="alert">⚠ Layar terputus. Mencoba menyambung lagi…</p>}
      <section className="undangan">
        <h1>Ayo gabung!</h1>
        <div
          className="qr"
          role="img"
          aria-label={`QR menuju ${alamat}`}
          dangerouslySetInnerHTML={{ __html: renderSVG(alamat, { border: 2 }) }}
        />
        <p>atau buka <strong>{location.host}</strong><br />lalu ketik kode</p>
        <p className="kode">{room.kode}</p>
        {['localhost', '127.0.0.1'].includes(location.hostname) && (
          <p className="catatan">⚠ HP tidak bisa membuka localhost. Buka layar ini lewat alamat IP laptop.</p>
        )}
      </section>
      <section className="peserta">
        <h2>Pemain {room.pemain.length}/{MAKS_PEMAIN}</h2>
        {room.pemain.length === 0 ? (
          <p>Belum ada yang masuk. Pemain pertama jadi master room.</p>
        ) : (
          <ul className={room.pemain.length > 12 ? 'padat' : ''}>
            {room.pemain.map((p) => (
              <li key={p.id} className={p.terputusSejak === null ? '' : 'terputus'}>
                <span className="avatar" aria-hidden>{gambarAvatar(p.avatar)}</span>
                <span className="nama">{p.nama}</span>
                {p.id === room.masterId && <span title="Master room">👑</span>}
                {p.terputusSejak !== null && <span title="Terputus">⚠</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
