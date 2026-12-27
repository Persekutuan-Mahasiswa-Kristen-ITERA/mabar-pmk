import { useState } from 'react';
import type { PropsPengaturan } from '../tipe';
import { Jenjang, KATEGORI, Kelompok, kunciKategori, NAMA_JENJANG } from './kategori';
import { InfoKuis, JUMLAH_SOAL, WAKTU_SOAL, type OpsiKuis } from './tipe';

export function KuisPengaturan({ info, mulai, batal }: PropsPengaturan) {
  const [kelompok, setKelompok] = useState<Kelompok>('pmk');
  const [jenjang, setJenjang] = useState<Jenjang>('sma');
  const [kategori, setKategori] = useState<string | null>(null);
  const [jumlah, setJumlah] = useState<OpsiKuis['jumlah']>(10);
  const [waktu, setWaktu] = useState<OpsiKuis['waktu']>(20);

  const hasil = InfoKuis.safeParse(info);
  const tersedia = hasil.success ? hasil.data.tersedia : {};
  const dasar = { kelompok, ...(kelompok === 'sekolah' ? { jenjang } : {}) };
  const stok = (sub: string) => tersedia[kunciKategori({ ...dasar, kategori: sub })] ?? 0;
  const ada = kategori ? stok(kategori) : 0;

  return (
    <form
      className="formulir pengaturan"
      onSubmit={(e) => {
        e.preventDefault();
        if (kategori && ada) mulai({ ...dasar, kategori, jumlah, waktu });
      }}
    >
      <h1>Adu Kuis</h1>
      <Pilihan
        judul="Kelompok" nama="kelompok" nilai={kelompok}
        opsi={Kelompok.options.map((k) => ({ nilai: k, teks: KATEGORI[k].nama }))}
        ubah={(k) => { setKelompok(k); setKategori(null); }}
      />
      {kelompok === 'sekolah' && (
        <Pilihan
          judul="Jenjang" nama="jenjang" nilai={jenjang} ubah={setJenjang}
          opsi={Jenjang.options.map((j) => ({ nilai: j, teks: NAMA_JENJANG[j] }))}
        />
      )}
      <Pilihan
        judul="Kategori" nama="kategori" nilai={kategori} ubah={setKategori} kolom={2}
        opsi={Object.entries(KATEGORI[kelompok].sub).map(([id, teks]) => ({ nilai: id, teks, mati: stok(id) === 0 }))}
      />
      <Pilihan judul="Jumlah soal" nama="jumlah" nilai={jumlah} ubah={setJumlah} opsi={JUMLAH_SOAL.map((n) => ({ nilai: n, teks: `${n}` }))} />
      <Pilihan judul="Waktu per soal" nama="waktu" nilai={waktu} ubah={setWaktu} opsi={WAKTU_SOAL.map((n) => ({ nilai: n, teks: `${n} detik` }))} />
      <div className="aksi-bawah">
        {ada > 0 && ada < jumlah && <p role="status">Baru ada {ada} soal di kategori ini, jadi dimainkan {ada} soal.</p>}
        <button className="tombol" disabled={!ada}>{kategori ? 'Mulai' : 'Pilih kategori dulu'}</button>
        <button type="button" className="tombol kedua" onClick={batal}>Batal</button>
      </div>
    </form>
  );
}

interface PropsPilihan<T> {
  judul: string;
  nama: string;
  nilai: T | null;
  opsi: { nilai: NoInfer<T>; teks: string; mati?: boolean }[];
  ubah(nilai: NoInfer<T>): void;
  kolom?: number;
}

function Pilihan<T extends string | number>({ judul, nama, nilai, opsi, ubah, kolom = 3 }: PropsPilihan<T>) {
  return (
    <fieldset>
      <legend>{judul}</legend>
      <div className="pilihan" style={{ gridTemplateColumns: `repeat(${kolom}, 1fr)` }}>
        {opsi.map((o) => (
          <label key={o.nilai}>
            <input type="radio" name={nama} checked={o.nilai === nilai} disabled={o.mati} onChange={() => ubah(o.nilai)} />
            {o.teks}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
