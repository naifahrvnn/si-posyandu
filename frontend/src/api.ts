import {
  asalDari,
  AsalMasalah,
  KODE_KONEKSI,
  KODE_SERVER_TIDAK_MENJAWAB,
  KODE_WAKTU_HABIS,
  namaProses,
  PESAN_APLIKASI,
} from './galat';
import { ambilSesi, hapusSesi } from './sesi';

/** Satu error dari backend: { code, field, message } (envelope AC-03). */
export interface ErrorApi {
  code: string;
  field: string | null;
  message: string;
}

/** Kesalahan dari API: daftar error per isian, kode, asal masalah, dan proses yang gagal. */
export class GagalApi extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: ErrorApi[],
    /** Nama proses yang gagal, mis. "Menyimpan pemeriksaan balita". */
    readonly proses: string,
    private readonly kodeCadangan: string,
  ) {
    super(message);
  }

  /** Kode error pertama dari server, atau kode yang ditentukan aplikasi (koneksi / server tidak menjawab). */
  get kode(): string {
    return this.errors[0]?.code ?? this.kodeCadangan;
  }

  get asal(): AsalMasalah {
    return asalDari(this.kode).asal;
  }

  get saran(): string {
    return asalDari(this.kode).saran;
  }

  /** Pesan per isian; kunci = nama isian terakhir (mis. "layanan.0.tanggal_layanan" -> "tanggal_layanan"). */
  get perIsian(): Record<string, string> {
    const hasil: Record<string, string> = {};
    for (const e of this.errors) {
      if (!e.field) continue;
      hasil[e.field] = e.message;
      hasil[e.field.split('.').pop() as string] = e.message;
    }
    return hasil;
  }
}

/** Batas waktu menunggu jawaban server; lebih dari ini permintaan dibatalkan (ERR-SYS-05). */
const WAKTU_TUNGGU_MS = 20_000;
/** Kosong = pakai rewrite /api di vercel.json (produksi) atau proxy Vite (lokal). */
const API_BASE = import.meta.env.VITE_API_URL ?? '';
export interface Respon<T> {
  data: T;
  message: string;
}

/** Semua permintaan ke backend lewat fungsi ini. Header x-id-sesi ditambahkan otomatis. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<Respon<T>> {
  const sesi = ambilSesi();
  const proses = namaProses(method, path);
  const galatAplikasi = (status: number, kode: keyof typeof PESAN_APLIKASI) =>
    new GagalApi(status, PESAN_APLIKASI[kode], [], proses, kode);

  // Permintaan dibatalkan bila server tidak menjawab dalam WAKTU_TUNGGU_MS (layar tidak diam selamanya)
  const pembatal = new AbortController();
  const pewaktu = setTimeout(() => pembatal.abort(), WAKTU_TUNGGU_MS);

  let res: Response;
  let json: { status: string; data: T; message: string; errors: ErrorApi[] | null };
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sesi ? { 'x-id-sesi': sesi.id_sesi } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: pembatal.signal,
    });
    try {
      json = await res.json();
    } catch {
      // Bukan JSON: backend mati di balik proxy Vite/ngrok, atau halaman error HTML
      throw galatAplikasi(res.status, KODE_SERVER_TIDAK_MENJAWAB);
    }
  } catch (err) {
    if (err instanceof GagalApi) throw err;
    throw galatAplikasi(0, pembatal.signal.aborted ? KODE_WAKTU_HABIS : KODE_KONEKSI);
  } finally {
    clearTimeout(pewaktu);
  }

  if (json.status !== 'success') {
    // ERR-AUTH-01: sesi berakhir -> kembali ke halaman login (SCR-01)
    if (res.status === 401 && path !== '/auth/login') {
      hapusSesi();
      window.location.assign('/login?berakhir=1');
    }
    throw new GagalApi(res.status, json.message, json.errors ?? [], proses, KODE_SERVER_TIDAK_MENJAWAB);
  }
  return { data: json.data, message: json.message };
}

export function hariIni(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

export const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** 'YYYY-MM-DD...' -> '22 Nov 2026'. Nilai bukan teks (kosong) menjadi '-'. */
export function formatTanggal(t: unknown): string {
  if (typeof t !== 'string' || !t) return '-';
  const [y, m, d] = t.slice(0, 10).split('-');
  return `${Number(d)} ${NAMA_BULAN[Number(m) - 1].slice(0, 3)} ${y}`;
}

/** "2026-11-22" -> "Minggu, 22 November 2026" */
export function formatTanggalPanjang(t: unknown): string {
  if (typeof t !== 'string' || !t) return '-';
  const [y, m, d] = t.slice(0, 10).split('-').map(Number);
  const hari = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${NAMA_HARI[hari]}, ${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

/** "2026-12-10" -> { tgl: "10", bln: "Des", hari: "Kamis" } untuk blok tanggal jadwal. */
export function bagianTanggal(t: string): { tgl: string; bln: string; hari: string } {
  const [y, m, d] = t.slice(0, 10).split('-').map(Number);
  const hari = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { tgl: String(d).padStart(2, '0'), bln: NAMA_BULAN[m - 1].slice(0, 3), hari: NAMA_HARI[hari] };
}

/**
 * Umur yang mudah dibaca. Balita dikirim backend dalam bulan; di atas 12 bulan ditampilkan
 * "3 thn 6 bln" agar kader tidak perlu menghitung.
 */
export function formatUmur(umur: unknown, satuan: unknown): string {
  if (typeof umur !== 'number') return '-';
  if (satuan !== 'bulan') return `${umur} tahun`;
  if (umur < 12) return `${umur} bulan`;
  const th = Math.floor(umur / 12);
  const bl = umur % 12;
  return bl === 0 ? `${th} tahun` : `${th} thn ${bl} bln`;
}

/** Angka desimal gaya Indonesia: 12.5 -> "12,5". Kosong menjadi '-'. */
export function angka(v: unknown): string {
  if (v === null || v === undefined || v === '') return '-';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

/** Salam sesuai jam di Jakarta. */
export function salam(): string {
  const jam = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }).format(new Date()),
  );
  if (jam < 11) return 'Selamat pagi';
  if (jam < 15) return 'Selamat siang';
  if (jam < 18) return 'Selamat sore';
  return 'Selamat malam';
}
