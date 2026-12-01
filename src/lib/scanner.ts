/**
 * Klasör tarama orkestrasyonu: ham dosya listesini metadata'sı
 * okunmuş Track kayıtlarına dönüştürür.
 * Sınırlı eşzamanlılık (4 iş parçacığı) ile çalışır; büyük klasörlerde
 * arayüzü kilitlemeden ilerleme bildirir.
 */
import type { Track } from "../types";
import { readMetadata } from "./metadata";
import { primeCover, shrinkCover } from "./covers";
import { idb } from "./idb";
import { registerSource, resolveFile, type ScannedFile } from "./files";
import { extOf } from "./utils";

export interface ScanProgress {
  done: number;
  total: number;
  currentName: string;
}

/**
 * ScannedFile listesini Track listesine çevirir.
 * `existing`: daha önce taranmış parçalar — addedAt gibi alanları korur.
 */
export async function scanFiles(
  files: ScannedFile[],
  folderId: string,
  existing: Map<string, Track>,
  onProgress?: (p: ScanProgress) => void
): Promise<Track[]> {
  const results: Track[] = new Array(files.length);
  let cursor = 0;
  let done = 0;

  const worker = async () => {
    while (cursor < files.length) {
      const index = cursor++;
      const f = files[index];
      onProgress?.({ done, total: files.length, currentName: f.displayName });

      // Dosyayı registry'ye yaz — çalma sırasında buradan çözülecek
      registerSource(f.trackId, f.source);

      const blob = await resolveFile(f.trackId);
      const prev = existing.get(f.trackId);

      let meta = {
        title: f.displayName.replace(/\.[^.]+$/, ""),
        artist: "Bilinmeyen Sanatçı",
        album: "Bilinmeyen Albüm",
        duration: 0,
        pictureBlob: null as Blob | null,
      };
      if (blob) {
        meta = await readMetadata(blob, f.displayName);
      }

      // Kapağı oturum önbelleğine al + kalıcı küçültülmüş kopyayı yaz
      let hasCover = prev?.hasCover ?? false;
      if (meta.pictureBlob) {
        const url = URL.createObjectURL(meta.pictureBlob);
        primeCover(f.trackId, url);
        hasCover = true;
        // Arka planda kalıcı depoya küçültülmüş kopyayı bırak
        void shrinkCover(meta.pictureBlob)
          .then((dataUrl) => (dataUrl ? idb.putCover(f.trackId, dataUrl) : undefined))
          .catch(() => undefined);
      }

      results[index] = {
        id: f.trackId,
        title: meta.title,
        artist: meta.artist,
        album: meta.album,
        // Önceden bilinen süreyi metadata yoksa koru
        duration: meta.duration || prev?.duration || 0,
        folderId,
        path: f.path,
        ext: extOf(f.displayName),
        hasCover,
        addedAt: prev?.addedAt ?? Date.now(),
      };
      done++;
    }
  };

  // 4 eşzamanlı okuyucu — diskte ve arayüzde dengeli hız
  await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker));
  onProgress?.({ done: files.length, total: files.length, currentName: "" });
  return results;
}
