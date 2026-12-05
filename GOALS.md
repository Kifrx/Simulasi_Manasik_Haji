# Checklist audit Simulasi Manasik Haji 3D

Audit 4 Desember 2026. Checklist disusun dari AGENTS.md dan permintaan audit. Bagian audio mengikuti keputusan terbaru pengguna untuk mengganti kedelapan bacaan dengan suara sintetis.

## 1. Kontrol kamera dan input

- [x] Klik kiri singkat pada kanvas meminta pointer lock. Saat terkunci, tetikus langsung memutar kamera melalui `PointerLockControls`. Saat kursor bebas, seret dengan tombol kiri atau kanan untuk memutar kamera. [PlayerController.js](src/core/PlayerController.js)
- [x] Drag memakai pointer capture. Klik kanan pada kanvas memblokir menu konteks. Pelepasan pointer, pembatalan gesture, dan kehilangan fokus membersihkan input. [PlayerController.js](src/core/PlayerController.js)
- [x] Menutup Kartu Keterangan **E**, Ensiklopedia **J**, dan Menu **Esc** mengembalikan fokus ke kanvas. Penolakan atau pelepasan pointer lock tetap memungkinkan drag dan gerak. [main.js](src/main.js)
- [x] Setiap spawn dan Kembali ke Home mereset gesture, status modal, status transisi, serta tombol gerak. Overlay transisi selalu memakai `pointer-events: none` dan beralih ke `display: none` setelah pudar keluar. [PlayerController.js](src/core/PlayerController.js) · [main.js](src/main.js) · [style.css](src/style.css)

## 2. Rekaman dan kredit aset

