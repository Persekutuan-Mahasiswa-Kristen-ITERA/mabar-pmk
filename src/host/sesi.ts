import { z } from 'zod';
import { buatId, buatKode } from '../core/kode';
import { PesanHp, type PesanHost } from '../core/protokol';
import { alihkanMaster, buatRoom, catatKehadiran, gabung, keluarkan, Room, statePublik } from '../core/room';
import { baca, hapus, simpan } from '../core/simpanan';
import { Toko } from '../core/toko';
import { AWALAN_HOST, buatTransport, type OpsiTransport, type Transport } from '../core/transport';

const KUNCI = 'mabar:host';
const Snapshot = z.object({ hostId: z.string(), room: Room });
const TUNGGU_SERVER = 10_000;
/** Siaran pertama cepat, berikutnya paling sering sekali per detik (kuota dihitung per penerima). */
const JEDA_SIARAN = 200;
const JARAK_SIARAN = 1000;
const TUNGGU_PULIH = 8_000;
/** Presence boleh datang sedikit setelah `join`. */
const TENGGANG_PRESENCE = 2_000;
const storage = () => sessionStorage;

/** Dipanggil dari beranda supaya "Buat Room" selalu menghasilkan room baru. */
export const lupakanRoom = () => hapus(storage, KUNCI);

export interface StateHost {
  room: Room;
  status: 'menghubungkan' | 'siap' | 'putus' | 'gagal';
  galat: string | null;
}

type Buka = (opsi: OpsiTransport & { peran: 'host' }) => Transport<PesanHost>;

export class SesiHost extends Toko<StateHost> {
  private hostId: string;
  private transport: Transport<PesanHost> | null = null;
  private detak: ReturnType<typeof setInterval> | undefined;
  private batas: ReturnType<typeof setTimeout> | undefined;
  private siaran: ReturnType<typeof setTimeout> | undefined;
  private pernahSiap = false;
  private siaranTerakhir = 0;
  private baruMasuk = new Set<string>();
  private idHadir: ReadonlySet<string> = new Set();
  private waktuJoin = new Map<string, number>();
  private kanalTab: BroadcastChannel | null = null;

  constructor(private buka: Buka = buatTransport) {
    const lama = baca(storage, KUNCI, Snapshot);
    super({ room: lama?.room ?? buatRoom(buatKode()), status: 'menghubungkan', galat: null });
    this.hostId = lama?.hostId ?? buatId();
  }

  mulai = () => {
    this.tutup();
    this.pernahSiap = false;
    this.ubah({ status: 'menghubungkan', galat: null });
    this.cegahTabKembar();
    this.sambungkan();
    this.detak = setInterval(this.tiapDetik, 1000);
  };

  tutup = () => {
    clearInterval(this.detak);
    this.kanalTab?.close();
    this.kanalTab = null;
    this.putuskan();
  };

  private putuskan() {
    clearTimeout(this.batas);
    clearTimeout(this.siaran);
    this.siaran = undefined;
    this.transport?.close();
    this.transport = null;
  }

  private sambungkan() {
    this.putuskan();
    try {
      this.transport = this.buka({ peran: 'host', kode: this.ambil().room.kode, id: AWALAN_HOST + this.hostId });
    } catch (e) {
      this.ubah({ status: 'gagal', galat: e instanceof Error ? e.message : String(e) });
      return;
    }
    this.transport.onMessage(this.terima);
    this.transport.onHadir(this.hadir);
    this.transport.onStatus((s) => {
      if (!this.pernahSiap) return;
      if (s === 'putus') {
        this.ubah({ status: 'putus' });
        this.jadwalkanPulih();
      } else {
        clearTimeout(this.batas);
        this.ubah({ status: 'siap' });
        this.siarkan();
      }
    });
    if (this.pernahSiap) {
      this.jadwalkanPulih();
      return;
    }
    this.batas = setTimeout(() => {
      this.ubah({ status: 'gagal', galat: 'Server tidak merespons. Cek internet laptop.' });
    }, TUNGGU_SERVER);
  }

  /** Kanal yang ditutup server tidak disambung ulang oleh supabase-js, jadi transport dibuat baru. */
  private jadwalkanPulih() {
    clearTimeout(this.batas);
    this.batas = setTimeout(() => this.sambungkan(), TUNGGU_PULIH);
  }

