import { useEffect, useState } from 'react';
import { AVATAR } from '../core/avatar';
import { MAKS_NAMA } from '../core/protokol';
import { pakaiToko } from '../core/toko';
import { Avatar, Galat, HalamanPesan, Logo } from '../ui';
import { RuangMain } from './RuangMain';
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
        <HalamanPesan judul={`Room ${kode}`}>
          <p role="status">Menyambungkan…</p>
        </HalamanPesan>
      );
    case 'tidak-ditemukan':
      return (
        <HalamanPesan judul="Room tidak ditemukan">
          <p>Kode <strong>{kode}</strong> tidak dijawab. Cek lagi kode di layar.</p>
          <button className="tombol" onClick={sesi.sambungkan}>Coba lagi</button>
          <a className="tombol kedua" href="/">Ganti kode</a>
        </HalamanPesan>
      );
    case 'server-gagal':
      return (
        <HalamanPesan judul="Tidak tersambung">
          <p role="alert">{state.galat ?? 'Server tidak merespons. Cek internet HP kamu.'}</p>
          <button className="tombol" onClick={sesi.sambungkan}>Coba lagi</button>
        </HalamanPesan>
      );
    case 'dikeluarkan':
      return (
        <HalamanPesan judul="Kamu dikeluarkan">
          <p>Master room mengeluarkan kamu dari room {kode}.</p>
        </HalamanPesan>
      );
    case 'masuk':
      return <RuangMain sesi={sesi} state={state} />;
  }
}

function FormMasuk({ sesi, state }: { sesi: SesiPemain; state: StatePemain }) {
  const [nama, setNama] = useState(state.identitas.nama);
  const [avatar, setAvatar] = useState(state.identitas.avatar);
  // Pesan galat hilang begitu nama yang ditolak diganti.
  const tolak = nama === state.identitas.nama ? state.tolak : null;
  return (
    <main className="hp">
      <header className="kepala">
        <Logo />
        <h1>Room {sesi.kode}</h1>
      </header>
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
          aria-invalid={tolak !== null}
          aria-describedby={tolak ? 'galat' : undefined}
        />
        {tolak && <Galat id="galat">{PESAN_TOLAK[tolak]}</Galat>}
        <fieldset>
          <legend>Pilih avatar</legend>
          <div className="pilihan-avatar">
            {AVATAR.map((a) => (
              <label key={a.id}>
                <input type="radio" name="avatar" checked={avatar === a.id} onChange={() => setAvatar(a.id)} />
                <Avatar id={a.id} />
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
