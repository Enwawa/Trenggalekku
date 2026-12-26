# Trenggalekku — Web GIS Wisata & Fasilitas Publik

**"Jelajahi Wisata dan Fasilitas Publik Kabupaten Trenggalek."**

Website Geographic Information System (GIS) berbasis web untuk tugas akhir mata kuliah **Sistem Informasi Geografis (SIG)**. Aplikasi ini memetakan persebaran objek wisata, ruang terbuka hijau (RTH), dan fasilitas transportasi publik di Kabupaten Trenggalek, Provinsi Jawa Timur, Indonesia secara interaktif tanpa backend maupun database SQL.

---

## Tujuan Aplikasi

- Menyediakan peta digital interaktif persebaran destinasi wisata, ruang terbuka hijau, dan fasilitas transportasi publik Kabupaten Trenggalek.
- Membantu masyarakat dan wisatawan mencari lokasi berdasarkan nama/kecamatan serta menyaring kategori fasilitas.
- Menyajikan informasi atribut lokasi secara rapi (alamat, deskripsi, fasilitas, koordinat, dan sumber referensi).
- Menyediakan dua opsi navigasi independen: **Rute Internal (Leaflet + Geolocation + OSRM)** dan **Navigasi Eksternal (Google Maps)**.

---

## Teknologi yang Digunakan

| Komponen           | Teknologi / Library                                 | Sumber                                                  |
| ------------------ | --------------------------------------------------- | ------------------------------------------------------- |
| Struktur           | HTML5                                               | Standar Web                                             |
| Styling            | CSS3 (Responsive Grid & Flexbox)                    | Standar Web                                             |
| Logika             | JavaScript Vanilla (tanpa framework)                | Standar Web                                             |
| Library Peta       | Leaflet.js v1.9.4                                   | CDN unpkg.com                                           |
| Pemuatan GeoJSON   | **Leaflet.ajax.js v2.1.0** (`js/L.GeoJSON.AJAX.js`) | Salinan lokal dari cdnjs (`calvinmetcalf/leaflet-ajax`) |
| Format Data        | GeoJSON (`FeatureCollection`, WGS84 / EPSG:4326)    | Folder `data/`                                          |
| Basemap            | OpenStreetMap Tile Layer                            | `tile.openstreetmap.org`                                |
| Routing Internal   | OSRM Routing API (mode `driving`)                   | `router.project-osrm.org`                               |
| Lokasi Pengguna    | Browser Geolocation API                             | Web API bawaan browser                                  |
| Navigasi Eksternal | Google Maps Directions URL (tanpa API Key)          | `google.com/maps/dir/`                                  |
| Ikon & Font        | Font Awesome 6.5.2 & Google Fonts (Poppins, Inter)  | CDN                                                     |

---

## Struktur Folder

```text
explore-trenggalek/
│
├── index.html                   # Halaman informasi, statistik & pintu masuk
├── peta.html                    # Halaman peta GIS interaktif fullscreen
│
├── css/
│   └── style.css
│
├── js/
│   ├── main.js
│   ├── stats.js                 # Statistik dinamis untuk beranda (index.html)
│   ├── map.js
│   ├── search.js
│   ├── routing.js
│   └── L.GeoJSON.AJAX.js        # Plugin asli Leaflet.ajax v2.1.0
│
├── data/
│   ├── wisata.geojson           # 12 titik objek wisata terverifikasi
│   ├── rth.geojson              # 8 titik ruang terbuka hijau terverifikasi
│   └── transportasi.geojson     # 4 titik fasilitas transportasi publik terverifikasi
│
├── assets/
│   ├── images/
│   │   └── hero-trenggalek.jpg  # Ilustrasi lanskap pesisir Trenggalek (lokal)
│   └── icons/
│       └── logo.svg
│
└── README.md
```

---

## Penjelasan Data GeoJSON (24 Titik Terverifikasi)

Seluruh file GeoJSON menggunakan format `FeatureCollection` dengan urutan koordinat **`[longitude, latitude]`**. Informasi fasilitas yang belum dapat diverifikasi dari sumber publik ditandai secara jujur sebagai `"Data belum tersedia"`.

1. **`data/wisata.geojson` (12 lokasi)** — Marker **Hijau**  
   Pantai Prigi, Pantai Pasir Putih Karanggongso, Pantai Mutiara, Pantai Ngrembang, Pantai Cengkrong, Pantai Pelang, Goa Lowo, Tebing Sepikul, Pantai Blado, Pantai Ngampiran, Bukit Tunggangan (Puncak Kromodipo), dan Air Terjun Songgolangit (Jurug Songgolangit).

2. **`data/rth.geojson` (8 lokasi)** — Marker **Biru**  
   Alun-Alun Trenggalek, Wana Wisata Hutan Kota Trenggalek, Trenggalek Green Park, Trenggalek Agropark, Taman Candi Brawijaya (Taman Brawijaya), Taman Rejowinangun Trenggalek, Taman Desa Kedunglurah, dan Riverside Park Tumpuk (Gondang).

3. **`data/transportasi.geojson` (4 lokasi)** — Marker **Oranye**  
   Terminal Surodakan (Tipe A), Terminal Panggul (Tipe C), Terminal Kampak (Tipe C), dan Terminal MPU Jalan Dewi Sartika.

---

## Sumber Data Geografis

