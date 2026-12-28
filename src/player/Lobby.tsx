import { useState } from 'react';
import type { StatePublik } from '../core/protokol';
import { DAFTAR_GAME, infoGame } from '../games/daftar';
import { Avatar, IkonMahkota, IkonPutus } from '../ui';
import type { SesiPemain, StatePemain } from './sesi';

export function Lobby({ sesi, identitas, room }: { sesi: SesiPemain; identitas: StatePemain['identitas']; room: StatePublik }) {
  const [target, setTarget] = useState<string | null>(null);
  const saya = identitas.id;
  const sayaMaster = room.masterId === saya;
  const master = room.pemain.find((p) => p.id === room.masterId);

  return (
    <>
      <section className="saya">
        <Avatar id={identitas.avatar} />
        <h1>{identitas.nama}</h1>
        <p role="status">
          {sayaMaster
            ? <><IkonMahkota /> Kamu master room</>
            : `Kamu sudah masuk. Master: ${master?.nama ?? 'belum ada'}`}
        </p>
      </section>
      {room.fase === 'pengaturan' && <p className="kabar">{master?.nama ?? 'Master'} sedang mengatur {infoGame(room.game?.id)?.nama ?? 'game'}. Siap-siap!</p>}
      {sayaMaster && room.fase === 'lobby' && <PilihGame sesi={sesi} coba={room.coba ?? false} jumlah={room.pemain.filter((p) => p.tersambung).length} />}
      <section className="daftar">
        <h2>Pemain ({room.pemain.length})</h2>
        <ul>
          {room.pemain.map((p) => (
            <li key={p.id} className={p.tersambung ? '' : 'terputus'}>
              <Avatar id={p.avatar} rasa={p.tersambung ? 'biasa' : 'sedih'} />
              <span className="nama">{p.nama}{p.id === saya && ' (kamu)'}</span>
              {!p.tersambung && <span className="keterangan"><IkonPutus /> terputus</span>}
              {p.id === room.masterId && p.id !== saya && <span className="keterangan"><IkonMahkota /> master</span>}
              {sayaMaster && p.id !== saya && (
                target === p.id ? (
                  <span className="konfirmasi">
                    <button className="bahaya" onClick={() => { void sesi.perintah({ jenis: 'keluarkan', targetId: p.id }); setTarget(null); }}>Ya, keluarkan</button>
                    <button onClick={() => setTarget(null)}>Batal</button>
                  </span>
                ) : (
                  <button aria-label={`Keluarkan ${p.nama}`} onClick={() => setTarget(p.id)}>Keluarkan</button>
                )
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function PilihGame({ sesi, jumlah, coba }: { sesi: SesiPemain; jumlah: number; coba: boolean }) {
  return (
    <section className="daftar">
      <h2>Pilih game</h2>
      {coba && <p>Mode coba: semua game terbuka tanpa minimal pemain.</p>}
      <ul>
        {DAFTAR_GAME.map((g) => {
          const kurang = coba ? 0 : g.minPemain - jumlah;
          return (
            <li key={g.id}>
              <button className="kartu-game" disabled={kurang > 0} onClick={() => void sesi.perintah({ jenis: 'pilih', gameId: g.id })}>
                {'gambar' in g && <img src={g.gambar} alt="" width={640} height={300} loading="lazy" />}
                <strong>{g.nama}</strong>
                <span>{kurang > 0 ? `Butuh ${kurang} pemain lagi` : g.ringkas}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
