import { Database } from './core/Database';
import { Modul } from './core/Modul';
import { PencatatAksesDitolak } from './core/peristiwa/PencatatAksesDitolak';
import { PencatatAktivitas } from './core/peristiwa/PencatatAktivitas';
import { PencatatGalat } from './core/peristiwa/PencatatGalat';
import { PusatPeristiwa } from './core/peristiwa/PusatPeristiwa';
import { AksesPeran } from './keamanan/AksesPeran';
import { PengakhirSesi } from './keamanan/PengakhirSesi';
import { SesiMiddleware } from './keamanan/SesiMiddleware';
import { AkunController } from './modules/akun/AkunController';
import { GantiPasswordService } from './modules/akun/GantiPasswordService';
import { KelolaAkunService } from './modules/akun/KelolaAkunService';
import { AuthController } from './modules/auth/AuthController';
import { AuthService } from './modules/auth/AuthService';
import { JadwalController } from './modules/jadwal/JadwalController';
import { JadwalService } from './modules/jadwal/JadwalService';
import { MonitoringController } from './modules/monitoring/MonitoringController';
import { MonitoringService } from './modules/monitoring/MonitoringService';
import { StatusController } from './modules/status/StatusController';
import { StatusService } from './modules/status/StatusService';

/**
 * Titik perakitan objek (composition root). SATU-SATUNYA tempat objek dibuat dengan `new`
 * lalu dikirim lewat constructor (dependency injection). Kelas lain tidak membuat dependensinya sendiri,
 * sehingga mudah diuji dan diganti.
 *
 * Urutan baca: objek bersama (db, sesi, akses, peristiwa) -> modul per fungsi FSD -> daftar modul().
 *
 * [AGREGASI] db, sesi, akses, dan peristiwa dibuat sekali di sini dan dipakai bersama oleh banyak modul.
 */
export class RakitanModul {
  private readonly db = Database.getInstance();
  /** Dipakai SesiMiddleware dan dijalankan berkala dari index.ts. */
  readonly pengakhirSesi = new PengakhirSesi(this.db);
  private readonly sesi = new SesiMiddleware(this.db, this.pengakhirSesi);
  /** [DESIGN PATTERN: OBSERVER] Satu subject, tiga pengamat. Pengamat baru cukup didaftarkan di sini. */
  readonly peristiwa = new PusatPeristiwa()
    .daftarkan(new PencatatAktivitas())
    .daftarkan(new PencatatGalat())
    .daftarkan(new PencatatAksesDitolak(this.db));
  private readonly akses = new AksesPeran(this.peristiwa);

  /** Menutup pool basis data saat server dimatikan. */
  tutup(): Promise<void> {
    return this.db.tutup();
  }

  /** Semua modul API, urut sesuai nomor fungsi FSD. */
  modul(): Modul[] {
    return [
      // Status layanan (server dan basis data), tanpa login
      new StatusController(new StatusService(this.db)),
      // FSD-2.1, 2.2 Login & Logout
      new AuthController(new AuthService(this.db), this.sesi),
      // FSD-2.3 Ganti Password, FSD-2.4 Kelola Akun
      new AkunController(new KelolaAkunService(this.db), new GantiPasswordService(this.db), this.sesi, this.akses),
      // FSD-2.5 Log Aktivitas (Dashboard Monitoring)
      new MonitoringController(new MonitoringService(this.db), this.sesi, this.akses),
      // Beranda: jadwal kegiatan
      new JadwalController(new JadwalService(this.db, this.peristiwa), this.sesi, this.akses),
    ];
  }
}
