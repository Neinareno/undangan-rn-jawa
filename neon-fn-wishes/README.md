# Function API pesan suara (`wishes`)

Backend ucapan suara undangan Ratna & Nuryadi.
Proyek Neon yang sama dengan photobooth (`photobooth-rn-jawa` / `winter-block-36732526`),
tetapi function dan tabel terpisah dari foto Booth Media.

URL publik (tanpa kunci rahasia di klien):

https://br-raspy-boat-bi9ymbbr-wishes.compute.c-5.ap-southeast-1.aws.neon.tech/

`DATABASE_URL` disuntikkan oleh Neon, tidak masuk repositori.
PIN admin diverifikasi di server lewat `private.check_pin` (PIN yang sama dengan photobooth).

- `GET /wishes` — daftar metadata (tanpa berkas audio)
- `GET /w/:id` — berkas audio
- `POST /wishes` — unggah multipart (`file` + `nama` + `pesan` opsional)
- `POST /delete-wishes` — `{ ids, pin }` (PIN diverifikasi di server)
