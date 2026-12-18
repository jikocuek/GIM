<p align="center"><img src="logo.svg" width="120" alt="Logo Warnet Nusantara"></p>

# Warnet Nusantara 🇮🇩

Game 3D first-person bertema **warnet (warung internet) Indonesia**, dibuat dengan [three.js](https://threejs.org) — tanpa build step, langsung jalan di browser (desktop & HP mode landscape).

Kamu penjaga warnet: layani gamer, perbaiki PC yang lag, antar Indomie / Es Teh / Kopi, terima bayaran di kasir, lalu upgrade warnetmu sampai jadi **Warnet Legendaris**.

## Fitur
- 🏪 Interior warnet 3D: meja PC, kursi plastik, kasir, dapur, kipas angin, neon, kulkas, poster & banner khas Indonesia
- 🌅 Landscape luar: langit senja, gunung, sawah, pohon kelapa, rumah kampung, jalan raya dengan motor lewat
- 🧑‍🤝‍🧑 NPC pelanggan (berjalan, duduk, mengetik, memesan, antre, marah kalau dicuekin) dengan penampilan acak (hijab, peci, dll.)
- 🎮 Loop game lengkap: hari demi hari, rating bintang, pesanan, PC lag, antrean kasir, biaya listrik & sewa
- 🛒 Toko upgrade: tambah PC, kipas/AC, internet fiber, neon & dekorasi
- 💾 Simpan otomatis (localStorage) + Lanjutkan / Game Baru
- 🎵 Musik bergaya gamelan & efek suara (WebAudio, tanpa file audio)
- 📱 Kontrol sentuh (joystick + look + tombol aksi), layar penuh, kunci landscape
- 🎨 UI modern ala glassmorphism: menu, jeda, pengaturan, toko, ringkasan harian

## Kontrol
| Aksi | Desktop | HP |
|---|---|---|
| Jalan | `W A S D` | joystick kiri |
| Lihat | Mouse | geser layar kanan |
| Lari | `Shift` | dorong joystick penuh |
| Aksi | `E` / klik | tombol ✋ |
| Toko / Jeda | `U` / `P` | tombol 🛒 / ⏸ |

## Menjalankan
Game memakai ES module, jadi buka lewat server lokal (bukan klik dua kali `index.html`):

```bash
python3 -m http.server 8080   # lalu buka http://localhost:8080
```

## Deploy ke GitHub Pages
1. Buat repo baru di GitHub dan push seluruh isi folder ini ke branch `main`.
2. **Wajib:** buka **Settings → Pages → Build and deployment → Source: GitHub Actions** (aktifkan Pages dulu).
3. Jalankan ulang workflow (tab **Actions → Run workflow**) atau push lagi. Link game muncul di job *deploy*.

> Error `Get Pages site failed ... Not Found` artinya langkah 2 belum dilakukan.

```bash
git init && git add . && git commit -m "Warnet Nusantara"
git branch -M main
git remote add origin https://github.com/USERNAME/warnet-nusantara.git
git push -u origin main
```

## Struktur
```
index.html   UI (HUD, menu, toko) + CSS
src/main.js  seluruh logika game & dunia 3D
logo.svg     logo game
.github/workflows/pages.yml   CI + deploy
```

Butuh internet saat pertama dibuka (three.js dimuat dari CDN jsDelivr, font dari Google Fonts).

## Lisensi
MIT

## Android (APK native)
Folder `android/` berisi aplikasi Android native (Java + WebView, `WebViewAssetLoader`) yang membungkus game ini: landscape penuh, layar menyala, tombol Back = jeda.

**Build lewat GitHub Actions (paling mudah):** push ke `main` → tab **Actions → Build APK Android** → unduh artifact `warnet-nusantara-apk`. Workflow otomatis membundel three.js sehingga game jalan offline.

**Build lokal** (JDK 17 + Android SDK + Gradle 8.9+):
```bash
cd android
# opsional offline: salin three.module.js & three.core.js (three@0.187.0) ke android/vendor/ dan ubah importmap di index.html ke ./vendor/three.module.js
gradle assembleRelease
# hasil: android/app/build/outputs/apk/release/app-release.apk
```
