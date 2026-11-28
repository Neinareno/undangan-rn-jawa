# Undangan Ratna & Nuryadi — Tema Jawa (peach/sepia)

Situs statis.

Tautan pendek (Cloudflare Pages, proyek `undangan-ratna-nuryadi-jawa`, terpisah dari `undangan-ratna-nuryadi`):

- Undangan: https://undangan-ratna-nuryadi-jawa.pages.dev/
- Tautan tamu (contoh): https://undangan-ratna-nuryadi-jawa.pages.dev/?to=Nama+Tamu
- Check-in: https://undangan-ratna-nuryadi-jawa.pages.dev/checkin.html

GitHub Pages (cadangan, tetap aktif): `https://neinareno.github.io/undangan-rn-jawa/?to=Nama+Tamu`

- Akad: Jumat, 29 Januari 2027, 07.00 WIB – selesai
- Resepsi: 12.00 – 15.00 WIB · AULA KELUARGA, Kp. Gendong RT.005/RW.003, Mangunharjo, Tembalang, Semarang
- Ubah tampilan di `src/index.tpl` + `src/scene.html`, lalu `python3 src/build.py` dari folder ini.
- Data teks/jam/galeri: objek `CONFIG` di `app.js`.
- Check-in penerima tamu: `checkin.html`.

- Pesan suara tamu: rekam di bagian Ucapan & Doa (paling lama 60 detik). Disimpan di Neon Function `wishes`, terpisah dari foto photobooth.
- Kelola / hapus pesan suara (PIN admin, diverifikasi di server): `kelola-ucapan.html`
