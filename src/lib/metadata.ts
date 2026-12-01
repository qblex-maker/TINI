/**
 * Ses dosyası metadata okuma katmanı.
 * music-metadata-browser; mp3 (ID3v1/v2), flac (Vorbis comment),
 * ogg, m4a (iTunes atomları) ve wav etiketlerinin tamamını destekler.
 * Tüm okuma işlemi dosyanın yerel blob'u üzerinde yapılır — ağa çıkmaz.
 */
import { parseBlob } from "music-metadata-browser";

/** Bir dosyadan çıkarılan normalize metadata */
export interface ParsedMetadata {
  title: string;
  artist: string;
  album: string;
  duration: number;
  /** Gömülü kapak görseli blob'u (varsa) */
  pictureBlob: Blob | null;
}

/** Dosya adını okunabilir başlığa çevirir ("01 - Geceler.mp3" -> "Geceler") */
function titleFromFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  // "01 -", "01." gibi sıra numarası öneklerini at
  return base.replace(/^\s*\d{1,3}\s*[-._)]\s*/, "").trim() || base;
}

/**
 * Blob/File üzerinden metadata okur.
 * Etiket okunamazsa dosya adına geri düşer; asla hata fırlatmaz.
 */
export async function readMetadata(file: Blob, fileName: string): Promise<ParsedMetadata> {
  const fallback: ParsedMetadata = {
    title: titleFromFilename(fileName),
    artist: "Bilinmeyen Sanatçı",
    album: "Bilinmeyen Albüm",
    duration: 0,
    pictureBlob: null,
  };

  try {
    const meta = await parseBlob(file, { duration: true, skipCovers: false });
    const picture = meta.common.picture?.[0] ?? null;

    let pictureBlob: Blob | null = null;
    if (picture) {
      try {
        // Uint8Array -> Blob (TS'in BlobPart tiplemesi için güvenli dönüşüm)
        const bytes = new Uint8Array(picture.data.length);
        bytes.set(picture.data);
        pictureBlob = new Blob([bytes.buffer], { type: picture.format || "image/jpeg" });
      } catch {
        pictureBlob = null;
      }
    }

    return {
      title: meta.common.title?.trim() || fallback.title,
      artist: meta.common.artist?.trim() || meta.common.artists?.[0]?.trim() || fallback.artist,
      album: meta.common.album?.trim() || fallback.album,
      duration:
        typeof meta.format.duration === "number" && Number.isFinite(meta.format.duration)
          ? meta.format.duration
          : 0,
      pictureBlob,
    };
  } catch {
    // Bozuk/etiketsiz dosya — dosya adı ile devam et
    return fallback;
  }
}
