import { z } from 'zod';
import { AvatarSchema, Fase, MAKS_NAMA, type AlasanTolak, type PesanHp, type StatePublik } from './protokol';

export const MAKS_PEMAIN = 30;
export const JEDA_ALIH_MASTER = 10_000;

/** State lengkap milik host. Skema ini juga dipakai saat membaca snapshot. */
export const Room = z.object({
  kode: z.string(),
  fase: Fase,
  masterId: z.string().nullable(),
  /** Mode coba (`/host?coba`): minimal pemain tidak berlaku. */
  coba: z.boolean().optional(),
  /** Urut dari yang paling lama bergabung. */
  pemain: z.array(
    z.object({
      id: z.string(),
      nama: z.string(),
      avatar: AvatarSchema,
      skor: z.number(),
      bergabungPada: z.number(),
      /** null berarti tersambung. */
      terputusSejak: z.number().nullable(),
      /** Nama kanal rahasianya. Jangan ikut `statePublik`. */
      token: z.string(),
    }),
  ),
  diblokir: z.array(z.string()),
  /** State milik game, diperiksa skema game itu sendiri. */
  game: z.object({ id: z.string(), state: z.unknown() }).nullable(),
});
export type Room = z.infer<typeof Room>;

export const buatRoom = (kode: string): Room => ({
  kode,
  fase: 'lobby',
  masterId: null,
  pemain: [],
  diblokir: [],
  game: null,
});

/** Karakter kontrol dan yang tak terlihat dibuang supaya tidak lolos sebagai nama kosong atau kembar. */
const rapikan = (nama: string) =>
  nama.normalize('NFKC').replace(/\s+/g, ' ').replace(/[\p{C}\u115f\u1160\u2800\u3164]/gu, '').trim();

type Join = Extract<PesanHp, { type: 'join' }>;

export function gabung(room: Room, pesan: Join, kini: number): { room: Room } | { tolak: AlasanTolak } {
  if (room.diblokir.includes(pesan.playerId)) return { tolak: 'dikeluarkan' };

  // Pemain lama: nama dan skor dari host yang berlaku, bukan dari HP.
  if (room.pemain.some((p) => p.id === pesan.playerId)) {
    return {
      room: {
        ...room,
        pemain: room.pemain.map((p) => (p.id === pesan.playerId ? { ...p, terputusSejak: null, token: pesan.token } : p)),
      },
    };
  }

  const nama = rapikan(pesan.nama);
  if (!nama) return { tolak: 'nama_kosong' };
  if ([...nama].length > MAKS_NAMA) return { tolak: 'nama_panjang' };
  if (room.pemain.some((p) => p.nama.toLowerCase() === nama.toLowerCase())) return { tolak: 'nama_kembar' };
  if (room.pemain.length >= MAKS_PEMAIN) return { tolak: 'penuh' };

  return {
    room: {
      ...room,
      masterId: room.masterId ?? pesan.playerId,
      pemain: [
        ...room.pemain,
        { id: pesan.playerId, nama, avatar: pesan.avatar, skor: 0, bergabungPada: kini, terputusSejak: null, token: pesan.token },
      ],
    },
  };
}

/** Mengembalikan objek yang sama kalau tidak ada yang berubah. */
export function catatKehadiran(room: Room, hadir: ReadonlySet<string>, kini: number): Room {
  let berubah = false;
  const pemain = room.pemain.map((p) => {
    if (hadir.has(p.id) === (p.terputusSejak === null)) return p;
    berubah = true;
    return { ...p, terputusSejak: hadir.has(p.id) ? null : kini };
  });
  return berubah ? { ...room, pemain } : room;
}

/** Pindahkan master yang terputus lebih dari 10 detik ke pemain tersambung yang paling lama bergabung. */
export function alihkanMaster(room: Room, kini: number): Room {
  const master = room.pemain.find((p) => p.id === room.masterId);
  if (master && (master.terputusSejak === null || kini - master.terputusSejak <= JEDA_ALIH_MASTER)) return room;
  const pengganti = room.pemain.find((p) => p.terputusSejak === null);
  return pengganti && pengganti.id !== room.masterId ? { ...room, masterId: pengganti.id } : room;
}

/** Perintah dari selain master, atau master mengeluarkan diri sendiri, diabaikan. */
export function keluarkan(room: Room, oleh: string, targetId: string): Room {
  if (oleh !== room.masterId || oleh === targetId) return room;
  if (!room.pemain.some((p) => p.id === targetId)) return room;
  return {
    ...room,
    pemain: room.pemain.filter((p) => p.id !== targetId),
    diblokir: [...room.diblokir, targetId],
  };
}

/** Data game disiapkan pemanggil, supaya inti tidak perlu mengenal game apa pun. */
export const statePublik = (room: Room, game: StatePublik['game'] = null): StatePublik => ({
  fase: room.fase,
  kode: room.kode,
  masterId: room.masterId,
  ...(room.coba && { coba: true as const }),
  pemain: room.pemain.map(({ id, nama, avatar, skor, terputusSejak }) => ({
    id,
    nama,
    avatar,
    skor,
    tersambung: terputusSejak === null,
  })),
  game,
});

/** Urut dari skor tertinggi. Skor sama mendapat posisi yang sama. */
export function peringkat<P extends { skor: number }>(pemain: readonly P[]): (P & { posisi: number })[] {
  const urut = [...pemain].sort((a, b) => b.skor - a.skor);
  return urut.map((p) => ({ ...p, posisi: urut.findIndex((q) => q.skor === p.skor) + 1 }));
}
