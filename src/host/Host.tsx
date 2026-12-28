import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MAKS_PEMAIN, type Room } from '../core/room';
import { infoGame } from '../games/daftar';
import { GAME_HOST } from '../games/host';
import { pakaiToko } from '../core/toko';
import { Avatar, HalamanPesan, IkonBisu, IkonLayarPenuh, IkonMahkota, IkonPutus, IkonSuara, Logo, Pita } from '../ui';
import { kualitasGambar } from '../grafis/kualitas';
import { Juara } from './Juara';
import { SegelQr } from './SegelQr';
import { SesiHost } from './sesi';
import { bunyiUntuk, bunyikan, suara, type Tanda } from './suara';

export function Host() {
  const [sesi] = useState(() => new SesiHost(undefined, new URLSearchParams(location.search).has('coba')));
  const { room, status, galat } = pakaiToko(sesi);

  useEffect(() => {
    sesi.mulai();
    return sesi.tutup;
  }, [sesi]);

  pakaiBunyi(room, status === 'siap');
  const dipilih = room.game?.id;
  useEffect(() => {
    if (dipilih) GAME_HOST[dipilih]?.siapkan?.();
  }, [dipilih]);

  if (status === 'gagal') {
    return (
      <HalamanPesan judul="Room gagal dibuat">
        <p role="alert">{galat}</p>
        <button className="tombol" onClick={sesi.mulai}>Coba lagi</button>
      </HalamanPesan>
    );
  }
  if (status === 'menghubungkan') return <HalamanPesan judul="Menyiapkan room…" />;

  const pita = status === 'putus' && <Pita>Layar terputus. Mencoba menyambung lagi…</Pita>;
  const modul = room.game ? GAME_HOST[room.game.id] : undefined;
  if (room.fase === 'main' && room.game && modul) {
    const { state } = room.game;
    return (
      <main className="layar-main">
        {pita}
        <header>
          <Logo />
          <h1>{infoGame(room.game.id)?.nama}</h1>
          <p className="kode-kecil">Kode <strong>{room.kode}</strong></p>
          {modul.tigaD && modul.logika.tahap(state) !== 'juara' && <TombolKualitas />}
          <TombolSuara />
          <LayarPenuh />
        </header>
        {modul.logika.tahap(state) === 'juara'
          ? modul.JuaraView ? <modul.JuaraView state={state as never} pemain={room.pemain} /> : <Juara pemain={room.pemain} />
          : <modul.HostView state={state as never} pemain={room.pemain} gerak={sesi.gerak.arah} lapor={sesi.lapor} jeda={status !== 'siap'} />}
      </main>
    );
  }

  const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Pemain mengisi dua sisi bergantian, jadi urutan bergabung tetap terbaca dari atas.
  const kiri = room.pemain.filter((_, i) => i % 2 === 0);
  const kanan = room.pemain.filter((_, i) => i % 2 === 1);
  const baris = Math.max(10, kiri.length);

  return (
    <main className="layar" style={{ '--baris': baris } as CSSProperties}>
      {pita}
      <header>
        <Logo />
        <h1>{room.game ? `Berikutnya: ${infoGame(room.game.id)?.nama}` : 'Mabar PMK'}</h1>
        {room.coba && <p className="tanda-coba">Mode coba</p>}
        <p className="jumlah"><strong>{room.pemain.length}</strong> dari {MAKS_PEMAIN} pemain</p>
        <TombolSuara />
        <LayarPenuh />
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
          <Avatar id={p.avatar} rasa={p.terputusSejak === null ? 'biasa' : 'sedih'} />
          <span className="nama">{p.nama}</span>
          {p.id === masterId && <span className="tanda" title="Master room"><IkonMahkota /></span>}
          {p.terputusSejak !== null && <span className="tanda" title="Terputus"><IkonPutus /></span>}
        </li>
      ))}
    </ul>
  );
}

const tandaRoom = ({ pemain, fase, game }: Room): Tanda => {
  const logika = fase === 'main' && game ? GAME_HOST[game.id]?.logika : undefined;
  return {
    pemain: pemain.length,
    ronde: logika && game ? { id: logika.roundId(game.state), tahap: logika.tahap(game.state), langkah: logika.langkah?.(game.state) ?? '' } : null,
  };
};

function pakaiBunyi(room: Room, siap: boolean) {
  useEffect(suara.mulai, []);
  const lama = useRef<Tanda | null>(null);
  useEffect(() => {
    if (!siap) return;
    const baru = tandaRoom(room);
    // Setelah refresh, keadaan pertama bukan kejadian baru.
    const nama = lama.current && bunyiUntuk(lama.current, baru);
    lama.current = baru;
    if (nama) bunyikan(nama);
  }, [room, siap]);
}

function TombolSuara() {
  const { bisu, tertahan } = pakaiToko(suara);
  const mati = bisu || tertahan;
  return (
    <button className={`tombol-ikon ${tertahan && !bisu ? 'ajak' : ''}`} aria-label={mati ? 'Nyalakan suara' : 'Matikan suara'} data-suara onClick={suara.ganti}>
      {mati ? <IkonBisu /> : <IkonSuara />}
      {tertahan && !bisu && <span>Nyalakan suara</span>}
    </button>
  );
}

function TombolKualitas() {
  const { kualitas } = pakaiToko(kualitasGambar);
  const tinggi = kualitas === 'tinggi';
  return (
    <button className="tombol-ikon ajak" onClick={() => kualitasGambar.ganti(tinggi ? 'rendah' : 'tinggi')}>
      <span>Gambar: {kualitas}</span>
    </button>
  );
}

function LayarPenuh() {
  const [penuh, setPenuh] = useState(() => document.fullscreenElement !== null);
  useEffect(() => {
    const perbarui = () => setPenuh(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', perbarui);
    return () => document.removeEventListener('fullscreenchange', perbarui);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const ganti = () => void (penuh ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return (
    <button className="tombol-ikon" aria-label={penuh ? 'Keluar dari layar penuh' : 'Layar penuh'} aria-pressed={penuh} onClick={ganti}>
      <IkonLayarPenuh />
    </button>
  );
}