  /** "Duplicate tab" ikut menyalin sessionStorage. Tab salinan harus membuat room sendiri. */
  private cegahTabKembar() {
    if (typeof BroadcastChannel === 'undefined') return;
    const kanal = new BroadcastChannel('mabar:tab-host');
    kanal.onmessage = ({ data }) => {
      if (data?.hostId !== this.hostId) return;
      if (data.jenis === 'tanya') kanal.postMessage({ jenis: 'dipakai', hostId: this.hostId });
      else if (data.jenis === 'dipakai') this.buatBaru();
    };
    kanal.postMessage({ jenis: 'tanya', hostId: this.hostId });
    this.kanalTab = kanal;
  }

  private buatBaru() {
    this.hostId = buatId();
    this.ubah({ room: buatRoom(buatKode()) });
    this.mulai();
  }

  private tiapDetik = () => {
    if (this.ambil().status !== 'siap') return;
    this.ganti(alihkanMaster(this.cocokkanKehadiran(this.ambil().room), Date.now()));
  };

  private cocokkanKehadiran(room: Room): Room {
    const kini = Date.now();
    const hadir = new Set(this.idHadir);
    for (const [id, waktu] of this.waktuJoin) {
      if (kini - waktu < TENGGANG_PRESENCE) hadir.add(id);
      else this.waktuJoin.delete(id);
    }
    return catatKehadiran(room, hadir, kini);
  }

  private hadir = (ids: ReadonlySet<string>) => {
    const { room } = this.ambil();
    const adaHostLain = [...ids].some((id) => id.startsWith(AWALAN_HOST) && id !== AWALAN_HOST + this.hostId);
    if (!this.pernahSiap && adaHostLain && room.pemain.length === 0) {
      // Kode kebetulan sama dengan room yang sedang dipakai orang lain.
      this.buatBaru();
      return;
    }
    this.idHadir = ids;
    // Tenggang hanya untuk yang belum pernah terlihat; setelah itu presence yang berlaku.
    for (const id of ids) this.waktuJoin.delete(id);
    if (!this.pernahSiap) {
      this.pernahSiap = true;
      clearTimeout(this.batas);
      this.ubah({ status: 'siap', galat: null });
      this.simpan();
      this.siarkan();
    }
    this.ganti(this.cocokkanKehadiran(room));
  };

  private terima = (mentah: unknown) => {
    const hasil = PesanHp.safeParse(mentah);
    if (!hasil.success) return;
    const pesan = hasil.data;
    const { room } = this.ambil();

    if (pesan.type === 'join') {
      const jawaban = gabung(room, pesan, Date.now());
      if ('tolak' in jawaban) {
        this.kirim({ type: 'rejected', playerId: pesan.playerId, alasan: jawaban.tolak });
        return;
      }
      if (!this.idHadir.has(pesan.playerId)) this.waktuJoin.set(pesan.playerId, Date.now());
      this.baruMasuk.add(pesan.playerId);
      this.ganti(alihkanMaster(jawaban.room, Date.now()));
      return;
    }

    const baru = keluarkan(room, pesan.playerId, pesan.aksi.targetId);
    if (baru === room) return;
    this.ganti(baru);
    this.kirim({ type: 'rejected', playerId: pesan.aksi.targetId, alasan: 'dikeluarkan' });
  };

  private ganti(room: Room) {
    if (room === this.ambil().room) return;
    this.ubah({ room });
    this.simpan();
    this.siarkan();
  }

  private simpan() {
    simpan(storage, KUNCI, { hostId: this.hostId, room: this.ambil().room });
  }

  /** Perubahan yang berdekatan digabung jadi satu siaran. */
  private siarkan() {
    if (this.siaran !== undefined) return;
    const jeda = Math.max(JEDA_SIARAN, this.siaranTerakhir + JARAK_SIARAN - Date.now());
    this.siaran = setTimeout(() => {
      this.siaran = undefined;
      // Selama putus tidak dikirim; begitu tersambung lagi, siaran dijadwalkan ulang.
      if (this.ambil().status !== 'siap') return;
      this.siaranTerakhir = Date.now();
      const state = statePublik(this.ambil().room);
      const playerIds = [...this.baruMasuk];
      this.baruMasuk.clear();
      this.kirim(playerIds.length ? { type: 'joined', playerIds, state } : { type: 'state', state });
    }, jeda);
  }

  private kirim(pesan: PesanHost) {
    this.transport?.send(pesan).catch(() => {});
  }
}
