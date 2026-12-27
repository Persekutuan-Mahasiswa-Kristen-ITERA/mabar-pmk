import type { CSSProperties } from 'react';
import { peringkat } from '../../core/room';
import { Avatar, IkonBenar } from '../../ui';
import type { PropsHost } from '../tipe';
import { pakaiSisa } from '../waktu';
import { Bentuk, HURUF } from './Bentuk';
import type { StateKuis } from './logika';
import { publikkan, teksKunci, type SoalTampil } from './soal';
import type { SoalPublik } from './tipe';

const PETUNJUK: Record<SoalPublik['tipe'], (s: SoalPublik) => string> = {
  benar_salah: () => 'Benar atau salah?',
  pilihan_ganda: () => 'Pilih satu jawaban di HP.',
  pilih_banyak: (s) => `Pilih ${s.jumlahKunci} jawaban di HP, lalu kirim.`,
  urutkan: () => 'Ketuk di HP sesuai urutan yang benar.',
  isian: () => 'Ketik jawabanmu di HP.',
};

const ukuran = (teks: string) => (teks.length <= 50 ? 'pendek' : teks.length <= 90 ? 'sedang' : 'panjang');

export function KuisHost({ state, pemain }: PropsHost<StateKuis>) {
  const tampil = state.soal[state.indeks]!;
  const soal = publikkan(tampil);
  const hasil = state.tahap !== 'ronde';
  const menjawab = (id: string) => Object.hasOwn(state.jawaban, id);
  const sudah = pemain.filter((p) => menjawab(p.id)).length;
  const ditunggu = pemain.filter((p) => p.terputusSejak === null || menjawab(p.id)).length;
  return (
    <section className={`kuis ${hasil ? 'kuis-hasil' : ''}`}>
      <p className="kuis-info"><strong>Soal {state.indeks + 1} dari {state.soal.length}</strong> {state.kategori}</p>
      <div className="kuis-soal">
        <h2 className={ukuran(soal.pertanyaan)}>{soal.pertanyaan}</h2>
        {!hasil && <Timer state={state} />}
      </div>
      {hasil ? (
        <div className="kuis-bawah">
          <Kunci tampil={tampil} />
          <Papan state={state} pemain={pemain} />
        </div>
      ) : (
        <>
          <Opsi soal={soal} />
          <p className="kuis-info">
            <span>{PETUNJUK[soal.tipe](soal)}</span>
            <strong>{sudah} dari {ditunggu} sudah menjawab</strong>
          </p>
        </>
      )}
    </section>
  );
}

function Timer({ state }: { state: StateKuis }) {
  const awal = state.mulaiPada ? state.mulaiPada + state.durasi - Date.now() : state.durasi;
  const sisa = pakaiSisa(`${state.sesi}:${state.indeks}:${state.mulaiPada}`, awal, true);
  const detik = Math.ceil(sisa / 1000);
  return (
    <div className={`timer ${detik <= 5 ? 'genting' : ''}`} role="timer" aria-label={`Sisa ${detik} detik`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="44" className="timer-rel" />
        <circle cx="50" cy="50" r="44" className="timer-sisa" pathLength={1} style={{ strokeDashoffset: 1 - sisa / state.durasi } as CSSProperties} />
      </svg>
      <span>{detik}</span>
    </div>
  );
}

function Opsi({ soal }: { soal: SoalPublik }) {
  if (soal.tipe === 'isian') return null;
  const opsi = soal.tipe === 'benar_salah' ? ['Benar', 'Salah'] : soal.opsi;
  return (
    <ul className="opsi-layar">
      {opsi.map((teks, i) => (
        <li key={i} className={`warna-${i}`}>
          <Bentuk nomor={i} />
          {soal.tipe !== 'benar_salah' && soal.tipe !== 'urutkan' && <strong>{HURUF[i]}</strong>}
          <span>{teks}</span>
        </li>
      ))}
    </ul>
  );
}

function Kunci({ tampil: { soal } }: { tampil: SoalTampil }) {
  const isi =
    soal.tipe === 'urutkan' ? soal.item : soal.tipe === 'pilih_banyak' ? soal.kunci.map((n) => soal.opsi[n]!) : [teksKunci(soal)];
  const Daftar = soal.tipe === 'urutkan' ? 'ol' : 'ul';
  return (
    <div className="kunci">
      <h3><IkonBenar /> {soal.tipe === 'urutkan' ? 'Urutan yang benar' : 'Jawaban benar'}</h3>
      <Daftar className={isi.length > 1 ? 'banyak' : ''}>{isi.map((t) => <li key={t}>{t}</li>)}</Daftar>
      {soal.sumber && <p>{soal.sumber}</p>}
    </div>
  );
}

function Papan({ state, pemain }: PropsHost<StateKuis>) {
  return (
    <div className="papan">
      <h3>Peringkat</h3>
      <ol>
        {peringkat(pemain).slice(0, 5).map((p) => (
          <li key={p.id} className={p.posisi === 1 && p.skor > 0 ? 'teratas' : ''}>
            <b>{p.posisi}</b>
            <Avatar id={p.avatar} />
            <span className="nama">{p.nama}</span>
            {(state.jawaban[p.id]?.poin ?? 0) > 0 && <span className="tambah">+{state.jawaban[p.id]!.poin}</span>}
            <strong>{p.skor}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
