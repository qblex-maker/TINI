/**
 * Faýl reýestri + papka/faýl saýlaw we dikeltme kömekçileri.
 *
 * Bir aýdymyň fiziki faýlyna üç çeşmeden baryp bolýar:
 *  - File System Access tutamajy (masaüstü, IndexedDB'de hemişelik)
 *  - <input webkitdirectory> File nesnesi (klasör saýlawy)
 *  - Telefonda <input multiple> bilen saýlanan faýllar (IndexedDB'de Blob
 *    hökmünde saklanýar — programma ýapylanda-da aýdym ýitmeýär)
 */
import { AUDIO_EXTENSIONS, extOf, hashId } from "./utils";
import { idb } from "./idb";

/** Tek dosyanın kaynağı */
export type FileSource =
  | { kind: "file"; file: File }
  | { kind: "handle"; handle: FileSystemFileHandle };

/** Taramada bulunan tek bir ses dosyası */
export interface ScannedFile {
  /** Klasör köküne göreli yol (ör. "Sanatçı/Albüm/01 - Parça.mp3") */
  path: string;
  /** Kararlı parça kimliği (klasör adı + yol hash'i) */
  trackId: string;
  displayName: string;
  source: FileSource;
}

/** trackId -> dosya kaynağı (bellek içi) */
const sources = new Map<string, FileSource>();

export function registerSource(trackId: string, source: FileSource): void {
  sources.set(trackId, source);
}

export function hasSource(trackId: string): boolean {
  return sources.has(trackId);
}

/** Parçanın okunabilir File nesnesini döndürür; çözülemezse null */
export async function resolveFile(trackId: string): Promise<File | null> {
  const src = sources.get(trackId);
  if (src) {
    try {
      if (src.kind === "file") return src.file;
      return await src.handle.getFile();
    } catch {
      return null;
    }
  }
  // Telefonda saklanan faýly (Blob) täzeden File hökmünde gurýarys.
  // Şu bolmasa täzeden açylandan soň aýdym çalynmazdy.
  try {
    const rec = await idb.getAudio(trackId);
    if (!rec) return null;
    return new File([rec.blob], rec.name, { type: rec.type || undefined });
  } catch {
    return null;
  }
}

/** Saýlanan faýllary enjamyň ýerli maglumat bazasyna ýaz (telefon üçin) */
export async function persistAudioFiles(files: ScannedFile[]): Promise<number> {
  let saved = 0;
  for (const f of files) {
    if (f.source.kind !== "file") continue;
    try {
      await idb.putAudio(f.trackId, {
        name: f.displayName,
        type: f.source.file.type,
        blob: f.source.file,
      });
      saved++;
    } catch {
      // Kwarda (quota) dolan bolsa galan faýllar diňe şu sessiýada çalar
    }
  }
  return saved;
}

/** Bir papka aýrylanda oňa degişli saklanan ses faýllaryny hem poz */
export async function deleteAudioFiles(trackIds: string[]): Promise<void> {
  await Promise.all(trackIds.map((id) => idb.deleteAudio(id).catch(() => undefined)));
}

/** Telefonda saýlanan faýllar üçin hemişelik papka ady */
export const FILE_IMPORT_FOLDER = "Telefon";

/** Klasör kimliğini klasör adından türet (yeniden taramalarla uyumlu) */
export function folderIdFromName(name: string): string {
  return hashId(`folder::${name}`);
}

/** Klasör için tutarlı parça kimliği */
export function trackIdFromPath(folderName: string, relativePath: string): string {
  return hashId(`${folderName}::${relativePath}`);
}

/** Chromium'un File System Access API'sini destekleyip desteklemediği */
export function supportsFsAccess(): boolean {
  return typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";
}

/** Bir dizin tutamacını özyinelemeli tarar, ses dosyalarını toplar */
async function walkDirectory(
  dir: FileSystemDirectoryHandle,
  rootName: string,
  prefix: string,
  out: ScannedFile[]
): Promise<void> {
  for await (const entry of dir.values()) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === "directory") {
      await walkDirectory(entry as FileSystemDirectoryHandle, rootName, rel, out);
    } else {
      const ext = extOf(entry.name);
      if ((AUDIO_EXTENSIONS as readonly string[]).includes(ext)) {
        const handle = entry as FileSystemFileHandle;
        out.push({
          path: rel,
          trackId: trackIdFromPath(rootName, rel),
          displayName: entry.name,
          source: { kind: "handle", handle },
        });
      }
    }
  }
}

