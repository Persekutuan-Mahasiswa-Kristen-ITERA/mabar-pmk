# Diagram Use Case
Mermaid flowchart dipakai sebagai notasi use case (oval = use case).

```mermaid
flowchart LR
  OP["👤 Operator Layar"]
  PM["👤 Pemain"]
  MR["👤 Master Room"]
  subgraph MP["Mabar PMK"]
    UC01(["UC01 Buat Room"])
    UC02(["UC02 Gabung Room"])
    UC03(["UC03 Pilih Game"])
    UC04(["UC04 Atur Pengaturan"])
    UC05(["UC05 Kendalikan Permainan"])
    UC06(["UC06 Jawab / Kirim Input"])
    UC07(["UC07 Lihat Skor"])
    UC08(["UC08 Alih Master"])
    UC09(["UC09 Sambung Ulang"])
    UC10(["UC10 Keluarkan Pemain"])
    UC11(["UC11 Atur Layar"])
  end
  OP --- UC01
  OP --- UC11
  PM --- UC02
  PM --- UC06
  PM --- UC07
  PM --- UC09
  MR -. "generalisasi" .-> PM
  MR --- UC03
  MR --- UC04
  MR --- UC05
  MR --- UC10
  UC04 -. "«extend»" .-> UC03
  UC08 -. "«extend»" .-> UC05
```
