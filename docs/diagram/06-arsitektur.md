# Arsitektur dan Status

## Deployment
```mermaid
flowchart LR
  subgraph Laptop
    H["Browser Host: state, skor, Three.js, Phaser, soal JSON"]
  end
  subgraph HP["HP Pemain"]
    P["Browser Controller"]
  end
  V["Vercel: berkas web statis"]
  S["Supabase Realtime"]
  V --> H
  V --> P
  H <-- WSS --> S
  P <-- WSS --> S
  P -- "WebRTC: joystick" --> H
```

## Status room
```mermaid
stateDiagram-v2
  [*] --> Lobby
  Lobby --> Pengaturan : pilih game
  Pengaturan --> Lobby : batal
  Pengaturan --> Ronde : mulai
  Ronde --> Hasil : waktu habis / semua menjawab
  Hasil --> Ronde : lanjut
  Hasil --> Juara : selesai
  Ronde --> Juara : akhiri
  Juara --> Lobby : menu game
```
