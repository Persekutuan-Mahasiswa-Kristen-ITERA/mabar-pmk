import { z } from 'zod';
import { buatId, buatKode } from '../core/kode';
import { PesanHp, type PesanHost } from '../core/protokol';
import { alihkanMaster, buatRoom, catatKehadiran, gabung, keluarkan, Room, statePublik } from '../core/room';
import { baca, KUNCI_HOST as KUNCI, simpan } from '../core/simpanan';
import { Toko } from '../core/toko';
import { GAME_HOST } from '../games/host';
import type { Kejadian } from '../games/tipe';
import { GerakHost } from './gerak';
import { gamePublik, jalankan, periksaSnapshot, perintahMaster, rahasiaGame, terimaInput } from './permainan';
import { AWALAN_HOST, buatTransport, type OpsiTransport, type Transport } from '../core/transport';

const Snapshot = z.object({ hostId: z.string(), room: Room, pada: z.number() });
const cari = (id: string) => (Object.hasOwn(GAME_HOST, id) ? GAME_HOST[id]!.logika : undefined);
/** Id ronde yang sedang dimainkan. */
const idRonde = ({ fase, game }: Room) => (fase === 'main' && game ? cari(game.id)?.roundId(game.state) : undefined);
const TUNGGU_SERVER = 10_000;
/** Siaran pertama cepat, berikutnya paling sering sekali per detik (kuota dihitung per penerima). */
const JEDA_SIARAN = 200;
const JARAK_SIARAN = 1000;
const TUNGGU_PULIH = 8_000;
/** Presence boleh datang sedikit setelah `join`. */
const TENGGANG_PRESENCE = 2_000;
const JEDA_TIK = 200;
/** Host berhenti lebih lama dari ini (refresh, putus) dianggap jeda, bukan waktu bermain. */
const BATAS_JEDA = 1_500;
const storage = () => sessionStorage;

export interface StateHost {
  room: Room;
  status: 'menghubungkan' | 'siap' | 'putus' | 'gagal';
  galat: string | null;
}

type Buka = (opsi: OpsiTransport & { peran: 'host' }) => Transport<PesanHost>;

export class SesiHost extends Toko<StateHost> {
  readonly gerak = new GerakHost();
  private hostId: string;
  private transport: Transport<PesanHost> | null = null;
  private detak: ReturnType<typeof setInterval> | undefined;
  private batas: ReturnType<typeof setTimeout> | undefined;
  private siaran: ReturnType<typeof setTimeout> | undefined;
  private pernahSiap = false;
  private siaranTerakhir = 0;
  private isiTerakhir = '';
  private baruMasuk = new Set<string>();
  private idHadir: ReadonlySet<string> = new Set();
  private waktuJoin = new Map<string, number>();
  private kanalTab: BroadcastChannel | null = null;
  private tik: ReturnType<typeof setInterval> | undefined;
  private tikTerakhir: number;

  constructor(private buka: Buka = buatTransport, coba = false) {
    const lama = baca(storage, KUNCI, Snapshot);
    const room = lama ? periksaSnapshot(lama.room, cari) : buatRoom(buatKode());
    super({ room: { ...room, coba }, status: 'menghubungkan', galat: null });
    this.hostId = lama?.hostId ?? buatId();
    this.tikTerakhir = lama?.pada ?? Date.now();
  }

  mulai = () => {
    this.tutup();
    this.pernahSiap = false;
    this.ubah({ status: 'menghubungkan', galat: null });
    this.cegahTabKembar();
    this.sambungkan();
    this.detak = setInterval(this.tiapDetik, 1000);
    this.tik = setInterval(this.tiapTik, JEDA_TIK);
    globalThis.addEventListener?.('pagehide', this.simpan);
  };

  tutup = () => {
    clearInterval(this.detak);
    clearInterval(this.tik);
    globalThis.removeEventListener?.('pagehide', this.simpan);
    this.kanalTab?.close();
    this.kanalTab = null;
    this.putuskan();
    this.gerak.tutup();
  };

  /** Laporan arena game joystick. Yang terlambat dari ronde sebelumnya diabaikan. */
  lapor = (roundId: string, laporan: unknown) => {
    if (idRonde(this.ambil().room) === roundId) this.main({ jenis: 'laporan', laporan });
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
        // Waktu selama putus digeser sekarang juga, sebelum arena sempat bergerak lagi.
        this.tiapTik();
        this.isiTerakhir = '';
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

  private tiapTik = () => {
    if (this.ambil().status !== 'siap') return;
    const kini = Date.now();
    const jeda = kini - this.tikTerakhir;
    this.tikTerakhir = kini;
    if (jeda > BATAS_JEDA) {
      this.isiTerakhir = '';
      this.main({ jenis: 'geser', ms: jeda });
    }
    this.main({ jenis: 'detak' });
  };

  private main(kejadian: Kejadian<unknown>) {
    this.ganti(jalankan(this.ambil().room, cari, kejadian, Date.now()));
  }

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
      this.tiapTik();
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
      this.bagikanRahasia([pesan.playerId]);
      return;
    }

