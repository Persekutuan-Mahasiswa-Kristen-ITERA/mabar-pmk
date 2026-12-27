import { z } from 'zod';
import { AVATAR_ID } from './avatar';

export const MAKS_NAMA = 16;
const Id = z.string().min(8).max(64);

export const AvatarSchema = z.enum(AVATAR_ID);

const AksiMaster = z.discriminatedUnion('jenis', [
  z.object({ jenis: z.literal('keluarkan'), targetId: Id }),
]);

/** HP → host */
export const PesanHp = z.discriminatedUnion('type', [
  // Nama sengaja longgar: host yang memutuskan dan memberi alasan penolakan.
  z.object({ type: z.literal('join'), playerId: Id, nama: z.string().max(200), avatar: AvatarSchema }),
  z.object({ type: z.literal('master'), playerId: Id, aksi: AksiMaster }),
]);

export const StatePublik = z.object({
  fase: z.literal('lobby'),
  kode: z.string(),
  masterId: z.string().nullable(),
  pemain: z.array(
    z.object({
      id: z.string(),
      nama: z.string(),
      avatar: AvatarSchema,
      skor: z.number(),
      tersambung: z.boolean(),
    }),
  ),
});

export const AlasanTolak = z.enum(['nama_kosong', 'nama_panjang', 'nama_kembar', 'penuh', 'dikeluarkan']);

/** Host → HP */
export const PesanHost = z.discriminatedUnion('type', [
  // Satu `joined` menjawab semua yang baru masuk sekaligus, supaya 30 HP serentak tidak jadi 30 siaran.
  z.object({ type: z.literal('joined'), playerIds: z.array(Id), state: StatePublik }),
  z.object({ type: z.literal('rejected'), playerId: Id, alasan: AlasanTolak }),
  z.object({ type: z.literal('state'), state: StatePublik }),
]);

export type PesanHp = z.infer<typeof PesanHp>;
export type PesanHost = z.infer<typeof PesanHost>;
export type StatePublik = z.infer<typeof StatePublik>;
export type AlasanTolak = z.infer<typeof AlasanTolak>;
