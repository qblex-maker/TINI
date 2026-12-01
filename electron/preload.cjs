/**
 * Electron preload köprüsü.
 * Renderer şu an tamamen tarayıcı API'leriyle çalışır (File System Access,
 * IndexedDB, localStorage). Bu dosya, gelecekte Node tarafı özellikler
 * (ör. native klasör taraması, SQLite) eklenirse güvenli IPC köprüsü için
 * hazır bir iskelettir — şimdilik yalnızca platform bilgisini açar.
 */
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("tiniDesktop", {
  /** Renderer Electron içinde mi çalışıyor? */
  isDesktop: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
  },
});
