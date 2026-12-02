import { ReactNode } from 'react';

/** Ikon garis sederhana. Ukuran mengikuti line-height teks di sebelahnya (16–24px). */
type Nama =
  | 'logo'
  | 'beranda'
  | 'cari'
  | 'rekap'
  | 'log'
  | 'keluar'
  | 'kembali'
  | 'tambah'
  | 'jam'
  | 'lokasi'
  | 'orang'
  | 'mata'
  | 'mata-tutup'
  | 'balita'
  | 'ibu'
  | 'lansia'
  | 'info'
  | 'peringatan'
  | 'kunci'
  | 'centang'
  | 'kalender'
  | 'ubah'
  | 'hapus'
  | 'muat-ulang'
  | 'kiri'
  | 'kanan'
  | 'kosong'
  | 'pertama'
  | 'terakhir'
  | 'panah'
  | 'akun'
  | 'sandi'
  | 'catatan'
  | 'grafik';

const JALUR: Record<Nama, ReactNode> = {
  // Logo "Pos warga": rumah dengan hati.
  logo: (
    <>
      <path d="M3.5 11 12 3.5l8.5 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M12 17.5s-3.5-2-3.5-4.6a1.9 1.9 0 0 1 3.5-1 1.9 1.9 0 0 1 3.5 1c0 2.6-3.5 4.6-3.5 4.6z" />
    </>
  ),
  beranda: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  cari: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  rekap: <path d="M5 20V10M12 20V4M19 20v-7" />,
  log: (
    <>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  keluar: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />,
  kembali: <path d="M15 18l-6-6 6-6" />,
  kiri: <path d="M15 18l-6-6 6-6" />,
  kanan: <path d="M9 18l6-6-6-6" />,
  tambah: <path d="M12 5v14M5 12h14" />,
  jam: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  lokasi: (
    <>
      <path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  orang: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.2-3.5 4.3-5 8-5s6.8 1.5 8 5" />
    </>
  ),
  mata: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'mata-tutup': (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.7 17.7 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  balita: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="M10 9h.01M14 9h.01M10.5 11.2c.9.6 2.1.6 3 0M7 20c.8-2.6 2.7-4 5-4s4.2 1.4 5 4" />
    </>
  ),
  ibu: (
    <>
      <circle cx="12" cy="5.5" r="2.5" />
      <path d="M9 21v-5l-1-3.5C8 10 9.8 9 12 9s3.5 1.2 3.5 3c0 1.3-.7 2-1.5 2.5.9.6 1.5 1.6 1.5 2.7V21" />
    </>
  ),
  lansia: (
    <>
      <circle cx="11" cy="5" r="2.5" />
      <path d="M8 21l1.5-6.5L9 10.5c.4-1.4 1.5-2 2.6-2 1.3 0 2.1.8 2.4 2l.8 3 2.2 1M14 21l-1.6-5M18 13v8" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  peringatan: (
    <>
      <path d="M10.3 4.3L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  kunci: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  centang: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  kalender: (
    <>
      <rect x="4" y="5" width="16" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  ubah: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" />,
  hapus: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />,
  'muat-ulang': <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  kosong: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M8 12h8" />
    </>
  ),
  pertama: <path d="M17 18l-6-6 6-6M7 6v12" />,
  terakhir: <path d="M7 18l6-6-6-6M17 6v12" />,
  panah: <path d="M5 12h14M13 6l6 6-6 6" />,
  akun: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.3 3.3-5 6.5-5s5.7 1.7 6.5 5" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 15.3c1.5.8 2.6 2.4 3 4.7" />
    </>
  ),
  sandi: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14.5v2.5" />
    </>
  ),
  catatan: (
    <>
      <path d="M8 3h8l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h3" />
      <path d="M8 12h8M8 16h5" />
    </>
  ),
  grafik: <path d="M4 19h16M6 15l4-5 3 3 5-7" />,
};

export function Ikon({ nama, ukuran = 20, tebal = 2 }: { nama: Nama; ukuran?: number; tebal?: number }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={tebal}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {JALUR[nama]}
    </svg>
  );
}

/** Logo aplikasi (dipakai di header dan login). */
export function Merek({ kecil }: { kecil?: boolean }) {
  return (
    <>
      <span className="merek-logo">
        <Ikon nama="logo" ukuran={kecil ? 20 : 22} tebal={2} />
      </span>
      <span className="merek-teks">
        <strong>Posyandu Satria</strong>
        <small>Sistem Informasi</small>
      </span>
    </>
  );
}

/**
 * Latar halaman agar efek kaca (blur) terlihat. Dibuat sederhana: satu gradasi lembut di atas,
 * tanpa banyak bentuk. Halaman login memakai dua bentuk.
 */
export function LatarBentuk() {
  return (
    <div className="latar-bentuk" aria-hidden="true">
      <span />
      <span />
    </div>
  );
}
