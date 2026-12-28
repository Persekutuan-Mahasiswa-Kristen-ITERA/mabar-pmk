import { z } from 'zod';
import { AVATAR_ID } from './avatar';
import { PesanGerak } from './gerak';

export const MAKS_NAMA = 16;
const Id = z.string().min(8).max(64);

export const AvatarSchema = z.enum(AVATAR_ID);

const AksiMaster = z.discriminatedUnion('jenis', [
  z.object({ jenis: z.literal('keluarkan'), targetId: Id }),
  z.object({ jenis: z.literal('pilih'), gameId: z.string().max(40) }),
  z.object({ jenis: z.literal('batal') }),
  // Isi `opsi` diperiksa skema milik game.
  z.object({ jenis: z.literal('mulai'), opsi: z.unknown() }),
  // `roundId` membuat ketukan ganda atau terlambat tidak berlaku untuk ronde berikutnya.
  z.object({ jenis: z.enum(['lanjut', 'lewati', 'akhiri', 'menu']), roundId: z.string().max(80) }),
]);
export type AksiMaster = z.infer<typeof AksiMaster>;

/** Keterangan sambungan WebRTC. Biasanya di bawah 3 KB. */
const Sdp = z.string().min(1).max(20_000);

/** HP → host */
export const PesanHp = z.discriminatedUnion('type', [
  // Nama sengaja longgar: host yang memutuskan dan memberi alasan penolakan.
  // `token` menamai kanal rahasia HP ini. Host tidak pernah menyiarkannya.
  z.object({ type: z.literal('join'), playerId: Id, nama: z.string().max(200), avatar: AvatarSchema, token: Id }),
  // Isi `data` diperiksa skema milik game.
  z.object({ type: z.literal('input'), playerId: Id, roundId: z.string().max(80), data: z.unknown() }),
  z.object({ type: z.literal('master'), playerId: Id, aksi: AksiMaster }),
  // Perkenalan jalur langsung (WebRTC); jawabannya lewat kanal rahasia HP itu.
  // Joystick selama jalur langsung tidak bisa dipakai.
  z.object({ type: z.literal('gerak'), playerId: Id, token: Id, isi: PesanGerak }),
  z.object({ type: z.literal('tawaran'), playerId: Id, token: Id, sdp: Sdp }),
]);

export const Fase = z.enum(['lobby', 'pengaturan', 'main']);

export const StatePublik = z.object({
  fase: Fase,
  kode: z.string(),
  masterId: z.string().nullable(),
  /** Room percobaan: semua game terbuka tanpa minimal pemain. */
  coba: z.literal(true).optional(),
  pemain: z.array(
    z.object({
      id: z.string(),
      nama: z.string(),
      avatar: AvatarSchema,
      skor: z.number(),
      tersambung: z.boolean(),
    }),
  ),
  game: z
    .discriminatedUnion('fase', [
      z.object({ fase: z.literal('pengaturan'), id: z.string(), info: z.unknown() }),
      z.object({
        fase: z.literal('main'),
        id: z.string(),
        tahap: z.enum(['ronde', 'hasil', 'juara']),
        roundId: z.string(),
        data: z.unknown(),
        /** Pemain yang mendapat pesan rahasia di ronde ini, supaya HP tahu kalau pesannya hilang. */
        punyaRahasia: z.array(z.string()),
      }),
    ])
    .nullable(),
});

export const AlasanTolak = z.enum(['nama_kosong', 'nama_panjang', 'nama_kembar', 'penuh', 'dikeluarkan']);

/** Host → HP */
export const PesanHost = z.discriminatedUnion('type', [
  // Satu `joined` menjawab semua yang baru masuk sekaligus, supaya 30 HP serentak tidak jadi 30 siaran.
  z.object({ type: z.literal('joined'), playerIds: z.array(Id), state: StatePublik }),
  z.object({ type: z.literal('rejected'), playerId: Id, alasan: AlasanTolak }),
  z.object({ type: z.literal('state'), state: StatePublik }),
  // Hanya lewat kanal rahasia milik satu pemain.
  z.object({ type: z.literal('secret'), roundId: z.string(), data: z.unknown() }),
  z.object({ type: z.literal('jawaban'), sdp: Sdp }),
]);

export type PesanHp = z.infer<typeof PesanHp>;
export type PesanHost = z.infer<typeof PesanHost>;
export type StatePublik = z.infer<typeof StatePublik>;
export type AlasanTolak = z.infer<typeof AlasanTolak>;
