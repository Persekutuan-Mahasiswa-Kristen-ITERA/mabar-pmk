import { useEffect, useRef, type PointerEvent } from 'react';
import { MAKS_ANGKA_PESAN, UKURAN, type InputGambar } from './tipe';

const JEDA_KIRIM = 200;
/** Titik yang lebih dekat dari ini tidak menambah bentuk apa pun. */
const JARAK_MIN = 5;
const MAKS_POTONG = 40;

type Potong = Extract<InputGambar, { jenis: 'gores' }>['potong'][number];

function potongGaris(garis: number[]): Potong[] {
  const hasil: Potong[] = [];
  for (let i = 0; i < garis.length; i += MAKS_ANGKA_PESAN) hasil.push({ baru: i === 0, titik: garis.slice(i, i + MAKS_ANGKA_PESAN) });
  return hasil;
}

/** Kanvas penggambar. Goresan dikumpulkan lalu dikirim berurutan: kiriman berikutnya menunggu yang sebelumnya selesai. */
export function Kanvas({ awal, tersambung, kirim }: { awal: readonly number[][]; tersambung: boolean; kirim(input: InputGambar): Promise<void> }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const garis = useRef<number[][]>(awal.map((g) => [...g]));
  const aktif = useRef<number | null>(null);
  const antrean = useRef<{ hapus: boolean; potong: Potong[] }>({ hapus: false, potong: [] });
  const kirimTerkini = useRef(kirim);
  kirimTerkini.current = kirim;

  const lukis = () => {
    const el = kanvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const sisi = Math.round(el.clientWidth * Math.min(devicePixelRatio, 2));
    if (el.width !== sisi) el.width = el.height = sisi;
    ctx.setTransform(sisi / UKURAN, 0, 0, sisi / UKURAN, 0, 0);
    ctx.clearRect(0, 0, UKURAN, UKURAN);
    ctx.lineWidth = 14;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = getComputedStyle(el).color;
    for (const g of garis.current) {
      ctx.beginPath();
      ctx.moveTo(g[0]!, g[1]!);
      for (let i = 0; i < g.length; i += 2) ctx.lineTo(g[i]!, g[i + 1]!);
      ctx.stroke();
    }
  };

  useEffect(() => {
    lukis();
    const amati = new ResizeObserver(lukis);
    amati.observe(kanvas.current!);

    let hidup = true;
    let sibuk = false;
    const id = setInterval(async () => {
      const a = antrean.current;
      if (sibuk || (!a.hapus && a.potong.length === 0)) return;
      sibuk = true;
      try {
        if (a.hapus) {
          a.hapus = false;
          try {
            await kirimTerkini.current({ jenis: 'hapus' });
          } catch (e) {
            antrean.current.hapus = true;
            throw e;
          }
        } else {
          const potong = a.potong.slice(0, MAKS_POTONG);
          // Garis yang sedang ditarik terus bertambah, jadi yang dikirim disalin dan sisanya jadi sambungan.
          a.potong.splice(0, potong.length);
          try {
            await kirimTerkini.current({ jenis: 'gores', potong });
          } catch (e) {
            if (antrean.current === a && !a.hapus) a.potong.unshift(...potong);
            throw e;
          }
        }
      } catch {
        // Gagal terkirim: dicoba lagi di putaran berikutnya.
      } finally {
        sibuk = false;
      }
      if (!hidup) clearInterval(id);
    }, JEDA_KIRIM);
    return () => {
      hidup = false;
      clearInterval(id);
      amati.disconnect();
    };
  }, []);

  // Goresan yang dikirim saat laptop sedang pergi bisa hilang, jadi seluruh gambar dikirim ulang begitu pulih.
  const pernahPutus = useRef(false);
  useEffect(() => {
    if (!tersambung) pernahPutus.current = true;
    else if (pernahPutus.current) {
      pernahPutus.current = false;
      antrean.current = { hapus: true, potong: garis.current.flatMap(potongGaris) };
    }
  }, [tersambung]);

  const tambah = (x: number, y: number, baru: boolean) => {
    const { potong } = antrean.current;
    if (baru) garis.current.push([x, y]);
    else {
      const g = garis.current.at(-1)!;
      if (Math.hypot(x - g.at(-2)!, y - g.at(-1)!) < JARAK_MIN) return;
      g.push(x, y);
    }
    const akhir = potong.at(-1);
    if (!baru && akhir && akhir.titik.length < MAKS_ANGKA_PESAN) akhir.titik.push(x, y);
    else potong.push({ baru, titik: [x, y] });
    lukis();
  };

  const titik = (e: { clientX: number; clientY: number }): [number, number] => {
    const k = kanvas.current!.getBoundingClientRect();
    const jepit = (n: number) => Math.min(UKURAN, Math.max(0, Math.round(n * UKURAN)));
    return [jepit((e.clientX - k.left) / k.width), jepit((e.clientY - k.top) / k.height)];
  };

  const turun = (e: PointerEvent<HTMLCanvasElement>) => {
    if (aktif.current !== null) return;
    aktif.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    tambah(...titik(e), true);
  };
  const gerak = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== aktif.current) return;
    const rinci = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const t of rinci.length ? rinci : [e]) tambah(...titik(t), false);
  };
  const lepas = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId === aktif.current) aktif.current = null;
  };

  const hapus = () => {
    garis.current = [];
    aktif.current = null;
    antrean.current.potong.length = 0;
    antrean.current.hapus = true;
    lukis();
  };

  return (
    <>
      <canvas
        ref={kanvas} className="kertas" role="img" aria-label="Kanvas gambar"
        onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}
      />
      <button className="tombol kedua" onClick={hapus}>Hapus semua</button>
    </>
  );
}
