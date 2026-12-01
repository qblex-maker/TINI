/**
 * Kitaphana iş akışlary: papka goşmak, täzeden birikmek, ýuwaş dikeltmek.
 * Bu funksiýalar brauzer API'lerini mağazalar bilen baglanyşdyrýar.
 * Ähli habarlamaçyklar (toast) saýlanan dilde — `tx` arkaly.
 */
import { useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import {
  deleteAudioFiles,
  FILE_IMPORT_FOLDER,
  folderIdFromName,
  loadStoredHandle,
  persistAudioFiles,
  pickAudioFiles,
  pickFolder,
  rescanHandle,
} from "./files";
import { idb } from "./idb";
import { scanFiles, type ScanProgress } from "./scanner";
import { tx } from "./i18n";
import type { Track } from "../types";

/** Bar bolan aýdymlary id→Track karty hökmünde berýär (täzeleme alymlaryny goramak üçin) */
function existingMap(): Map<string, Track> {
  return new Map(useLibraryStore.getState().tracks.map((x) => [x.id, x]));
}

/** Öňe gidiş ýagdaýyny mağazada ýansytmak */
function reportProgress(p: ScanProgress): void {
  useLibraryStore.getState().setScanProgress({ done: p.done, total: p.total, name: p.currentName });
}

/** “Papka goş” akymy: saýla → gözden geçir → kitaphana ýaz */
export async function addFolderFlow(): Promise<void> {
  const pick = await pickFolder();
  if (!pick) return;

  if (!pick.files.length) {
    useUiStore.getState().toast(tx("t.noFiles"), "error");
    return;
  }

  const folderId = folderIdFromName(pick.folderName);
  // FS Access tutamacyny hemişe sakla (indiki açylyşlar üçin)
  if (pick.dirHandle) {
    await idb.putHandle(folderId, pick.dirHandle).catch(() => undefined);
  }

  useLibraryStore.getState().setScanProgress({ done: 0, total: pick.files.length, name: pick.folderName });
  const tracks = await scanFiles(pick.files, folderId, existingMap(), reportProgress);
  useLibraryStore.getState().upsertScan(pick.folderName, tracks);
  useLibraryStore.getState().setScanProgress(null);
  useUiStore.getState().toast(tx("t.added", { name: pick.folderName, count: tracks.length }));
  useUiStore.getState().navigate({ kind: "library", tab: "songs" });
}

/**
 * TELEFON ÜÇIN: birnäçe ses faýlyny saýla → metadata oka → enjamda sakla.
 * Öň saýlanan faýllar pozulmaýar (birläşdirilýär), şol bir faýl gaýtadan
 * saýlansa diňe metadata täzelenýär — köpeltme ýok.
 */
export async function addFilesFlow(): Promise<void> {
  const pick = await pickAudioFiles();
  if (!pick) return;

  if (!pick.files.length) {
    useUiStore.getState().toast(tx("t.noFiles"), "error");
    return;
  }

  const folderId = folderIdFromName(FILE_IMPORT_FOLDER);
  const state = useLibraryStore.getState();
  const existing = state.tracks.filter((x) => x.folderId === folderId);

  useLibraryStore.getState().setScanProgress({
    done: 0,
    total: pick.files.length,
    name: FILE_IMPORT_FOLDER,
  });
  const scanned = await scanFiles(pick.files, folderId, existingMap(), reportProgress);

  // Bar bolanlar bilen birleşdir (papkany çalyşmak däl)
  const newIds = new Set(scanned.map((x) => x.id));
  const combined = [...existing.filter((x) => !newIds.has(x.id)), ...scanned];
  useLibraryStore.getState().upsertScan(FILE_IMPORT_FOLDER, combined);
  useLibraryStore.getState().setScanProgress(null);

  // Faýl mazmunyny hemişelik ýaz — ýapylanda-da çalynar
  const saved = await persistAudioFiles(pick.files);
  if (saved < pick.files.length) {
    useUiStore.getState().toast(tx("m.storageWarn"), "error");
  } else {
    useUiStore.getState().toast(tx("m.imported", { count: scanned.length }));
  }
  useUiStore.getState().navigate({ kind: "library", tab: "songs" });
}

/** Papkany aýyr we oňa degişli saklanan ses faýllaryny arassala */
export function removeFolderFlow(folderId: string): void {
  const ids = useLibraryStore
    .getState()
    .tracks.filter((x) => x.folderId === folderId)
    .map((x) => x.id);
  useLibraryStore.getState().removeFolder(folderId);
  void deleteAudioFiles(ids);
}

/**
 * Täzeden birikmek: saklanan tutamaça rugsat sorag berilýär we papka
 * täzeden gözden geçirilýär. Rugsat eýýäm bar bolsa (täzelene basmak) göni skanirleýär.
 */
export async function reconnectFolderFlow(folderId: string): Promise<void> {
  const lib = useLibraryStore.getState();
  const folder = lib.folders.find((f) => f.id === folderId);
  const handle = await loadStoredHandle(folderId);

  if (!folder || !handle) {
    lib.setFolderStatus(folderId, "missing");
    useUiStore.getState().toast(tx("t.handleMissing"), "error");
    return;
  }

  try {
    const perm = await handle.requestPermission?.({ mode: "read" });
    if (perm !== "granted") {
      useUiStore.getState().toast(tx("t.noPerm"), "error");
      return;
    }
  } catch {
    useUiStore.getState().toast(tx("t.noPerm"), "error");
    return;
  }

  lib.setScanProgress({ done: 0, total: 0, name: folder.name });
  const files = await rescanHandle(folderId, folder.name, handle);
  const tracks = await scanFiles(files, folderId, existingMap(), reportProgress);
  useLibraryStore.getState().upsertScan(folder.name, tracks);
  useLibraryStore.getState().setScanProgress(null);
  useUiStore.getState().toast(tx("t.updated", { name: folder.name, count: tracks.length }));
}

/**
 * Açylyşda ýuwaş dikeltme:
 * Rugsady bar papkalar ulanyja rahat bermeden täzeden gözden geçirilýär;
 * rugsat gerek bolanlar çep panelde “täzeden birikdir” hökmünde bellenýär.
 */
export async function restoreFolders(): Promise<void> {
  const folders = useLibraryStore.getState().folders;
  for (const folder of folders) {
    // Telefondan saýlanan faýllar IndexedDB'de (tutamaç däl) — taýýar hasapla
    if (folder.name === FILE_IMPORT_FOLDER) {
      useLibraryStore.getState().setFolderStatus(folder.id, "ready");
      continue;
    }
    const handle = await loadStoredHandle(folder.id);
    if (!handle) {
      useLibraryStore.getState().setFolderStatus(folder.id, "missing");
      continue;
    }
    try {
      const perm = await handle.queryPermission?.({ mode: "read" });
      if (perm === "granted") {
        const files = await rescanHandle(folder.id, folder.name, handle);
        const tracks = await scanFiles(files, folder.id, existingMap());
        useLibraryStore.getState().upsertScan(folder.name, tracks);
      } else {
        useLibraryStore.getState().setFolderStatus(folder.id, "needs-permission");
      }
    } catch {
      useLibraryStore.getState().setFolderStatus(folder.id, "needs-permission");
    }
  }
}
