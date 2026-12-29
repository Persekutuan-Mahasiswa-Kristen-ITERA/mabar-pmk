import { useEffect, useState } from 'react';
import type { StatePublik } from '../core/protokol';
import { peringkat } from '../core/room';
import { infoGame } from '../games/daftar';
import { JEDA_KETUK } from '../games/Hp';
import { pakaiToko } from '../core/toko';
import { GAME_HP } from '../games/player';
import { Avatar, Galat, IkonMahkota, Pita } from '../ui';
import { Lobby } from './Lobby';
import type { SesiPemain, StatePemain } from './sesi';

/** Layar yang tidak kembali selama ini mungkin sudah ditutup. */
const TUNGGU_LAYAR = 20_000;

type Main = Extract<NonNullable<StatePublik['game']>, { fase: 'main' }>;

/** Isi HP setelah masuk: lobby, pengaturan, atau game. Kendali master berlaku untuk semua game. */
export function RuangMain({ sesi, state }: { sesi: SesiPemain; state: StatePemain }) {
  const { room, identitas, sambungan, rahasia } = state;
  const { jalur } = pakaiToko(sesi.gerak);
  const perluGerak = GAME_HP[room?.game?.id ?? '']?.gerak ?? false;
  useEffect(() => {
    if (!perluGerak) return;
    sesi.gerak.mulai();
    return sesi.gerak.tutup;
  }, [perluGerak, sesi]);
  if (!room) return null;
  const master = room.masterId === identitas.id;
  const game = room.game;
  const modul = game && Object.hasOwn(GAME_HP, game.id) ? GAME_HP[game.id] : undefined;

  const isi = () => {
    if (game && !modul) return <p role="alert">Game ini belum dikenal HP kamu. Muat ulang halaman.</p>;
    if (game?.fase === 'main' && modul) {
      const aku = room.pemain.find((p) => p.id === identitas.id);
      return (
        <>
          {game.tahap === 'juara' ? (
            modul.AkhirView
              ? <modul.AkhirView data={game.data} saya={identitas.id} pemain={room.pemain} />
              : modul.gerak ? <div className="konsol hasil-konsol"><Akhir room={room} saya={identitas.id} /></div> : <Akhir room={room} saya={identitas.id} />
          ) : (
            <modul.PlayerView
              data={game.data} rahasia={rahasia?.roundId === game.roundId ? rahasia.data : null} tahap={game.tahap} roundId={game.roundId} saya={identitas.id} pemain={room.pemain}
              tersambung={sambungan === 'ok'} kirim={(input) => sesi.input(game.roundId, input)}
              gerak={{ atur: sesi.gerak.atur, lepas: sesi.gerak.berhenti, jalur }}
            />
          )}
          {master
            ? <Kendali key={`${game.roundId}:${game.tahap}`} sesi={sesi} game={game} yakinLewati={modul.yakinLewati ?? false} />
            : aku && <p className="identitas"><Avatar id={aku.avatar} /> {aku.nama}</p>}
        </>
      );
    }
    if (game?.fase === 'pengaturan' && modul && master) {
      return (
        <modul.Pengaturan
          info={game.info}
          mulai={(opsi) => void sesi.perintah({ jenis: 'mulai', opsi })}
          batal={() => void sesi.perintah({ jenis: 'batal' })}
        />
      );
    }
    return <Lobby sesi={sesi} identitas={identitas} room={room} />;
  };

  return (
    <main className={`hp ${game?.fase === 'main' ? 'bermain' : ''}`}>
      {sambungan !== 'ok' && <Terputus pesan={sambungan === 'hp-putus' ? 'Kamu terputus. Menyambung lagi…' : 'Layar laptop terputus. Tunggu sebentar…'} />}
      {isi()}
      {state.galat && <Galat>{state.galat}</Galat>}
    </main>
  );
}

function Terputus({ pesan }: { pesan: string }) {
  const [lama, setLama] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLama(true), TUNGGU_LAYAR);
    return () => clearTimeout(t);
  }, []);
  return <Pita>{pesan} {lama && <a href="/">Ganti kode room</a>}</Pita>;
}

function Kendali({ sesi, game, yakinLewati }: { sesi: SesiPemain; game: Main; yakinLewati: boolean }) {
  const [{ yakin, sejak }, setTampil] = useState<{ yakin: 'akhiri' | 'lewati' | null; sejak: number }>(() => ({ yakin: null, sejak: performance.now() }));
  const ketuk = (aksi: () => void) => () => {
    if (performance.now() - sejak > JEDA_KETUK) aksi();
  };
  const ganti = (nilai: typeof yakin) => ketuk(() => setTampil({ yakin: nilai, sejak: performance.now() }));
  const kirim = (jenis: 'lanjut' | 'lewati' | 'akhiri' | 'menu') =>
    ketuk(() => void sesi.perintah({ jenis, roundId: game.roundId }));

  if (game.tahap === 'juara') return <button className="tombol baru-muncul" onClick={kirim('menu')}>Kembali ke menu game</button>;
  if (yakin) {
    return (
      <div key="yakin" className="kendali baru-muncul" role="group" aria-label={yakin === 'akhiri' ? 'Akhiri game?' : 'Lewati ronde ini?'}>
        <button className="tombol kedua" onClick={ganti(null)}>Batal</button>
        <button className="tombol bahaya" onClick={kirim(yakin)}>Ya, {yakin}</button>
      </div>
    );
  }
  return (
    <div key="biasa" className="kendali baru-muncul" role="group" aria-label="Kendali master">
      <button className="tombol kedua" onClick={ganti('akhiri')}>Akhiri</button>
      {game.tahap === 'ronde'
        ? <button className="tombol kedua" onClick={yakinLewati ? ganti('lewati') : kirim('lewati')}>Lewati</button>
        : <button className="tombol" onClick={kirim('lanjut')}>Lanjut</button>}
    </div>
  );
}

function Akhir({ room, saya }: { room: StatePublik; saya: string }) {
  const aku = peringkat(room.pemain).find((p) => p.id === saya);
  if (!aku) return null;
  const juara = aku.posisi === 1 && aku.skor > 0;
  return (
    <section className={`status-besar ${juara ? 'menang' : ''}`} role="status">
      {juara && <IkonMahkota />}
      <Avatar id={aku.avatar} rasa={juara ? 'senang' : 'biasa'} />
      <h1>{juara ? 'Kamu juara!' : `Peringkat ${aku.posisi}`}</h1>
      <p className="poin">{aku.skor}</p>
      <p>{juara ? 'Selamat, mainmu hebat.' : `dari ${room.pemain.length} pemain. Terima kasih sudah main ${infoGame(room.game?.id)?.nama ?? ''}!`}</p>
    </section>
  );
}
