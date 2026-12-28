import { PesanGerak, type Arah } from '../core/gerak';
import { jawabTawaran } from '../core/transport/langsung';

/** Tanpa kabar selama ini, pemain dianggap melepas joystick. HP mengirim ulang paling lambat tiap 1 detik. */
const BASI = 2_500;

/** Arah joystick terkini tiap pemain, dari jalur langsung maupun cadangan. Tidak lewat state room karena berubah terus. */
export class GerakHost {
  private arahTerkini = new Map<string, { ke: number; arah: Arah; pada: number }>();
  private sambungan = new Map<string, { batal: boolean; pc?: RTCPeerConnection }>();

  constructor(private jam: () => number = () => performance.now()) {}

  async terimaTawaran(id: string, sdp: string, balas: (sdp: string) => Promise<void>) {
    this.putus(id);
    const ini: { batal: boolean; pc?: RTCPeerConnection } = { batal: false };
    this.sambungan.set(id, ini);
    const jawaban = await jawabTawaran(sdp, (kanal) => {
      kanal.onmessage = ({ data }) => {
        if (!ini.batal && typeof data === 'string' && data.length < 64) this.terima(id, uraikan(data));
      };
    });
    ini.pc = jawaban.pc;
    jawaban.pc.onconnectionstatechange = () => {
      if (jawaban.pc.connectionState === 'failed' && this.sambungan.get(id) === ini) this.putus(id);
    };
    if (ini.batal) return jawaban.pc.close();
    await balas(jawaban.sdp);
  }

  terima(id: string, mentah: unknown) {
    const baca = PesanGerak.safeParse(mentah);
    if (!baca.success) return;
    const [ke, x, y] = baca.data;
    const lama = this.arahTerkini.get(id);
    const kini = this.jam();
    // Pesan yang menyalip diabaikan, kecuali yang lama memang sudah basi.
    if (lama && ke <= lama.ke && kini - lama.pada < BASI) return;
    const panjang = Math.max(1, Math.hypot(x, y) / 100);
    this.arahTerkini.set(id, { ke, arah: { x: x / 100 / panjang, y: y / 100 / panjang }, pada: kini });
  }

  /** null kalau HP-nya tidak memberi kabar. */
  arah = (id: string, basi = BASI): Arah | null => {
    const a = this.arahTerkini.get(id);
    return a && this.jam() - a.pada < basi ? a.arah : null;
  };

  putus(id: string) {
    const s = this.sambungan.get(id);
    if (!s) return;
    s.batal = true;
    s.pc?.close();
    this.sambungan.delete(id);
  }

  tutup() {
    for (const id of [...this.sambungan.keys()]) this.putus(id);
    this.arahTerkini.clear();
  }
}

function uraikan(teks: string): unknown {
  try {
    return JSON.parse(teks);
  } catch {
    return null;
  }
}
