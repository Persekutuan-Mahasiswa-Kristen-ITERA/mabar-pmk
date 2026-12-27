# Diagram Class
```mermaid
classDiagram
  class Room {
    +string code
    +Fase fase
    +string masterId
    +tambahPemain(p)
    +keluarkan(id)
    +alihkanMaster()
  }
  class Player {
    +string id
    +string nama
    +string avatar
    +int skor
    +bool tersambung
    +Date bergabungPada
  }
  class Transport {
    <<interface>>
    +send(msg)
    +onMessage(cb)
    +onHadir(cb)
    +onStatus(cb)
    +close()
  }
  class TransportSupabase
  class TransportAntarTab
  class LogikaGame {
    <<interface>>
    +string id
    +int minPemain
    +init(opsi)
    +reduce(state, kejadian, konteks)
    +publicState(state, konteks)
    +rahasia(state) opsional
  }
  class KuisGame
  class TebakAngkaGame
  class GambarTebakGame
  class NgibulGame
  class Soal {
    <<abstract>>
    +string id
    +string kategori
    +string pertanyaan
    +nilai(jawaban) float
  }
  class BenarSalah
  class PilihanGanda
  class PilihBanyak
  class Urutkan
  class Isian
  class Skor {
    +hitung(ketepatan, sisa, durasi) int
  }

  Room "1" *-- "0..30" Player
  Room --> Transport
  Room --> "0..1" LogikaGame
  Transport <|.. TransportSupabase
  Transport <|.. TransportAntarTab
  LogikaGame <|.. KuisGame
  LogikaGame <|.. TebakAngkaGame
  LogikaGame <|.. GambarTebakGame
  LogikaGame <|.. NgibulGame
  KuisGame "1" o-- "1..*" Soal
  KuisGame ..> Skor
  Soal <|-- BenarSalah
  Soal <|-- PilihanGanda
  Soal <|-- PilihBanyak
  Soal <|-- Urutkan
  Soal <|-- Isian
```
`TransportAntarTab` hanya dipakai saat pengembangan tanpa `.env`. `Room` ditulis sebagai data dan fungsi murni (`src/core/room.ts`).

Di TypeScript, turunan `Soal` ditulis sebagai discriminated union (`tipe`), bukan class.
