# Diagram Relasi Entitas (model logis)
**Versi pertama tidak memakai database.** KATEGORI dan SOAL disimpan sebagai JSON; entitas lain hidup di memori host. Diagram ini menjadi dasar bila nanti dipindah ke Supabase Postgres.

```mermaid
erDiagram
  ROOM ||--o{ PEMAIN : diikuti
  ROOM ||--o{ SESI_GAME : menjalankan
  SESI_GAME ||--o{ RONDE : terdiri
  KATEGORI ||--o{ SOAL : memuat
  SOAL ||--o{ RONDE : dipakai
  RONDE ||--o{ JAWABAN : menerima
  PEMAIN ||--o{ JAWABAN : mengirim

  ROOM {
    string kode PK
    string master_id "id pemain yang jadi master"
    string fase
    datetime dibuat_pada
  }
  PEMAIN {
    uuid id PK
    string room_kode PK, FK
    string nama
    string avatar
    int skor
    datetime bergabung_pada
  }
  SESI_GAME {
    uuid id PK
    string room_kode FK
    string game_id
    json pengaturan
  }
  KATEGORI {
    string id PK
    string kelompok
    string jenjang "opsional"
    string nama
  }
  SOAL {
    string id PK
    string kategori_id FK
    string tipe
    string pertanyaan
    json opsi
    json kunci
    string sumber "opsional"
  }
  RONDE {
    uuid id PK
    uuid sesi_id FK
    string soal_id FK "kosong untuk game non-kuis"
    int urutan
    int durasi_detik
  }
  JAWABAN {
    uuid id PK
    uuid ronde_id FK
    uuid pemain_id FK
    json isi
    float ketepatan
    int poin
    datetime diterima_pada
  }
```