- [x] Delapan ID terpetakan ke nama MP3 yang diminta. Pemutar memakai `HTMLAudioElement` dan mencabut sumber setelah `pause()` dan `currentTime = 0`. Sintesis dilakukan sebelumnya dengan edge-tts. Aplikasi memutar MP3 lokal. [AudioManager.js](src/utils/AudioManager.js)
- [x] Tombol **Putar / Ulangi [R]** dan kontrol bisu bekerja. Berkas yang belum tersedia menghasilkan status pada panel tanpa menghalangi permainan. [HUDManager.js](src/ui/HUDManager.js) · [index.html](index.html)
- [x] Delapan bacaan dibuat dengan suara sintetis Microsoft `ar-SA-HamedNeural` melalui edge-tts. Peramban berhasil mendekode kedelapan MP3 baru dan memutar bacaan niat dari dalam game. Modal kredit menyebut sumber suara dan menampilkan atribusi model Ka’bah. [Panduan audio](public/audio/README_AUDIO.md) · [HUDManager.js](src/ui/HUDManager.js)
- [x] Kredit model mencantumkan [Free Masjid al-Haram (kaaba)](https://sketchfab.com/3d-models/free-masjid-al-haram-kaaba-578a772545214cc383167d9223866558) karya Mostafa Ebrahim dan menjelaskan adaptasi untuk simulasi.
- [ ] Konfirmasi lisensi yang berlaku saat model diunduh. Dokumen proyek mencatat CC BY, sedangkan metadata publik Sketchfab tidak mencantumkan jenis atau versi lisensi.

## 3. Progress dan transisi

- [x] Progres menampilkan centang hijau dan langkah aktif. Ketika tahap selesai, chime diputar dan HUD tetap terlihat selama 2 detik. [main.js](src/main.js) · [HUDManager.js](src/ui/HUDManager.js)
- [x] Kelima perpindahan berlangsung otomatis. Urutannya pudar masuk 500 ms, pemuatan dan penahanan layar tertutup sekitar 2,5 detik, lalu pudar keluar 500 ms. Scene lama dibersihkan setelah penutup penuh, lalu scene baru dipasang bersama spawn dan progresnya. [main.js](src/main.js) · [SceneManager.js](src/core/SceneManager.js)
- [x] Kartu transisi menampilkan centang emas, nomor tahap, hikmah ibadah yang selesai, lokasi tujuan, dan progres muat. HUD dan toast bersih dari layar selama kartu tampil. [index.html](index.html) · [style.css](src/style.css) · [HUDManager.js](src/ui/HUDManager.js)
- [x] Tahallul membuka layar tamat dengan kutipan Alhamdulillah, centang pada tahap yang benar-benar selesai dalam sesi, dan hitungan keterangan sesi. Kembali ke Home membebaskan kursor, membersihkan scene, dan mereset progres serta audio sesi. Arsip Ensiklopedia tersimpan. [main.js](src/main.js) · [index.html](index.html)

## 4. Enam tahap, aset 3D, dan Ensiklopedia

- [x] **Miqat.** Peraga laki-laki dan perempuan tanpa detail wajah dapat diperiksa sebelum pemakaian ihram, niat, talbiyah, dan melewati gerbang. [MiqatScene.js](src/scenes/MiqatScene.js) · [CharacterBuilder.js](src/utils/CharacterBuilder.js)
- [x] **Arafah.** Bukaan tenda dapat dilalui. Interior memiliki karpet, tiang, lentera, wadah air, dan hotspot. Jabal Rahmah, batas wilayah, dan panduan wukuf terdaftar. [ArafahScene.js](src/scenes/ArafahScene.js) · [PropBuilders.js](src/utils/PropBuilders.js)
- [x] **Muzdalifah.** Mabit, 21 kerikil, dan penanda Mina berfungsi. Kerikil dapat diambil melalui Kartu Keterangan atau klik kiri dekat tumpukan. [MuzdalifahScene.js](src/scenes/MuzdalifahScene.js)
- [x] **Jamarat.** Fisika dan validasi marma menghitung tujuh lontaran per jumrah secara berurutan. Doa setelah Ula dan Wustha tercatat pada bar progres. [JamaratScene.js](src/scenes/JamaratScene.js)
- [x] **Tawaf.** GLB terkompresi dan dekoder Draco termuat. Mesh kabut disembunyikan, arsitektur dipertahankan, dan raycast menemukan lantai Mataf di y = 0. Tujuh putaran dan dua rakaat di Maqam Ibrahim teruji. [TawafScene.js](src/scenes/TawafScene.js) · [kaaba.glb](public/models/kaaba.glb) · [Draco](public/draco/)
- [x] **Sa’i dan Tahallul.** Batu Shafa dan Marwah dimodelkan sebagai replika 3D di balik kaca. Zona hijau, tujuh lintasan, dan aksi Tahallul berfungsi. [SaiScene.js](src/scenes/SaiScene.js) · [PropBuilders.js](src/utils/PropBuilders.js)
- [x] NPC tanpa detail wajah dibuat dan dianimasikan di keenam scene, termasuk jalan, lari kecil, berdoa, mengambil kerikil, dan melontar. [CharacterBuilder.js](src/utils/CharacterBuilder.js) · [NPCManager.js](src/utils/NPCManager.js) · [SceneManager.js](src/core/SceneManager.js)
- [x] Seluruh 29 entri punya penanda dan target, bacaan Arab, transliterasi, terjemahan, serta tata cara. Seluruh 29 kartu dibuka dengan **E** di Chromium. Ensiklopedia **J** menampilkan 29/29 dan kartu Hijr Ismail berhasil dibuka ulang. Pemilih tahap juga teruji. [manasikContent.js](src/data/manasikContent.js) · [PlayerController.js](src/core/PlayerController.js) · [HUDManager.js](src/ui/HUDManager.js)

## Pembaruan 5 Desember 2026

- [x] Home membuka keenam tahap melalui ubin dan menu Pilih Tahap. Masuk langsung memulai sesi baru. Kelanjutan di dalam sesi mensyaratkan semua langkah selesai dan mempertahankan jeda dua detik sebelum transisi atau layar tamat.
- [x] Esc dan tombol Menu membuka Pengaturan & Jeda Simulasi. Resume mempertahankan scene dan mengosongkan input. Kembali ke Halaman Utama membersihkan sesi, audio, serta scene aktif. Slider mengatur sensitivitas kamera dan tombol bacaan mengubah status bisu.
- [x] Jemaah menjelajah menuju tujuan acak dengan pemeriksaan batas, rintangan, dan perubahan tinggi lantai sepanjang rute. Durasi istirahat 3–8 detik. Pada Tawaf, arus berlawanan arah jarum jam mengitari Hijr dengan variasi radius dan laju, sementara dua kelompok berdoa di dekat Maqam dan pelataran luar.
- [x] Pada ketiga marma, jemaah berdiri di luar bibir kolam dan melontar dari tangan kanan pada waktu yang berbeda. Kerikil mengikuti gravitasi dan dibersihkan saat mendarat. Hanya lontaran pemain masuk perhitungan ibadah.

## Hasil verifikasi

- [x] Uji Chrome 5 Desember membuka tahap 1–6 dari Home, mengubah sensitivitas dan suara bacaan, melanjutkan scene yang sama, lalu kembali ke Home. Uji juga mencakup pelepasan pointer lock, lontaran NPC di ketiga marma dengan skor pemain tetap, transisi Muzdalifah–Jamarat, dan satu centang pada ringkasan sesi yang dimulai di Sa’i.

- [x] `npm run build` berhasil tanpa galat atau peringatan bundling. Paket produksi mencakup GLB, Draco, dan delapan MP3.
- [x] Uji Chromium berakselerasi GPU menuntaskan keenam tahap. Skenario mencakup pointer lock asli, penolakan lock, pelepasan lock di tengah transisi, drag kedua tombol, pembukaan dan penutupan modal, pemutaran MP3, berkas kosong, serta reset dan mulai ulang.
