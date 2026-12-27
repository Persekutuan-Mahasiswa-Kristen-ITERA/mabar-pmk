# Progres
Diperbarui 28 Desember 2026.

| Tahap | Status |
|---|---|
| 0 Setup, deploy kosong | Selesai: https://mabar-pmk.vercel.app |
| 1 Room, join, lobby, master, reconnect | Belum |
| 2a Adu Kuis | Belum |
| 2b Tebak Angka, Gambar dan Tebak, Siapa Ngibul? | Belum |
| 3 Sprite, suara, Balap Bahtera | Belum |
| 4 Game joystick | Belum (pilih server dulu, PRD bagian 6) |

## Tahap 0
**Jadi:** Vite, React, TypeScript strict, Vitest; rute `/`, `/host`, `/play/:kode`; rewrite SPA di `vercel.json`.

**Belum:** domain `mabar.pmkitera.web.id`.

**Keputusan**
- Tanpa library router, karena rutenya cuma tiga (`src/core/rute.ts`).
- Supabase, Zod, dan Phaser dipasang di tahap yang memakainya.

## Yang disiapkan pemilik proyek
- [x] Repo GitHub dan proyek Vercel (Tahap 0)
- [ ] Record CNAME `mabar` (boleh menyusul)
- [ ] Proyek Supabase, `.env`, dan env di Vercel (Tahap 1)
