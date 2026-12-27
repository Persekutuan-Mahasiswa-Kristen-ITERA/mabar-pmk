# Diagram Sequence

## Bergabung
```mermaid
sequenceDiagram
  actor P as Pemain (HP)
  participant R as Supabase Realtime
  participant H as Host (Laptop)
  P->>R: join(playerId, nama, avatar)
  R->>H: join
  H->>H: validasi
  alt diterima
    H->>R: joined + state
    R->>P: masuk lobby
  else ditolak
    H->>R: rejected(alasan)
    R->>P: tampilkan alasan
  end
```

## Satu ronde kuis
```mermaid
sequenceDiagram
  actor M as Master
  actor P as Pemain
  participant H as Host
  M->>H: master(lanjut)
  H-->>P: state(soal tanpa kunci, durasi)
  P->>H: input(roundId, jawaban)
  H->>H: validasi satu kali dan belum telat
  H-->>P: state(sudah menjawab)
  H->>H: hitung poin
  H-->>P: state(kunci, poin, peringkat)
```
## Kata rahasia (Gambar dan Tebak, Siapa Ngibul?)
```mermaid
sequenceDiagram
  actor P as Pemain
  participant H as Host
  P->>H: join(..., token acak)
  Note over P,H: P mendengarkan kanal p:{token}
  H-->>P: state(soal tanpa kata, punyaRahasia)
  H->>P: secret(roundId, kata) lewat kanal p:{token}
  opt secret tidak sampai dalam 2,5 detik
    P->>H: join(token)
    H->>P: secret(roundId, kata)
  end
```
Pesan antara HP dan Host selalu melewati Supabase Realtime.
