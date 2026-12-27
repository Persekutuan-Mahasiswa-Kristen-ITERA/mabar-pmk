/** Gambar sementara. Karakter aslinya dibuat di Tahap 3. */
export const AVATAR = [
  { id: 'dombi', nama: 'Dombi', gambar: '🐑' },
  { id: 'pati', nama: 'Pati', gambar: '🕊️' },
  { id: 'iko', nama: 'Iko', gambar: '🐟' },
  { id: 'leo', nama: 'Leo', gambar: '🦁' },
  { id: 'uta', nama: 'Uta', gambar: '🐪' },
  { id: 'kedo', nama: 'Kedo', gambar: '🐴' },
] as const;

export type AvatarId = (typeof AVATAR)[number]['id'];
export const AVATAR_ID = AVATAR.map((a) => a.id) as [AvatarId, ...AvatarId[]];
export const gambarAvatar = (id: AvatarId) => AVATAR.find((a) => a.id === id)!.gambar;