export interface FolderPick {
  folderName: string;
  /** FS Access kullanıldıysa kalıcı tutamaç; yoksa undefined */
  dirHandle?: FileSystemDirectoryHandle;
  files: ScannedFile[];
}

/**
 * Kullanıcıdan klasör seçmesini ister ve ses dosyalarını listeler.
 * İptal edilirse null döner.
 */
export async function pickFolder(): Promise<FolderPick | null> {
  if (supportsFsAccess()) {
    try {
      const handle = await window.showDirectoryPicker!({ id: "tini-music", mode: "read" });
      const files: ScannedFile[] = [];
      await walkDirectory(handle, handle.name, "", files);
      return { folderName: handle.name, dirHandle: handle, files };
    } catch {
      return null; // kullanıcı vazgeçti
    }
  }
  // Geri dönüş: klasik webkitdirectory girdisi
  return pickFolderViaInput();
}

/** <input type="file" webkitdirectory> tabanlı geri dönüş seçici */
export function pickFolderViaInput(): Promise<FolderPick | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    // webkitdirectory standart dışı; TS tipinde yok
    (input as HTMLInputElement & { webkitdirectory: boolean }).webkitdirectory = true;
    input.onchange = () => {
      const list = Array.from(input.files ?? []);
      if (!list.length) return resolve(null);
      const first = list[0] as File & { webkitRelativePath?: string };
      const root = (first.webkitRelativePath ?? first.name).split("/")[0];
      const files: ScannedFile[] = [];
      for (const f of list) {
        const relPath = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
        const rel = relPath.split("/").slice(1).join("/") || f.name;
        if ((AUDIO_EXTENSIONS as readonly string[]).includes(extOf(f.name))) {
          files.push({
            path: rel,
            trackId: trackIdFromPath(root, rel),
            displayName: f.name,
            source: { kind: "file", file: f },
          });
        }
      }
      resolve({ folderName: root, files });
    };
    // Bazı tarayıcılarda iptalde change tetiklenmez; cancel olayını da dinle
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

/**
 * TELEFON ÜÇIN: bir ýa-da birnäçe ses faýlyny saýla.
 * iOS/Android brauzerlerinde `showDirectoryPicker` we köplenç
 * `webkitdirectory` işlemeýär; ýöne köp faýl saýlawy (Files/Downloads)
 * hemişe işleýär. Saýlanan faýllar IndexedDB'de saklanýar.
 */
export function pickAudioFiles(): Promise<FolderPick | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = ".mp3,.flac,.wav,.m4a,.ogg,audio/*";
    input.onchange = () => {
      const list = Array.from(input.files ?? []);
      if (!list.length) return resolve(null);
      const files: ScannedFile[] = [];
      for (const f of list) {
        if (!(AUDIO_EXTENSIONS as readonly string[]).includes(extOf(f.name))) continue;
        // Dürli papkalardan deň atly faýllar çaknyşmazlygy üçin ölçegi goşýarys
        const rel = f.name;
        files.push({
          path: rel,
          trackId: trackIdFromPath(FILE_IMPORT_FOLDER, `${rel}:${f.size}`),
          displayName: f.name,
          source: { kind: "file", file: f },
        });
      }
      resolve({ folderName: FILE_IMPORT_FOLDER, files });
    };
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

/** Kayıtlı bir klasör tutamacını IndexedDB'den geri yükler */
export async function loadStoredHandle(folderId: string) {
  try {
    return await idb.getHandle(folderId);
  } catch {
    return undefined;
  }
}

/** Saklanan tutamaçtan klasörü yeniden tara (izin önceden verildiyse) */
export async function rescanHandle(
  folderId: string,
  folderName: string,
  handle: FileSystemDirectoryHandle
): Promise<ScannedFile[]> {
  const files: ScannedFile[] = [];
  await walkDirectory(handle, folderName, "", files);
  void folderId;
  return files;
}
