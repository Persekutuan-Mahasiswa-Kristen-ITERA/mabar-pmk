import { useEffect, useState, type CSSProperties } from 'react';
import { MAKS_PEMAIN, type Room } from '../core/room';
import { pakaiToko } from '../core/toko';
import { Avatar, HalamanPesan, IkonMahkota, IkonPutus, Logo, Pita } from '../ui';
import { SegelQr } from './SegelQr';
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
      <HalamanPesan judul="Room gagal dibuat" gelap>
        <p role="alert">{galat}</p>
        <button className="tombol" onClick={sesi.mulai}>Coba lagi</button>
      </HalamanPesan>
    );
  }
  if (status === 'menghubungkan') return <HalamanPesan judul="Menyiapkan room…" gelap />;

  const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Pemain mengisi dua sisi bergantian, jadi urutan bergabung tetap terbaca dari atas.
  const kiri = room.pemain.filter((_, i) => i % 2 === 0);
  const kanan = room.pemain.filter((_, i) => i % 2 === 1);
  const baris = Math.max(10, kiri.length);

  return (
    <main className="layar gelap" style={{ '--baris': baris } as CSSProperties}>
      {status === 'putus' && <Pita>Layar terputus. Mencoba menyambung lagi…</Pita>}
      <header>
        <Logo />
        <h1>Mabar PMK</h1>
        <p className="jumlah"><strong>{room.pemain.length}</strong> dari {MAKS_PEMAIN} pemain</p>
      </header>
      <Sisi nama="kiri" pemain={kiri} masterId={room.masterId}>
        Arahkan kamera HP ke lingkaran ini.
      </Sisi>
      <section className="tengah" aria-label="Cara bergabung">
        <SegelQr alamat={`${location.origin}/play/${room.kode}`} />
        <p>
          {lokal
            ? 'HP tidak bisa membuka localhost. Buka layar ini lewat alamat IP laptop.'
            : <>atau buka <strong>{location.host}</strong> dan ketik</>}
        </p>
        <p className="kode">{room.kode}</p>
      </section>
      <Sisi nama="kanan" pemain={kanan} masterId={room.masterId}>
        {room.pemain.length === 0 ? 'Yang pertama masuk jadi master room.' : 'Ajak teman di sebelahmu, masih banyak tempat.'}
      </Sisi>
    </main>
  );
}

interface SisiProps {
  nama: 'kiri' | 'kanan';
  pemain: Room['pemain'];
  masterId: string | null;
  /** Ajakan yang tampil selama sisi ini belum ditempati. */
  children: string;
}

function Sisi({ nama, pemain, masterId, children }: SisiProps) {
  if (pemain.length === 0) return <p className={`sisi ajakan ${nama}`}>{children}</p>;
  return (
    <ul className={`sisi ${nama}`} aria-label={`Pemain di sisi ${nama}`}>
      {pemain.map((p) => (
        <li key={p.id} className={p.terputusSejak === null ? '' : 'terputus'}>
          <Avatar id={p.avatar} />
          <span className="nama">{p.nama}</span>
          {p.id === masterId && <span className="tanda" title="Master room"><IkonMahkota /></span>}
          {p.terputusSejak !== null && <span className="tanda" title="Terputus"><IkonPutus /></span>}
        </li>
      ))}
    </ul>
  );
}
