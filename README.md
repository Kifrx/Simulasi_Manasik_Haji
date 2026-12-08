# Simulasi Manasik Haji 3D

Game edukasi orang pertama (_First-Person_) untuk menjelajahi enam tahap manasik haji, mulai dari miqat hingga sa’i dan tahallul. Game berjalan di browser laptop atau PC. Model Masjidil Haram, ilustrasi, dan delapan rekaman bacaan sudah disertakan di repositori.

## Fitur Utama

- **6 Tahap Manasik Berurutan:** Miqat & Niat Ihram, Wukuf di Arafah, Mabit di Muzdalifah, Lempar Jumrah di Mina, Tawaf Ifadah di Masjidil Haram, serta Sa’i & Tahallul.
- **3 Pilihan Skenario Miqat (Tahap 1):** Pemain dapat memilih lokasi miqat di **Dzul Hulaifah (Bir Ali)**, **Di Dalam Bus**, atau **Di Dalam Pesawat**.
- **Kartu Keterangan & Ensiklopedia:** Setiap objek penting dilengkapi penjelasan fiqih, adab, serta bacaan doa/zikir (Arab, Latin, arti, dan audio bacaan).
- **Pelacak Progres HUD:** Menampilkan langkah tahap aktif di bagian atas serta bar runtutan 6 tahapan haji di sisi kanan.

## Menjalankan game di komputer sendiri

1. Pasang [Git](https://git-scm.com/downloads) dan [Node.js 24.x](https://nodejs.org/en/download) beserta npm (atau pnpm). Siapkan browser yang mendukung WebGL 2, misalnya Chrome atau Edge.
2. Buka terminal di folder tempat kamu ingin menyimpan proyek, lalu jalankan perintah berikut satu per satu. Jika proyek sudah di-clone, langsung buka terminal di folder `Simulasi_Manasik_Haji` dan mulai dari `npm install`.

   ```sh
   git clone https://github.com/Kifrx/Simulasi_Manasik_Haji.git
   cd Simulasi_Manasik_Haji
   npm install
   npm run dev
   ```

3. Buka alamat **Local** yang muncul di terminal, biasanya `http://localhost:5173/`. Klik **Mulai Simulasi Lengkap** lalu pilih salah satu dari 3 lokasi Miqat. Biarkan terminal tetap terbuka selama bermain.

Tekan **Ctrl + C** di terminal untuk menghentikan game. Untuk bermain lagi, jalankan `npm run dev` dari folder proyek. Jika Vite mengatakan server sudah berjalan, buka alamat yang tercantum dalam pesan tersebut.

## Kontrol

| Tombol                               | Fungsi                                                           |
| ------------------------------------ | ---------------------------------------------------------------- |
| W A S D atau tombol panah            | Berjalan                                                         |
| Shift sambil berjalan                | Lari kecil                                                       |
| Mouse, touchpad, atau numpad 4/6/8/2 | Melihat sekitar                                                  |
| Klik area 3D                         | Mengunci mouse untuk melihat sekitar tanpa batas tepi layar      |
| E                                    | Membuka atau menutup Kartu Keterangan pada objek yang dibidik    |
| J                                    | Membuka atau menutup Ensiklopedia                                |
| R                                    | Memutar atau mengulangi audio bacaan                             |
| Esc                                  | Membuka menu jeda, pengaturan, atau ganti lokasi Miqat (Tahap 1) |
| Klik kiri saat membidik jumrah       | Melontar kerikil                                                 |

## Memeriksa hasil build

Jalankan `npm run build` untuk membuat versi produksi di folder `dist/`. Untuk mencobanya, jalankan `npm run preview` lalu buka alamat **Local** yang ditampilkan.
