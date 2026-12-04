# Audio bacaan manasik

Kedelapan bacaan menggunakan suara sintetis Microsoft `ar-SA-HamedNeural`, varian bahasa Arab Saudi. Berkas dibuat dengan [edge-tts 7.4.2](https://pypi.org/project/edge-tts/7.4.2/) pada kecepatan `-12%`. Dua ayat Al-Baqarah dibacakan dengan suara sintetis yang sama.

| ID audio | Nama berkas | Bacaan |
| --- | --- | --- |
| `miqat_niat` | `01_niat_ihram.mp3` | Niat haji |
| `talbiyah` | `02_talbiyah.mp3` | Talbiyah |
| `doa_wukuf` | `03_doa_wukuf_arafah.mp3` | Zikir tauhid di Arafah |
| `muzdalifah` | `04_zikir_muzdalifah.mp3` | Zikir selepas salat di Muzdalifah |
| `takbir_jumrah` | `05_takbir_jumrah.mp3` | Bismillāhi, Allāhu akbar |
| `doa_tawaf` | `06_doa_tawaf_sapu_jagat.mp3` | Al-Baqarah 2:201 |
| `doa_sai_shafa` | `07_ayat_sai_shafa.mp3` | Al-Baqarah 2:158 |
| `doa_tahallul` | `08_doa_tahallul.mp3` | Doa bagi jemaah yang bertahallul |

## Pemutaran dan pembuatan ulang

Game memutar MP3 dari folder ini. Pemutaran tidak memerlukan akses ke layanan Edge. Gunakan **R** atau tombol **Putar / Ulangi** untuk memulai kembali bacaan.

Untuk membuat ulang file, simpan teks Arab dari [manasikContent.js](../../src/data/manasikContent.js) dalam file UTF-8, lalu jalankan contoh berikut dari direktori root proyek. Tahap pembuatan memerlukan internet.

```powershell
python -m pip install edge-tts==7.4.2
edge-tts --voice ar-SA-HamedNeural --rate=-12% --file niat.txt --write-media public/audio/01_niat_ihram.mp3
npm run build
```

[Sumber alat edge-tts](https://github.com/rany2/edge-tts) · [Katalog suara Microsoft](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support)