    if (pesan.type === 'input') {
      this.ganti(terimaInput(room, cari, pesan, Date.now()));
      return;
    }
    if (pesan.type === 'gerak' || pesan.type === 'tawaran') {
      const { playerId, token } = pesan;
      // Tanpa token yang cocok, orang lain bisa mengendalikan pemain ini.
      if (!room.pemain.some((p) => p.id === playerId && p.token === token)) return;
      if (pesan.type === 'gerak') {
        this.gerak.terima(playerId, pesan.isi);
        return;
      }
      const { sdp } = pesan;
      this.gerak.terimaTawaran(playerId, sdp, async (jawaban) => this.transport?.sendRahasia(token, { type: 'jawaban', sdp: jawaban })).catch(() => {});
      return;
    }
    if (pesan.aksi.jenis !== 'keluarkan') {
      this.ganti(perintahMaster(room, cari, pesan.playerId, pesan.aksi, Date.now()));
      return;
    }

    const baru = keluarkan(room, pesan.playerId, pesan.aksi.targetId);
    if (baru === room) return;
    this.gerak.putus(pesan.aksi.targetId);
    this.ganti(baru);
    this.kirim({ type: 'rejected', playerId: pesan.aksi.targetId, alasan: 'dikeluarkan' });
  };

  private ganti(room: Room) {
    const lama = this.ambil().room;
    if (room === lama) return;
    this.ubah({ room });
    this.simpan();
    // Pergantian ronde harus terasa langsung; sisanya boleh digabung.
    this.siarkan(this.tandaRonde(room) !== this.tandaRonde(lama));
    const rahasia = rahasiaGame(room, cari);
    if (rahasia && rahasia.roundId !== rahasiaGame(lama, cari)?.roundId) this.bagikanRahasia(Object.keys(rahasia.isi));
  }

  /** HP yang tidak menerimanya akan mengirim `join` lagi, jadi kegagalan di sini cukup diabaikan. */
  private bagikanRahasia(ids: readonly string[]) {
    const { room } = this.ambil();
    const rahasia = rahasiaGame(room, cari);
    if (!rahasia) return;
    for (const { id, token } of room.pemain) {
      if (!ids.includes(id) || !Object.hasOwn(rahasia.isi, id)) continue;
      this.transport?.sendRahasia(token, { type: 'secret', roundId: rahasia.roundId, data: rahasia.isi[id] }).catch(() => {});
    }
  }

  private tandaRonde({ fase, game }: Room) {
    const logika = fase === 'main' && game ? cari(game.id) : undefined;
    return logika && game ? `${logika.roundId(game.state)}:${logika.tahap(game.state)}:${logika.langkah?.(game.state) ?? ''}` : fase;
  }

  private simpan = () => {
    simpan(storage, KUNCI, { hostId: this.hostId, room: this.ambil().room, pada: this.tikTerakhir });
  };

  /** Perubahan yang berdekatan digabung jadi satu siaran. */
  private siarkan(segera = false) {
    if (this.siaran !== undefined && !segera) return;
    clearTimeout(this.siaran);
    const jeda = segera ? 0 : Math.max(JEDA_SIARAN, this.siaranTerakhir + JARAK_SIARAN - Date.now());
    this.siaran = setTimeout(() => {
      this.siaran = undefined;
      // Selama putus tidak dikirim; begitu tersambung lagi, siaran dijadwalkan ulang.
      if (this.ambil().status !== 'siap') return;
      const { room } = this.ambil();
      const state = statePublik(room, gamePublik(room, cari, Date.now()));
      const playerIds = [...this.baruMasuk];
      // Goresan gambar hanya tampil di laptop, jadi HP tidak perlu disiari kalau isinya sama.
      const isi = JSON.stringify(state, (k, v) => (k === 'sisa' ? undefined : v));
      if (isi === this.isiTerakhir && playerIds.length === 0) return;
      this.isiTerakhir = isi;
      this.siaranTerakhir = Date.now();
      this.baruMasuk.clear();
      this.kirim(playerIds.length ? { type: 'joined', playerIds, state } : { type: 'state', state });
    }, jeda);
  }

  private kirim(pesan: PesanHost) {
    this.transport?.send(pesan).catch(() => {});
  }
}
