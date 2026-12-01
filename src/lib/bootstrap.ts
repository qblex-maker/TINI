/**
 * Uygulama açılış hazırlığı:
 *  1) Kayıtlı müzik klasörlerini sessizce geri bağlar
 *  2) Son oturumun anlık görüntüsünü (kuyruk, şarkı, konum, ses) yükler
 *  3) Periyodik ve kapanış anında snapshot kaydını kurar
 * StrictMode'un çift effect çağrısına karşı tek-seferlik koruma içerir.
 */
import { useLibraryStore } from "../store/library";
import {
  loadSessionSnapshot,
  saveSessionSnapshot,
  usePlayerStore,
  type SessionSnapshot,
} from "../store/player";
import { restoreFolders } from "./libraryActions";

let booted = false;

export async function bootstrapApp(): Promise<void> {
  if (booted) return;
  booted = true;

  // Önce klasörler — kuyruktaki parçaların varlığı buna bağlı
  await restoreFolders();

  // Oturumu geri yükle
  const snap = loadSessionSnapshot();
  if (snap) {
    const known = new Set(useLibraryStore.getState().tracks.map((t) => t.id));
    const currentId = snap.queue[snap.queueIndex];
    const queue = snap.queue.filter((id) => known.has(id));
    let queueIndex = queue.indexOf(currentId);
    if (queueIndex < 0) queueIndex = queue.length ? 0 : -1;

    const restored: SessionSnapshot = {
      ...snap,
      queue,
      queueIndex,
      position: queueIndex >= 0 ? snap.position : 0,
    };
    usePlayerStore.getState().restoreSession(restored);
  }

  // Her 2 saniyede + sekme kapanırken snapshot yaz
  window.setInterval(saveSessionSnapshot, 2000);
  window.addEventListener("pagehide", saveSessionSnapshot);
  window.addEventListener("beforeunload", saveSessionSnapshot);
}
