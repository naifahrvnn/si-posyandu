/**
 * Keterangan galat untuk pengguna: kode error, asal masalah, proses yang gagal, dan saran tindakan.
 * Kode error mengikuti katalog FSD 6.1 (ditambah kode usulan, lihat USULAN_REVISI_FSD_TSD.md).
 */

export type AsalMasalah = 'Isian formulir' | 'Sesi login' | 'Hak akses' | 'Data' | 'Sistem' | 'Koneksi';

interface InfoAsal {
  asal: AsalMasalah;
  saran: string;
}

/** Kode yang dibuat di sisi aplikasi (tidak ada respons server). */
export const KODE_KONEKSI = 'ERR-SYS-02';
/** Respons server bukan JSON: backend mati atau proxy salah. */
export const KODE_SERVER_TIDAK_MENJAWAB = 'ERR-SYS-01';
/** Server tidak menjawab dalam batas waktu (usulan; dibuat di sisi aplikasi). */
export const KODE_WAKTU_HABIS = 'ERR-SYS-05';

/** Pesan untuk galat yang dibuat di sisi aplikasi (tidak ada respons JSON dari server). */
export const PESAN_APLIKASI = {
  [KODE_KONEKSI]: 'Koneksi terputus dan data belum tersimpan. Periksa jaringan Anda lalu coba lagi.',
  [KODE_SERVER_TIDAK_MENJAWAB]: 'Layanan tidak tersedia. Silakan coba lagi.',
  [KODE_WAKTU_HABIS]: 'Server terlalu lama merespons. Muat ulang halaman untuk memastikan data sudah tersimpan atau belum.',
} as const;

/** Asal masalah dan saran berdasarkan awalan kode error. */
export function asalDari(kode: string): InfoAsal {
  if (kode.startsWith('ERR-VAL'))
    return { asal: 'Isian formulir', saran: 'Perbaiki isian yang ditandai merah, lalu simpan ulang.' };
  if (kode === 'ERR-AUTH-03') return { asal: 'Hak akses', saran: 'Menu atau aksi ini hanya untuk Koordinator.' };
  if (kode.startsWith('ERR-AUTH')) return { asal: 'Sesi login', saran: 'Periksa username dan password, atau login kembali.' };
  if (kode.startsWith('ERR-DATA')) return { asal: 'Data', saran: 'Periksa kembali data yang dipilih atau muat ulang halaman.' };
  if (kode === KODE_KONEKSI) return { asal: 'Koneksi', saran: 'Periksa jaringan, lalu coba lagi. Data belum tersimpan.' };
  if (kode === KODE_WAKTU_HABIS)
    return { asal: 'Koneksi', saran: 'Tunggu sebentar, lalu muat ulang halaman sebelum mengulang penyimpanan.' };
  if (kode === 'ERR-SYS-04')
    return { asal: 'Sistem', saran: 'Coba lagi. Bila terus terjadi, laporkan waktu kejadian ke pengelola sistem.' };
  return { asal: 'Sistem', saran: 'Coba lagi beberapa saat. Bila terus terjadi, hubungi pengelola sistem.' };
}

const KELOMPOK: Record<string, string> = { balita: 'balita', ibu: 'ibu', lansia: 'lansia' };

/** Pola [method, path] -> nama proses. Path tanpa /api/v1 dan tanpa query. Dicek berurutan. */
const PROSES: [string, RegExp, (m: RegExpMatchArray) => string][] = [
  ['POST', /^\/auth\/login$/, () => 'Login'],
  ['POST', /^\/auth\/logout$/, () => 'Logout'],
  ['PUT', /^\/akun\/saya\/password$/, () => 'Mengganti password'],
  ['GET', /^\/akun\/kader-tanpa-akun$/, () => 'Memuat daftar kader tanpa akun'],
  ['GET', /^\/akun$/, () => 'Memuat daftar akun'],
  ['POST', /^\/akun$/, () => 'Menambah akun'],
  ['PATCH', /^\/akun\/[^/]+\/status$/, () => 'Mengubah status akun'],
  ['PATCH', /^\/akun\/[^/]+$/, () => 'Mengubah data akun'],
  ['GET', /^\/monitoring\//, () => 'Memuat log aktivitas'],
  ['GET', /^\/sasaran$/, () => 'Mencari data sasaran'],
  ['GET', /^\/rekap$/, () => 'Memuat rekapitulasi bulanan'],
  ['GET', /^\/dashboard$/, () => 'Memuat ringkasan beranda'],
  ['GET', /^\/faskes$/, () => 'Memuat daftar faskes'],
  ['GET', /^\/jadwal$/, () => 'Memuat jadwal kegiatan'],
  ['POST', /^\/jadwal$/, () => 'Menambah jadwal kegiatan'],
  ['PATCH', /^\/jadwal\/[^/]+$/, () => 'Mengubah jadwal kegiatan'],
  ['DELETE', /^\/jadwal\/[^/]+$/, () => 'Menghapus jadwal kegiatan'],
  ['POST', /^\/(\w+)\/[^/]+\/pemeriksaan\/[^/]+\/layanan$/, (m) => `Menyimpan layanan ${KELOMPOK[m[1]] ?? m[1]}`],
  ['POST', /^\/(\w+)\/[^/]+\/pemeriksaan\/[^/]+\/isian-pendukung$/, (m) => `Menyimpan isian pendukung ${KELOMPOK[m[1]] ?? m[1]}`],
  ['POST', /^\/(\w+)\/[^/]+\/pemeriksaan$/, (m) => `Menyimpan pemeriksaan ${KELOMPOK[m[1]] ?? m[1]}`],
  ['GET', /^\/(\w+)\/[^/]+\/riwayat$/, (m) => `Memuat riwayat ${KELOMPOK[m[1]] ?? m[1]}`],
  ['POST', /^\/(\w+)$/, (m) => `Menambah data ${KELOMPOK[m[1]] ?? m[1]}`],
  ['GET', /^\/(\w+)\/[^/]+$/, (m) => `Memuat data ${KELOMPOK[m[1]] ?? m[1]}`],
  ['PATCH', /^\/(\w+)\/[^/]+$/, (m) => `Mengubah data ${KELOMPOK[m[1]] ?? m[1]}`],
  ['DELETE', /^\/(\w+)\/[^/]+$/, (m) => `Menghapus data ${KELOMPOK[m[1]] ?? m[1]}`],
];

/** "POST", "/balita/123/pemeriksaan" -> "Menyimpan pemeriksaan balita". */
export function namaProses(method: string, path: string): string {
  const jalur = path.split('?')[0];
  for (const [m, pola, nama] of PROSES) {
    const cocok = method === m ? jalur.match(pola) : null;
    if (cocok) return nama(cocok);
  }
  return `${method} ${jalur}`;
}
