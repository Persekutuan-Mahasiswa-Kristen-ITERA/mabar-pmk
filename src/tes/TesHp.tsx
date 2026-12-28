import { useEffect, useState } from 'react';
import { buatId } from '../core/kode';
import { PesanHost } from '../core/protokol';
import { buatTransport } from '../core/transport';
import { buatTawaran } from '../core/transport/langsung';
import { IkonBenar, IkonSalah } from '../ui';
import { JEDA_PING, JUMLAH_PING, KATA_NILAI, nilai, rincian, ringkas, type HasilUkur } from './ukur';

const BATAS_SUPABASE = 10_000;
const BATAS_JAWABAN = 10_000;
const BATAS_LANGSUNG = 12_000;

type Keadaan =
  | { tahap: 'mencoba' | 'mengukur' }
  | { tahap: 'selesai'; hasil: HasilUkur }
  | { tahap: 'gagal'; sebab: 'internet' | 'layar' | 'diblokir' | 'putus' | 'browser' };

const SEBAB = {
  internet: ['Internet tidak tersambung', 'Cek internet HP ini, lalu coba lagi.'],
  layar: ['Laptop tidak menjawab', 'Pastikan halaman tes di laptop masih terbuka, lalu scan ulang.'],
  diblokir: ['Tidak bisa langsung', 'Jaringan ini kemungkinan memblokir sambungan antarperangkat. Coba lewat hotspot.'],
  putus: ['Sambungan terputus', 'HP sempat tersambung langsung, lalu putus. Coba lagi.'],
  browser: ['Browser tidak mendukung', 'Buka halaman ini di Chrome atau Safari terbaru.'],
} as const;

export function TesHp({ kode }: { kode: string }) {
  const [percobaan, setPercobaan] = useState(0);
  const [id] = useState(buatId);
  const [keadaan, setKeadaan] = useState<Keadaan>({ tahap: 'mencoba' });
  useEffect(() => jalankanTes(kode, id, setKeadaan), [kode, id, percobaan]);

  const ulang = () => {
    setKeadaan({ tahap: 'mencoba' });
    setPercobaan((n) => n + 1);
  };
  const n = keadaan.tahap === 'selesai' ? nilai(keadaan.hasil) : null;
  return (
    <main className="hp bermain">
      <section className={`status-besar ${n === 'lancar' ? 'benar' : n ? 'sebagian' : keadaan.tahap === 'gagal' ? 'salah' : ''}`} role="status">
        {keadaan.tahap === 'mencoba' && <><h1>Menyambung…</h1><p>HP ini mencoba tersambung langsung ke laptop.</p></>}
        {keadaan.tahap === 'mengukur' && <><h1>Tersambung!</h1><p>Mengukur kecepatan sekitar 8 detik. Jangan tutup halaman ini.</p></>}
        {keadaan.tahap === 'selesai' && n && <><IkonBenar /><h1>{KATA_NILAI[n]}</h1><p>{rincian(keadaan.hasil)}</p></>}
        {keadaan.tahap === 'gagal' && <><IkonSalah /><h1>{SEBAB[keadaan.sebab][0]}</h1><p>{SEBAB[keadaan.sebab][1]}</p></>}
      </section>
      {(keadaan.tahap === 'selesai' || keadaan.tahap === 'gagal') && <button className="tombol" onClick={ulang}>Tes lagi</button>}
    </main>
  );
}

/** Satu kali tes. Mengembalikan pembersihnya. */
function jalankanTes(kode: string, id: string, ubah: (k: Keadaan) => void): () => void {
  if (typeof RTCPeerConnection === 'undefined') {
    ubah({ tahap: 'gagal', sebab: 'browser' });
    return () => {};
  }
  let selesai = false;
  let pc: RTCPeerConnection | undefined;
  let ping: ReturnType<typeof setInterval> | undefined;
  let batas: ReturnType<typeof setTimeout> | undefined;
  let transport: ReturnType<typeof buka> | undefined;
  const buka = (token: string) => buatTransport({ peran: 'hp', kode, id, token });

  const tutup = () => {
    selesai = true;
    clearInterval(ping);
    clearTimeout(batas);
    transport?.close();
    pc?.close();
  };
  const akhiri = (k: Keadaan) => {
    if (selesai) return;
    tutup();
    ubah(k);
  };
  const tunggu = (ms: number, sebab: keyof typeof SEBAB) => {
    clearTimeout(batas);
    batas = setTimeout(() => akhiri({ tahap: 'gagal', sebab }), ms);
  };

  const ukur = (kanal: RTCDataChannel) => {
    clearTimeout(batas);
    ubah({ tahap: 'mengukur' });
    const berangkat = new Map<string, number>();
    const waktu: number[] = [];
    kanal.onmessage = ({ data }) => {
      const pada = berangkat.get(data);
      if (pada === undefined) return;
      berangkat.delete(data);
      waktu.push(performance.now() - pada);
    };
    kanal.onclose = () => akhiri({ tahap: 'gagal', sebab: 'putus' });
    let ke = 0;
    ping = setInterval(() => {
      if (kanal.readyState !== 'open') return;
      if (ke < JUMLAH_PING) {
        const nama = String(ke++);
        berangkat.set(nama, performance.now());
        kanal.send(nama);
        return;
      }
      clearInterval(ping);
      // Beri kesempatan pesan terakhir kembali.
      batas = setTimeout(() => {
        const hasil = ringkas(waktu, JUMLAH_PING);
        if (!hasil) return akhiri({ tahap: 'gagal', sebab: 'putus' });
        // Kanal ini boleh kehilangan pesan, jadi laporan dikirim tiga kali.
        for (let i = 0; i < 3; i++) if (kanal.readyState === 'open') kanal.send(JSON.stringify(hasil));
        batas = setTimeout(() => akhiri({ tahap: 'selesai', hasil }), 300);
      }, 1_000);
    }, JEDA_PING);
  };

  const mulai = async () => {
    const token = buatId();
    transport = buka(token);
    tunggu(BATAS_SUPABASE, 'internet');
    let terkirim = false;
    let terimaJawaban: ((sdp: string) => Promise<void>) | undefined;
    transport.onMessage((mentah) => {
      const baca = PesanHost.safeParse(mentah);
      if (!baca.success || baca.data.type !== 'jawaban' || !terimaJawaban) return;
      const terima = terimaJawaban;
      terimaJawaban = undefined;
      tunggu(BATAS_LANGSUNG, 'diblokir');
      terima(baca.data.sdp).catch(() => akhiri({ tahap: 'gagal', sebab: 'diblokir' }));
    });
    transport.onStatus(async (s) => {
      if (s !== 'tersambung' || terkirim) return;
      terkirim = true;
      try {
        const tawaran = await buatTawaran();
        if (selesai) return tawaran.pc.close();
        pc = tawaran.pc;
        terimaJawaban = tawaran.terimaJawaban;
        tawaran.kanal.onopen = () => ukur(tawaran.kanal);
        tunggu(BATAS_JAWABAN, 'layar');
        await transport?.send({ type: 'tawaran', playerId: id, token, sdp: tawaran.sdp });
      } catch {
        akhiri({ tahap: 'gagal', sebab: 'internet' });
      }
    });
  };
  mulai().catch(() => akhiri({ tahap: 'gagal', sebab: 'internet' }));
  return tutup;
}
