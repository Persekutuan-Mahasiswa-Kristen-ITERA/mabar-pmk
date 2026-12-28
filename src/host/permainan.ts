import type { AksiMaster, StatePublik } from '../core/protokol';
import type { Room } from '../core/room';
import type { Kejadian, Konteks, LogikaGame } from '../games/tipe';

type CariLogika = (id: string) => LogikaGame | undefined;

/** Pemain yang refresh atau putus sebentar tetap ditunggu, supaya ronde tidak tertutup di depannya. */
export const TENGGANG_KEMBALI = 8_000;

const konteks = (room: Room, kini: number): Konteks => ({
  kini,
  hadir: room.pemain.filter((p) => p.terputusSejak === null || kini - p.terputusSejak < TENGGANG_KEMBALI).map((p) => p.id),
});

const minimal = (room: Room, logika: LogikaGame) => (room.coba ? 1 : logika.minPemain);

const jumlahTersambung = (room: Room) => room.pemain.filter((p) => p.terputusSejak === null).length;

function aktif(room: Room, cari: CariLogika) {
  const logika = room.game && room.fase === 'main' ? cari(room.game.id) : undefined;
  return logika && room.game ? { logika, id: room.game.id, state: room.game.state } : null;
}

/** Jalankan satu kejadian pada game yang aktif, lalu salin skornya ke pemain. */
export function jalankan(room: Room, cari: CariLogika, kejadian: Kejadian<unknown>, kini: number): Room {
  const g = aktif(room, cari);
  if (!g) return room;
  const state = g.logika.reduce(g.state, kejadian, konteks(room, kini));
  return state === g.state ? room : pasang(room, g.logika, state);
}

function pasang(room: Room, logika: LogikaGame, state: unknown): Room {
  const skor = logika.skor(state);
  return {
    ...room,
    fase: 'main',
    game: { id: logika.id, state },
    pemain: room.pemain.map((p) => ({ ...p, skor: skor[p.id] ?? 0 })),
  };
}

export function terimaInput(
  room: Room,
  cari: CariLogika,
  pesan: { playerId: string; roundId: string; data?: unknown },
  kini: number,
): Room {
  const g = aktif(room, cari);
  if (!g || pesan.roundId !== g.logika.roundId(g.state)) return room;
  if (!room.pemain.some((p) => p.id === pesan.playerId)) return room;
  const input = g.logika.inputSchema.safeParse(pesan.data);
  if (!input.success) return room;
  return jalankan(room, cari, { jenis: 'input', playerId: pesan.playerId, input: input.data }, kini);
}

const keMenu = (room: Room): Room => ({ ...room, fase: 'lobby', game: null });

/** Perintah selain `keluarkan`. Dari bukan master diabaikan. */
export function perintahMaster(
  room: Room,
  cari: CariLogika,
  oleh: string,
  aksi: Exclude<AksiMaster, { jenis: 'keluarkan' }>,
  kini: number,
): Room {
  if (oleh !== room.masterId) return room;

  switch (aksi.jenis) {
    case 'pilih': {
      const logika = cari(aksi.gameId);
      const cukup = logika && jumlahTersambung(room) >= minimal(room, logika);
      if (room.fase !== 'lobby' || !cukup) return room;
      return { ...room, fase: 'pengaturan', game: { id: logika.id, state: null } };
    }
    case 'batal':
      return room.fase === 'pengaturan' ? keMenu(room) : room;
    case 'mulai': {
      const logika = room.fase === 'pengaturan' && room.game ? cari(room.game.id) : undefined;
      if (!logika || jumlahTersambung(room) < minimal(room, logika)) return room;
      const opsi = logika.opsiSchema.safeParse(aksi.opsi);
      const state = opsi.success ? logika.init(opsi.data, konteks(room, kini)) : null;
      return state === null ? room : jalankan(pasang(room, logika, state), cari, { jenis: 'detak' }, kini);
    }
    default: {
      const g = aktif(room, cari);
      if (!g || aksi.roundId !== g.logika.roundId(g.state)) return room;
      if (aksi.jenis === 'menu') return g.logika.tahap(g.state) === 'juara' ? keMenu(room) : room;
      return jalankan(room, cari, { jenis: aksi.jenis }, kini);
    }
  }
}

export function gamePublik(room: Room, cari: CariLogika, kini: number): StatePublik['game'] {
  if (!room.game) return null;
  const logika = cari(room.game.id);
  if (!logika) return null;
  if (room.fase === 'pengaturan') return { fase: 'pengaturan', id: logika.id, info: logika.infoPengaturan() };
  const { state } = room.game;
  return {
    fase: 'main',
    id: logika.id,
    tahap: logika.tahap(state),
    roundId: logika.roundId(state),
    data: logika.publicState(state, konteks(room, kini)),
    punyaRahasia: Object.keys(logika.rahasia?.(state) ?? {}),
  };
}

export function rahasiaGame(room: Room, cari: CariLogika): { roundId: string; isi: Readonly<Record<string, unknown>> } | null {
  const g = aktif(room, cari);
  return g?.logika.rahasia ? { roundId: g.logika.roundId(g.state), isi: g.logika.rahasia(g.state) } : null;
}

/** Snapshot dari versi lama bisa tidak cocok lagi: kembali ke menu, pemain tetap ada. */
export function periksaSnapshot(room: Room, cari: CariLogika): Room {
  if (!room.game) return room.fase === 'lobby' ? room : keMenu(room);
  const logika = cari(room.game.id);
  if (!logika) return keMenu(room);
  return room.fase === 'pengaturan' || logika.stateSchema.safeParse(room.game.state).success ? room : keMenu(room);
}