- **OpenStreetMap (Nominatim)** — Verifikasi koordinat tepat dan ID objek OSM (`way` / `node`) untuk sebagian besar lokasi (17 dari 24 titik memiliki referensi OSM Way/Node ID langsung pada atribut `sumber`).
- **Pemprov Jawa Timur & Pemkab Trenggalek / Disbudpar** — Referensi profil dan fasilitas destinasi wisata unggulan.
- **SATU DATA STATISTIK SEKTORAL KABUPATEN TRENGGALEK** — Wisata: https://satudata.trenggalekkab.go.id/bidang?q=wisata
- **SATU DATA STATISTIK SEKTORAL KABUPATEN TRENGGALEK** — Ruang Terbuka Hijau: https://satudata.trenggalekkab.go.id/dataset/336/2022/data-ruang-terbuka-hijau
- **SATU DATA STATISTIK SEKTORAL KABUPATEN TRENGGALEK** — Transportasi: https://satudata.trenggalekkab.go.id/dataset/117/2025/data-terminal-tipe-c

---

## Cara Menjalankan Website

1. Buka folder `explore-trenggalek` menggunakan **Visual Studio Code**.
2. Pastikan ekstensi **Live Server** (Ritwick Dey) sudah terpasang.
3. Klik kanan pada `index.html`, lalu pilih **Open with Live Server**.
4. Website akan terbuka melalui `http://127.0.0.1:5500/` (atau port yang aktif).

> **Catatan:** Jangan membuka `index.html` secara langsung menggunakan protokol `file://` karena browser akan memblokir permintaan AJAX (`Leaflet.ajax.js`) ke file `.geojson` lokal akibat kebijakan CORS.

---

## Panduan Penggunaan Fitur

### 1. Halaman Beranda (`index.html`) & Peta Fullscreen (`peta.html`)

- **`index.html`** berfokus pada informasi proyek, statistik dinamis dari ketiga file GeoJSON (dimuat oleh `js/stats.js`), kartu kategori (tautan cepat `peta.html?kategori=wisata`, `rth`, atau `transportasi`), penjelasan sistem, dan sumber data.
- **`peta.html`** menampilkan peta interaktif **layar penuh (`100dvh`)** menggunakan `Leaflet.js` + `Leaflet.ajax.js` (`L.geoJson.ajax`), dengan panel samping pencarian/filter/rute yang dapat disembunyikan (desktop) atau digeser sebagai drawer (mobile).
- Peta otomatis melakukan `fitBounds` ke titik lokasi yang sedang aktif.
- Gunakan tombol **+ / −** untuk zoom, **Reset Peta** untuk kembali ke tampilan keseluruhan, **Cari & Filter** untuk membuka/menyembunyikan panel samping, serta **Layer Control** di pojok kanan atas peta untuk menampilkan/menyembunyikan layer `Wisata`, `Ruang Terbuka Hijau`, dan `Transportasi Publik`.

### 2. Pencarian Lokasi & Filter Kategori

- Ketik sebagian nama tempat atau kecamatan (tidak peka huruf besar/kecil) pada kolom **Cari Lokasi**.
- Memilih hasil pencarian akan mengarahkan peta ke lokasi, memperbesar zoom, menyorot marker, dan membuka popup detail. Jika tidak cocok, pesan `"Lokasi tidak ditemukan"` ditampilkan.
- Gunakan tombol **Filter Kategori** (`Semua Lokasi`, `Wisata`, `Ruang Terbuka Hijau`, `Transportasi Publik`) untuk mengatur visibilitas layer tanpa menghapus data GeoJSON, serta **Reset Filter** untuk mengembalikannya.

### 3. Routing Internal (Leaflet + Geolocation + OSRM)

1. Klik marker lokasi dan tekan tombol **Lihat Rute**.
2. Setujui permintaan izin lokasi (Geolocation) pada browser.
3. Aplikasi mengirim permintaan ke:
   ```text
   https://router.project-osrm.org/route/v1/driving/{lon_awal},{lat_awal};{lon_tujuan},{lat_tujuan}?overview=full&geometries=geojson
   ```
4. Garis rute mengikuti geometri jaringan jalan dari OSRM (bukan garis lurus), lengkap dengan marker titik awal & tujuan, jarak (km), dan estimasi waktu perjalanan.
5. Gunakan tombol **Hapus Rute** untuk membersihkan rute dari peta.
6. Jika izin lokasi ditolak atau layanan OSRM sedang gagal/timeout, aplikasi menampilkan pesan kesalahan tanpa mengarang angka jarak/waktu.

### 4. Navigasi Google Maps

- Setiap popup memiliki tombol **Google Maps** yang membuka tab baru (`target="_blank" rel="noopener noreferrer"`) ke:
  ```text
  https://www.google.com/maps/dir/?api=1&destination={latitude},{longitude}&travelmode=driving
  ```
- Jika lokasi pengguna sudah pernah diperoleh, parameter `origin` ditambahkan otomatis. Fitur ini tetap berfungsi secara independen meskipun OSRM gagal.

---

## Keterbatasan Aplikasi

- Layanan publik `router.project-osrm.org` bersifat demo/komunitas dan dapat mengalami batas laju (_rate limit_) atau gangguan sementara; dalam kondisi tersebut pengguna dapat langsung beralih ke navigasi **Google Maps**.
- Fitur **Geolocation API** memerlukan konteks aman (`http://localhost` / `http://127.0.0.1` atau `https://`).
- Beberapa titik kecamatan (seperti Terminal Durenan dan beberapa RTH tingkat kecamatan) belum dimasukkan karena koordinat presisi bangunan belum dapat diverifikasi secara terbuka.
- Gambar hero (`assets/images/hero-trenggalek.jpg`) merupakan visual lanskap pesisir Trenggalek untuk keperluan desain tampilan antarmuka.

---

## Identitas Proyek

- **Mata Kuliah:** Sistem Informasi Geografis (SIG)
- **Jenis Proyek:** Tugas Akhir Web GIS
- **Penyusun:** `[Isi Nama Mahasiswa / NIM]`
- **Dosen Pengampu:** `[Isi Nama Dosen Pengampu]`
