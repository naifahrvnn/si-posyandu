import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { adalahKoordinator, ambilSesi, hapusSesi } from '../sesi';
import { Ikon, LatarBentuk, Merek } from './Ikon';

/** Nama peran di layar: hanya Koordinator (Super User) dan Kader (User) yang bisa login. */
const NAMA_PERAN: Record<string, string> = { 'Super User': 'Koordinator', 'User (Kader)': 'Kader' };

function inisial(nama: string): string {
  const kata = nama
    .replace(/^(Ibu|Bapak|Bu|Pak)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  return (
    kata
      .slice(0, 2)
      .map((k) => k[0])
      .join('') || '?'
  ).toUpperCase();
}

interface Props {
  /** Judul halaman (h1). Kosongkan bila halaman punya judul sendiri (mis. hero beranda). */
  judul?: string;
  /** Label kecil di atas judul (mis. "Pemeriksaan balita" saat judulnya nama sasaran). */
  overline?: string;
  /** Teks pendek di bawah judul. */
  sub?: ReactNode;
  /** Chip di bawah judul (mis. kelompok sasaran, umur). */
  chip?: ReactNode;
  /** Tombol di kanan judul. */
  aksi?: ReactNode;
  /** Halaman sempit: judul dan isi diletakkan di tengah (mis. Ganti Password). */
  sempit?: boolean;
  /** Tombol kembali: tujuan dan label. */
  kembali?: { ke: string; label: string };
  children: ReactNode;
}

type NamaIkon = 'beranda' | 'cari' | 'rekap' | 'akun' | 'log';

/**
 * Kerangka halaman setelah login (FSD-2.2): header kaca dengan menu pil, menu akun di avatar
 * (Ganti Password), tombol Keluar, dan menu bawah berkaca di HP.
 */
export function Layout({ judul, overline, sub, chip, aksi, kembali, sempit, children }: Props) {
  const sesi = ambilSesi();
  const navigasi = useNavigate();
  const koordinator = adalahKoordinator();
  const nama = sesi?.pengguna.nama_pengguna ?? '';
  const peran = NAMA_PERAN[sesi?.pengguna.peran ?? ''] ?? sesi?.pengguna.peran ?? '';

  async function keluar() {
    try {
      await api('POST', '/auth/logout');
    } catch {
      /* EF-3: sesi sisi aplikasi tetap dibersihkan */
    }
    hapusSesi();
    navigasi('/login');
  }

  // Kelola Akun dan Log Aktivitas hanya untuk Koordinator (BR-05); backend tetap menolak Kader (403).
  const menu: { ke: string; label: string; pendek?: string; ikon: NamaIkon }[] = [
    { ke: '/beranda', label: 'Beranda', ikon: 'beranda' },
    { ke: '/cari', label: 'Cari Sasaran', pendek: 'Cari', ikon: 'cari' },
    { ke: '/rekap', label: 'Rekapitulasi', pendek: 'Rekap', ikon: 'rekap' },
    ...(koordinator
      ? [
          { ke: '/admin/akun', label: 'Kelola Akun', pendek: 'Akun', ikon: 'akun' as const },
          { ke: '/admin/log', label: 'Log Aktivitas', pendek: 'Log', ikon: 'log' as const },
        ]
      : []),
  ];

  return (
    <div className="halaman">
      <LatarBentuk />
      <header className="kepala kaca">
        <Link to="/beranda" className="merek" aria-label="Posyandu Satria, ke beranda">
          <Merek />
        </Link>
        <nav className="nav-pil" aria-label="Menu utama">
          {menu.map((m) => (
            <NavLink key={m.ke} to={m.ke} className={({ isActive }) => (isActive ? 'aktif' : '')}>
              {m.label}
            </NavLink>
          ))}
        </nav>
        <div className="pengguna">
          <MenuAkun nama={nama} peran={peran} />
          <button className="tombol keluar" onClick={keluar} aria-label="Keluar dari aplikasi">
            <Ikon nama="keluar" ukuran={16} tebal={2.2} />
            <span className="keluar-teks">Keluar</span>
          </button>
        </div>
      </header>

      <main className={`isi ${sempit ? 'sempit' : ''}`}>
        {kembali && (
          <Link to={kembali.ke} className="kembali">
            <Ikon nama="kembali" ukuran={18} tebal={2.2} />
            {kembali.label}
          </Link>
        )}
        {judul && (
          <div className="judul-halaman">
            <div className="teks">
              {overline && <span className="overline">{overline}</span>}
              <h1>{judul}</h1>
              {chip && <div className="chip-baris">{chip}</div>}
              {sub && <p className="sub">{sub}</p>}
            </div>
            {aksi && <div className="baris-tombol">{aksi}</div>}
          </div>
        )}
        {children}
      </main>

      <nav className="nav-bawah kaca" aria-label="Menu utama">
        {menu.map((m) => (
          <NavLink key={m.ke} to={m.ke} className={({ isActive }) => (isActive ? 'aktif' : '')}>
            <Ikon nama={m.ikon} ukuran={20} />
            {m.pendek ?? m.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Avatar + nama; diklik membuka menu akun (Ganti Password, SCR-17). */
function MenuAkun({ nama, peran }: { nama: string; peran: string }) {
  const [buka, setBuka] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!buka) return;
    const tutupLuar = (e: MouseEvent) => {
      if (!wadah.current?.contains(e.target as Node)) setBuka(false);
    };
    const tutupEsc = (e: KeyboardEvent) => e.key === 'Escape' && setBuka(false);
    document.addEventListener('mousedown', tutupLuar);
    document.addEventListener('keydown', tutupEsc);
    return () => {
      document.removeEventListener('mousedown', tutupLuar);
      document.removeEventListener('keydown', tutupEsc);
    };
  }, [buka]);

  return (
    <div className="menu-akun" ref={wadah}>
      <button
        type="button"
        className="tombol-akun"
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka(!buka)}
        title="Menu akun"
      >
        <span className="avatar" aria-hidden="true">
          {inisial(nama)}
        </span>
        <span className="pengguna-teks">
          <strong>{nama}</strong>
          <small>{peran}</small>
        </span>
      </button>
      {buka && (
        <div className="popover-akun kaca" role="menu">
          <div className="popover-kepala">
            <strong>{nama}</strong>
            <small>{peran}</small>
          </div>
          <Link to="/akun/password" role="menuitem" onClick={() => setBuka(false)}>
            <Ikon nama="sandi" ukuran={18} />
            Ganti Password
          </Link>
        </div>
      )}
    </div>
  );
}
