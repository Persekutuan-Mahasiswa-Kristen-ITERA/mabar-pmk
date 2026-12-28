/** Gambarnya dibuat oleh `scripts/buat-sprite.mjs`. */
export const AVATAR = [
  { id: 'dombi', nama: 'Dombi' },
  { id: 'pati', nama: 'Pati' },
  { id: 'iko', nama: 'Iko' },
  { id: 'leo', nama: 'Leo' },
  { id: 'uta', nama: 'Uta' },
  { id: 'kedo', nama: 'Kedo' },
] as const;

export type AvatarId = (typeof AVATAR)[number]['id'];
export type Rasa = 'biasa' | 'senang' | 'sedih';
export const AVATAR_ID = AVATAR.map((a) => a.id) as [AvatarId, ...AvatarId[]];
export const gambarAvatar = (id: AvatarId, rasa: Rasa = 'biasa') => `/sprites/${id}/${rasa}.svg`;
