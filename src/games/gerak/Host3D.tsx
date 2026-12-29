import { useEffect, useRef, useState, type ComponentType } from 'react';
import { pakaiToko } from '../../core/toko';
import { kualitasGambar } from '../../grafis/kualitas';
import { Papan, Timer } from '../Layar';
import { HitungMundur, UrutanTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import type { StateArena } from './logika';
import type { Kabar, Masukan, Putaran } from './putaran';

interface Isi<L, B, K> {
  nama: string;
  ajakan: string;
  buat(masukan: () => Masukan<L>, kabari: (k: Kabar<K>) => void): Putaran<L, B, K>;
  /** Tulisan kecil di pojok, misalnya jumlah yang bertahan. */
  Info: ComponentType<{ isi: K }>;
  /** Gambar sederhana kalau WebGL tidak bisa dipakai. */
  Denah: ComponentType<{ isi: K }>;
  /** Isi tiap kotak layar terbagi, untuk game per tim. */
  Bilah?: ComponentType<{ isi: K }>;
}

/** Layar laptop untuk game joystick yang digambar 3D. */
export function buatHost3D<L, B, K>({ nama, ajakan, buat, Info, Denah, Bilah }: Isi<L, B, K>) {
  return function HostView(props: PropsHost<StateArena<L>>) {
    const { state, pemain } = props;
    const wadah = useRef<HTMLDivElement>(null);
    const terkini = useRef(props);
    useEffect(() => { terkini.current = props; });
    const putaran = useRef<Putaran<L, B, K> | null>(null);
    const [kabar, setKabar] = useState<Kabar<K> | null>(null);
    const [gambar, setGambar] = useState<'memuat' | 'siap' | 'gagal'>('memuat');
    const { kualitas } = pakaiToko(kualitasGambar);

    useEffect(() => {
      const p = buat(() => terkini.current, setKabar);
      putaran.current = p;
      return () => p.tutup();
    }, []);
    useEffect(() => {
      let batal = false;
      setGambar('memuat');
      putaran.current!.pasangAdegan(wadah.current!, kualitas).then(() => !batal && setGambar('siap'), () => !batal && setGambar('gagal'));
      return () => { batal = true; };
    }, [kualitas]);

    const selesai = state.tahap === 'hasil';
    return (
      <section className={`adegan lapangan ${selesai ? 'selesai' : ''} ${gambar === 'gagal' ? 'tanpa-3d' : ''}`} data-tim={!selesai && state.tim ? state.tim.length : undefined}>
        <div ref={wadah} className="adegan-kanvas" role="img" aria-label={`Arena ${nama}`} />
        {gambar === 'memuat' && <p className="adegan-pesan" role="status">Menyiapkan arena…</p>}
        {gambar === 'gagal' && <>
          {kabar && <Denah isi={kabar.isi} />}
          <p className="adegan-pesan gagal" role="alert">Gambar 3D tidak bisa tampil di laptop ini. Permainan tetap jalan.</p>
        </>}
        {!selesai && Bilah && kabar && <Bilah isi={kabar.isi} />}
        <div className="papan-ronde">
          <b>Ronde {state.indeks + 1} dari {state.jumlah}</b>
          {!selesai && (state.langkah === 'siap' ? <span>{ajakan}</span> : kabar && <Info isi={kabar.isi} />)}
        </div>
        {!selesai && state.langkah === 'main' && <Timer mulaiPada={state.mulaiPada} durasi={state.durasi} />}
        {!selesai && state.langkah === 'siap' && <HitungMundur mulaiPada={state.mulaiPada} />}
        {!selesai && kabar?.tersendat && kualitas === 'tinggi' && (
          <p className="tawar-rendah" role="status">Gambarnya tersendat. <button className="tombol" onClick={() => kualitasGambar.ganti('rendah')}>Pakai kualitas rendah</button></p>
        )}
        {selesai && (
          <div className="hasil-balap">
            {state.tim && state.skorTim
              ? <UrutanTim poin={state.tim.map((anggota) => state.poin[anggota[0] ?? ''] ?? 0)} skorTim={state.skorTim} />
              : <Papan judul="h2" pemain={pemain} tambah={(id) => state.poin[id]} />}
            <p>Tunggu master melanjutkan.</p>
          </div>
        )}
      </section>
    );
  };
}
