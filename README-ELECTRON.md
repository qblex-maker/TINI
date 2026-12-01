# TINI — Çevrimdışı Müzik Çalar (Windows)

Tamamen çevrimdışı, minimalist müzik çalar. Spotify tarzı üç bölmeli arayüz;
müzikler **yalnızca bilgisayarınızdaki klasörlerden** gelir. Hiçbir veri
internete gönderilmez — kütüphane, kapaklar, çalma listeleri ve oturum durumu
cihazda (localStorage + IndexedDB) saklanır.

> **ÖNEMLİ:** Esas önüm **`dist/index.html`** — içinde her şeyi barındıran tek dosyalık
> derlemedir (kopyala / yükle / aç — başka dosya gerekmez). Kök `index.html` ise
> geliştirme kaynağıdır (`/src/main.tsx` yükler); `npm run build` bunu tek dosyaya
> derler. Ayrıntılar: `README-PHONE.md`.

## Mimari

```
electron/            Electron ana süreci + preload + builder yapılandırması
src/
  audio/             HTMLAudioElement motoru + Media Session (medya tuşları)
  components/        Sidebar, TopBar, PlayerBar, TrackList, QueuePanel ...
  hooks/             Klavye kısayolları
  lib/               idb (IndexedDB), tarayıcı, metadata okuyucu, kapak önbelleği
  store/             zustand mağazaları: library / player / ui
  views/             Ana Sayfa, Kitaplık, Arama, Çalma Listesi, Albüm/Sanatçı
```

## Tarayıcıda geliştirme (en hızlısı)

```bash
npm install
npm run dev        # http://localhost:5173
```

> Klasörlerin yeniden açılışta otomatik bağlanması (File System Access API)
> Chromium tabanlı tarayıcılarda (Chrome/Edge) çalışır. Beklenen davranış budur;
> Electron da Chromium kullandığı için masaüstünde aynı akış geçerlidir.

## Windows .exe üretimi (Electron)

Bir kerelik kurulum:

```bash
npm install -D electron electron-builder concurrently wait-on cross-env
```

`package.json` içine şu alanları ekleyin (mevcut "scripts" bölümüyle birleştirin):

```jsonc
{
  "main": "electron/main.cjs",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "cross-env VITE_DEV_SERVER_URL=http://localhost:5173 concurrently -k \"vite\" \"wait-on tcp:5173 && electron .\"",
    "electron:build": "vite build && electron-builder --win",
    "dist:win": "vite build && electron-builder --win nsis portable"
  }
}
```

### Komutlar

| Komut                  | Ne yapar                                                        |
| ---------------------- | --------------------------------------------------------------- |
| `npm run electron:dev` | Vite + Electron'u birlikte, canlı yenilemeyle geliştirme        |
| `npm run dist:win`     | `release/` altında NSIS kurulum sihirbazı + taşınabilir `.exe`  |

### Medya tuşları hakkında

Klavyedeki ▶/⏸/⏭ tuşları, uygulamanın kurduğu **Media Session API** sayesinde
Windows'ta (SMTC üzerinden) otomatik çalışır — ek kod gerekmez.

## Kalıcılık modeli

| Veri                          | Nerede                                   |
| ----------------------------- | ---------------------------------------- |
| Kütüphane, listeler, favoriler| `localStorage` (`tini.library.v1`)       |
| Oturum (kuyruk, konum, ses)   | `localStorage` (`tini.session.v1`, 2sn'de bir) |
| Klasör erişim tutamaçları     | IndexedDB (`handles`)                    |
| Kapak görselleri (256px)      | IndexedDB (`covers`)                     |

## Uygulama simgesi

`assets/favicon.svg` dalga logosunun kaynağıdır; `index.html` içine base64 olarak gömülüdür
(vite: tek dosyalık derleme için tarayıcı sekmesi simgesi). Windows `.exe`
simgesini değiştirmek isterseniz bu SVG'yi 256×256 `.ico` dosyasına çevirip
`electron-builder.yml` içine `win.icon: build/icon.ico` satırını ekleyin.

## Klavye kısayolları

| Tuş              | İşlev                    |
| ---------------- | ------------------------ |
| Boşluk           | Oynat / Duraklat         |
| ← / →            | 5 sn geri / ileri        |
| ↑ / ↓            | Ses aç / kıs             |
| M                | Sessize al / çıkar       |
| Ctrl + ← / →     | Önceki / sonraki parça   |
| /                | Aramaya odaklan          |
