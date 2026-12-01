# TINI — Telefon görnüşi we ýeke-täk `index.html`

## ⚠️ Haýsy faýl?

| Faýl | Näme |
| --- | --- |
| **`dist/index.html`** | ⭐ **ÖNÜM — ýeke-täk, özbaşdak işleýän faýl.** Göçür / ýükle / aç. Başga hiç zat gerek däl. |
| `index.html` (kök) | Çeşme girişi — `npm run dev` we `npm run build` onu göçüriň; sahypa tapgyryna gerek bolýan html. |
| `src/`, `electron/`, `assets/`, `*.json`, `README*` | Diňe **çeşme kody we gurluş gurallary**. Esasy önüm üçin gerek däl. |

**Synag edildi:** `dist/index.html` ýeke özi boş bir papkadayar goýlup HTTP bilen berildi →
diňe bir `GET /` soragy boldy, başga faýl islenmedi. HTML-däki ähli
`src`/`href`/CSS `url()` salgylanmalary `data:` URI (JS, CSS, şrift, nyşanlar,
manifest — hemmesi içinde).

`src/` papkasynyň durmagy sebäpli "faýllar bar" ýaly görünýär, ýöne olar
diňe kody üýtgetmek üçin. Taýýar önüm **bir** faýldyr.

## Tek faýlyň içinde näme bar

- React programmasy (inline JS)
- Tailwind stilleri + Inter şriftleri (inline CSS / base64 woff2)
- SVG favicon + 192/512 PNG nyşanlar (base64)
- Web app manifest (inline `data:` URI)

**Hiç hili daşarky faýl, CDN ýa-da tor soragy ýok.** InfinityFree — `htdocs/index.html`
w hökmünde ýükläň, ýa-da faýly göni brauzerde açyň.

> Ýeke faýl bolany üçin aýry service worker skripti ýok. Android Chrome
> awtomatiki "Programma gur" teklip etmez, ýöne menýudan **"Baş ekrana goş"**
> bilen doly ekran açylýar. iOS-da `apple-mobile-web-app-capable` şol bir netijäni berýär.

## Geliştirme / täzeden gurmak

```bash
npm install
npm run dev        # http://localhost:5173  (HMR, çeşme koddan)
npm run build      # → dist/index.html (ýeke faýl önüm)
```

**Çeşme kody üýtgedeniňizden soň: `npm run build`.** Kök `index.html`
çeşme girişi bolup işleýär — ýokary derejeli sahypanyň tapgyrlygy, ol
`/src/main.tsx` ýükleýär. Önüm bolsa **`dist/index.html`**.

Tek faýlyň yzarlanan çykyşyny bögütlemek üçin:

```bash
cp dist/index.html /weline/ebedi-ýeriňiz/index.html
```

## Telefon görnüşindäki aýratynlyklar

| Aýratynlyk | Telefon |
| --- | --- |
| Düzüliş | Üst zolak + içerik + mini-pleýer + 4 aşaky sekme |
| Menü | Çepden süýşüp gelýän çekmeje (sanawlar, papkalar, halanlar) |
| Oýnadyjy | Mini-pleýere basyň → doly ekran "Häzir çalýar" |
| Nobat | Aşakdan çykýan sahypa; süýşürip tertiplemek bar |
| Setirler | Bir setirli uly kartlar, 44px duwmeler, hemişe görünýän ♥ we ⋮ |
| Howpsuz sebit | iPhone çentigi üçin `env(safe-area-inset-*)` |
| Mediýa düwmeleri | Media Session → ekran gulpundaky / nauşnikdäki dolandyryşlar + ilerleme zolagy |

## Dil we tema

Sazlamalar sahypasy: dili **Türkmençe** (ýagty/garaňky tema) saýlap bilersiňiz.
Masaüstü görnüşinde maglumat ýerleri "kompýuteriňizde"; telefon görnüşinde
"enjamda" diýlip görkezýär (`{deviceInside}` — dil we görnüşe görä üýtgeýär).

Aýdym goşmak üçin ekran görkezmesi:
☰ menýu → **"Faýl saýla"** → Faýllar/Ýüklämeler papkasyndan birnäçe
mp3/flac/wav/m4a/ogg saýlaň. TINI metadata + gapaklary okaýar we faýllaryň
**özüni IndexedDB'de** saklaýar → programma ýapylanda-da aýdymlar galýar,
rugsat sorag berilmeýär, hiç zat internete gitmeýär.

> Uly FLAC kolleksiýalary brauzer kwotasyny dolduryp biler; şonda duýduryş
> çykýar we şol faýllar diňe şu sessiýada çalýar.
