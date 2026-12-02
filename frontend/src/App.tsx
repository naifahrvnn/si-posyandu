import { ReactNode } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Beranda } from './halaman/Beranda';
import { Cari } from './halaman/Cari';
import { DetailSasaran } from './halaman/DetailSasaran';
import { FormLayananIsian } from './halaman/FormLayananIsian';
import { FormPemeriksaan } from './halaman/FormPemeriksaan';
import { FormSasaran } from './halaman/FormSasaran';
import { Login } from './halaman/Login';
import { Rekap } from './halaman/Rekap';
import { KELOMPOK, Kelompok } from './konfigurasi';
import { adalahKoordinator, ambilSesi, PESAN_TANPA_IZIN } from './sesi';
import { Monitoring } from './halaman/Monitoring';
import { GantiPassword } from './halaman/GantiPassword';
import { KelolaAkun } from './halaman/KelolaAkun';

/** Halaman selain login wajib sesi (BR-35, BR-39). */
function Terlindung({ children }: { children: ReactNode }) {
  const { kelompok } = useParams();
  if (!ambilSesi()) return <Navigate to="/login" replace />;
  if (kelompok && !KELOMPOK.includes(kelompok as Kelompok)) return <Navigate to="/beranda" replace />;
  return <>{children}</>;
}

/**
 * Route guard khusus Koordinator (SCR-18, SCR-19). Kader diarahkan kembali ke beranda dengan ERR-AUTH-03
 * (FSD-2.5 EF-1). Backend tetap menolak dengan 403 bila API ditembak langsung.
 */
function HanyaKoordinator({ children }: { children: ReactNode }) {
  if (!ambilSesi()) return <Navigate to="/login" replace />;
  if (!adalahKoordinator()) return <Navigate to="/beranda" replace state={{ galat: PESAN_TANPA_IZIN }} />;
  return <>{children}</>;
}

/** Rute mengikuti Screen Inventory FSD 3.1. */
export function App() {
  const t = (el: ReactNode) => <Terlindung>{el}</Terlindung>;
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/beranda" element={t(<Beranda />)} />
      <Route path="/cari" element={t(<Cari />)} />
      <Route path="/rekap" element={t(<Rekap />)} />
      <Route path="/akun/password" element={t(<GantiPassword />)} />
      <Route
        path="/admin/akun"
        element={
          <HanyaKoordinator>
            <KelolaAkun />
          </HanyaKoordinator>
        }
      />
      <Route
        path="/admin/log"
        element={
          <HanyaKoordinator>
            <Monitoring />
          </HanyaKoordinator>
        }
      />
      <Route path="/:kelompok/baru" element={t(<FormSasaran />)} />
      <Route path="/:kelompok/:id" element={t(<DetailSasaran />)} />
      <Route path="/:kelompok/:id/ubah" element={t(<FormSasaran />)} />
      <Route path="/:kelompok/:id/pemeriksaan" element={t(<FormPemeriksaan />)} />
      <Route path="/:kelompok/:id/pemeriksaan/:pid/pendukung" element={t(<FormLayananIsian />)} />
      <Route path="*" element={<Navigate to="/beranda" replace />} />
    </Routes>
  );
}
