import { useEffect, useState } from 'react';
import { buatId, buatKode } from '../core/kode';
import { PesanHp } from '../core/protokol';
import { AWALAN_HOST, buatTransport } from '../core/transport';
import { jawabTawaran } from '../core/transport/langsung';
import { SegelQr } from '../host/SegelQr';
import { IkonBenar, IkonSalah, Logo } from '../ui';
import { HasilUkur, KATA_NILAI, nilai, rincian } from './ukur';

const BATAS_SAMBUNG = 15_000;

interface Hp {
  id: string;
  status: 'mencoba' | 'mengukur' | 'selesai' | 'diblokir';
  hasil: HasilUkur | null;
}

/** Halaman laptop untuk mengecek apakah jaringan mengizinkan HP tersambung langsung. */
export function TesLaptop() {
  const [kode] = useState(buatKode);
  const [siap, setSiap] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [daftar, setDaftar] = useState<Hp[]>([]);

  useEffect(() => {
    const sambungan = new Map<string, { tutup(): void }>();
    const ubah = (id: string, isi: Partial<Hp>) =>
      setDaftar((lama) => (lama.some((h) => h.id === id)
        ? lama.map((h) => (h.id === id ? { ...h, ...isi } : h))
        : [...lama, { id, status: 'mencoba', hasil: null, ...isi }]));

    let transport: ReturnType<typeof bukaTransport>;
    const bukaTransport = () => buatTransport({ peran: 'host', kode, id: AWALAN_HOST + buatId() });
    try {
      transport = bukaTransport();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
      return;
    }
    transport.onStatus((s) => setSiap(s === 'tersambung'));
    transport.onMessage((mentah) => {
      const baca = PesanHp.safeParse(mentah);
      if (!baca.success || baca.data.type !== 'tawaran') return;
      const { playerId: id, token, sdp } = baca.data;
      sambungan.get(id)?.tutup();
      ubah(id, { status: 'mencoba', hasil: null });

      let pc: RTCPeerConnection | undefined;
      let ditutup = false;
      const batas = setTimeout(() => ubah(id, { status: 'diblokir' }), BATAS_SAMBUNG);
      sambungan.set(id, { tutup: () => { ditutup = true; clearTimeout(batas); pc?.close(); } });

      jawabTawaran(sdp, (kanal) => {
        clearTimeout(batas);
        if (!ditutup) ubah(id, { status: 'mengukur' });
        kanal.onmessage = ({ data }) => {
          if (typeof data !== 'string' || data.length > 200) return;
          // Pesan ukur dipantulkan apa adanya; laporan akhir berupa JSON.
          if (!data.startsWith('{')) return kanal.send(data);
          const hasil = bacaHasil(data);
          if (hasil) ubah(id, { status: 'selesai', hasil });
        };
      }).then((jawaban) => {
        pc = jawaban.pc;
        if (ditutup) return pc.close();
        return transport.sendRahasia(token, { type: 'jawaban', sdp: jawaban.sdp });
      }).catch(() => { if (!ditutup) ubah(id, { status: 'diblokir' }); });
    });
    return () => {
      for (const s of sambungan.values()) s.tutup();
      transport.close();
    };
  }, [kode]);

  return (
    <main className="tes-laptop">
      <header><Logo /><h1>Tes sambungan joystick</h1></header>
      <section>
        <SegelQr alamat={`${location.origin}/tes/${kode}`} />
        <p role="status">{galat ?? (siap ? 'Scan dari HP yang memakai WiFi yang sama dengan laptop ini.' : 'Menyiapkan…')}</p>
      </section>
      <section aria-live="polite">
        {daftar.length === 0
          ? <p className="tes-ajak">Hasil tiap HP muncul di sini. Coba juga di WiFi tempat acara nanti.</p>
          : <ol>{daftar.map((h, i) => <Baris key={h.id} nomor={i + 1} hp={h} />)}</ol>}
      </section>
    </main>
  );
}

function bacaHasil(teks: string): HasilUkur | null {
  try {
    return HasilUkur.safeParse(JSON.parse(teks)).data ?? null;
  } catch {
    return null;
  }
}

function Baris({ nomor, hp }: { nomor: number; hp: Hp }) {
  const n = hp.hasil && nilai(hp.hasil);
  return (
    <li className={hp.status === 'diblokir' ? 'gagal' : n ?? ''}>
      {n && <IkonBenar />}
      {hp.status === 'diblokir' && <IkonSalah />}
      <span>
        <strong>HP {nomor}: {hp.status === 'mencoba' ? 'mencoba tersambung…' : hp.status === 'mengukur' ? 'tersambung, sedang diukur…' : n ? KATA_NILAI[n] : 'tidak bisa langsung'}</strong>
        {hp.hasil && <small>{rincian(hp.hasil)}</small>}
        {hp.status === 'diblokir' && <small>Jaringan ini kemungkinan memblokir sambungan antarperangkat.</small>}
      </span>
    </li>
  );
}
