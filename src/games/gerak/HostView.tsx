import { useEffect, useRef, useState } from 'react';
import { Papan, Timer } from '../Layar';
import { HitungMundur, UrutanTim } from '../LayarTim';
import type { PropsHost } from '../tipe';
import type { StateArena } from './logika';
import type { Arena, BuatArena, Masukan } from './panggung';

interface Isi<L> {
  nama: string;
  ajakan: string;
  /** Phaser cukup besar, jadi diunduh sejak master membuka pengaturan. */
  muat(): Promise<{ buatArena: BuatArena<L> }>;
}

/** Layar laptop untuk semua game joystick. */
export function buatHostArena<L>({ nama, ajakan, muat }: Isi<L>) {
  function Lapangan(props: PropsHost<StateArena<L>>) {
    const wadah = useRef<HTMLDivElement>(null);
    const [gagal, setGagal] = useState(false);
    const terkini = useRef<Masukan<L>>(props);
    useEffect(() => { terkini.current = props; });

    useEffect(() => {
      let batal = false;
      let arena: Arena | undefined;
      muat().then(({ buatArena }) => {
        if (!batal && wadah.current) arena = buatArena(wadah.current, () => terkini.current);
      }).catch(() => setGagal(true));
      return () => {
        batal = true;
        arena?.tutup();
      };
    }, []);

    if (gagal) return <p role="alert" className="arena-gagal">Arena gagal dimuat. Cek internet laptop, lalu muat ulang halaman ini. Pemain tidak perlu masuk lagi.</p>;
    return <div ref={wadah} className="arena" role="img" aria-label={`Arena ${nama}`} />;
  }

  function HostView(props: PropsHost<StateArena<L>>) {
    const { state, pemain } = props;
    const selesai = state.tahap === 'hasil';
    return (
      <section className={`kuis balap ${selesai ? 'selesai' : ''}`}>
        <p className="kuis-info">
          <strong>Ronde {state.indeks + 1} dari {state.jumlah}</strong>
          <span>{selesai ? 'Tunggu master melanjutkan.' : ajakan}</span>
        </p>
        <div className="balap-isi">
          <div className="arena-bingkai">
            <Lapangan {...props} />
            {!selesai && state.langkah === 'siap' && <HitungMundur mulaiPada={state.mulaiPada} />}
          </div>
          {!selesai
            ? <Timer mulaiPada={state.langkah === 'main' ? state.mulaiPada : 0} durasi={state.durasi} />
            : state.tim && state.skorTim
              ? <UrutanTim poin={state.tim.map((anggota) => state.poin[anggota[0] ?? ''] ?? 0)} skorTim={state.skorTim} />
              : <Papan judul="h2" pemain={pemain} tambah={(id) => state.poin[id]} />}
        </div>
      </section>
    );
  }

  return { HostView, siapkan: () => void muat().catch(() => {}) };
}
