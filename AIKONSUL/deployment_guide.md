# Panduan Deployment Zon AI (ke Render)

Ikuti langkah-langkah di bawah ini untuk mendeploy website Zon AI agar bisa diakses secara publik.

## Persiapan Kode

1.  **Unggah ke GitHub**:
    *   Buat repository baru di GitHub.
    *   Pastikan file `.gitignore` sudah ada (sudah saya siapkan) agar file `.env` tidak terunggah.
    *   Upload/Push folder `AIKONSUL` ke repository tersebut.

## Konfigurasi di Render.com

1.  **Daftar / Login** ke [Render.com](https://render.com).
2.  Klik tombol **New +** dan pilih **Web Service**.
3.  Hubungkan akun GitHub Anda dan pilih repository Zon AI.
4.  Isi pengaturan berikut:
    *   **Name**: `zon-ai-bisnis` (atau sesuaikan keinginan Anda).
    *   **Runtime**: `Python`.
    *   **Build Command**: `pip install -r requirements.txt`.
    *   **Start Command**: `gunicorn server:app`.
5.  **Penting: Atur Environment Variables**:
    *   Klik menu **Environment** di sebelah kiri.
    *   Klik **Add Environment Variable**.
    *   Key: `GOOGLE_API_KEY`
    *   Value: `[MASUKKAN_API_KEY_GEMINI_ANDA]`
    *   (Klik Save Changes).

## Tips Mengatasi 429 RESOURCE_EXHAUSTED

*   **Tunggu Sejenak**: Jika Anda menggunakan Free Tier, biasanya ada limit per menit. Tunggu 1-2 menit lalu coba lagi.
*   **Gunakan API Key Baru**: Jika kuota harian Anda benar-benar habis, Anda bisa membuat API Key baru di [Google AI Studio](https://aistudio.google.com/) dan menggantinya di Dashboard Render.
*   **Update ke Pay-as-you-go**: Jika ingin tanpa limit, Anda bisa mengaktifkan billing di Google Cloud (masih ada free credit biasanya).

---
*Selamat! Website Anda sekarang sedang dalam proses build dan akan segera online.*
