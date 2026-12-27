# Diagram Aktivitas

## A1. Buat room dan bergabung
```mermaid
flowchart TD
  S((Mulai)) --> A[Operator: Buat Room]
  A --> B[Host: buat kode dan QR]
  B --> C[Pemain: scan / ketik kode]
  C --> D[Isi nama dan avatar]
  D --> E{Valid dan room belum penuh?}
  E -- Tidak --> F[Tampilkan alasan] --> D
  E -- Ya --> G{Pemain pertama?}
  G -- Ya --> H[Jadikan Master]
  G -- Tidak --> I[Masuk lobby]
  H --> I
  I --> Z((Selesai))
```

## A2. Pilih game dan pengaturan
```mermaid
flowchart TD
  S((Mulai)) --> A[Master: pilih game]
  A --> B{Pemain cukup?}
  B -- Tidak --> C[Game dikunci] --> A
  B -- Ya --> D[Atur pengaturan]
  D --> E[Mulai]
  E --> Z((Selesai))
```

## A3. Satu permainan Adu Kuis
```mermaid
flowchart TD
  S((Mulai)) --> A[Host: muat dan acak soal]
  A --> B[Tampilkan soal tanpa kunci]
  B --> C[Pemain kirim jawaban]
  C --> D{Waktu habis atau semua menjawab?}
  D -- Tidak --> C
  D -- Ya --> E[Hitung poin]
  E --> F[Tampilkan kunci dan peringkat]
  F --> G{Master akhiri atau soal habis?}
  G -- Tidak --> B
  G -- Ya --> H[Tampilkan juara]
  H --> I[Kembali ke menu game]
  I --> Z((Selesai))
```

## A4. Sambung ulang dan alih master
```mermaid
flowchart TD
  S((Pemain terputus)) --> A{Tersambung lagi dalam 10 detik?}
  A -- Ya --> B[Pulihkan nama, skor, peran]
  A -- Tidak --> C{Dia Master?}
  C -- Ya --> D[Pindahkan master ke pemain berikutnya]
  C -- Tidak --> E[Tandai terputus]
  D --> E
  E --> F{Kembali kemudian?}
  F -- Ya --> G[Pulihkan nama dan skor]
  F -- Tidak --> Z((Selesai))
  B --> Z
  G --> Z
```
