import { useEffect, useRef, useState } from 'react';

/** Hitung mundur lokal dari sisa waktu kiriman host, tanpa membandingkan jam kedua perangkat. */
export function pakaiSisa(kunci: string, sisaMs: number, jalan: boolean): number {
  const akhir = useRef({ kunci: '', pada: 0 });
  const [hitungan, setHitungan] = useState({ kunci, sisa: sisaMs });

  useEffect(() => {
    const pada = performance.now() + sisaMs;
    // Selisih kecil hanya goyangan jaringan; angka di layar jangan ikut melompat.
    if (akhir.current.kunci !== kunci || Math.abs(akhir.current.pada - pada) > 700) akhir.current = { kunci, pada };
    const hitung = () => setHitungan({ kunci, sisa: Math.max(0, akhir.current.pada - performance.now()) });
    hitung();
    if (!jalan) return;
    const id = setInterval(hitung, 100);
    return () => clearInterval(id);
  }, [kunci, sisaMs, jalan]);

  // Hitungan milik langkah sebelumnya jangan sempat tampil di langkah yang baru.
  return hitungan.kunci === kunci ? hitungan.sisa : sisaMs;
}

/** Untuk laptop: jamnya sendiri yang berlaku, jadi cukup tahu kapan berakhir. `akhirPada` null berarti belum jalan. */
export function pakaiSisaSampai(akhirPada: number | null): number {
  const [kini, setKini] = useState(Date.now);
  useEffect(() => {
    if (akhirPada === null) return;
    const hitung = () => setKini(Date.now());
    hitung();
    const id = setInterval(hitung, 100);
    return () => clearInterval(id);
  }, [akhirPada]);
  return akhirPada === null ? 0 : Math.max(0, akhirPada - kini);
}
