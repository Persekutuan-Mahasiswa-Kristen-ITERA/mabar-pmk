import { useEffect, useState } from 'react';
import { AVATAR, gambarAvatar } from '../core/avatar';
import { MAKS_NAMA } from '../core/protokol';
import { pakaiToko } from '../core/toko';
import { SesiPemain, type StatePemain } from './sesi';

const PESAN_TOLAK: Record<NonNullable<StatePemain['tolak']>, string> = {
  nama_kosong: 'Isi nama dulu, ya.',
  nama_panjang: `Nama maksimal ${MAKS_NAMA} huruf.`,
  nama_kembar: 'Nama itu sudah dipakai. Coba nama lain.',
  penuh: 'Room sudah penuh.',
};

export function Player({ kode }: { kode: string }) {
  const [sesi] = useState(() => new SesiPemain(kode));
  const state = pakaiToko(sesi);

  useEffect(() => {
    sesi.mulai();
    return sesi.tutup;
  }, [sesi]);

  switch (state.tahap) {
    case 'form':
      return <FormMasuk sesi={sesi} state={state} />;
    case 'menghubungkan':
      return (
        <main className="halaman">
          <h1>Room {kode}</h1>
          <p role="status">Menyambungkan…</p>
        </main>
      );
    case 'tidak-ditemukan':
      return (
        <main className="halaman">
          <h1>Room tidak ditemukan</h1>
          <p>Kode <strong>{kode}</strong> tidak dijawab. Cek kode di layar.</p>
          <button className="tombol" onClick={sesi.sambungkan}>Coba lagi</button>
          <a className="tombol polos" href="/">Ganti kode</a>
        </main>
      );
    case 'server-gagal':
      return (
        <main className="halaman">
          <h1>Tidak tersambung</h1>
          <p role="alert">{state.galat ?? 'Server tidak merespons. Cek internet HP kamu.'}</p>
          <button className="tombol" onClick={sesi.sambungkan}>Coba lagi</button>
        </main>
      );
    case 'dikeluarkan':
      return (
        <main className="halaman">
          <h1>Kamu dikeluarkan</h1>
          <p>Master room mengeluarkan kamu dari room {kode}.</p>
        </main>
      );
    case 'masuk':
      return <Lobby sesi={sesi} state={state} />;
  }
}

function FormMasuk({ sesi, state }: { sesi: SesiPemain; state: StatePemain }) {
  const [nama, setNama] = useState(state.identitas.nama);
  const [avatar, setAvatar] = useState(state.identitas.avatar);
  return (
    <main className="halaman">
      <h1>Room {sesi.kode}</h1>
      <form
        className="formulir"
        onSubmit={(e) => {
          e.preventDefault();
          sesi.masuk(nama, avatar);
        }}
      >
        <label htmlFor="nama">Nama panggilan</label>
        <input
          id="nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          maxLength={MAKS_NAMA}
          autoComplete="nickname"
          enterKeyHint="go"
          aria-invalid={state.tolak !== null}
          aria-describedby={state.tolak ? 'galat' : undefined}
        />
        {state.tolak && <p id="galat" className="galat" role="alert">✕ {PESAN_TOLAK[state.tolak]}</p>}
        <fieldset>
          <legend>Pilih avatar</legend>
          <div className="pilihan-avatar">
            {AVATAR.map((a) => (
              <label key={a.id}>
                <input type="radio" name="avatar" checked={avatar === a.id} onChange={() => setAvatar(a.id)} />
                <span className="avatar" aria-hidden>{a.gambar}</span>
                {a.nama}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="tombol" disabled={!nama.trim()}>Masuk</button>
      </form>
    </main>
  );
}

function Lobby({ sesi, state }: { sesi: SesiPemain; state: StatePemain }) {
  const [target, setTarget] = useState<string | null>(null);
  const { identitas, room, sambungan } = state;
  if (!room) return null;
  const saya = identitas.id;
  const sayaMaster = room.masterId === saya;
  const master = room.pemain.find((p) => p.id === room.masterId);

  return (
    <main className="halaman lobby">
      {sambungan !== 'ok' && (
        <p className="pita" role="alert">
          ⚠ {sambungan === 'hp-putus' ? 'Kamu terputus. Menyambung lagi…' : 'Layar laptop terputus. Tunggu sebentar…'}
        </p>
      )}
      <span className="avatar besar" aria-hidden>{gambarAvatar(identitas.avatar)}</span>
      <h1>{identitas.nama}</h1>
      <p role="status">
        {sayaMaster ? '👑 Kamu master room' : `Kamu sudah masuk. Master: ${master?.nama ?? 'belum ada'}`}
      </p>
      {state.galat && <p className="galat" role="alert">✕ {state.galat}</p>}
      <section className="daftar">
        <h2>Pemain ({room.pemain.length})</h2>
        <ul>
          {room.pemain.map((p) => (
            <li key={p.id} className={p.tersambung ? '' : 'terputus'}>
              <span aria-hidden>{gambarAvatar(p.avatar)}</span>
              <span className="nama">{p.nama}{p.id === saya && ' (kamu)'}</span>
              {!p.tersambung && <span>⚠ terputus</span>}
              {sayaMaster && p.id !== saya && (
                target === p.id ? (
                  <span className="konfirmasi">
                    <button className="bahaya" onClick={() => { void sesi.keluarkan(p.id); setTarget(null); }}>Ya, keluarkan</button>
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
    </main>
  );
}
