import { IkonBenar } from '../../ui';
import { hitungSudah, Papan, Timer, ukuran } from '../Layar';
import type { PropsHost } from '../tipe';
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

export function KuisHost({ state, pemain }: PropsHost<StateKuis>) {
  const tampil = state.soal[state.indeks]!;
  const soal = publikkan(tampil);
  const hasil = state.tahap !== 'ronde';
  return (
    <section className={`kuis ${hasil ? 'kuis-hasil' : ''}`}>
      <p className="kuis-info"><strong>Soal {state.indeks + 1} dari {state.soal.length}</strong> {state.kategori}</p>
      <div className="kuis-soal">
        <h2 className={ukuran(soal.pertanyaan)}>{soal.pertanyaan}</h2>
        {!hasil && (
          <Timer kunci={`${state.sesi}:${state.indeks}:${state.mulaiPada}`} mulaiPada={state.mulaiPada} durasi={state.durasi} />
        )}
      </div>
      {hasil ? (
        <div className="kuis-bawah">
          <Kunci tampil={tampil} />
          <Papan pemain={pemain} tambah={(id) => state.jawaban[id]?.poin} />
        </div>
      ) : (
        <>
          <Opsi soal={soal} />
          <p className="kuis-info">
            <span>{PETUNJUK[soal.tipe](soal)}</span>
            <strong>{hitungSudah(pemain, (id) => Object.hasOwn(state.jawaban, id))} sudah menjawab</strong>
          </p>
        </>
      )}
    </section>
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
