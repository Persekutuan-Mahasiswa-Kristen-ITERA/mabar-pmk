---
name: realtime-room
description: >-
  Aturan room, join, lobby, master room, reconnect, dan pesan realtime antara laptop dan HP.
  Pakai setiap menyentuh Supabase Realtime, kode room, QR, pemain, atau protokol pesan.
---
# Realtime room

## Channel
- `room:{KODE}:input` — HP mengirim, hanya host yang subscribe.
- `room:{KODE}:state` — host mengirim, semua HP subscribe (termasuk presence).

Dipisah supaya input tidak disebar ke semua HP dan kuota pesan hemat. Ini bukan pengaman: channel publik bisa didengar siapa pun yang tahu kodenya, jadi jangan kirim rahasia lewat `state`.

## Transport
Game tidak memanggil Supabase langsung. Semua lewat:
```ts
interface Transport<Kirim> {
  send(pesan: Kirim): Promise<void>;
  sendRahasia(token: string, pesan: PesanHost): Promise<void>;  // host ke satu pemain
  onMessage(cb: (mentah: unknown) => void): () => void;  // belum divalidasi
  onHadir(cb: (ids: ReadonlySet<string>) => void): () => void;  // presence
  onStatus(cb: (status: 'tersambung' | 'putus') => void): () => void;
  close(): void;
}
```
Dengan begitu game joystick nanti bisa memakai Socket.IO lokal tanpa mengubah game.

## Pesan
| Arah | type | Isi |
|---|---|---|
| HP → host | `join` | playerId, nama, avatar, token kanal rahasia |
| HP → host | `input` | playerId, roundId, data |
| HP → host | `master` | playerId, aksi: `pilih`, `batal`, `mulai`, `keluarkan`, dan `lanjut`/`lewati`/`akhiri`/`menu` yang membawa roundId supaya ketukan ganda tidak melompati ronde |
| host → HP | `joined` / `rejected` | `joined` membawa state dan `playerIds` semua yang baru masuk (digabung, maksimal 1 siaran per detik); `rejected` membawa alasan |
| host → HP | `state` | fase, master, pemain, game, data publik ronde |
| HP → host | `tawaran` | playerId, token, sdp: minta jalur langsung WebRTC (`transport/langsung.ts`) |
| HP → host | `gerak` | playerId, isi `[ke, x, y]`: joystick lewat jalur cadangan |
| host → HP | `jawaban` | sdp, lewat kanal rahasia HP itu |
| host → HP | `secret` | roundId, data; per pemain, hanya untuk peran/kata rahasia |

Untuk `secret`, pakai channel per pemain `room:{KODE}:p:{token}` dengan token acak panjang. HP membuat token baru tiap halaman dibuka dan mengirimnya di `join`; token tidak boleh ikut `state`. Isi rahasia dikirim saat ronde dibuka dan tiap `join`. HP yang tercatat di `punyaRahasia` tapi belum menerimanya dalam 2,5 detik mengirim `join` lagi.

## Aturan
- HP mengirim lewat `httpSend` (REST) tanpa subscribe kanal input. Kalau subscribe, semua HP ikut menerima jawaban.
- Kunci presence: `playerId` untuk HP, `host:{hostId}` untuk layar. HP memakainya untuk tahu layar terputus.
- Kode room 4 karakter dari `ABCDEFGHJKMNPQRSTUVWXYZ23456789`.
- QR mengarah ke `/play/{KODE}`.
- `playerId` = `crypto.randomUUID()` di localStorage. Saat diuji lewat alamat IP lokal (http), fungsi ini tidak ada: sediakan fallback `crypto.getRandomValues`.
- HP menunggu `joined` maksimal 5 detik, lalu tampilkan "Room tidak ditemukan".
- Host menolak: nama kosong/kembar, lebih dari 30 pemain.
- Master: pemain pertama. Host menolak aksi `master` dari pemain lain. Terputus > 10 detik → pindah ke pemain berikutnya.
- Refresh HP: kirim `join` dengan playerId lama, skor dipulihkan.
- Refresh laptop: host menyimpan snapshot di sessionStorage.
- Tambahkan rewrite SPA di `vercel.json` supaya `/play/ABCD` tidak 404.

## Kuota (Free: 100 pesan/detik, dihitung per penerima)
Kirim state hanya saat berubah (selain `sisa`). Hitung mundur dijalankan di HP dari sisa waktu, bukan dikirim tiap detik.
