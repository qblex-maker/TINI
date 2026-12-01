/**
 * Kapak görseli önbelleği.
 * Oturum içinde blob-URL önbelleği kullanır; oturumlar arası kalıcılık
 * IndexedDB'deki küçültülmüş dataURL ile sağlanır.
 */
import { idb } from "./idb";

/** trackId -> object URL (bu oturumdaki bellek önbelleği) */
const memory = new Map<string, string>();
/** Aynı anda aynı kapağı iki kez istememek için bekleyen istekler */
const pending = new Map<string, Promise<string | null>>();

/** Oturum belleğine kapak URL'si yaz (tarama sırasında doğrudan blob'dan) */
export function primeCover(trackId: string, url: string): void {
  memory.set(trackId, url);
}

/**
 * Parçanın kapak URL'sini döndürür; yoksa null.
 * Önce bellek, sonra IndexedDB (dataURL aynen kullanılabilir).
 */
export async function getCoverUrl(trackId: string): Promise<string | null> {
  const hit = memory.get(trackId);
  if (hit) return hit;
  const wait = pending.get(trackId);
  if (wait) return wait;

  const req = idb
    .getCover(trackId)
    .then((dataUrl) => {
      pending.delete(trackId);
      if (!dataUrl) return null;
      // dataURL'yi doğrudan kullanmak yerine önbelleğe alıyoruz
      memory.set(trackId, dataUrl);
      return dataUrl;
    })
    .catch(() => {
      pending.delete(trackId);
      return null;
    });
  pending.set(trackId, req);
  return req;
}

/** Kapak görsellerinden birini önbellekten/depodan sil */
export function evictCover(trackId: string): void {
  memory.delete(trackId);
  void idb.deleteCover(trackId).catch(() => undefined);
}

/** Gömülü kapak blob'unu 256px JPEG dataURL'e küçültür (kalıcı saklama için) */
export async function shrinkCover(blob: Blob): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    // Ortadan kare kırp
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}
