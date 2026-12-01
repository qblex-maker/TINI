/**
 * TINI — Electron ana süreci (CommonJS).
 *
 * Bu dosya yalnızca masaüstü paketleme içindir; tarayıcı geliştirmesinde
 * (vite dev) kullanılmaz. Kurulum adımları için README-ELECTRON.md'ye bakın.
 *
 * Notlar:
 *  - Media Session API renderer'da kuruludur; Windows medya tuşları (SMTC)
 *    ek yapılandırma gerektirmeden çalışır.
 *  - Tüm kullanıcı verisi renderer'ın localStorage/IndexedDB'sine yazılır
 *    (Electron'da %APPDATA%/TINI altında kalıcıdır). Hiçbir ağ erişimi yok.
 */
const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");

// Tek örnek: ikinci kez açılırsa ilk pencereyi öne getir
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1240,
    height: 800,
    minWidth: 940,
    minHeight: 560,
    backgroundColor: "#09090c",
    title: "TINI",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Dosya: URL'leri ve blob ses oynatma için yerel kaynaklar
      webSecurity: true,
    },
  });

  // Hazır olunca göster (beyaz flaş olmaz)
  win.once("ready-to-show", () => win.show());

  if (process.env.VITE_DEV_SERVER_URL) {
    // Geliştirme: vite sunucusundan yükle
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    // Üretim: derlenen tek dosyalık paketi yükle
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  win.on("closed", () => {
    win = null;
  });
}

app.whenReady().then(() => {
  // Menü çubuğunu tamamen kaldır (minimal görünüm)
  Menu.setApplicationMenu(null);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
