/** Sesi login disimpan di browser agar tidak perlu login ulang setiap membuka halaman. */
export interface DataSesi {
  id_sesi: string;
  kedaluwarsa_pada: string;
  pengguna: { user_id: string; nama_pengguna: string; peran: string };
}

const KUNCI = 'posyandu.sesi';

export function ambilSesi(): DataSesi | null {
  try {
    const teks = localStorage.getItem(KUNCI);
    return teks ? (JSON.parse(teks) as DataSesi) : null;
  } catch {
    return null;
  }
}

export function simpanSesi(sesi: DataSesi): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(sesi));
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}

export function hapusSesi(): void {
  try {
    localStorage.removeItem(KUNCI);
  } catch {
    /* abaikan */
  }
}

/**
 * Route guard sisi tampilan: true hanya untuk Koordinator (Super User).
 * Ini hanya untuk menyembunyikan menu/tombol; keputusan akhir tetap di backend (403 ERR-AUTH-03)
 * dan basis data (RLS), jadi mengubah localStorage lewat inspect element tidak membuka akses.
 */
export function adalahKoordinator(): boolean {
  return ambilSesi()?.pengguna.peran === 'Super User';
}

/** Pesan ERR-AUTH-03 (FSD 6.1). */
export const PESAN_TANPA_IZIN = 'Anda tidak memiliki izin untuk mengakses ini.';
