import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import type { PropsPemain } from '../tipe';

/** Goyangan jempol di tengah tidak dihitung. */
const ZONA_DIAM = 0.14;
/** Menyetir: titik tengahnya di tempat jempol mendarat, dan geseran sejauh ini sudah penuh. */
const GESER_SETIR = 85;
const DIAM_SETIR = 0.05;
/** Layar melintang yang diputar lewat CSS: kanan di layar berarti ke bawah di HP. */
const diputar = (e: Element) => e.closest('.konsol') !== null && matchMedia('(orientation: portrait)').matches;
const TOMBOL: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Bidang sentuh besar: jempol tidak harus tepat di kenopnya. Tombol panah juga bisa, untuk mencoba dari laptop. */
export function Joystick({ gerak, warna, mendatar = false, children }: { gerak: Pick<PropsPemain['gerak'], 'atur' | 'lepas'>; warna: string; /** Hanya kiri dan kanan, untuk menyetir. */ mendatar?: boolean; children: ReactNode }) {
  const bidang = useRef<HTMLDivElement>(null);
  const kenop = useRef<HTMLDivElement>(null);
  const jari = useRef<number | null>(null);
  const asal = useRef(0);
  const panah = useRef(new Set<string>());

  const atur = (x: number, tegak: number) => {
    const y = mendatar ? 0 : tegak;
    const panjang = Math.hypot(x, y);
    const k = panjang > 1 ? 1 / panjang : 1;
    const [ax, ay] = [x * k, y * k];
    if (kenop.current && bidang.current) {
      const r = bidang.current.querySelector('.joystick-rel')!.clientWidth / 2 - (mendatar ? kenop.current.offsetWidth / 2 : 0);
      kenop.current.style.transform = `translate(${ax * r}px, ${ay * r}px)`;
    }
    if (panjang < (mendatar ? DIAM_SETIR : ZONA_DIAM)) gerak.atur(0, 0);
    else gerak.atur(ax, ay);
  };
  const dariJari = (e: PointerEvent) => {
    // Jempol pertama diangkat selagi yang kedua menempel: yang kedua mengambil alih.
    if (jari.current === null && e.buttons) [jari.current, asal.current] = [e.pointerId, Number.NaN];
    if (jari.current !== e.pointerId) return;
    if (mendatar) {
      const kini = diputar(e.currentTarget) ? e.clientY : e.clientX;
      if (Number.isNaN(asal.current)) asal.current = kini;
      // Titik tengah ikut terseret, jadi berbalik arah langsung terasa walau jempolnya sudah jauh.
      asal.current = Math.min(kini + GESER_SETIR, Math.max(kini - GESER_SETIR, asal.current));
      return atur((kini - asal.current) / GESER_SETIR, 0);
    }
    const rel = e.currentTarget.querySelector('.joystick-rel')!.getBoundingClientRect();
    atur((e.clientX - rel.left - rel.width / 2) / (rel.width / 2), (e.clientY - rel.top - rel.height / 2) / (rel.height / 2));
  };
  const lepas = (e: PointerEvent) => {
    if (jari.current !== e.pointerId) return;
    jari.current = null;
    atur(0, 0);
  };
  const dariPanah = () => {
    let [x, y] = [0, 0];
    for (const t of panah.current) [x, y] = [x + TOMBOL[t]![0], y + TOMBOL[t]![1]];
    atur(x, y);
  };
  const diam = useRef(() => {});
  useEffect(() => {
    diam.current = () => {
      jari.current = null;
      panah.current.clear();
      atur(0, 0);
    };
  });
  useEffect(() => {
    const cek = () => { if (document.hidden) diam.current(); };
    document.addEventListener('visibilitychange', cek);
    return () => document.removeEventListener('visibilitychange', cek);
  }, []);
  const { atur: kirim, lepas: berhenti } = gerak;
  useEffect(() => {
    kirim(0, 0);
    bidang.current?.focus({ preventScroll: true });
    return berhenti;
  }, [kirim, berhenti]);

  return (
    <div
      ref={bidang} className={`joystick ${mendatar ? 'mendatar' : ''}`} role="application" aria-label={mendatar ? 'Setir. Sentuh di mana saja lalu geser ke kiri dan kanan, atau pakai tombol panah.' : 'Joystick. Geser jempol, atau pakai tombol panah.'} tabIndex={0}
      onPointerDown={(e) => {
        if (jari.current !== null) return;
        [jari.current, asal.current] = [e.pointerId, Number.NaN];
        e.currentTarget.setPointerCapture(e.pointerId);
        dariJari(e);
      }}
      onPointerMove={dariJari} onPointerUp={lepas} onPointerCancel={lepas} onLostPointerCapture={lepas}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key in TOMBOL) { e.preventDefault(); panah.current.add(e.key); dariPanah(); } }}
      onKeyUp={(e) => { if (panah.current.delete(e.key)) dariPanah(); }}
      onBlur={() => { if (panah.current.size) { panah.current.clear(); atur(0, 0); } }}
    >
      <div className="joystick-rel"><div ref={kenop} className="joystick-kenop" style={{ background: warna }}>{children}</div></div>
    </div>
  );
}
