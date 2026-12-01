/**
 * Uygulama genelinde kullanılan temel tipler.
 * Tüm veri modeli yerel (çevrimdışı) saklamaya göre tasarlandı —
 * hiçbir alan uzak bir sunucuya ihtiyaç duymaz.
 */

/** Tek bir müzik parçasının metadata kaydı */
export interface Track {
  /** Klasör adı + göreli yoldan türetilen kararlı kimlik (kalıcı) */
  id: string;
  /** Metadata'dan okunan başlık; yoksa dosya adı */
  title: string;
  artist: string;
  album: string;
  /** Saniye cinsinden süre; metadata'da yoksa 0 (ilk çalmada güncellenir) */
  duration: number;
  /** Ait olduğu klasörün kimliği */
  folderId: string;
  /** Klasör köküne göreli dosya yolu */
  path: string;
  /** Dosya uzantısı (mp3, flac, wav, m4a, ogg) */
  ext: string;
  /** Gömülü kapak görseli bulundu mu (görsel IndexedDB'de tutulur) */
  hasCover: boolean;
  /** Kütüphaneye eklenme zamanı (ms) */
  addedAt: number;
}

/** Kullanıcının eklediği müzik klasörü */
export interface MusicFolder {
  id: string;
  /** Görünen klasör adı */
  name: string;
  trackCount: number;
  addedAt: number;
}

/** Kullanıcı tanımlı çalma listesi */
export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

/** Tekrar modu: kapalı / tümü / tek şarkı */
export type RepeatMode = "off" | "all" | "one";

/** Esasy görnüş ugry */
export type View =
  | { kind: "home" }
  | { kind: "library"; tab?: LibraryTab }
  | { kind: "search" }
  | { kind: "settings" }
  | { kind: "playlist"; playlistId: string }
  | { kind: "favorites" }
  | { kind: "album"; albumKey: string }
  | { kind: "artist"; artistName: string };

export type LibraryTab = "songs" | "albums" | "artists";

/** Çalma bağlamı: kuyruk hangi listeden üretildi */
export interface PlayContext {
  kind: "all" | "playlist" | "album" | "artist" | "favorites" | "queue";
  id?: string;
}

/** Basit bildirim (toast) */
export interface Toast {
  id: number;
  message: string;
  tone: "info" | "error";
}

/** Bir albümün türetilmiş görünümü */
export interface AlbumGroup {
  key: string;
  name: string;
  artist: string;
  coverTrackId?: string;
  trackIds: string[];
  yearlessDuration: number;
}
